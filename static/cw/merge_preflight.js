// Canonical Entity merge PREFLIGHT, not an authoring mutation.
// The minimum safe merge must resolve local Property identity collisions,
// external references, membership and intentional duplicate Link semantics.
// Until a mapping is explicitly chosen, this module never changes CW.
const normalize=value=>{
  if(Array.isArray(value))return value.map(normalize);
  if(value===null||typeof value!=='object')return value;
  return Object.fromEntries(Object.keys(value).sort().map(k=>[k,normalize(value[k])]));
};
const signature=value=>JSON.stringify(normalize(value));
const requireUnique=(model,ref)=>{
  const found=model?.entities?.filter(entity=>entity?.id===ref)??[];
  if(found.length!==1)throw Error('Merge Entity must resolve exactly once: '+ref);
  return found[0];
};
const scan=(value,target,path,hits)=>{
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){
    value.forEach((item,index)=>scan(item,target,path.concat(index),hits));
    return;
  }
  for(const [key,entry] of Object.entries(value)){
    if(key==='entity_ref'&&entry===target)
      hits.push({kind:'explicit_entity_ref',path:path.concat(key)});
    else if(key==='member_refs'&&Array.isArray(entry)&&entry.includes(target))
      hits.push({kind:'member_ref',path:path.concat(key)});
    // Bare canonical Entity ids may occur in parent_ref, child_ref, owner
    // fields and fields not known to Structure. Flag but NEVER auto-rewrite.
    else if(typeof entry==='string'&&entry===target)
      hits.push({kind:'bare_entity_ref',path:path.concat(key)});
    else if(Array.isArray(entry)&&entry.includes(target)
      &&key!=='member_refs')
      hits.push({kind:'array_entity_ref',path:path.concat(key)});
    else scan(entry,target,path.concat(key),hits);
  }
};
export function preflightEntityMerge(model,sourceRef,targetRef){
  if(!model||!Array.isArray(model.entities))throw Error('Canonical CW Model required');
  if(sourceRef===targetRef)throw Error('Merge requires two distinct Entity refs');
  const source=requireUnique(model,sourceRef),target=requireUnique(model,targetRef);
  const conflicts=[];
  if(source.entity_type_ref!==target.entity_type_ref){
    conflicts.push({kind:'node_type_mismatch',source_type:source.entity_type_ref,
      target_type:target.entity_type_ref});
  }
  for(const field of ['status','name','metadata']){
    if(signature(source[field])!==signature(target[field])){
      conflicts.push({kind:'entity_field_mismatch',field});
    }
  }
  const byId=new Map((target.properties??[]).map(p=>[p.id,p]));
  const sourceIds=new Set(),exactMatches=[],propertyConflicts=[],uniqueProperties=[];
  for(const property of source.properties??[]){
    if(sourceIds.has(property.id))
      throw Error('Duplicate owner-local Property id: '+sourceRef+'/'+property.id);
    sourceIds.add(property.id);
    const existing=byId.get(property.id);
    if(!existing){uniqueProperties.push(property.id);continue;}
    if(signature(property)===signature(existing))
      exactMatches.push(property.id);
    else propertyConflicts.push({
      property_ref:property.id,source_type:property.property_type_ref,
      target_type:existing.property_type_ref,
      kind:'same_identity_different_payload',
    });
  }
  const references=[];
  for(const entity of model.entities){
    for(const property of entity.properties??[]){
      const hits=[];scan(property.value,sourceRef,[],hits);
      for(const hit of hits)
        references.push({owner_entity_ref:entity.id,property_ref:property.id,...hit});
    }
    const elsewhere={...entity};delete elsewhere.properties;
    const hits=[];scan(elsewhere,sourceRef,[],hits);
    for(const hit of hits)references.push({owner_entity_ref:entity.id,
      property_ref:null,...hit});
  }
  const outside={...model};delete outside.entities;
  // Model.shards is the assembled CW package's explicit serialization
  // closure, not an unknown semantic dependency. A valid merge removes the
  // deleted Entity's shard; classify it separately from unrecognized fields.
  const shardRecords=Array.isArray(outside.shards)
    ?outside.shards.filter(record=>record?.entity_ref===sourceRef):[];
  delete outside.shards;
  const external=[];scan(outside,sourceRef,[],external);
  return {
    source_entity_ref:sourceRef,target_entity_ref:targetRef,
    exact_property_matches:exactMatches,
    unique_property_ids:uniqueProperties,
    property_conflicts:propertyConflicts,
    entity_conflicts:conflicts,
    reference_sites:references,
    external_reference_sites:external,
    source_model_shards:shardRecords.map(record=>({entity_ref:record.entity_ref,
      artifact_ref:record.artifact_ref})),
    can_auto_commit:false,
    reason:'Canonical identity remapping and explicit conflict resolution required',
  };
}
