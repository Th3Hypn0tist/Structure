// Structure FlowNode authoring from explicit *existing* canonical profiles.
// No separate graph items, guessed NodeTypes, cloned Link/Property identities,
// geometry persisted to CW, or implicit parent/owner assignment.
import { availableCanonicalLinkCandidates } from './link_candidates.js';
import { createCanonicalLink } from './link_authoring.js';
import {prepareCanonicalEntity} from './entity_property.js';

const clone=value=>structuredClone(value);
const canonicalEntity=(model,ref)=>{
  const matches=(model?.entities??[]).filter(e=>e?.id===ref);
  if(matches.length!==1)throw Error('Explicit canonical prototype Entity must resolve uniquely');
  return matches[0];
};
export function availableFlowProfiles(model,catalog){
  const allowed=new Set(catalog?.node_types??[]);
  const profiles=new Map();
  for(const entity of model?.entities??[]){
    const role=entity?.metadata?.structure?.node_flow_type_ref;
    if(typeof role!=='string'||!role||typeof entity.entity_type_ref!=='string')continue;
    if(!allowed.has(entity.entity_type_ref))continue;
    const key=JSON.stringify([entity.entity_type_ref,role]);
    if(!profiles.has(key))profiles.set(key,{
      id:key,entity_type_ref:entity.entity_type_ref,
      node_flow_type_ref:role,prototype_entity_ref:entity.id,
    });
  }
  return [...profiles.values()].sort((a,b)=>
    a.node_flow_type_ref.localeCompare(b.node_flow_type_ref)
    ||a.entity_type_ref.localeCompare(b.entity_type_ref));
}
export function createFlowNode(model,catalog,{
  prototype_entity_ref,entity_ref,name,
}={}){
  if(!model||!Array.isArray(model.entities))throw Error('Canonical Model required');
  if(typeof name!=='string'||!name.trim())throw Error('FlowNode name required');
  if(typeof entity_ref!=='string'||!/^#[A-Z][A-Z0-9_-]*:.+/.test(entity_ref))
    throw Error('Explicit canonical Entity ref required');
  if(model.entities.some(e=>e?.id===entity_ref))
    throw Error('Canonical Entity ref already exists');
  const prototype=canonicalEntity(model,prototype_entity_ref);
  const profiles=availableFlowProfiles(model,catalog);
  const match=profiles.find(p=>p.prototype_entity_ref===prototype_entity_ref);
  // A valid declared prototype might be a duplicate profile not chosen as
  // the first: match on exact family/role, never name, geometry or order.
  const declaration=match??profiles.find(p=>
    p.entity_type_ref===prototype.entity_type_ref
    &&p.node_flow_type_ref===prototype.metadata?.structure?.node_flow_type_ref);
  if(!declaration)throw Error('Prototype has no package-supported canonical FlowNode profile');
  if(!entity_ref.startsWith('#'+prototype.entity_type_ref+':'))
    throw Error('Entity ref family does not match canonical prototype NodeType');
  const result=clone(model);
  const fresh=prepareCanonicalEntity({
    id:entity_ref,name,entity_type_ref:prototype.entity_type_ref,
    metadata:{structure:{node_flow_type_ref:declaration.node_flow_type_ref}},
  });
  result.entities.push(fresh);
  return {model:result,entity_ref,role:declaration.node_flow_type_ref};
}


export function createConnectedFlowNode(model,catalog,{
  source_entity_ref,prototype_entity_ref,entity_ref,name,
}={}){
  const created=createFlowNode(model,catalog,{
    prototype_entity_ref,entity_ref,name,
  });
  const candidates=availableCanonicalLinkCandidates(
    created.model,catalog,
    {type:'main',entity_ref:source_entity_ref},
    {type:'main',entity_ref:created.entity_ref},
  ).filter(candidate=>candidate.link_type_ref==='flow');
  if(candidates.length!==1)
    throw Error('Flow child requires one compatible pinned flow Ruleset');
  const attached=createCanonicalLink(created.model,catalog,candidates[0]);
  if(attached.existing)throw Error('Fresh FlowNode cannot have an existing Flow Link');
  return {
    model:attached.model,entity_ref:created.entity_ref,
    link_owner_entity_ref:attached.owner_entity_ref,
    link_property_ref:attached.property_ref,
  };
}

export function compatibleFlowChildProfiles(model,catalog,sourceEntityRef){
  const profiles=availableFlowProfiles(model,catalog);
  if(!model?.entities?.some(e=>e.id===sourceEntityRef))return [];
  return profiles.filter(profile=>{
    const family=profile.entity_type_ref;
    let ref='#'+family+':STRUCTURE_FLOW_PREVIEW';
    let ordinal=2;
    while(model.entities.some(e=>e.id===ref))ref='#'+family+':STRUCTURE_FLOW_PREVIEW_'+ordinal++;
    try{
      const draft=createFlowNode(model,catalog,{
        prototype_entity_ref:profile.prototype_entity_ref,
        entity_ref:ref,name:'Flow candidate',
      });
      return availableCanonicalLinkCandidates(draft.model,catalog,
        {type:'main',entity_ref:sourceEntityRef},
        {type:'main',entity_ref:ref})
        .filter(candidate=>candidate.link_type_ref==='flow').length===1;
    }catch{return false;}
  });
}

// Progressive Flowchart authoring: choosing one declared type suffices.
// Canonical ID/name are generated rather than blocking the creation gesture.
export function createFlowNodeByType(model,catalog,{
  profile_id,source_entity_ref=null,
}={}){
  const profile=availableFlowProfiles(model,catalog)
    .find(candidate=>candidate.id===profile_id);
  if(!profile)throw Error('Selected Flowchart node type is not declared in this package');
  const token=profile.node_flow_type_ref.toUpperCase()
    .replace(/[^A-Z0-9_-]/g,'_')||'GENERAL';
  const family=profile.entity_type_ref;
  const existing=new Set(model.entities.map(e=>e.id));
  let ordinal=1,entity_ref;
  do{
    entity_ref='#'+family+':FLOW_'+token+'_'+ordinal++;
  }while(existing.has(entity_ref));
  const label=profile.node_flow_type_ref.replace(/_/g,' ');
  const name=label.charAt(0).toUpperCase()+label.slice(1)+' '+(ordinal-1);
  const input={prototype_entity_ref:profile.prototype_entity_ref,
    entity_ref,name};
  return source_entity_ref==null
    ?createFlowNode(model,catalog,input)
    :createConnectedFlowNode(model,catalog,{source_entity_ref,...input});
}
