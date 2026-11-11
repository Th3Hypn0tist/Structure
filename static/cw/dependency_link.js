// Structure-owned Dependency Link intent. No renderer, canvas or gesture semantics.
// The pinned RULESET_LINK_DEPENDENCY defines parent_ref=dependency_target,
// child_ref=dependent, and Link Property owner=dependent.
// A package-local Ruleset selects the actual authorable Link type; the server
// validates the candidate under the mounted immutable package closure.
const clone = value => structuredClone(value);

function entityRef(value, label) {
  if (typeof value !== 'string' || !value.trim())
    throw Error(label+' must be a non-empty canonical Entity ref');
  return value;
}

export function dependencyLinkPropertyId(providerEntityRef) {
  const raw=entityRef(providerEntityRef,'Dependency provider')
    .replace(/^#/,'').split(':').pop()||'';
  const token=raw.toUpperCase().replace(/[^A-Z0-9]+/g,'_')
    .replace(/^_+|_+$/g,'');
  if(!token)throw Error('Dependency provider cannot form a Property id');
  return 'LINK_'+token+'_DEPENDENCY';
}

export function prepareDependencyLink({
  provider_entity_ref,dependent_entity_ref,rule,
  existing_properties=[],property_id=null,extra_value_fields={},
}={}) {
  const provider=entityRef(provider_entity_ref,'Dependency provider');
  const dependent=entityRef(dependent_entity_ref,'Dependency dependent');
  if(provider===dependent)throw Error('Dependency provider cannot equal dependent');
  if(rule?.property_type_ref!=='link'||rule?.link_type_ref!=='dependency'
    ||typeof rule.id!=='string'||!rule.id)
    throw Error('Dependency requires an explicit package-derived Link Ruleset');
  if(!Array.isArray(existing_properties))
    throw Error('Dependency existing_properties must be an owner-local array');
  if(!extra_value_fields||Array.isArray(extra_value_fields)
    ||typeof extra_value_fields!=='object')
    throw Error('Dependency additional value fields must be an object');
  for(const key of ['link_type_ref','parent_ref','child_ref','properties']){
    if(Object.hasOwn(extra_value_fields,key))
      throw Error('Dependency additional fields cannot override '+key);
  }
  const value={
    link_type_ref:'dependency',
    parent_ref:provider,
    child_ref:dependent,
    ...clone(extra_value_fields),
    properties:{},
  };
  const prior=existing_properties.find(p=>
    p?.property_type_ref==='link'
    &&p?.ruleset_ref===rule.id
    &&JSON.stringify(p.value)===JSON.stringify(value));
  if(prior){
    return {existing:true,owner_entity_ref:dependent,property_ref:prior.id,
      property:null};
  }

  const used=new Set(existing_properties.map(p=>p?.id).filter(Boolean));
  let id=property_id??dependencyLinkPropertyId(provider);
  if(typeof id!=='string'||!id.trim())
    throw Error('Dependency Link Property id must be non-empty');
  if(used.has(id)){
    if(property_id!==null)
      throw Error('Dependency Link Property id already exists in '+dependent+': '+id);
    const base=id;
    let index=2;
    do{id=base+'_'+String(index++).padStart(4,'0');}while(used.has(id));
  }
  return {
    existing:false,owner_entity_ref:dependent,property_ref:id,
    property:{id,property_type_ref:'link',ruleset_ref:rule.id,
      status:'unlocked',value},
  };
}
