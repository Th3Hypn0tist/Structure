// Structure-specific CW Link authoring candidate filter.
// This is NOT another semantic registry: the only selectable Link types come
// from mounted Format/DR Rulesets. The adapter narrows the UI to signatures
// with explicit, unambiguous endpoint representations. The canonical package
// validator remains the final authority for all conditions and cardinalities.
const PROPERTY_SIGNATURES = Object.freeze({
  event_input:['data','event'],
  event_output:['event','data'],
  event_handler:['event','function'],
  event_cause:['function','event'],
  event_effect:['event','effect'],
  event_condition:['data','event'],
  function_call:['function','function'],
});
const CROSS_ENTITY_PROPERTY_TYPES = new Set(['event_cause']);
const FLOW_STATE_TYPES = new Set(['button','constant','toggle','slider']);
const FLOW_NONFLOW_TYPES = new Set(['general']);
const REQUIRED_SIGNATURES = Object.freeze({
  event_condition:['condition_mode'],
  function_call:['input_refs','output_refs'],
});
const unsupportedRequired = rule => {
  if(!Array.isArray(rule?.required_fields))return true;
  const allowed=REQUIRED_SIGNATURES[rule.link_type_ref]??[];
  if(rule.required_fields.length!==allowed.length
    ||rule.required_fields.some(field=>!allowed.includes(field)))return true;
  if(rule.link_type_ref==='event_condition'){
    if(!Array.isArray(rule.supported_condition_modes)
      ||!rule.supported_condition_modes.length
      ||!rule.mode_fields ||typeof rule.mode_fields!=='object'
      ||!Array.isArray(rule.expected_value_types))return true;
    for(const mode of rule.supported_condition_modes){
      const contract=rule.mode_fields[mode];
      if(!['ready','value_equals'].includes(mode)
        ||!Array.isArray(contract?.required)
        ||!Array.isArray(contract?.forbidden))return true;
    }
    if(rule.supported_condition_modes.includes('value_equals')
      &&!rule.expected_value_types.length)return true;
  }
  return false;
};

export function normalizeCanonicalEndpoint(model,endpoint) {
  if (!endpoint || typeof endpoint !== 'object'
    || !['main','prop'].includes(endpoint.type)
    || typeof endpoint.entity_ref !== 'string' || !endpoint.entity_ref) {
    throw new Error('Endpoint requires explicit canonical main/prop identity');
  }
  const owner=model?.entities?.find(e=>e?.id===endpoint.entity_ref);
  if(!owner)throw new Error('Canonical endpoint Entity does not resolve');
  if(endpoint.type==='main') {
    if(endpoint.property_ref!=null)throw new Error('Entity endpoint cannot have a Property ref');
    return {type:'main',entity_ref:owner.id,entity_type_ref:owner.entity_type_ref,
      flow_type_ref:owner.metadata?.structure?.node_flow_type_ref??null};
  }
  if(typeof endpoint.property_ref!=='string'||!endpoint.property_ref)
    throw new Error('Property endpoint requires owner-local Property.id');
  const matches=(owner.properties??[]).filter(p=>p?.id===endpoint.property_ref);
  if(matches.length!==1)throw new Error('Canonical Property endpoint does not resolve uniquely');
  return {type:'prop',entity_ref:owner.id,property_ref:endpoint.property_ref,
    property_type_ref:matches[0].property_type_ref};
}

function endpointsSupportLink(rule,a,b) {
  const type=rule.link_type_ref;
  // The open generic RULESET_LINK supports canonical Entity and Property
  // endpoints independently of any specialized relation signatures.
  if(type==='*')return true;
  if(type==='dependency')return a.type==='main'&&b.type==='main';
  if(type==='flow')return a.type==='main'&&b.type==='main'
    &&typeof a.flow_type_ref==='string'&&typeof b.flow_type_ref==='string'
    &&!FLOW_STATE_TYPES.has(a.flow_type_ref)&&!FLOW_STATE_TYPES.has(b.flow_type_ref)
    &&!FLOW_NONFLOW_TYPES.has(a.flow_type_ref)&&!FLOW_NONFLOW_TYPES.has(b.flow_type_ref);
  // StateBind is not a Flow Entity-to-Entity edge. A declared state-source
  // Entity binds the exact owner-scoped Schema Property whose VALUE slot
  // becomes the runtime target. The mounted Ruleset remains final authority.
  if(type==='state_bind')return a.type==='main'&&b.type==='prop'
    &&FLOW_STATE_TYPES.has(a.flow_type_ref)
    &&b.property_type_ref!=='link';
  const sig=PROPERTY_SIGNATURES[type];
  if(!sig)return false; // required typed semantics not yet covered by authoring UI
  if(a.type!=='prop'||b.type!=='prop'
    ||a.property_type_ref!==sig[0]||b.property_type_ref!==sig[1])return false;
  if(type==='event_condition')return true; // Data may be cross-owner; declarer is the Event owner.
  return a.entity_ref===b.entity_ref || CROSS_ENTITY_PROPERTY_TYPES.has(type);
}

export function availableCanonicalLinkCandidates(model,catalog,source,target) {
  const targetKind=target?.target_kind??null;
  if(targetKind!==null&&!['schema_property','state_value'].includes(targetKind))
    throw Error('Unsupported explicit Link target kind');
  if(targetKind!==null&&target?.type!=='prop')
    throw Error('Schema row/VALUE targeting requires an exact Property endpoint');
  const a=normalizeCanonicalEndpoint(model,source);
  const b=normalizeCanonicalEndpoint(model,target);
  const available=(catalog?.link_rulesets??[]).filter(rule=>
    rule?.property_type_ref==='link'
    &&typeof rule.id==='string'&&rule.id
    &&typeof rule.link_type_ref==='string'
    &&!catalog?.forbidden_link_types?.includes(rule.link_type_ref)
    &&!unsupportedRequired(rule)
    &&endpointsSupportLink(rule,a,b)
    // Schema Property and its noncanonical VALUE are separate explicit
    // gesture targets. Never infer StateBind from geometry or owner Entity.
    &&(targetKind!=='state_value'||rule.link_type_ref==='state_bind')
    &&(targetKind!=='schema_property'||rule.link_type_ref!=='state_bind'));
  // Ambiguous duplicate Rulesets for one Link type cannot be author-selected
  // without another piece of explicit decision evidence. Fail closed.
  const frequencies=new Map();
  for(const r of available)
    frequencies.set(r.link_type_ref,(frequencies.get(r.link_type_ref)||0)+1);
  return available.filter(rule=>frequencies.get(rule.link_type_ref)===1)
    .map(rule=>({
      id:rule.id,link_type_ref:rule.link_type_ref,
      parent_role:rule.parent_role??null,child_role:rule.child_role??null,
      property_owner:rule.property_owner??null,
      semantic_roles:rule.semantic_roles?structuredClone(rule.semantic_roles):null,
      ...(rule.link_type_ref==='event_condition'?{
        condition_modes:Array.isArray(rule.supported_condition_modes)
          ?[...rule.supported_condition_modes]:[],
        mode_fields:structuredClone(rule.mode_fields??{}),
        expected_value_types:Array.isArray(rule.expected_value_types)
          ?[...rule.expected_value_types]:[],
      }:{}),
      source:{type:a.type,entity_ref:a.entity_ref,
        ...(a.type==='prop'?{property_ref:a.property_ref}:{})},
      target:{type:b.type,entity_ref:b.entity_ref,
        ...(b.type==='prop'?{property_ref:b.property_ref}:{})},
        ...(target?.target_kind?{target_kind:target.target_kind}:{})},
    }));
}

const LINK_BASE_FIELDS=new Set(['link_type_ref','parent_ref','child_ref','properties']);
/** Mounted Link Rulesets authorable using only exact Entity-to-Entity
 * endpoints. This is a UI capability filter, not a relation type registry.
 */
export function availableCanonicalLinkBatchRules(catalog){
  const rules=(catalog?.link_rulesets??[]).filter(rule=>{
    // StateBind is Property-targeted; never offer it in a batch UI that
    // produces only Entity-to-Entity endpoints.
    if(rule?.link_type_ref==='state_bind')return false;
    if(rule?.property_type_ref!=='link'||typeof rule.id!=='string'
      ||!rule.id||typeof rule.link_type_ref!=='string'||!rule.link_type_ref
      ||catalog?.forbidden_link_types?.includes(rule.link_type_ref))return false;
    const extra=(rule.value_schema?.required??[])
      .filter(field=>!LINK_BASE_FIELDS.has(field));
    if(extra.length)return false;
    if(!Array.isArray(rule.required_fields)||rule.required_fields.length)
      return false;
    const constraints=rule.endpoint_constraints??{};
    for(const slot of ['parent_ref','child_ref']){
      const list=constraints[slot];
      if(list===undefined)continue;
      if(!Array.isArray(list)||!list.length)return false;
      if(list.some(item=>typeof item!=='string'
        ||!item.startsWith('entity_nodetype:')))return false;
    }
    return true;
  });
  return rules.filter(rule=>rules.filter(other=>other.id===rule.id).length===1);
}
