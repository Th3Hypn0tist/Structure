// CW-first Entity merge, narrowly lossless and fail-closed.
//
// This authoring operation does not invent a root, owner, Event or Link, does
// not silently resolve Property collisions, and never edits presentation data.
// Only explicitly recognized canonical Entity references are remapped:
//   - MEMBERS.member_refs
//   - Link.parent_ref / Link.child_ref (Entity and scoped Property endpoints)
// Anything else referencing the removed Entity blocks the merge. The mounted
// package validator makes the final atomic acceptance decision on the server.
import { preflightEntityMerge } from './merge_preflight.js';

const clone=value=>structuredClone(value);
const normalize=value=>{
  if(Array.isArray(value))return value.map(normalize);
  if(value===null||typeof value!=='object')return value;
  return Object.fromEntries(Object.keys(value).sort().map(k=>[k,normalize(value[k])]));
};
const same=(a,b)=>JSON.stringify(normalize(a))===JSON.stringify(normalize(b));
const containsRef=(value,ref)=>{
  if(typeof value==='string')return value.includes(ref);
  if(Array.isArray(value))return value.some(x=>containsRef(x,ref));
  if(value&&typeof value==='object')return Object.entries(value).some(
    ([key,x])=>key.includes(ref)||containsRef(x,ref));
  return false;
};
const requireEntity=(model,ref)=>{
  const items=(model?.entities??[]).filter(e=>e?.id===ref);
  if(items.length!==1)throw Error('Canonical merge Entity does not resolve uniquely: '+ref);
  return items[0];
};
const requireMutable=(object,description)=>{
  if(object.status==='locked')throw Error('Locked '+description+' blocks canonical merge');
};
const endpoint=(raw,source,target)=>{
  if(typeof raw==='string')return raw===source?target:raw;
  if(!raw||typeof raw!=='object'||Array.isArray(raw)
    ||typeof raw.entity_ref!=='string')
    throw Error('Unrecognized canonical Link endpoint');
  const keys=Object.keys(raw);
  if(keys.some(key=>!['entity_ref','property_ref'].includes(key))
    ||(raw.property_ref!=null&&typeof raw.property_ref!=='string'))
    throw Error('Unrecognized fields in canonical Link endpoint');
  return raw.entity_ref===source?{...raw,entity_ref:target}:raw;
};

export function prepareSafeEntityMerge(model,sourceRef,targetRef){
  const report=preflightEntityMerge(model,sourceRef,targetRef);
  const source=requireEntity(model,sourceRef),target=requireEntity(model,targetRef);
  if(source.entity_type_ref!==target.entity_type_ref)
    throw Error('Entity NodeTypes differ; explicit mapping is required');
  requireMutable(source,'source Entity');
  requireMutable(target,'target Entity');
  if(source.status!==target.status)
    throw Error('Entity status differs; explicit conflict resolution required');
  // The CIC version mechanism restamps changed Entities on accepted commit.
  // All other unknown canonical fields must match exactly rather than vanish.
  const knownFields=new Set(['id','name','entity_type_ref','status',
    'metadata','properties','timestamp','hash']);
  for(const [field,value] of Object.entries(source)){
    if(!knownFields.has(field)&&!same(value,target[field]))
      throw Error('Unmapped canonical Entity field requires explicit resolution: '+field);
  }
  // Asset payload paths are keyed to the canonical owner identity in the
  // package. Entity merging is not permission to silently move/rename files.
  if(source.properties?.some(p=>p.property_type_ref==='asset'))
    throw Error('Source Asset requires explicit canonical payload migration');
  if(!same(source.metadata,target.metadata))
    throw Error('Entity metadata differs; explicit conflict resolution is required');
  // Keep the surviving Entity name, deliberately chosen by target direction.
  // Status is checked independently: neither Entity may be locked.
  for(const e of [source,target]){
    if(!Array.isArray(e.properties))throw Error('Canonical Entity properties[] required');
    const ids=e.properties.map(p=>p.id);
    if(new Set(ids).size!==ids.length)throw Error('Duplicate owner-local Property id');
  }
  const candidate=clone(model);
  const selectedSource=requireEntity(candidate,sourceRef);
  const selectedTarget=requireEntity(candidate,targetRef);
  const remapped=[],collapsedMembers=[],added=[],exact=[];
  const updateProperty=(property,ownerRef)=>{
    const payload=property.value;
    if(payload===null||typeof payload!=='object'||Array.isArray(payload))
      throw Error('Canonical Property requires object value: '+ownerRef+'/'+property.id);
    if(property.property_type_ref==='members'){
      if(!Array.isArray(payload.member_refs)
        ||payload.member_refs.some(ref=>typeof ref!=='string'))
        throw Error('Malformed canonical MEMBERS: '+ownerRef+'/'+property.id);
      const next=payload.member_refs.map(ref=>ref===sourceRef?targetRef:ref);
      const before=next.length;
      payload.member_refs=[...new Set(next)];
      if(before!==payload.member_refs.length)
        collapsedMembers.push({owner_entity_ref:ownerRef,property_ref:property.id});
    }else if(property.property_type_ref==='link'){
      if(!Object.hasOwn(payload,'parent_ref')||!Object.hasOwn(payload,'child_ref'))
        throw Error('Malformed canonical Link: '+ownerRef+'/'+property.id);
      payload.parent_ref=endpoint(payload.parent_ref,sourceRef,targetRef);
      payload.child_ref=endpoint(payload.child_ref,sourceRef,targetRef);
    }
    if(containsRef(payload,sourceRef))
      throw Error('Unrecognized canonical reference in '+ownerRef+'/'+property.id);
  };
  // In an assembled sharded CW package, Model.shards is the canonical
  // serialization closure. Removing an Entity must remove exactly its shard
  // declaration, never relabel it as another Entity's artifact.
  let removedShard=null;
  if(candidate.shards!==undefined){
    if(!Array.isArray(candidate.shards))
      throw Error('Malformed Model shard closure');
    const matches=candidate.shards.filter(record=>record?.entity_ref===sourceRef);
    if(matches.length!==1)
      throw Error('Source Entity must have exactly one Model shard declaration');
    if(candidate.shards.filter(record=>record?.entity_ref===targetRef).length!==1)
      throw Error('Target Entity must have exactly one Model shard declaration');
    const record=matches[0];
    if(typeof record.artifact_ref!=='string'
      ||Object.keys(record).some(key=>!['entity_ref','artifact_ref'].includes(key)))
      throw Error('Unsupported Model shard fields require explicit migration');
    removedShard=clone(record);
    candidate.shards=candidate.shards.filter(item=>item!==record);
  }
  // No hidden top-level or Entity metadata reference rewrite.
  const {entities:_,...outside}=candidate;
  if(containsRef(outside,sourceRef))
    throw Error('External Model metadata references source Entity');
  for(const e of candidate.entities){
    const {properties:__,id:___,...otherFields}=e;
    if(containsRef(otherFields,sourceRef))
      throw Error('Entity metadata references source Entity: '+e.id);
    for(const p of e.properties){
      const before=clone(p.value);
      updateProperty(p,e.id);
      if(!same(before,p.value)){
        requireMutable(e,'referencing Entity '+e.id);
        requireMutable(p,'referencing Property '+e.id+'/'+p.id);
        remapped.push({owner_entity_ref:e.id,property_ref:p.id});
      }
    }
  }
  const targetById=new Map(selectedTarget.properties.map(p=>[p.id,p]));
  for(const p of selectedSource.properties){
    const found=targetById.get(p.id);
    if(found){
      if(!same(p,found))
        throw Error('Conflicting owner-local Property '+p.id
          +'; no implicit replacement or rename is allowed');
      exact.push(p.id);
    }else{
      if(p.status==='locked')
        throw Error('Locked source Property cannot change declaring Entity: '+p.id);
      selectedTarget.properties.push(clone(p));
      targetById.set(p.id,p);
      added.push(p.id);
    }
  }
  candidate.entities=candidate.entities.filter(e=>e.id!==sourceRef);
  if(containsRef(candidate,sourceRef))
    throw Error('A source Entity reference remains after merge');
  return {
    model:candidate,source_entity_ref:sourceRef,target_entity_ref:targetRef,
    report,merged_property_ids:added,
    exact_property_ids:exact,
    remapped_references:remapped,
    collapsed_memberships:collapsedMembers,
    removed_model_shard:removedShard,
    kept_name:selectedTarget.name,
  };
}
