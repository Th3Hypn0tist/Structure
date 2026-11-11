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
export const mentionsLogic=value=>{
  if(typeof value==='string')return isLogicEntityRef(value);
  if(!value||typeof value!=='object')return false;
  if(Array.isArray(value))return value.some(mentionsLogic);
  return Object.values(value).some(mentionsLogic);
};
export function displayDocument(canonical,context){
  if(!canonical||isRulesetContext(context))return canonical;
  return {...canonical,
    entities:(canonical.entities??[])
      .filter(entity=>allowsEntity(entity?.id,context))
      .map(entity=>({...entity,
        properties:(entity.properties??[]).flatMap(property=>{
          if(property.property_type_ref==='members'){
            return [{...property,value:{...property.value,
              member_refs:(property.value?.member_refs??[]).filter(ref=>
                !mentionsLogic(ref))}}];
          }
          // An otherwise visible owner may carry a Link or Property that
          // explicitly references LOGIC. Do not leak that hidden structure
          // into ordinary inspector output or authoring surfaces.
          return mentionsLogic(property.value)?[]:[property];
        }),
      })),
  };
}
export function displayLinks(links,context){
  if(isRulesetContext(context))return links??[];
  return (links??[]).filter(link=>
    allowsEntity(link.owner_entity_ref,context)
    &&allowsEntity(link.from?.entity_ref??link.from?.input?.entity_ref
      ??link.from?.input,context)
    &&allowsEntity(link.to?.entity_ref??link.to?.input?.entity_ref
      ??link.to?.input,context));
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
    summary:{
      ...(model.summary??{}),
      entities:nodes.filter(node=>node.semantic_node===true).length,
      semantic_nodes:nodes.filter(node=>node.semantic_node===true).length,
      functions:nodes.reduce((sum,node)=>sum+
        (node.function_surfaces?.length??0),0),
      events:nodes.reduce((sum,node)=>sum+
        (node.event_surfaces?.length??0),0),
      hierarchies:hierarchies.length,
    },
    structure_tree:rootInfo?{...rootInfo,
      identity_family_roots:Object.fromEntries(Object.entries(
        rootInfo.identity_family_roots??{}).filter(([family])=>family!=='#LOGIC')),
      entity_refs:(rootInfo.entity_refs??[]).filter(ref=>allowsEntity(ref,context)),
    }:rootInfo,
  };
}
export function displayAuthoringCatalog(catalog,context){
  if(!catalog||isRulesetContext(context))return catalog;
  return {...catalog,
    entities:(catalog.entities??[]).filter(entry=>
      allowsEntity(entry.ref,context)),
    properties:(catalog.properties??[]).filter(entry=>
      allowsEntity(entry.owner_entity_ref,context)),
  };
}
export function assertLogicAuthoringScope(ref,context){
  if(isLogicEntityRef(ref)&&!isRulesetContext(context))
    throw Error('#LOGIC may be viewed or edited only in CW Ruleset context');
}


// Editing a hidden LOGIC reference is prohibited even if a generic command,
// bulk mutation, Undo or Redo supplies a complete canonical model.
function logicScopeSnapshot(document){
  const result=[];
  for(const entity of document?.entities??[]){
    if(isLogicEntityRef(entity.id)){
      result.push(['entity',entity.id,entity]);
      continue;
    }
    for(const property of entity.properties??[]){
      if(mentionsLogic(property.value))
        result.push(['property',entity.id,property.id,property]);
    }
  }
  return JSON.stringify(result.sort((a,b)=>
    JSON.stringify(a.slice(0,3)).localeCompare(JSON.stringify(b.slice(0,3)))));
}
export function assertRulesetMutation(before,after,context){
  if(isRulesetContext(context))return;
  if(logicScopeSnapshot(before)!==logicScopeSnapshot(after))
    throw Error('#LOGIC mutation requires explicit CW Ruleset context');
}
