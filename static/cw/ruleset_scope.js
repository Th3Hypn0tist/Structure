// Ruleset-scoped #LOGIC presentation policy.
// Scope is an explicit editor context, NOT a dimensionality restriction and
// NOT a change to the canonical CW model or package-local DR validation.
// All other canonical families and open Link type vocabularies pass unchanged.

export const GENERAL_CONTEXT='general';
export const CW_RULESET_CONTEXT='cw_ruleset';
export const isLogicEntityRef=ref=>
  typeof ref==='string'&&ref.startsWith('#LOGIC:');
export const isLogicStructureRef=ref=>
  typeof ref==='string'&&(ref==='ST_FAMILY::#LOGIC'
    ||ref.startsWith('ST_DIR::#LOGIC::'));
export const isRulesetContext=context=>context===CW_RULESET_CONTEXT;
export function allowsEntity(ref,context){
  return isRulesetContext(context)||!isLogicEntityRef(ref);
}
export function allowsStructureRef(ref,context){
  return isRulesetContext(context)
    ||(!isLogicEntityRef(ref)&&!isLogicStructureRef(ref));
}
export function rulesetContextAvailable(catalog){
  // A Ruleset is provided by the loaded, validated CW package. Never enable
  // this context for a generic non-CW document or synthesized registry.
  return Boolean(catalog&&catalog.format&&(
    Array.isArray(catalog.property_rulesets)
    ||Array.isArray(catalog.link_rulesets)));
}
export function displayDocument(canonical,context){
  if(!canonical||isRulesetContext(context))return canonical;
  return {...canonical,
    entities:(canonical.entities??[]).filter(entity=>
      allowsEntity(entity?.id,context)),
  };
}
export function displayLinks(links,context){
  if(isRulesetContext(context))return links??[];
  return (links??[]).filter(link=>
    allowsEntity(link.owner_entity_ref,context)
    &&allowsEntity(link.from?.entity_ref,context)
    &&allowsEntity(link.to?.entity_ref,context));
}
export function displayProjectionModel(model,context){
  if(!model||isRulesetContext(context))return model;
  const nodes=(model.nodes??[]).filter(node=>
    allowsStructureRef(node.structural_ref??node.canonical_ref,context)
    &&node.identity_family_ref!=='#LOGIC');
  const allowed=new Set(nodes.map(node=>
    node.structural_ref??node.canonical_ref).filter(Boolean));
  const projectionIds=new Set(nodes.map(node=>node.projection_id));
  const memberVisible=member=>allowed.has(member.member_ref)
    &&(member.parent_ref==null||allowed.has(member.parent_ref));
  const hierarchies=(model.hierarchies??[]).filter(h=>
    allowsEntity(h.owner_entity_ref,context))
    .map(h=>({...h,memberships:(h.memberships??[]).filter(memberVisible)}));
  const rootInfo=model.structure_tree;
  const permitted=(link)=>allowsEntity(link.owner_entity_ref,context)
    &&allowsEntity(link.from?.entity_ref,context)
    &&allowsEntity(link.to?.entity_ref,context);
  return {...model,nodes,
    links:(model.links??[]).filter(link=>
      projectionIds.has(link.source_projection_id)
      &&projectionIds.has(link.target_projection_id)),
    canonical_relation_records:(model.canonical_relation_records??[])
      .filter(record=>{
        const owner=record.property_owner_entity_ref??record.owner_entity_ref;
        const source=record.parent_endpoint?.entity_ref
          ??record.source_entity_ref??record.from?.entity_ref;
        const target=record.child_endpoint?.entity_ref
          ??record.target_entity_ref??record.to?.entity_ref;
        return allowsEntity(owner,context)&&allowsEntity(source,context)
          &&allowsEntity(target,context);
      }),
    hierarchies,available_hierarchies:hierarchies,
    structure_tree:rootInfo?{...rootInfo,
      identity_family_roots:Object.fromEntries(Object.entries(
        rootInfo.identity_family_roots??{}).filter(([family])=>family!=='#LOGIC')),
      entity_refs:(rootInfo.entity_refs??[]).filter(ref=>allowsEntity(ref,context)),
    }:rootInfo,
  };
}
export function assertLogicAuthoringScope(ref,context){
  if(isLogicEntityRef(ref)&&!isRulesetContext(context))
    throw Error('#LOGIC may be viewed or edited only in CW Ruleset context');
}
