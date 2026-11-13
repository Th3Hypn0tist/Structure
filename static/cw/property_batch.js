// Shared multi-owner Property value authoring for Structure WebSVG and S3D.
// The owner-scoped Property id is selected explicitly. Never infer a global
// Property identity or propagate a Link's structural value through this path.
// This builds one atomic CW mutation candidate; CWEditorStore validates it.
const clone=value=>structuredClone(value);
const nonempty=(value,label)=>{
  if(typeof value!=='string'||!value.trim())
    throw Error(label+' must be a nonempty string');
  return value;
};
function canonical(value){
  if(Array.isArray(value))return value.map(canonical);
  if(value!==null&&typeof value==='object')
    return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
  return value;
}
function same(a,b){return JSON.stringify(canonical(a))===JSON.stringify(canonical(b));}
function selectedOwners(entities){
  if(!Array.isArray(entities)||entities.length<2)
    throw Error('Select at least two exact canonical Entity owners');
  const seen=new Set();
  for(const entity of entities){
    const ref=nonempty(entity?.id,'Canonical Entity id');
    if(seen.has(ref))throw Error('Duplicate selected Entity: '+ref);
    seen.add(ref);
    if(!Array.isArray(entity.properties))
      throw Error('Canonical Entity has no exact Property inventory: '+ref);
    if(entity.status==='locked')
      throw Error('Locked Entity cannot participate in Property batch: '+ref);
  }
  return entities;
}
function exactProperty(owner,propertyRef){
  const matches=owner.properties.filter(item=>item?.id===propertyRef);
  if(matches.length!==1)
    throw Error('Owner-local Property does not resolve uniquely: '+
      owner.id+'/'+propertyRef);
  const property=matches[0];
  if(property.property_type_ref==='link')
    throw Error('Canonical Link editing requires Link Management');
  if(property.status==='locked')
    throw Error('Locked Property cannot participate in batch: '+
      owner.id+'/'+propertyRef);
  if(!property.ruleset_ref||!property.property_type_ref)
    throw Error('Property has no canonical Ruleset and type: '+
      owner.id+'/'+propertyRef);
  return property;
}
export function availableCanonicalPropertyBatchChoices(entities){
  const owners=selectedOwners(entities);
  const choices=[];
  const seen=new Set();
  for(const candidate of owners[0].properties){
    const id=candidate?.id;
    if(typeof id!=='string'||!id||seen.has(id))continue;
    seen.add(id);
    try{
      const properties=owners.map(owner=>exactProperty(owner,id));
      if(properties.some(item=>
        item.property_type_ref!==properties[0].property_type_ref
        ||item.ruleset_ref!==properties[0].ruleset_ref))continue;
      choices.push({property_ref:id,
        property_type_ref:properties[0].property_type_ref,
        ruleset_ref:properties[0].ruleset_ref,
        // The first value is only a UI preview, never a batch default.
        preview_value:clone(properties[0].value)});
    }catch{/* Not a common editable owner-local Property. */}
  }
  return choices.sort((a,b)=>a.property_ref.localeCompare(b.property_ref));
}
export function prepareCanonicalPropertyBatch({
  entities,property_ref,value,
}={}){
  const owners=selectedOwners(entities);
  const propertyId=nonempty(property_ref,'Owner-local Property id');
  if(value===undefined)throw Error('Explicit canonical Property value is required');
  const originals=owners.map(owner=>exactProperty(owner,propertyId));
  if(originals.some(item=>
    item.property_type_ref!==originals[0].property_type_ref
    ||item.ruleset_ref!==originals[0].ruleset_ref))
    throw Error('Batch Property must have identical type and Ruleset in each owner');
  const mutations=[];
  for(let i=0;i<owners.length;i++){
    if(same(originals[i].value,value))continue;
    mutations.push({
      entity_ref:owners[i].id,
      property_id:propertyId,
      op:'set',path:['value'],value:clone(value),
    });
  }
  return {property_ref:propertyId,
    owner_entity_refs:owners.map(owner=>owner.id),
    mutations,unchanged:mutations.length===0};
}
