// Derived, conservative Flow readiness. Incomplete is drawing-valid;
// readiness is never persisted to canonical CW or inferred from geometry.
import { flowVisualProfile } from './flow_projection.js';

const cardinalities={
  start:[0,0,1,1],end:[1,1,0,0],
  process:[1,1,1,1],decision:[1,Infinity,1,Infinity],
  delay:[1,1,1,1],input:[1,1,1,1],output:[1,1,1,1],
  subprocess:[1,1,1,1],join:[2,Infinity,1,1],
  fork:[1,1,2,Infinity],merge:[2,Infinity,1,1],
};

export function flowReadiness(document,links,entityRef,runtimeValues=null,sourceId=null){
  const entity=document?.entities?.find(candidate=>candidate.id===entityRef);
  const role=flowVisualProfile(entity)?.role;
  const diagnostics=[];
  if(!role)return {status:'incomplete',diagnostics:['No declared Flow node profile']};
  const flow=(links??[]).filter(link=>link.link_type_ref==='flow'
    &&link.status==='resolved');
  const incoming=flow.filter(link=>link.to.entity_ref===entityRef);
  const outgoing=flow.filter(link=>link.from.entity_ref===entityRef);
  const profile=cardinalities[role];
  if(!profile){
    diagnostics.push(role==='general'
      ?'General is a drawing-only placeholder'
      :'No complete execution-readiness contract resolved for '+role);
  }else{
    const [minIn,maxIn,minOut,maxOut]=profile;
    if(incoming.length<minIn||incoming.length>maxIn)
      diagnostics.push('Flow inputs '+incoming.length+' outside '+minIn+'..'+maxIn);
    if(outgoing.length<minOut||outgoing.length>maxOut)
      diagnostics.push('Flow outputs '+outgoing.length+' outside '+minOut+'..'+maxOut);
  }
  if(role==='decision'){
    const names=new Set();
    let defaults=0;
    for(const link of outgoing){
      const owner=document.entities.find(item=>item.id===link.owner_entity_ref);
      const property=owner?.properties?.find(item=>item.id===link.property_ref);
      const branch=property?.value?.properties??{};
      const name=typeof branch.branch_name==='string'?branch.branch_name.trim():'';
      if(!name)diagnostics.push('Unnamed Decision branch: '+link.property_ref);
      else if(names.has(name))diagnostics.push('Duplicate Decision branch: '+name);
      else names.add(name);
      const condition=branch.condition;
      if(!condition||typeof condition!=='object'){
        diagnostics.push('Missing Decision predicate or ELSE: '+link.property_ref);
      }else if(condition.default===true){
        defaults++;
      }else{
        diagnostics.push('Decision predicate determinism not yet verified: '+link.property_ref);
      }
    }
    if(defaults>1)diagnostics.push('Multiple Decision ELSE branches');
  }
  if(['process','delay','input','output','subprocess'].includes(role))
    diagnostics.push('Execution binding/readiness not fully resolved for '+role);
  if(['button','constant','toggle','slider'].includes(role)){
    const bindings=(links??[]).filter(link=>
      link.link_type_ref==='state_bind'
      &&link.status==='resolved'&&link.from.entity_ref===entityRef);
    if(!bindings.length)diagnostics.push('State source needs StateBind');
    for(const link of bindings){
      if(link.to.type!=='prop')diagnostics.push('StateBind requires exact Property target');
    }
  }
  // VALUE availability is evaluated by the downstream simulator. It must
  // not be inferred from canonical Property.value or from displayed labels.
  void runtimeValues;void sourceId;
  return {status:diagnostics.length?'incomplete':'ready',diagnostics,
    incoming:incoming.length,outgoing:outgoing.length,role};
}
