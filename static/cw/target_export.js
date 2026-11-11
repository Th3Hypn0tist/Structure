// CW-native backend-agnostic target export boundary.
// No target is privileged or registered by default. Adapters must explicitly
// declare capability coverage; outputs are derived, rebuildable artifacts.
// Export never invokes production target execution.
import { inspectCanonicalLinks } from './link_projection.js';
import { flowVisualProfile } from './flow_projection.js';
import { flowReadiness } from './flow_readiness.js';

const clone=value=>structuredClone(value);
const issue=(code,message,extra={})=>({code,severity:'error',message,...extra});
const exactKey=(entityRef,propertyRef)=>
  JSON.stringify([entityRef,propertyRef]);

function schemaVariables(document,runtimeValues,sourceId){
  const variables=[];
  for(const entity of document?.entities??[]){
    if(String(entity.entity_type_ref??'').toLowerCase()!=='schema')continue;
    for(const property of entity.properties??[]){
      if(property.property_type_ref!=='data')continue;
      const value=runtimeValues?.get(sourceId,entity.id,property.id)
        ??{present:false};
      variables.push({
        address:{entity_ref:entity.id,property_ref:property.id},
        logical_name:property.id,
        data_type_ref:property.value?.data_type_ref??null,
        has_initial_value:value.present,
        ...(value.present?{initial_value:clone(value.value)}:{}),
      });
    }
  }
  return variables;
}

function stateBindings(document,links){
  return links.filter(link=>link.link_type_ref==='state_bind')
    .map(link=>({
      owner_entity_ref:link.owner_entity_ref,
      property_ref:link.property_ref,
      status:link.status,
      from:clone(link.from),to:clone(link.to),
    }));
}
export function requiredTargetCapabilities(document,links,variables){
  const required=new Set();
  if(variables.length)required.add('schema_variables');
  if(variables.some(item=>item.has_initial_value))
    required.add('runtime_value_initialization');
  for(const entity of document?.entities??[]){
    const profile=flowVisualProfile(entity);
    if(profile)required.add('flow:'+profile.role);
  }
  for(const link of links){
    if(!link.link_type_ref)continue;
    if(link.link_type_ref==='state_bind')
      required.add('state_bind');
    else required.add('link:'+link.link_type_ref);
  }
  return [...required].sort();
}
export function semanticExportDiagnostics(document,links,runtimeValues,sourceId){
  const diagnostics=[];
  for(const link of links){
    if(link.status!=='resolved'){
      diagnostics.push(issue('UNRESOLVED_LINK',
        'Canonical Link endpoint is unresolved',{
          owner_entity_ref:link.owner_entity_ref,
          property_ref:link.property_ref}));
    }
    if(link.link_type_ref==='state_bind'&&link.status==='resolved'
      &&link.to.type!=='prop')
      diagnostics.push(issue('STATEBIND_TARGET_NOT_PROPERTY',
        'StateBind must address exact owner-scoped Property',{
          owner_entity_ref:link.owner_entity_ref,
          property_ref:link.property_ref}));
  }
  for(const entity of document?.entities??[]){
    if(!flowVisualProfile(entity))continue;
    const readiness=flowReadiness(document,links,entity.id,runtimeValues,sourceId);
    for(const reason of readiness.diagnostics)
      diagnostics.push(issue('FLOW_SEMANTICS_INCOMPLETE',
        reason,{entity_ref:entity.id}));
  }
  return diagnostics;
}

export class CwTargetExportRegistry{
  constructor(){this.adapters=new Map();}
  register(adapter){
    if(!adapter||typeof adapter!=='object'||Array.isArray(adapter))
      throw Error('Target adapter must be an object');
    const id=String(adapter.id??'').trim();
    const version=String(adapter.version??'').trim();
    if(!id||!version||!Array.isArray(adapter.capabilities)
      ||typeof adapter.materialize!=='function')
      throw Error('Target adapter requires id, version, capabilities and materialize');
    if(this.adapters.has(id))throw Error('Target adapter already registered: '+id);
    this.adapters.set(id,Object.freeze({
      ...adapter,id,version,
      capabilities:Object.freeze([...new Set(adapter.capabilities.map(String))]),
    }));
    return id;
  }
  unregister(id){return this.adapters.delete(id);}
  list(){return [...this.adapters.values()].map(adapter=>({
    id:adapter.id,version:adapter.version,
    capabilities:[...adapter.capabilities],
  }));}
  readiness(document,targetId,{runtimeValues=null,sourceId=null,
    targetConfiguration={}}={}){
    const links=inspectCanonicalLinks(document);
    const variables=schemaVariables(document,runtimeValues,sourceId);
    const bindings=stateBindings(document,links);
    const required=requiredTargetCapabilities(document,links,variables);
    const semantic=semanticExportDiagnostics(document,links,runtimeValues,sourceId);
    const adapter=this.adapters.get(targetId);
    if(!adapter)return {
      target_ref:targetId,semantic_ready:semantic.length===0,
      target_ready:false,required_capabilities:required,
      diagnostics:[...semantic,issue('TARGET_ADAPTER_NOT_FOUND',
        'No registered target adapter: '+targetId)],
    };
    const missing=required.filter(capability=>
      !adapter.capabilities.includes(capability));
    const diagnostics=[...semantic,...missing.map(capability=>
      issue('UNSUPPORTED_TARGET_CAPABILITY',
        'Target does not support: '+capability,{capability}))];
    if(typeof adapter.validate==='function'){
      const report=adapter.validate({
        canonical_design:clone(document),
        variables:clone(variables),state_bindings:clone(bindings),
        target_configuration:clone(targetConfiguration),
      });
      if(!Array.isArray(report))throw Error('Target validate must return diagnostics array');
      diagnostics.push(...clone(report));
    }
    return {target_ref:adapter.id,target_version:adapter.version,
      semantic_ready:semantic.length===0,
      target_ready:diagnostics.length===0,
      required_capabilities:required,
      supported_capabilities:[...adapter.capabilities],
      diagnostics};
  }
  materialize(document,targetId,{runtimeValues=null,sourceId=null,
    targetConfiguration={}}={}){
    const adapter=this.adapters.get(targetId);
    const status=this.readiness(document,targetId,{
      runtimeValues,sourceId,targetConfiguration,
    });
    if(!adapter||!status.target_ready){
      const error=Error('Target export not ready: '+targetId);
      error.readiness=status;
      throw error;
    }
    const before=JSON.stringify(document);
    const links=inspectCanonicalLinks(document);
    const variables=schemaVariables(document,runtimeValues,sourceId);
    const result=adapter.materialize({
      canonical_design:clone(document),variables:clone(variables),
      state_bindings:stateBindings(document,links),
      target_configuration:clone(targetConfiguration),
      required_capabilities:[...status.required_capabilities],
    });
    if(JSON.stringify(document)!==before)
      throw Error('Target adapter modified canonical CW');
    if(!result||!Array.isArray(result.artifacts)||!result.artifacts.length)
      throw Error('Target adapter produced no artifacts');
    return {
      target_ref:adapter.id,target_version:adapter.version,
      artifacts:clone(result.artifacts),
      provenance:{
        source_cw_identity:document.identity?.id??null,
        target_adapter:{id:adapter.id,version:adapter.version},
        generated_artifact_canonical:false,
        generated_artifact_rebuildable:true,
        export_executes_target:false,
      },
    };
  }
}
