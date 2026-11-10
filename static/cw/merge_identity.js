// Explicit Property identity remapping during a canonical Entity merge.
//
// Scope: a colliding Property owned by SOURCE must survive under a newly
// specified owner-local id on TARGET. Only canonical Link endpoints are
// automatically mapped: source-owned bare local Property refs and explicitly
// source-scoped {entity_ref, property_ref} endpoints. No other field or payload
// is guessed to be a reference. A known-but-not-supported reference blocks.
//
import { inspectCanonicalLinks } from './link_projection.js';

// Pure transform: never mutates the received CW. Final validity and
// serialization are checked by existing merge and server-side CW validation.
const clone=value=>structuredClone(value);
const isObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);

function hasUnsafeAddress(value,sourceRef,oldId,ownerIsSource=false){
  if(typeof value==='string')return ownerIsSource&&value===oldId;
  if(Array.isArray(value))return value.some(v=>
    hasUnsafeAddress(v,sourceRef,oldId,ownerIsSource));
  if(!isObject(value))return false;
  if(value.entity_ref===sourceRef&&value.property_ref===oldId)return true;
  // A source-owned non-endpoint payload mentioning the local Property id
  // might be a reference. We cannot decide whether it is metadata or text.
  return Object.values(value).some(v=>
    hasUnsafeAddress(v,sourceRef,oldId,ownerIsSource));
}
function endpointNeedsRewrite(raw,ownerRef,sourceRef,oldId){
  return (ownerRef===sourceRef&&raw===oldId)
    ||(isObject(raw)&&raw.entity_ref===sourceRef&&raw.property_ref===oldId);
}
function replaceEndpoint(raw,ownerRef,sourceRef,targetRef,oldId,newId){
  if(ownerRef===sourceRef&&raw===oldId)return newId;
  if(isObject(raw)&&raw.entity_ref===sourceRef&&raw.property_ref===oldId){
    const keys=Object.keys(raw);
    if(keys.some(key=>!['entity_ref','property_ref'].includes(key)))
      throw Error('Scoped Link endpoint has unsupported fields');
    return {...raw,entity_ref:targetRef,property_ref:newId};
  }
  return raw;
}
const requireEntity=(model,id)=>{
  const matches=model?.entities?.filter(e=>e?.id===id)??[];
  if(matches.length!==1)throw Error('Canonical merge Entity does not resolve uniquely: '+id);
  return matches[0];
};

export function remapSourcePropertyIdentity(model,{
  source_entity_ref:sourceRef,target_entity_ref:targetRef,
  property_ref:oldId,new_property_ref:newId,
}={}){
  if(!model||!Array.isArray(model.entities))throw Error('CW Model entities required');
  if(sourceRef===targetRef)throw Error('Distinct merge Entities required');
  if(typeof newId!=='string'||!/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(newId)
    ||newId===oldId)
    throw Error('Explicit new owner-local Property id must be distinct and valid');
  const source=requireEntity(model,sourceRef),target=requireEntity(model,targetRef);
  if(source.status==='locked'||target.status==='locked')
    throw Error('Locked Entity cannot remap Property identity');
  const src=(source.properties??[]).filter(p=>p.id===oldId);
  const dst=(target.properties??[]).filter(p=>p.id===oldId);
  if(src.length!==1||dst.length!==1)
    throw Error('Identity remap requires exactly one colliding source/target Property');
  if(src[0].status==='locked')
    throw Error('Locked Property cannot change canonical identity');
  if((source.properties??[]).some(p=>p.id===newId)
    ||(target.properties??[]).some(p=>p.id===newId))
    throw Error('New Property id already exists in source or target Entity');
  if(['members','asset'].includes(src[0].property_type_ref))
    throw Error('MEMBERS/Asset identity requires dedicated migration');
  const next=clone(model),updates=[];
  const originalLinks=inspectCanonicalLinks(model);
  const draftSource=requireEntity(next,sourceRef);
  // Unknown root/Entity metadata may carry owner-qualified Property addresses.
  // Such references are never silently changed by this narrow remapper.
  const {entities:__,shards:___,...outside}=next;
  if(hasUnsafeAddress(outside,sourceRef,oldId))
    throw Error('Unknown top-level canonical Property reference requires mapping');
  for(const e of next.entities){
    const {properties:_,...fields}=e;
    if(hasUnsafeAddress(fields,sourceRef,oldId))
      throw Error('Unknown Entity metadata Property reference requires mapping');
    for(const p of e.properties??[]){
      const v=p.value;
      if(p.property_type_ref!=='link'){
        if(hasUnsafeAddress(v,sourceRef,oldId,e.id===sourceRef))
          throw Error('Unknown Property payload reference requires mapping: '
            +e.id+'/'+p.id);
        continue;
      }
      if(!isObject(v)||!own(v,'parent_ref')||!own(v,'child_ref'))
        throw Error('Malformed Link endpoint blocks identity remap: '+e.id+'/'+p.id);
      // Link fields outside the two canonical endpoints might refer to the
      // colliding Property (e.g. required_link_ref, input_refs, self_endpoint).
      // These need separate typed migrations; never rewrite by matching text.
      const {parent_ref,child_ref,...extras}=v;
      if(hasUnsafeAddress(extras,sourceRef,oldId,e.id===sourceRef))
        throw Error('Unknown Link field Property reference requires mapping: '
          +e.id+'/'+p.id);
      const needs=endpointNeedsRewrite(parent_ref,e.id,sourceRef,oldId)
        ||endpointNeedsRewrite(child_ref,e.id,sourceRef,oldId);
      if(!needs)continue;
      const oldLink=originalLinks.find(link=>
        link.owner_entity_ref===e.id&&link.property_ref===p.id);
      if(oldLink?.status!=='resolved')
        throw Error('Cannot remap a Link with unresolved canonical endpoints: '
          +e.id+'/'+p.id);
      if(e.status==='locked'||p.status==='locked')
        throw Error('Locked owner/Link prevents Property endpoint remapping: '
          +e.id+'/'+p.id);
      v.parent_ref=replaceEndpoint(
        parent_ref,e.id,sourceRef,targetRef,oldId,newId);
      v.child_ref=replaceEndpoint(
        child_ref,e.id,sourceRef,targetRef,oldId,newId);
      updates.push({owner_entity_ref:e.id,property_ref:p.id});
    }
  }
  const renamed=draftSource.properties.find(p=>p.id===oldId);
  renamed.id=newId;
  // An explicit cross-owner scoped endpoint points to the *surviving*
  // Entity's new Property. During preparation the Property still belongs to
  // SOURCE; validate against a temporary post-merge target namespace. Never
  // insert this provisional copy into the returned canonical draft.
  const provisional=clone(next);
  requireEntity(provisional,targetRef).properties.push(clone(renamed));
  const afterLinks=inspectCanonicalLinks(provisional);
  for(const {owner_entity_ref:ownerRef,property_ref:propertyId} of updates){
    const checked=afterLinks.find(link=>
      link.owner_entity_ref===ownerRef
      &&link.property_ref===(ownerRef===sourceRef&&propertyId===oldId
        ?newId:propertyId));
    if(checked?.status!=='resolved')
      throw Error('Remapped canonical Link endpoints do not resolve: '
        +ownerRef+'/'+propertyId);
  }
  return {model:next,source_entity_ref:sourceRef,target_entity_ref:targetRef,
    old_property_ref:oldId,new_property_ref:newId,remapped_link_properties:updates};
}

export function probeSourcePropertyIdentity(model,sourceRef,targetRef,oldId){
  let proposed=oldId+'_MERGED';
  const forbidden=new Set([
    ...(requireEntity(model,sourceRef).properties??[]).map(p=>p.id),
    ...(requireEntity(model,targetRef).properties??[]).map(p=>p.id),
  ]);
  let index=2;
  while(forbidden.has(proposed))proposed=oldId+'_MERGED_'+index++;
  try{
    remapSourcePropertyIdentity(model,{
      source_entity_ref:sourceRef,target_entity_ref:targetRef,
      property_ref:oldId,new_property_ref:proposed,
    });
    return {allowed:true,suggested_property_ref:proposed};
  }catch(error){
    return {allowed:false,reason:String(error?.message??error)};
  }
}
