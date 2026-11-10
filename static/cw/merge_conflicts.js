// Explicit CW Entity-merge decisions for colliding owner-local Property IDs.
//
// The resolution surface never guesses that differing Events, Links or Data
// mean the same thing. This first version supports KEEP_SOURCE / KEEP_TARGET
// only when no other Property references the conflicting identity.
// Cases needing a new Property ID, reference mapping, NodeType conversion,
// asset movement, or changed owner-specific rules fail closed.
import { preflightEntityMerge } from './merge_preflight.js';
import { prepareSafeEntityMerge } from './merge_authoring.js';

const clone=value=>structuredClone(value);
const isObject=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const asId=(x)=>typeof x==='string'&&x.length>0;
function propertyUsesRef(value,propertyId,sourceRef,targetRef) {
  if(Array.isArray(value))return value.some(v=>propertyUsesRef(
    v,propertyId,sourceRef,targetRef));
  if(!isObject(value))return value===propertyId;
  if(value.property_ref===propertyId
    &&[sourceRef,targetRef].includes(value.entity_ref))return true;
  return Object.values(value).some(v=>propertyUsesRef(
    v,propertyId,sourceRef,targetRef));
}
export function analyzeMergePropertyConflicts(model,sourceRef,targetRef){
  const report=preflightEntityMerge(model,sourceRef,targetRef);
  const source=model.entities.find(e=>e.id===sourceRef);
  const target=model.entities.find(e=>e.id===targetRef);
  const blocked=[];
  if(source.entity_type_ref!==target.entity_type_ref)
    blocked.push('Different Entity NodeTypes require explicit mapping');
  if(source.status==='locked'||target.status==='locked'||source.status!==target.status)
    blocked.push('Locked or different Entity statuses require explicit resolution');
  if(JSON.stringify(source.metadata??null)!==JSON.stringify(target.metadata??null))
    blocked.push('Different Entity metadata requires explicit resolution');
  for(const collision of report.property_conflicts){
    const sourceProp=source.properties.find(p=>p.id===collision.property_ref);
    const targetProp=target.properties.find(p=>p.id===collision.property_ref);
    const ref=collision.property_ref;
    const referenced=model.entities.some(entity=>
      (entity.properties??[]).some(property=>{
        // The colliding Properties contain their own payloads; the
        // *reference sites* are other Properties and nested external data.
        if([sourceRef,targetRef].includes(entity.id)&&property.id===ref)
          return false;
        return propertyUsesRef(property.value,ref,sourceRef,targetRef);
      }));
    const useAllowed=sourceProp.property_type_ref===targetProp.property_type_ref
      &&sourceProp.status!=='locked'&&targetProp.status!=='locked'
      &&!referenced
      &&!['asset','members'].includes(sourceProp.property_type_ref);
    collision.decision_status=useAllowed?'explicit_choice_required':'blocked';
    collision.allowed_decisions=useAllowed?['keep_target','keep_source']:[];
    collision.block_reasons=[
      ...(sourceProp.property_type_ref!==targetProp.property_type_ref
        ?['Property types differ']:[]),
      ...(sourceProp.status==='locked'||targetProp.status==='locked'
        ?['Locked Property']:[]),
      ...(referenced?['Other Properties reference this owner-local identity']:[]),
      ...(['asset','members'].includes(sourceProp.property_type_ref)
        ?['Asset/MEMBERS needs structural remapping, not value selection']:[]),
    ];
  }
  const conflicts=report.property_conflicts;
  return {
    source_entity_ref:sourceRef,target_entity_ref:targetRef,
    conflicts,blocked,
    can_choose:blocked.length===0
      &&conflicts.length>0
      &&conflicts.every(c=>c.allowed_decisions.length===2),
  };
}

export function resolveMergePropertyConflicts(model,sourceRef,targetRef,decisions){
  if(!isObject(decisions))throw Error('Explicit Property conflict decisions required');
  const plan=analyzeMergePropertyConflicts(model,sourceRef,targetRef);
  if(!plan.can_choose)
    throw Error('Merge has unresolvable Property conflicts or Entity-level blockers');
  const expected=new Set(plan.conflicts.map(c=>c.property_ref));
  if(Object.keys(decisions).length!==expected.size
    ||Object.keys(decisions).some(ref=>!expected.has(ref)))
    throw Error('All and only colliding Property IDs require explicit decisions');
  const next=clone(model);
  const source=next.entities.find(e=>e.id===sourceRef);
  const target=next.entities.find(e=>e.id===targetRef);
  for(const conflict of plan.conflicts){
    const id=conflict.property_ref,choice=decisions[id];
    if(!conflict.allowed_decisions.includes(choice))
      throw Error('Unsupported or missing explicit Property decision: '+id);
    const src=source.properties.find(p=>p.id===id);
    const dst=target.properties.find(p=>p.id===id);
    // Align both copies before calling the established canonical merge
    // remapper and server-validation workflow; only the user chooses.
    if(choice==='keep_target'){
      source.properties[source.properties.indexOf(src)]=clone(dst);
    }else{
      target.properties[target.properties.indexOf(dst)]=clone(src);
    }
  }
  const accepted=prepareSafeEntityMerge(next,sourceRef,targetRef);
  return {...accepted,decisions:clone(decisions)};
}
