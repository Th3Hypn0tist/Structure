// Structure-owned projection-instance lifecycle shared by WebSVG and S3D.
// Presentation/session identity only. Canonical CW is never authored here.
// Persisted formats remain adapter-specific until an explicit migration.
const clone=value=>structuredClone(value);
function name(value,label){
  if(typeof value!=='string'||!value.trim())throw Error(label+' must be non-empty');
  return value;
}
function records(input){
  if(!Array.isArray(input))throw Error('Projection registry requires an array');
  const seen=new Set();
  for(const item of input){
    if(!item||typeof item!=='object'||Array.isArray(item))
      throw Error('Projection instance must be an object');
    name(item.id,'Projection instance id');
    if(seen.has(item.id))throw Error('Duplicate Projection instance id: '+item.id);
    seen.add(item.id);
  }
  return input;
}
export function projectionInstanceIdentity(sourceId,rendererId,instanceId){
  // JSON array keys cannot be confused by delimiters inside CW references.
  return JSON.stringify([name(sourceId,'CW source id'),
    name(rendererId,'Projection renderer id'),
    name(instanceId,'Projection instance id')]);
}
export function projectionInstances(items,{visibleOnly=false}={}){
  return records(items).filter(item=>!visibleOnly||item.visible!==false);
}
export function projectionInstance(items,id){
  name(id,'Projection instance id');
  return records(items).find(item=>item.id===id)??null;
}
export function nextProjectionInstanceId(items,{prefix='p',start=1}={}){
  name(prefix,'Projection instance prefix');
  if(!Number.isSafeInteger(start)||start<0)
    throw Error('Projection serial must be non-negative integer');
  const used=new Set(records(items).map(item=>item.id));
  for(let n=start;n<Number.MAX_SAFE_INTEGER;n++){
    const id=prefix+n;
    if(!used.has(id))return id;
  }
  throw Error('Projection identifier space exhausted');
}
export function insertProjectionInstance(items,instance){
  const source=records(items);
  if(!instance||typeof instance!=='object'||Array.isArray(instance))
    throw Error('Projection instance must be an object');
  name(instance.id,'Projection instance id');
  if(source.some(item=>item.id===instance.id))
    throw Error('Duplicate Projection instance id: '+instance.id);
  return [...source,clone(instance)];
}
export function replaceProjectionInstance(items,id,patch){
  const source=records(items);
  const existing=projectionInstance(source,id);
  if(!existing)throw Error('Projection instance missing: '+id);
  if(!patch||typeof patch!=='object'||Array.isArray(patch))
    throw Error('Projection update must be an object');
  for(const key of ['id','source_id','renderer_id']){
    if(Object.hasOwn(patch,key)&&patch[key]!==existing[key])
      throw Error('Projection identity cannot change: '+key);
  }
  if(patch.visible===false&&existing.visible!==false
    &&source.filter(item=>item.visible!==false).length<=1)
    throw Error('At least one Projection must remain visible');
  const updated={...clone(existing),...clone(patch)};
  return source.map(item=>item.id===id?updated:item);
}
export function removeProjectionInstance(items,id){
  const source=records(items);
  if(!projectionInstance(source,id))throw Error('Projection instance missing: '+id);
  if(source.length<=1)throw Error('Cannot remove the last Projection');
  const kept=source.filter(item=>item.id!==id);
  if(!kept.some(item=>item.visible!==false))
    throw Error('Cannot remove the last visible Projection');
  return kept;
}
export function projectionInstanceDescriptor(instance,{sourceId,rendererId}={}){
  if(!instance||typeof instance!=='object'||Array.isArray(instance))
    throw Error('Projection descriptor requires an instance');
  const source=name(sourceId??instance.source_id,'CW source id');
  const renderer=name(rendererId,'Projection renderer id');
  const id=name(instance.id,'Projection instance id');
  return {
    key:projectionInstanceIdentity(source,renderer,id),
    source_id:source,renderer_id:renderer,instance_id:id,
    name:typeof instance.name==='string'?instance.name:id,
    visible:instance.visible!==false,
    topology_ref:instance.topology_ref??instance.topology??null,
    dimensionality:renderer==='websvg'?'2d':instance.dimensionality??'3d',
    // Presentation only; never embed the canonical model or copied Entities.
    presentation:renderer==='websvg'
      ?{layout:instance.layout??null,
        canvas_offset:clone(instance.canvasOffset??[0,0])}
      :{view_mode:instance.view_mode??'semantic_space',
        transform:clone(instance.transform??null)},
  };
}
