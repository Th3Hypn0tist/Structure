// Isolated legacy 3D renderer. Semantic authority remains the server CW
// source shared with CW2D; the iframe receives only its exact source id.
let frame=null;
let loaded=null;
let currentSource=null;
let pending=null;
let snapshotPending=null;
let sequence=0;
const RESULT='structure:cw3d:mount-result';
const REVISION='structure:cw3d:revision';
const SPATIAL_ANCHORS='structure:cw3d:spatial-anchors';
const ENTITY_INTENT='structure:cw3d:entity-intent';
const REFRESH='structure:cw3d:refresh-source';
const UPDATE_VIEW='structure:cw3d:update-view';
const SELECTION='structure:cw3d:selection';
const SNAPSHOT_RESULT='structure:cw3d:projection-snapshot-result';
const SPATIAL_REQUEST='structure:cw3d:spatial-request';
const SPATIAL_RESULT='structure:cw3d:spatial-result';
const spatialPending=new Map();

function report(event){
  if(event.source!==frame?.contentWindow||event.origin!==location.origin)return;
  if(event.data?.type===SPATIAL_RESULT){
    const request=spatialPending.get(event.data.request_id);
    if(!request||event.data.source_id!==request.source_id)return;
    clearTimeout(request.timer);
    spatialPending.delete(event.data.request_id);
    if(event.data.ok===true)request.resolve(event.data.spatial_state);
    else request.reject(Error(event.data.message??'Spatial command rejected'));
    return;
  }
  if(event.data?.type===SNAPSHOT_RESULT){
    if(!snapshotPending
      ||snapshotPending.request_id!==event.data.request_id)return;
    clearTimeout(snapshotPending.timer);
    const current=snapshotPending;snapshotPending=null;
    current.resolve({
      source_id:event.data.source_id,
      projection:event.data.projection??null,
    });
    return;
  }
  if(event.data?.type===SELECTION){
    if(!currentSource||event.data.source_id!==currentSource.source_id
      ||typeof event.data.source_revision!=='string'
      ||!Array.isArray(event.data.entity_refs))return;
    window.dispatchEvent(new CustomEvent(SELECTION,{detail:{
      source_id:event.data.source_id,
      source_revision:event.data.source_revision,
      entity_refs:event.data.entity_refs,
    }}));
    return;
  }
  if(event.data?.type===ENTITY_INTENT){
    const intent=event.data;
    if(!currentSource||intent.source_id!==currentSource.source_id
      ||typeof intent.source_revision!=='string'
      ||!['primary','context','background','clear','cancel'].includes(intent.kind)
      ||!Number.isFinite(intent.x)||!Number.isFinite(intent.y)
      ||intent.x<0||intent.x>1||intent.y<0||intent.y>1)return;
    if(!['background','clear','cancel'].includes(intent.kind)
      &&(typeof intent.entity_ref!=='string'||!intent.entity_ref))return;
    if(!['entity','property','link','state_value'].includes(intent.target_kind??'entity'))
      return;
    if(['property','link','state_value'].includes(intent.target_kind)
      &&(typeof intent.property_ref!=='string'||!intent.property_ref))
      return;
    const bounds=frame?.getBoundingClientRect();
    if(!bounds||bounds.width<=0||bounds.height<=0)return;
    window.dispatchEvent(new CustomEvent(ENTITY_INTENT,{detail:{
      kind:intent.kind,target_kind:intent.target_kind??'entity',
      source_id:intent.source_id,source_revision:intent.source_revision,
      entity_ref:intent.entity_ref??null,
      property_ref:intent.property_ref??null,
      link_candidates:intent.target_kind==='link'
        &&Array.isArray(intent.link_candidates)?intent.link_candidates:null,
      projection_instance_id:intent.projection_instance_id??null,
      position:{x:bounds.left+intent.x*bounds.width,
        y:bounds.top+intent.y*bounds.height},
    }}));
    return;
  }
  if(event.data?.type===SPATIAL_ANCHORS){
    window.dispatchEvent(new CustomEvent(SPATIAL_ANCHORS,{detail:{
      source_id:event.data.source_id,
      anchors:Array.isArray(event.data.anchors)?event.data.anchors:[],
    }}));
    return;
  }
  if(event.data?.type===REVISION){
    window.dispatchEvent(new CustomEvent(REVISION,{detail:{
      source_id:event.data.source_id,
      source_revision:event.data.source_revision,
    }}));
    return;
  }
  if(event.data?.type!==RESULT)return;
  const result={ok:event.data.ok===true,
    message:String(event.data.message??''),source_id:event.data.source_id,
    source_revision:event.data.source_revision??null};
  window.dispatchEvent(new CustomEvent('structure:cw3d:status',{
    detail:result,
  }));
  if(pending&&pending.source_id===result.source_id
    &&event.data.request_id===pending.request_id){
    clearTimeout(pending.timer);
    const current=pending;pending=null;
    if(result.ok)current.resolve(result);
    else current.reject(Error(result.message));
  }
}

async function mount(context=null){
  if(frame)return;
  const container=context?.container??document.body;
  frame=document.createElement('iframe');
  frame.id='surface-cw3d';
  frame.title='Structure 3D';
  frame.hidden=true;
  Object.assign(frame.style,{
    position:context?.container?'absolute':'fixed',
    inset:'0',width:'100%',height:'100%',
    border:'0',background:'#090b10',
  });
  loaded=new Promise((resolve,reject)=>{
    frame.addEventListener('load',resolve,{once:true});
    frame.addEventListener('error',()=>reject(Error('3D iframe failed to load')),
      {once:true});
  });
  window.addEventListener('message',report);
  container.append(frame);
  frame.src='/3d?embedded=1';
}

async function activate(context=null){
  frame.hidden=false;
  const source=context?.source_id?context:currentSource;
  if(!source)return;
  currentSource={
    source_id:source.source_id,
    source_name:source.source_name??source.source_id,
    ruleset_context:source.ruleset_context??'general',
    projection:source.projection??null,
  };
  await loaded;
  if(!frame?.contentWindow)throw Error('CW 3D frame is unavailable');
  if(pending){
    clearTimeout(pending.timer);
    pending.reject(Error('CW 3D source mount was superseded'));
    pending=null;
  }
  return sendSourceRequest('structure:cw3d:mount-source');
}
async function sendSourceRequest(type){
  await loaded;
  if(!frame?.contentWindow||!currentSource)
    throw Error('CW 3D source is unavailable');
  if(pending){
    clearTimeout(pending.timer);
    pending.reject(Error('CW 3D source request was superseded'));
    pending=null;
  }
  const request_id='mount-'+(++sequence);
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{
      if(pending?.request_id!==request_id)return;
      pending=null;
      reject(Error('CW 3D source request did not acknowledge'));
    },12000);
    pending={request_id,source_id:currentSource.source_id,timer,resolve,reject};
    frame.contentWindow.postMessage({
      type,request_id,...currentSource,
    },location.origin);
  });
}
async function refreshSource(){
  if(!currentSource)return null;
  return sendSourceRequest(REFRESH);
}
function source(){
  return currentSource?{...currentSource}:null;
}
function updateView(sourceId,projection){
  if(!frame?.contentWindow||currentSource?.source_id!==sourceId)return;
  frame.contentWindow.postMessage({
    type:UPDATE_VIEW,source_id:sourceId,projection,
  },location.origin);
}
function selectEntities(sourceId,entityRefs,sourceRevision){
  if(!frame?.contentWindow||!currentSource
    ||sourceId!==currentSource.source_id
    ||typeof sourceRevision!=='string'||!sourceRevision)return;
  frame.contentWindow.postMessage({
    type:'structure:cw3d:select',
    source_id:sourceId,source_revision:sourceRevision,
    entity_refs:[...entityRefs],
  },location.origin);
}

async function spatialCommand(command,args={},sourceId=currentSource?.source_id){
  if(!frame?.contentWindow||!sourceId
    ||sourceId!==currentSource?.source_id)
    throw Error('No matching active spatial CW source');
  await loaded;
  const request_id='spatial-'+(++sequence);
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{
      spatialPending.delete(request_id);
      reject(Error('Spatial operation timed out'));
    },9000);
    spatialPending.set(request_id,{source_id:sourceId,timer,resolve,reject});
    frame.contentWindow.postMessage({
      type:SPATIAL_REQUEST,request_id,
      source_id:sourceId,command,args,
    },location.origin);
  });
}
async function capture(){
  if(!frame||!loaded||frame.hidden)return null;
  await loaded;
  if(snapshotPending){
    clearTimeout(snapshotPending.timer);
    snapshotPending.reject(Error('Previous CW projection snapshot superseded'));
    snapshotPending=null;
  }
  const request_id='snapshot-'+(++sequence);
  return await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{
      if(snapshotPending?.request_id!==request_id)return;
      snapshotPending=null;
      reject(Error('3D projection snapshot did not acknowledge'));
    },5000);
    snapshotPending={request_id,timer,resolve,reject};
    frame.contentWindow.postMessage({
      type:'structure:cw3d:projection-snapshot',request_id,
    },location.origin);
  });
}
async function deactivate(){if(frame)frame.hidden=true;}
async function unmount(){
  for(const item of spatialPending.values()){
    clearTimeout(item.timer);
    item.reject(Error('Spatial renderer unmounted'));
  }
  spatialPending.clear();
  if(pending){
    clearTimeout(pending.timer);
    pending.reject(Error('CW 3D surface unmounted during projection mount'));
    pending=null;
  }
  if(snapshotPending){
    clearTimeout(snapshotPending.timer);
    snapshotPending.reject(Error('CW3D unmounted during projection snapshot'));
    snapshotPending=null;
  }
  window.removeEventListener('message',report);
  frame?.remove();frame=null;loaded=null;currentSource=null;
}
export const Cw3dSurface=Object.freeze({
  id:'cw3d',label:'CW 3D',hidden:false,
  mount,activate,deactivate,unmount,capture,refreshSource,source,
  selectEntities,updateView,spatialCommand,frame:()=>frame,
});
