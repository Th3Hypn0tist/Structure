// Structure-owned exact Link mutation plans for WebSVG and S3D.
// A canonical Link is one owner-scoped Property, not another CW node type.
// Plans are pure and do not write data. CWEditorStore is the only authority.
import {encodeCanonicalLinkEndpoint} from './link_owner.js';
import {commitCwOperation} from './operations.js';

const exact=(value,label)=>{
  if(typeof value!=='string'||!value.trim())throw Error(label+' is required');
  return value;
};
function copy(value){return structuredClone(value);}
export function canonicalLinkIdentity(owner_entity_ref,property_ref){
  return {owner_entity_ref:exact(owner_entity_ref,'Link owner Entity'),
    property_ref:exact(property_ref,'Link owner-local Property id')};
}
export function canonicalLinkProperty(entity,property_ref){
  if(!entity||typeof entity!=='object')
    throw Error('Link owner Entity must be resolved');
  canonicalLinkIdentity(entity.id,property_ref);
  const matches=(entity.properties??[]).filter(item=>item?.id===property_ref);
  if(matches.length!==1||matches[0].property_type_ref!=='link')
    throw Error('Exact owner-local Link Property does not resolve');
  return matches[0];
}
export function editableCanonicalLink(property,rule){
  if(property?.property_type_ref!=='link'||typeof property.id!=='string'
    ||!property.id||property.status==='locked')
    throw Error('Canonical Link is not editable');
  if(!rule||rule.property_type_ref!=='link'
    ||rule.id!==property.ruleset_ref)
    throw Error('Link Ruleset does not resolve to mounted immutable definition');
  if(rule.link_type_ref!=='*'
    &&rule.link_type_ref!==property.value?.link_type_ref)
    throw Error('Original Link relation conflicts with mounted Ruleset');
  if(typeof property.value?.link_type_ref!=='string'
    ||!property.value.link_type_ref)
    throw Error('Canonical Link relation is missing');
  return property;
}
export function prepareCanonicalLinkMetadataEdit({
  property,rule,properties,
}={}){
  editableCanonicalLink(property,rule);
  if(!properties||typeof properties!=='object'||Array.isArray(properties))
    throw Error('Link properties metadata must be a JSON object');
  const value={...copy(property.value),properties:copy(properties)};
  return {value,unchanged:JSON.stringify(value)===JSON.stringify(property.value)};
}
export function prepareCanonicalLinkEndpointEdit({
  property,rule,owner_entity_ref,slot,endpoint,
}={}){
  editableCanonicalLink(property,rule);
  exact(owner_entity_ref,'Link declaring Entity');
  if(!['parent_ref','child_ref'].includes(slot))
    throw Error('Canonical Link endpoint slot must be parent_ref or child_ref');
  if(!endpoint||!['main','prop'].includes(endpoint.type)
    ||typeof endpoint.entity_ref!=='string'||!endpoint.entity_ref)
    throw Error('Link replacement requires exact canonical Entity/Property endpoint');
  if(endpoint.type==='prop'&&(typeof endpoint.property_ref!=='string'
    ||!endpoint.property_ref))
    throw Error('Link Property endpoint requires owner-local Property id');
  if(rule.property_owner!=null){
    if(!rule.semantic_roles||typeof rule.semantic_roles!=='object')
      throw Error('Link ownership roles missing in mounted Ruleset');
    const roles=['parent_ref','child_ref'].filter(key=>
      rule.semantic_roles[key]===rule.property_owner);
    if(roles.length!==1)
      throw Error('Mounted Link owner role is ambiguous');
    if(roles[0]===slot&&endpoint.entity_ref!==owner_entity_ref)
      throw Error('Rewire would change canonical Link owner');
  }
  const value={...copy(property.value),
    [slot]:encodeCanonicalLinkEndpoint(endpoint,owner_entity_ref)};
  return {value,unchanged:JSON.stringify(value)===JSON.stringify(property.value)};
}
export function canonicalLinkSetValueMutation({
  owner_entity_ref,property_ref,value,
}={}){
  canonicalLinkIdentity(owner_entity_ref,property_ref);
  if(!value||typeof value!=='object'||Array.isArray(value))
    throw Error('Canonical Link replacement value must be an object');
  return {entity_ref:owner_entity_ref,property_id:property_ref,
    op:'set',path:['value'],value:copy(value)};
}
export function canonicalLinkDeleteRequest({
  source_id,expected_revision,owner_entity_ref,property_ref,
}={}){
  canonicalLinkIdentity(owner_entity_ref,property_ref);
  exact(source_id,'Mounted CW source');
  exact(expected_revision,'Accepted CW source revision');
  return {source_id,expected_revision,owner_entity_ref,
    property_id:property_ref};
}

/** Shared server-authoritative mutation transport. Caller must supply the
 * current accepted revision; no synthetic model writer or local CW state.
 */
export async function commitCanonicalLinkValue({
  source_id,expected_revision,owner_entity_ref,property_ref,value,
}={}){
  return commitCwOperation('mutate',{
    source_id,expected_revision,
    mutations:[canonicalLinkSetValueMutation({
      owner_entity_ref,property_ref,value,
    })],
  });
}
export async function commitCanonicalLinkDelete(request={}){
  return commitCwOperation('delete_property',
    canonicalLinkDeleteRequest(request));
}
