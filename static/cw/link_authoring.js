// Canonical Link authoring: dependency is the only currently supported
// main→main route. Its Ruleset must exist in the mounted package catalog.
// Other route types require their own explicit endpoint/bind-point contracts.

const clone = value => structuredClone(value);
function entity(model, ref) {
  const found=model?.entities?.find(e=>e.id===ref);
  if(!found)throw new Error(`Entity does not resolve: ${ref}`);
  return found;
}
function availableDependency(catalog) {
  if(catalog?.forbidden_link_types?.includes('dependency')) {
    throw new Error('Dependency Link forbidden by this package');
  }
  const matching=(catalog?.link_rulesets??[]).filter(r=>
    r?.property_type_ref==='link' && r?.link_type_ref==='dependency'
    && Array.isArray(r?.required_fields) && !r.required_fields.length);
  if(matching.length!==1)throw new Error(
    'Dependency Link requires exactly one unambiguous no-extra-fields Ruleset');
  return matching[0];
}
function refsOf(value, entityRef, propertyRef) {
  if(value==null)return false;
  if(Array.isArray(value))return value.some(v=>refsOf(v,entityRef,propertyRef));
  if(typeof value==='object'){
    if(value.entity_ref===entityRef && value.property_ref===propertyRef)return true;
    return Object.values(value).some(v=>refsOf(v,entityRef,propertyRef));
  }
  return false;
}
export function createDependencyLink(model,catalog,{
  source_entity_ref,target_entity_ref,declaring_entity_ref,
}={}) {
  if(!model||!Array.isArray(model.entities))throw new Error('Canonical Model required');
  const rule=availableDependency(catalog);
  const next=clone(model);
  const from=entity(next,source_entity_ref);
  entity(next,target_entity_ref);
  const owner=entity(next,declaring_entity_ref);
  if(owner.status==='locked')throw new Error('Cannot mutate a locked declaring Entity');
  if(!Array.isArray(owner.properties))throw new Error('Declaring Entity needs properties[]');
  const authoredValue={link_type_ref:'dependency',parent_ref:from.id,
    child_ref:target_entity_ref,properties:{}};
  // Same endpoints are not automatically the same canonical Link: an
  // explicit required_link_ref, role, bind point, or metadata is meaningful.
  // Suppress only an exactly identical authored Property value.
  const prior=owner.properties.find(p=>p.property_type_ref==='link'
    &&p.ruleset_ref===rule.id
    &&JSON.stringify(p.value)===JSON.stringify(authoredValue));
  if(prior)return {model:next,owner_entity_ref:owner.id,property_ref:prior.id,
    existing:true};
  const ids=new Set(owner.properties.map(p=>p.id));
  let i=1;
  let id;
  do{id=`LINK_DEPENDENCY_${String(i++).padStart(4,'0')}`;}while(ids.has(id));
  owner.properties.push({
    id,property_type_ref:'link',ruleset_ref:rule.id,status:'unlocked',
    value:authoredValue,
  });
  return {model:next,owner_entity_ref:owner.id,property_ref:id,existing:false};
}

export function deleteCanonicalLink(model,{owner_entity_ref,property_ref}={}){
  if(!model||!Array.isArray(model.entities))throw new Error('Canonical Model required');
  const next=clone(model);
  const owner=entity(next,owner_entity_ref);
  const property=owner.properties?.find(p=>p.id===property_ref);
  if(property?.property_type_ref!=='link')throw new Error('Canonical Link Property not found');
  if(owner.status==='locked'||property.status==='locked'){
    throw new Error('Locked Link or declaring Entity cannot be deleted');
  }
  // Treat explicit cross-Entity references as blockers. Bare Property refs
  // in another owner are NOT references to this owner-local id.
  for(const entityRecord of next.entities){
    for(const p of entityRecord.properties??[]){
      if(p===property)continue;
      if(refsOf(p.value,owner_entity_ref,property_ref)){
        throw new Error(`Link is referenced by ${entityRecord.id}/${p.id}`);
      }
      if(entityRecord.id===owner_entity_ref
         &&JSON.stringify(p.value).includes(JSON.stringify(property_ref))){
        throw new Error(`Link has owner-local references in ${p.id}`);
      }
    }
  }
  const {entities:_,...outside}=next;
  if(refsOf(outside,owner_entity_ref,property_ref)){
    throw new Error('Link is referenced outside the Entity model');
  }
  owner.properties=owner.properties.filter(p=>p.id!==property_ref);
  return {model:next,owner_entity_ref,property_ref};
}


// One canonical candidate, one validation/commit by the host. The selected
// consumers depend on an explicitly selected provider: provider → consumer.
// No partial writes and no visual-only Link records.
export function batchDependencyOnProvider(model,catalog,{
  provider_entity_ref,consumer_entity_refs,
}={}) {
  if(!Array.isArray(consumer_entity_refs)||!consumer_entity_refs.length
    ||new Set(consumer_entity_refs).size!==consumer_entity_refs.length){
    throw new Error('Batch dependency requires distinct selected consumers');
  }
  if(consumer_entity_refs.includes(provider_entity_ref)){
    throw new Error('Dependency provider cannot be its own selected consumer');
  }
  availableDependency(catalog);
  // Verify all target IDs before drafting any relations.
  entity(model,provider_entity_ref);
  for(const ref of consumer_entity_refs)entity(model,ref);
  let next=clone(model);
  const created=[],existing=[];
  for(const dependent of consumer_entity_refs){
    const candidate=createDependencyLink(next,catalog,{
      source_entity_ref:provider_entity_ref,
      target_entity_ref:dependent,
      declaring_entity_ref:provider_entity_ref,
    });
    next=candidate.model;
    (candidate.existing?existing:created).push({
      owner_entity_ref:candidate.owner_entity_ref,
      property_ref:candidate.property_ref,provider_entity_ref,
      consumer_entity_ref:dependent,
    });
  }
  return {model:next,created,existing};
}


// Candidate authoring is deliberately constrained by the package's mounted
// Ruleset and explicitly resolved main/prop endpoint identity. No free-form
// Event/Function/Effect synthesis occurs. The server validates each whole
// canonical model before committing it.
import { availableCanonicalLinkCandidates } from './link_candidates.js';
import { inspectCanonicalLinks } from './link_projection.js';

function encodedEndpoint(endpoint, declaringEntityRef) {
  if (endpoint.type === 'main') return endpoint.entity_ref;
  if (endpoint.entity_ref === declaringEntityRef) return endpoint.property_ref;
  return { entity_ref: endpoint.entity_ref, property_ref: endpoint.property_ref };
}

const equalCanonicalValue=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function createCanonicalLink(model,catalog,candidate) {
  if(!model||!Array.isArray(model.entities))
    throw new Error('Canonical Model required');
  if(!candidate||typeof candidate!=='object')
    throw new Error('A selected canonical Link candidate is required');
  const available=availableCanonicalLinkCandidates(
    model,catalog,candidate.source,candidate.target);
  const selection=available.find(rule=>rule.id===candidate.id
    &&rule.link_type_ref===candidate.link_type_ref);
  if(!selection)throw new Error('Selected Link Ruleset is not compatible with endpoints');
  const from=selection.source,to=selection.target;
  // event_condition is declared by its Event owner, even when the Data
  // source belongs to a different Entity. Property ids remain owner-local.
  const declaringRef=selection.link_type_ref==='event_condition'
    ?to.entity_ref:from.entity_ref;
  const owner=entity(model,declaringRef);
  if(owner.status==='locked')throw new Error('Locked declaring Entity cannot be mutated');
  if(!Array.isArray(owner.properties))
    throw new Error('Declaring Entity requires properties[]');

  if(selection.link_type_ref==='dependency'){
    return createDependencyLink(model,catalog,{
      source_entity_ref:from.entity_ref,target_entity_ref:to.entity_ref,
      declaring_entity_ref:from.entity_ref,
    });
  }
  const parent_ref=encodedEndpoint(from,owner.id);
  const child_ref=encodedEndpoint(to,owner.id);
  const properties={};
  if(selection.link_type_ref==='state_bind'){
    const point=String(candidate.bind_point_ref??'').trim();
    // The target bind point is a user-supplied canonical contract reference,
    // not guessed from geometry, node labels or neighboring Links.
    if(!point || !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(point))
      throw Error('state_bind requires explicit bind_point_ref');
    properties.bind_point_ref=point;
  }else if(candidate.bind_point_ref!==undefined){
    throw Error('bind_point_ref is only supported by state_bind');
  }
  const extra={};
  if(selection.link_type_ref==='event_condition'){
    const modes=selection.condition_modes;
    const mode=candidate.condition_mode;
    if(!Array.isArray(modes)||!modes.includes(mode))
      throw Error('condition_mode must be registered by the package Ruleset');
    const contract=selection.mode_fields?.[mode];
    if(!contract||!Array.isArray(contract.required)
      ||!Array.isArray(contract.forbidden))
      throw Error('condition_mode lacks a complete package field contract');
    const fields={condition_mode:mode};
    if(mode==='value_equals'){
      const type=candidate.expected_value_type;
      if(!selection.expected_value_types?.includes(type))
        throw Error('expected_value type is not registered by package Ruleset');
      const raw=candidate.expected_value;
      if(type==='boolean'){
        if(raw!==true&&raw!==false)throw Error('boolean expected_value required');
        fields.expected_value=raw;
      }else if(type==='integer'){
        if(!Number.isSafeInteger(raw))throw Error('integer expected_value required');
        fields.expected_value=raw;
      }else if(type==='string'){
        if(typeof raw!=='string')throw Error('string expected_value required');
        fields.expected_value=raw;
      }else throw Error('unsupported expected_value type');
    }else if(candidate.expected_value!==undefined
      ||candidate.expected_value_type!==undefined){
      throw Error('expected_value is forbidden for this condition_mode');
    }
    for(const field of contract.required){
      if(!(field in fields))throw Error('Missing condition_mode field: '+field);
    }
    for(const field of contract.forbidden){
      if(field in fields)throw Error('Forbidden condition_mode field: '+field);
    }
    Object.assign(extra,fields);
  }else if(candidate.condition_mode!==undefined
    ||candidate.expected_value!==undefined||candidate.expected_value_type!==undefined){
    throw Error('Condition fields are only valid for event_condition');
  }
  if(selection.link_type_ref==='function_call'){
    const local=new Map(owner.properties.filter(p=>p.property_type_ref==='data')
      .map(p=>[p.id,p]));
    for(const key of ['input_refs','output_refs']){
      const refs=candidate[key];
      if(!Array.isArray(refs)
        ||refs.some(ref=>typeof ref!=='string'||!local.has(ref))
        ||new Set(refs).size!==refs.length)
        throw Error(key+' must be an explicit list of distinct owner-local Data Property ids');
      extra[key]=[...refs];
    }
  }else if(candidate.input_refs!==undefined||candidate.output_refs!==undefined){
    throw Error('Function call fields are only valid for function_call');
  }
  const value={link_type_ref:selection.link_type_ref,
    parent_ref,child_ref,...extra,properties};
  const previous=owner.properties.find(property=>
    property.property_type_ref==='link'
    &&property.ruleset_ref===selection.id
    &&equalCanonicalValue(property.value,value));
  if(previous)return {model:clone(model),owner_entity_ref:owner.id,
    property_ref:previous.id,existing:true};
  const next=clone(model);
  const declaring=entity(next,owner.id);
  const ids=new Set(declaring.properties.map(property=>property.id));
  const stem='LINK_'+selection.link_type_ref.toUpperCase();
  let number=1,id;
  do{id=stem+'_'+String(number++).padStart(4,'0');}while(ids.has(id));
  declaring.properties.push({
    id,property_type_ref:'link',ruleset_ref:selection.id,status:'unlocked',
    value,
  });
  return {model:next,owner_entity_ref:owner.id,property_ref:id,existing:false};
}


// Rewire one endpoint of an EXISTING canonical Link Property. Its owner,
// property id, Ruleset and all declared link metadata are immutable here.
// Refuse a rewire that would require moving the Link to another owner.
export function rewireCanonicalLink(model,catalog,{
  owner_entity_ref,property_ref,endpoint,replacement,
}={}){
  if(!['source','target'].includes(endpoint))
    throw Error('Link rewire endpoint must be source or target');
  const declaring=entity(model,owner_entity_ref);
  const original=declaring.properties?.find(property=>
    property.id===property_ref&&property.property_type_ref==='link');
  if(!original)throw Error('Canonical Link identity does not resolve');
  if(declaring.status==='locked'||original.status==='locked')
    throw Error('Locked canonical Link cannot be rewired');
  const exact=inspectCanonicalLinks(model).find(link=>
    link.owner_entity_ref===owner_entity_ref&&link.property_ref===property_ref);
  if(!exact||exact.status!=='resolved')
    throw Error('Link rewire requires two resolved existing endpoints');
  const source=endpoint==='source'?replacement:exact.from;
  const target=endpoint==='target'?replacement:exact.to;
  if(!source||!target||!['main','prop'].includes(source.type)
    ||!['main','prop'].includes(target.type))
    throw Error('Link rewire requires exact canonical Entity/Property endpoint');
  const candidates=availableCanonicalLinkCandidates(model,catalog,source,target);
  const compatible=candidates.find(candidate=>
    candidate.id===original.ruleset_ref
    &&candidate.link_type_ref===original.value?.link_type_ref);
  if(!compatible)throw Error('The pinned Link Ruleset forbids these endpoints');
  const requiredOwner=compatible.link_type_ref==='event_condition'
    ?target.entity_ref:source.entity_ref;
  if(requiredOwner!==owner_entity_ref)
    throw Error('Rewire would change canonical Link ownership; identity preserved, no mutation');
  const from=encodedEndpoint(source,owner_entity_ref);
  const to=encodedEndpoint(target,owner_entity_ref);
  const next=clone(model);
  const owner=entity(next,owner_entity_ref);
  const property=owner.properties.find(item=>item.id===property_ref);
  const value={...property.value,parent_ref:from,child_ref:to};
  if(equalCanonicalValue(value,property.value))
    return {model:next,owner_entity_ref,property_ref,unchanged:true};
  if(owner.properties.some(item=>item!==property
    &&item.property_type_ref==='link'&&item.ruleset_ref===property.ruleset_ref
    &&equalCanonicalValue(item.value,value)))
    throw Error('Rewire would duplicate another exact canonical Link');
  property.value=value;
  return {model:next,owner_entity_ref,property_ref,unchanged:false};
}
