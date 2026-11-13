// One Structure-owned drafting path for canonical CW Link Properties.
// Relation semantics come only from the mounted Ruleset. This module never
// infers a dependency, topology, hierarchy or authority from canvas geometry.
// Final semantic validation and atomic mutation remain in CWEditorStore.
import {resolveCanonicalLinkOwner,encodeCanonicalLinkEndpoint}
  from './link_owner.js';

const clone=value=>structuredClone(value);
const string=(v,label)=>{
  if(typeof v!=='string'||!v.trim())throw Error(label+' must be non-empty');
  return v;
};
function normalizedEndpoint(value,label){
  if(!value||typeof value!=='object'||!['main','prop'].includes(value.type))
    throw Error(label+' requires an explicit canonical endpoint');
  string(value.entity_ref,label+' Entity reference');
  if(value.type==='prop')string(value.property_ref,label+' Property reference');
  return value;
}
function equalJson(a,b){
  // Key insertion order is not part of canonical Link identity.
  function canonical(value){
    if(Array.isArray(value))return value.map(canonical);
    if(value&&typeof value==='object')
      return Object.fromEntries(Object.keys(value).sort()
        .map(key=>[key,canonical(value[key])]));
    return value;
  }
  return JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
}
function ownerFor(rule,parent,child,ownerEntityRef){
  if(rule.property_owner!=null){
    const required=resolveCanonicalLinkOwner(rule,parent,child);
    if(ownerEntityRef!=null&&ownerEntityRef!==required)
      throw Error('Explicit Link owner conflicts with mounted Ruleset');
    return required;
  }
  // Generic RULESET_LINK intentionally leaves ownership unconstrained.
  // Require an explicit declarer for cross-Entity generic relations.
  if(ownerEntityRef!=null)return string(ownerEntityRef,'Link owner Entity');
  return resolveCanonicalLinkOwner(rule,parent,child);
}
function propertyIdPrefix(relation){
  const token=relation.toUpperCase().replace(/[^A-Z0-9]+/g,'_')
    .replace(/^_+|_+$/g,'');
  return 'LINK_'+(token||'RELATION')+'_';
}
export function prepareCanonicalLink({
  rule,link_type_ref=null,parent,child,
  owner_entity_ref=null,property_id=null,
  existing_properties=[],extra_value_fields={},properties={},
}={}){
  if(rule?.property_type_ref!=='link'
    ||typeof rule.id!=='string'||!rule.id
    ||typeof rule.link_type_ref!=='string'||!rule.link_type_ref)
    throw Error('Link requires an explicit mounted package Ruleset');
  const relation=string(link_type_ref??rule.link_type_ref,'Link relation selector');
  if(relation==='*')throw Error('Open Link Ruleset requires a relation label');
  if(rule.link_type_ref!=='*'&&relation!==rule.link_type_ref)
    throw Error('Link relation selector conflicts with mounted Ruleset');
  if(!Array.isArray(existing_properties))
    throw Error('Link existing_properties must be an owner-local array');
  if(!extra_value_fields||typeof extra_value_fields!=='object'
    ||Array.isArray(extra_value_fields))
    throw Error('Link additional fields must be a JSON object');
  if(!properties||typeof properties!=='object'||Array.isArray(properties))
    throw Error('Link properties must be an object');
  for(const reserved of ['link_type_ref','parent_ref','child_ref','properties'])
    if(Object.hasOwn(extra_value_fields,reserved))
      throw Error('Link additional fields cannot override '+reserved);
  if(Object.hasOwn(extra_value_fields,'required_link_ref')
    &&extra_value_fields.required_link_ref!=null){
    const ref=extra_value_fields.required_link_ref;
    if(!ref||typeof ref!=='object'||Array.isArray(ref)
      ||typeof ref.entity_ref!=='string'||!ref.entity_ref
      ||typeof ref.required_link_id!=='string'||!ref.required_link_id)
      throw Error('required_link_ref must identify {entity_ref,required_link_id}');
  }
  const from=normalizedEndpoint(parent,'parent_ref');
  const to=normalizedEndpoint(child,'child_ref');
  const owner=ownerFor(rule,from,to,owner_entity_ref);
  const value={
    link_type_ref:relation,
    parent_ref:encodeCanonicalLinkEndpoint(from,owner),
    child_ref:encodeCanonicalLinkEndpoint(to,owner),
    ...clone(extra_value_fields),
    properties:clone(properties),
  };
  const previous=existing_properties.find(item=>
    item?.property_type_ref==='link'&&item.ruleset_ref===rule.id
    &&equalJson(item.value,value));
  if(previous){
    return {existing:true,owner_entity_ref:owner,
      property_ref:previous.id,property:null};
  }
  const ids=new Set(existing_properties.map(item=>item?.id).filter(Boolean));
  let id=property_id;
  if(id!=null){
    string(id,'Link Property id');
    if(ids.has(id))throw Error('Link Property id already exists in '+owner+': '+id);
  }else{
    const prefix=propertyIdPrefix(relation);
    let serial=1;
    do{
      id=prefix+String(serial++).padStart(4,'0');
    }while(ids.has(id));
  }
  return {existing:false,owner_entity_ref:owner,property_ref:id,
    property:{
      id,property_type_ref:'link',ruleset_ref:rule.id,
      status:'unlocked',value,
    },
  };
}
