// Isolated legacy 3D renderer. Semantic authority remains the server CW
// source shared with CW2D; the iframe receives only its exact source id.
let frame=null;
let loaded=null;
let currentSource=null;
let pending=null;
let sequence=0;
const RESULT='structure:cw3d:mount-result';

function report(event){
  if(event.source!==frame?.contentWindow||event.origin!==location.origin
    ||event.data?.type!==RESULT)return;
  const result={ok:event.data.ok===true,
    message:String(event.data.message??''),source_id:event.data.source_id};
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

async function mount(){
  frame=document.createElement('iframe');
  frame.id='surface-cw3d';
  frame.title='Structure 3D';
  frame.hidden=true;
  Object.assign(frame.style,{
    position:'fixed',inset:'0',width:'100%',height:'100%',
    border:'0',background:'#090b10',
  });
  loaded=new Promise((resolve,reject)=>{
    frame.addEventListener('load',resolve,{once:true});
    frame.addEventListener('error',()=>reject(Error('3D iframe failed to load')),
      {once:true});
  });
  window.addEventListener('message',report);
  document.body.append(frame);
  frame.src='/3d';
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
  const request_id='mount-'+(++sequence);
  return await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{
      if(pending?.request_id!==request_id)return;
      pending=null;
      reject(Error('CW 3D projection mount did not acknowledge'));
    },12000);
    pending={request_id,source_id:currentSource.source_id,
      timer,resolve,reject};
    frame.contentWindow.postMessage({
      type:'structure:cw3d:mount-source',request_id,...currentSource,
    },location.origin);
  });
}
async function deactivate(){if(frame)frame.hidden=true;}
async function unmount(){
  if(pending){
    clearTimeout(pending.timer);
    pending.reject(Error('CW 3D surface unmounted during projection mount'));
    pending=null;
  }
  window.removeEventListener('message',report);
  frame?.remove();frame=null;loaded=null;currentSource=null;
}
export const Cw3dSurface=Object.freeze({
  id:'cw3d',label:'CW 3D',hidden:false,
  mount,activate,deactivate,unmount,
});
