// Shared transient Link intent state for WebSVG and the spatial CW workspace.
// This module owns gesture lifecycle only; canonical Link semantics, Rulesets,
// validation and commits remain in the existing CW authoring pipeline.
const copy=value=>structuredClone(value);

export function exactGestureEndpoint(endpoint){
  if(!endpoint||!['main','prop'].includes(endpoint.type)
    ||typeof endpoint.entity_ref!=='string'||!endpoint.entity_ref)
    throw Error('Link gesture requires exact Entity/Property endpoint');
  if(endpoint.type==='main'&&endpoint.property_ref!=null)
    throw Error('Entity endpoint cannot carry Property identity');
  if(endpoint.type==='prop'
    &&(typeof endpoint.property_ref!=='string'||!endpoint.property_ref))
    throw Error('Property endpoint requires owner-scoped Property identity');
  const kind=endpoint.target_kind??null;
  if(kind!==null&&!['schema_property','state_value'].includes(kind))
    throw Error('Unsupported explicit Link target kind');
  if(kind!==null&&endpoint.type!=='prop')
    throw Error('Schema row/VALUE target requires a Property identity');
  return {type:endpoint.type,entity_ref:endpoint.entity_ref,
    ...(endpoint.type==='prop'?{property_ref:endpoint.property_ref}:{}),
    ...(kind!==null?{target_kind:kind}:{})};
}
export function sameGestureEndpoint(a,b){
  return a.type===b.type&&a.entity_ref===b.entity_ref
    &&(a.property_ref??null)===(b.property_ref??null)
    &&(a.target_kind??null)===(b.target_kind??null);
}

export class CanonicalLinkGesture{
  constructor(){this.clear();}
  clear(){this.intent={mode:'idle'};}
  get mode(){return this.intent.mode;}
  get source(){return this.mode==='link'?copy(this.intent.source):null;}
  get sourceInstanceId(){return this.mode==='link'
    ?this.intent.instanceId:null;}
  get rewire(){return this.mode==='rewire'
    ?copy(this.intent.rewire):null;}
  armSource(endpoint,instanceId=null){
    const source=exactGestureEndpoint(endpoint);
    if(source.target_kind==='state_value')
      throw Error('VALUE is a StateBind target, not a Link source');
    this.intent={mode:'link',source,instanceId};
    return {kind:'armed',source:copy(source)};
  }
  armRewire(rewire){
    if(!rewire||typeof rewire.owner_entity_ref!=='string'
      ||!rewire.owner_entity_ref
      ||typeof rewire.property_ref!=='string'||!rewire.property_ref
      ||!['source','target'].includes(rewire.endpoint))
      throw Error('Rewire intent requires an exact canonical Link and slot');
    this.intent={mode:'rewire',rewire:copy(rewire)};
    return {kind:'armed_rewire',rewire:this.rewire};
  }
  // Preview does not consume the intent. The editor must authorize the
  // candidate against the mounted Ruleset before it calls complete().
  offer(endpoint){
    const target=exactGestureEndpoint(endpoint);
    if(this.mode==='idle')return {kind:'idle'};
    if(this.mode==='rewire')
      return {kind:'rewire',rewire:this.rewire,target};
    const source=this.source;
    if(sameGestureEndpoint(source,target)){
      this.clear();
      return {kind:'cancelled'};
    }
    return {kind:'link',source,target};
  }
  complete(){this.clear();}
}
