// Structure-specific Flowchart presentation adapter.
// Explicit metadata and canonical Link Properties are the only inputs.
// No geometry/filename/name heuristics. No Event is synthesized from Function.
export function flowVisualProfile(entity){
  const declared=entity?.metadata?.structure?.node_flow_type_ref;
  if(typeof declared!=='string'||!declared.trim())return null;
  // Profile identity stays raw; presentation families are illustrative only.
  const role=declared.trim();
  const kind=role==='decision'?'decision'
    :['start','end','terminal'].includes(role)?'terminal'
    :['button','constant','toggle','slider'].includes(role)?'state'
    :'process';
  return {ref:entity.id,role,kind,explicit:true};
}

export function flowLinkVisual(link,property){
  if(!link||link.status!=='resolved')return null;
  if(!['flow','state_bind'].includes(link.link_type_ref))return null;
  // Branch/bind labels exist only when explicitly declared in Link.value.
  const v=property?.value?.properties;
  const branch=typeof v?.branch_name==='string'?v.branch_name:null;
  const bindPoint=typeof v?.bind_point_ref==='string'?v.bind_point_ref:null;
  return {
    type:link.link_type_ref,
    label:link.link_type_ref==='flow'?branch:bindPoint,
    source:link.from.entity_ref,target:link.to.entity_ref,
    ...(link.link_type_ref==='state_bind'&&link.to.type==='prop'
      ?{state_value_target:{
          entity_ref:link.to.entity_ref,
          property_ref:link.to.property_ref,
        }}:{}),
    canonical_owner:link.owner_entity_ref,
    canonical_property:link.property_ref,
  };
}

export function flowProjectionDiagnostics(entities,links){
  const profiles=new Map(entities.map(entity=>[entity.id,flowVisualProfile(entity)]));
  const diagnostics=[];
  for(const link of links){
    if(!['flow','state_bind'].includes(link.link_type_ref))continue;
    if(link.status!=='resolved'){
      diagnostics.push({
        owner:link.owner_entity_ref,property:link.property_ref,
        reason:'unresolved_canonical_endpoint',
      });
      continue;
    }
    const source=profiles.get(link.from.entity_ref);
    if(link.link_type_ref==='state_bind'){
      // A Schema variable is a Property of its declaring Entity, not a Flow
      // node. Never demand a Flow profile on the Schema owner Entity.
      if(!['button','constant','toggle','slider'].includes(source?.role))
        diagnostics.push({
          owner:link.owner_entity_ref,property:link.property_ref,
          reason:'missing_explicit_state_source_profile',
        });
      if(link.to.type!=='prop')
        diagnostics.push({
          owner:link.owner_entity_ref,property:link.property_ref,
          reason:'state_bind_requires_exact_property_target',
        });
      continue;
    }
    const target=profiles.get(link.to.entity_ref);
    if(!source||!target){
      diagnostics.push({
        owner:link.owner_entity_ref,property:link.property_ref,
        reason:'missing_explicit_flow_profile',
      });
    }
    // Do not assume profile compatibility. It is decided by the pinned DR,
    // never by a guessed terminal/fork/state mapping in the renderer.
  }
  return diagnostics;
}
