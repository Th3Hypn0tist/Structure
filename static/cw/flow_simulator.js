// CW-native, deliberately bounded, side-effect-free Flow simulation.
// Canonical Link Properties are read-only inputs. Execution cannot invoke
// production functions, external services or unregistered target adapters.
import {flowVisualProfile} from './flow_projection.js';

const address=link=>JSON.stringify([link.owner_entity_ref,link.property_ref]);
const clone=value=>structuredClone(value);
const rawLink=(document,link)=>document.entities
  .find(e=>e.id===link.owner_entity_ref)?.properties
  ?.find(p=>p.id===link.property_ref);

export function createFlowSimulation(document,links,entryRef,{
  runtimeValues=null,sourceId=null,
}={}){
  if(!document?.entities?.some(e=>e.id===entryRef))
    throw Error('Simulation start must resolve to canonical Entity');
  if(flowVisualProfile(document.entities.find(e=>e.id===entryRef))?.role!=='start')
    throw Error('Simulation starts from explicitly declared Start node');
  const eligible=(links??[]).filter(link=>link.status==='resolved'
    &&link.link_type_ref==='flow');
  return {
    document,links:eligible,runtimeValues,sourceId,
    queue:[{entity_ref:entryRef,inbound:null,token:'token-1'}],
    trace:[],step_count:0,next_token:2,waiting:null,
    status:'running',limit:512,
  };
}

// Predicate grammar from the canonical Decision profile. Only exact
// {entity_ref, property_ref} runtime VALUEs may resolve state_ref operands.
export function evaluateDecisionPredicate(expression,runtimeValues,sourceId,depth=0){
  if(depth>32)throw Error('Decision predicate depth exceeded');
  if(!expression||typeof expression!=='object'||Array.isArray(expression))
    throw Error('Decision predicate must be structured');
  if(expression.default===true)return false;
  const operand=value=>{
    if(value&&typeof value==='object'&&Object.hasOwn(value,'literal'))
      return structuredClone(value.literal);
    if(value?.state_ref){
      const ref=value.state_ref;
      const result=runtimeValues?.get(sourceId,ref.entity_ref,ref.property_ref);
      if(!result?.present)throw Error('Missing simulation VALUE for '+
        ref.entity_ref+'/'+ref.property_ref);
      return result.value;
    }
    if(value?.op)return evaluateDecisionPredicate(
      value,runtimeValues,sourceId,depth+1);
    throw Error('Invalid Decision operand');
  };
  if(expression.op==='and'){
    if(!Array.isArray(expression.args)||!expression.args.length)
      throw Error('AND requires explicit args');
    return expression.args.every(v=>evaluateDecisionPredicate(
      v,runtimeValues,sourceId,depth+1));
  }
  if(expression.op==='or'){
    if(!Array.isArray(expression.args)||!expression.args.length)
      throw Error('OR requires explicit args');
    return expression.args.some(v=>evaluateDecisionPredicate(
      v,runtimeValues,sourceId,depth+1));
  }
  if(expression.op==='not')return !evaluateDecisionPredicate(
    expression.arg,runtimeValues,sourceId,depth+1);
  const a=operand(expression.left),b=operand(expression.right);
  switch(expression.op){
    case 'eq':return a===b;
    case 'neq':return a!==b;
    case 'lt':return a<b;
    case 'lte':return a<=b;
    case 'gt':return a>b;
    case 'gte':return a>=b;
    default:throw Error('Unsupported Decision operator: '+expression.op);
  }
}

function selectDeclaredDecisionBranch(session,outgoing){
  if(!session.runtimeValues||!session.sourceId)return null;
  const configured=outgoing.map(link=>({
    link,branch:rawLink(session.document,link)?.value?.properties??{},
  }));
  if(configured.some(({branch})=>
    !branch.branch_name||!branch.condition))return null;
  const defaults=configured.filter(({branch})=>branch.condition.default===true);
  if(defaults.length>1)throw Error('Multiple Decision ELSE branches');
  const matches=[];
  for(const {link,branch} of configured){
    if(branch.condition.default===true)continue;
    if(evaluateDecisionPredicate(branch.condition,
      session.runtimeValues,session.sourceId))matches.push(link);
  }
  if(matches.length>1)throw Error('Decision predicates matched multiple branches');
  return matches[0]??defaults[0]?.link??null;
}

export function simulationChoices(session){
  const wait=session?.waiting;
  if(!wait||wait.kind!=='decision')return [];
  return wait.links.map(link=>{
    const value=rawLink(session.document,link)?.value?.properties??{};
    return {id:address(link),label:String(value.branch_name??'Unnamed branch'),
      owner_entity_ref:link.owner_entity_ref,property_ref:link.property_ref};
  });
}

function nextFrom(session,links,token){
  for(const link of links){
    session.queue.push({entity_ref:link.to.entity_ref,
      inbound:address(link),token});
  }
}
function mark(session,item,status,extra={}){
  session.step_count++;
  const record={index:session.step_count,node_ref:item.entity_ref,
    token:item.token,status,...extra};
  session.trace.push(record);
  if(session.step_count>=session.limit&&session.status==='running'){
    session.status='limit_reached';
  }
  return record;
}

export function stepFlowSimulation(session,{
  selected_link_ref=null,resume_delay=false,
}={}){
  if(!session||!['running','waiting'].includes(session.status))
    throw Error('Simulation has no runnable token');
  if(session.step_count>=session.limit){
    session.status='limit_reached';return null;
  }
  let item;
  if(session.waiting){
    const wait=session.waiting;
    if(wait.kind==='decision'){
      const chosen=wait.links.find(link=>address(link)===selected_link_ref);
      if(!chosen)return {status:'waiting_decision',choices:simulationChoices(session)};
      item=wait.item;session.waiting=null;
      nextFrom(session,[chosen],item.token);
      session.status='running';
      return mark(session,item,'decision_selected',
        {link_ref:address(chosen),next_ref:chosen.to.entity_ref});
    }
    if(wait.kind==='delay'){
      if(!resume_delay)return {status:'waiting_delay',duration:wait.duration};
      item=wait.item;session.waiting=null;
      nextFrom(session,wait.links,item.token);
      session.status='running';
      return mark(session,item,'delay_resumed',{duration:wait.duration});
    }
    throw Error('Unknown simulation waiting state');
  }
  item=session.queue.shift();
  if(!item){session.status='finished';return null;}
  const entity=session.document.entities.find(e=>e.id===item.entity_ref);
  const role=flowVisualProfile(entity)?.role??'general';
  const outgoing=session.links.filter(link=>link.from.entity_ref===item.entity_ref);
  const incoming=session.links.filter(link=>link.to.entity_ref===item.entity_ref);
  if(role==='end'||role==='terminal'){
    const result=mark(session,item,'completed');
    if(!session.queue.length)session.status='finished';
    return result;
  }
  if(role==='start'||role==='merge'){
    if(outgoing.length!==1){
      session.status='blocked';
      return mark(session,item,'not_ready',{reason:'expected_one_output'});
    }
    nextFrom(session,outgoing,item.token);
    return mark(session,item,'advanced',{next_ref:outgoing[0].to.entity_ref});
  }
  if(role==='fork'){
    if(outgoing.length<2){
      session.status='blocked';
      return mark(session,item,'not_ready',{reason:'fork_requires_multiple_outputs'});
    }
    // Each branch is an explicit token. Join synchronization is never guessed.
    for(const link of outgoing)nextFrom(session,[link],'token-'+session.next_token++);
    return mark(session,item,'forked',{count:outgoing.length});
  }
  if(role==='decision'){
    if(!outgoing.length){
      session.status='blocked';
      return mark(session,item,'not_ready',{reason:'decision_has_no_branches'});
    }
    let selected=null;
    try{selected=selectDeclaredDecisionBranch(session,outgoing);}
    catch(error){
      session.status='blocked';
      return mark(session,item,'not_ready',
        {reason:'decision_predicate_error',detail:error.message});
    }
    if(selected){
      nextFrom(session,[selected],item.token);
      return mark(session,item,'decision_evaluated',{
        link_ref:address(selected),next_ref:selected.to.entity_ref});
    }
    session.waiting={kind:'decision',item,links:outgoing};
    session.status='waiting';
    return {status:'waiting_decision',choices:simulationChoices(session)};
  }
  if(role==='delay'){
    if(outgoing.length!==1||incoming.length!==1){
      session.status='blocked';
      return mark(session,item,'not_ready',{reason:'delay_flow_cardinality'});
    }
    // Duration is not inferred or evaluated. Explicit resume avoids a
    // non-specified clock or hidden background execution.
    const value=entity?.metadata?.structure?.delay;
    session.waiting={kind:'delay',item,links:outgoing,
      duration:value?.duration??null};
    session.status='waiting';
    return {status:'waiting_delay',duration:session.waiting.duration};
  }
  if(role==='join'){
    session.status='blocked';
    return mark(session,item,'not_ready',
      {reason:'join_requires_explicit_token_synchronization'});
  }
  if(['process','input','output','subprocess'].includes(role)){
    session.status='blocked';
    return mark(session,item,'not_ready',
      {reason:'no_registered_simulation_safe_adapter',role});
  }
  session.status='blocked';
  return mark(session,item,'not_ready',{reason:'unsupported_role',role});
}

export function simulationSnapshot(session){
  return {
    status:session.status,step_count:session.step_count,
    active_tokens:session.queue.map(item=>({
      entity_ref:item.entity_ref,token:item.token,
    })),
    waiting:session.waiting?.kind??null,
    trace:clone(session.trace),
  };
}


// Explicit state-source activation is simulation-only. Resolve every binding
// before changing any runtime VALUE. No implicit producer or control input.
export function applySimulatedStateSource(document,links,runtimeValues,
  sourceId,sourceRef,value){
  const entity=document?.entities?.find(item=>item.id===sourceRef);
  const role=flowVisualProfile(entity)?.role;
  if(!['button','constant','toggle','slider'].includes(role))
    throw Error('Only explicitly declared state source nodes may set VALUE');
  const bindings=(links??[]).filter(link=>link.status==='resolved'
    &&link.link_type_ref==='state_bind'
    &&link.from.entity_ref===sourceRef);
  if(!bindings.length)throw Error('State source has no explicit StateBind');
  const targets=[];
  for(const link of bindings){
    if(link.to.type!=='prop')throw Error('StateBind target must be exact Property');
    const entityRef=link.to.entity_ref,propertyRef=link.to.property_ref;
    const target=document.entities.find(item=>item.id===entityRef);
    if(!target?.properties?.some(property=>property.id===propertyRef))
      throw Error('Unresolved StateBind target '+entityRef+'/'+propertyRef);
    targets.push({entity_ref:entityRef,property_ref:propertyRef,
      link_ref:address(link)});
  }
  // One atomic in-memory update; no partial writes if persistence fails.
  const old=structuredClone(runtimeValues.sources);
  try{
    for(const target of targets){
      runtimeValues.set(sourceId,document,
        target.entity_ref,target.property_ref,value);
    }
  }catch(error){
    runtimeValues.sources=old;
    try{runtimeValues.persist();}catch{}
    throw error;
  }
  return {source_ref:sourceRef,target_count:targets.length,targets};
}
