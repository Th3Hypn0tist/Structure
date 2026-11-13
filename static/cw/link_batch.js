// Structure canonical Link batch candidate builder: one implementation for
// WebSVG and S3D. This module does not modify CW or write to the server.
// It constructs owner-local Property drafts from exact, mounted CW rules.
import {prepareCanonicalLink,resolveCanonicalLinkDraftOwner}
  from './link_draft.js';
import {availableCanonicalLinkBatchRules} from './link_candidates.js';

function names(items,description){
  if(!Array.isArray(items)||!items.length
    ||items.some(item=>typeof item!=='string'||!item.trim())
    ||new Set(items).size!==items.length)
    throw Error(description+' must be distinct, nonempty canonical refs');
  return items;
}
function indexEntities(entities){
  if(!Array.isArray(entities))throw Error('Canonical Entity inventory required');
  const index=new Map();
  for(const row of entities){
    const id=row?.ref??row?.id;
    if(typeof id!=='string'||!id||index.has(id))
      throw Error('Canonical Entity identity missing or duplicated');
    index.set(id,row);
  }
  return index;
}
function validateEndpointConstraints(rule,slot,ref,entities){
  const declaration=rule.endpoint_constraints?.[slot];
  if(declaration==null)return;
  if(!Array.isArray(declaration)||!declaration.length)
    throw Error('Missing Link endpoint contract '+slot);
  const item=entities.get(ref);
  const type=item?.entity_type_ref;
  // Only explicitly listed Entity NodeTypes are authorable by this
  // Entity-to-Entity batch UI. Unknown constraint forms fail closed.
  if(!declaration.some(entry=>typeof entry==='string'
    &&entry.startsWith('entity_nodetype:')
    &&entry.slice('entity_nodetype:'.length)===type))
    throw Error('Mounted Link Ruleset rejects '+slot+' Entity NodeType');
}
function propertyRecords(records){
  if(!Array.isArray(records))throw Error('Canonical Property records required');
  const index=new Map();
  for(const row of records){
    const owner=row?.owner_entity_ref;
    const id=row?.property_id??row?.id;
    if(typeof owner!=='string'||!owner||typeof id!=='string'||!id)
      throw Error('Property record missing owner-local identity');
    if(!index.has(owner))index.set(owner,[]);
    index.get(owner).push({
      id,property_type_ref:row.property_type_ref,
      ruleset_ref:row.ruleset_ref,value:row.value,
    });
  }
  return index;
}
function declaredRequirement(records,childRef,relation){
  const matching=records.filter(item=>
    item.owner_entity_ref===childRef
    &&item.property_type_ref==='required_link'
    &&item.value?.link_type_ref===relation
    &&item.value?.self_endpoint==='child_ref');
  if(matching.length>1)
    throw Error('Ambiguous Required Link declarations for '+childRef);
  return matching.length
    ?{entity_ref:childRef,required_link_id:matching[0].property_id??matching[0].id}
    :null;
}
export function prepareCanonicalLinkBatch({
  catalog,entities,records,rule_id,relation_label=null,
  parent_entity_ref,child_entity_refs,generic_owner_slot=null,
}={}){
  const entityIndex=indexEntities(entities);
  const targets=names(child_entity_refs,'Child Entity references');
  if(typeof parent_entity_ref!=='string'||!parent_entity_ref
    ||!entityIndex.has(parent_entity_ref))
    throw Error('Exact batch parent Entity does not resolve');
  const rules=availableCanonicalLinkBatchRules(catalog)
    .filter(rule=>rule.id===rule_id);
  if(rules.length!==1)throw Error('Selected batch Link Ruleset is unavailable');
  const rule=rules[0];
  const relation=String(relation_label??rule.link_type_ref).trim();
  if(!relation||relation==='*'
    ||(rule.link_type_ref!=='*'&&relation!==rule.link_type_ref)
    ||catalog?.forbidden_link_types?.includes(relation))
    throw Error('Batch relation conflicts with mounted Link Ruleset');
  if(rule.link_type_ref==='*'&&!['parent','child'].includes(generic_owner_slot))
    throw Error('Generic Link requires an explicit declaring endpoint');
  const byOwner=propertyRecords(records);
  const operations=[],created=[],existing=[];
  for(const childRef of targets){
    if(!entityIndex.has(childRef))
      throw Error('Exact batch child Entity does not resolve: '+childRef);
    validateEndpointConstraints(rule,'parent_ref',parent_entity_ref,entityIndex);
    validateEndpointConstraints(rule,'child_ref',childRef,entityIndex);
    const parent={type:'main',entity_ref:parent_entity_ref};
    const child={type:'main',entity_ref:childRef};
    const owner=rule.link_type_ref==='*'
      ?(generic_owner_slot==='parent'?parent_entity_ref:childRef)
      :resolveCanonicalLinkDraftOwner(rule,parent,child);
    if(!entityIndex.has(owner))
      throw Error('Canonical Link owner Entity does not resolve: '+owner);
    const required=rule.link_type_ref==='dependency'
      ?declaredRequirement(records,childRef,relation):null;
    const current=byOwner.get(owner)??[];
    const draft=prepareCanonicalLink({
      rule,link_type_ref:relation,parent,child,owner_entity_ref:owner,
      existing_properties:current,
      extra_value_fields:required?{required_link_ref:required}:{},
    });
    const entry={owner_entity_ref:draft.owner_entity_ref,
      property_ref:draft.property_ref,
      source_entity_ref:parent_entity_ref,target_entity_ref:childRef};
    if(draft.existing){existing.push(entry);continue;}
    current.push(draft.property);
    byOwner.set(owner,current);
    created.push(entry);
    operations.push({owner_entity_ref:draft.owner_entity_ref,
      property:draft.property});
  }
  return {operations,created,existing};
}
