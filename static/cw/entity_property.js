// Structure-owned canonical Entity and non-Link Property drafting.
// Format/Ruleset contracts remain mounted package authority; these helpers
// assemble explicit source-scoped intents, not an independent CW validator.
// WebSVG and S3D use the same shapes. Server CWEditorStore is sole writer.
const clone=value=>structuredClone(value);
const requireText=(value,label)=>{
  if(typeof value!=='string'||!value.trim())
    throw Error(label+' must be a non-empty string');
  return value.trim();
};
export function canonicalEntityName(name){
  return requireText(name,'Canonical Entity name');
}
export function canonicalEntityRef(ref){
  return requireText(ref,'Canonical Entity id');
}
export function canonicalPropertyRef(ref){
  return requireText(ref,'Owner-local Property id');
}
export function prepareCanonicalEntity({
  id,name,entity_type_ref,status='unlocked',properties=[],metadata,
}={}){
  const ref=canonicalEntityRef(id);
  const label=canonicalEntityName(name);
  const type=requireText(entity_type_ref,'Entity NodeType');
  if(!Array.isArray(properties))throw Error('Canonical Entity requires properties[]');
  const seen=new Set();
  for(const prop of properties){
    if(!prop||typeof prop!=='object'||Array.isArray(prop))
      throw Error('Canonical Entity Property must be an object');
    const propertyId=canonicalPropertyRef(prop.id);
    if(seen.has(propertyId))
      throw Error('Duplicate owner-local Property id: '+propertyId);
    seen.add(propertyId);
  }
  if(typeof status!=='string'||!status.trim())
    throw Error('Canonical Entity status must be explicit');
  if(metadata!==undefined&&(metadata===null||typeof metadata!=='object'
    ||Array.isArray(metadata)))
    throw Error('Canonical Entity metadata must be a JSON object');
  return {
    id:ref,name:label,entity_type_ref:type,status,
    ...(metadata===undefined?{}:{metadata:clone(metadata)}),
    properties:clone(properties),
  };
}
export function prepareCanonicalProperty({id,rule,value,status='unlocked'}={}){
  const propertyId=canonicalPropertyRef(id);
  if(!rule||typeof rule!=='object'
    ||typeof rule.id!=='string'||!rule.id
    ||typeof rule.property_type_ref!=='string'||!rule.property_type_ref)
    throw Error('Canonical Property requires a mounted Ruleset');
  if(rule.property_type_ref==='link')
    throw Error('Link creation must use the shared canonical Link draft');
  if(value===undefined)throw Error('Canonical Property value is required');
  if(typeof status!=='string'||!status.trim())
    throw Error('Canonical Property status must be explicit');
  return {
    id:propertyId,property_type_ref:rule.property_type_ref,
    ruleset_ref:rule.id,status,value:clone(value),
  };
}
const valuesEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function prepareCanonicalEntityMutations({
  entity,name,entity_type_ref,properties,
}={}){
  if(!entity||typeof entity!=='object'||Array.isArray(entity))
    throw Error('Canonical Entity must resolve before editing');
  const owner=canonicalEntityRef(entity.id);
  if(!Array.isArray(entity.properties)||!Array.isArray(properties))
    throw Error('Exact canonical Property inventory required');
  const nextName=canonicalEntityName(name);
  const nextType=entity_type_ref===null?null
    :requireText(entity_type_ref,'Entity NodeType');
  const mutations=[];
  if(nextName!==entity.name)
    mutations.push({entity_ref:owner,op:'set',path:['name'],value:nextName});
  if(nextType!==(entity.entity_type_ref??null))
    mutations.push({entity_ref:owner,op:'set',
      path:['entity_type_ref'],value:nextType});
  const originals=new Map();
  for(const prop of entity.properties){
    const id=canonicalPropertyRef(prop?.id);
    if(originals.has(id))throw Error('Duplicate canonical Property: '+id);
    originals.set(id,prop);
  }
  if(properties.length!==originals.size)
    throw Error('Property editing cannot implicitly create or delete Properties');
  const seen=new Set();
  for(const input of properties){
    const id=canonicalPropertyRef(input?.id);
    if(seen.has(id))throw Error('Duplicate Property editor input: '+id);
    seen.add(id);
    const original=originals.get(id);
    if(!original)throw Error('Property does not resolve in owner: '+owner+'/'+id);
    const type=requireText(input.property_type_ref,'Property type');
    const ruleset=requireText(input.ruleset_ref,'Property Ruleset');
    if(input.value===undefined)throw Error('Property value is required: '+id);
    const changed=type!==original.property_type_ref
      ||ruleset!==original.ruleset_ref
      ||!valuesEqual(input.value,original.value);
    if(!changed)continue;
    if(entity.status==='locked'||original.status==='locked')
      throw Error('Locked Entity or Property cannot be edited');
    // Link identity/roles may never be rewritten through the generic editor.
    if(type==='link'||original.property_type_ref==='link')
      throw Error('Canonical Links must use the shared Link management');
    if(type!==original.property_type_ref)
      mutations.push({entity_ref:owner,property_id:id,
        op:'set',path:['property_type_ref'],value:type});
    if(ruleset!==original.ruleset_ref)
      mutations.push({entity_ref:owner,property_id:id,
        op:'set',path:['ruleset_ref'],value:ruleset});
    if(!valuesEqual(input.value,original.value))
      mutations.push({entity_ref:owner,property_id:id,
        op:'set',path:['value'],value:clone(input.value)});
  }
  if(entity.status==='locked'&&mutations.length)
    throw Error('Locked Entity cannot be edited');
  return mutations;
}
