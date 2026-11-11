// Isolated legacy 3D renderer. Semantic authority remains the server CW
// source shared with CW2D; the iframe receives only its exact source id.
let frame=null;
let loaded=null;
let currentSource=null;
const RESULT='structure:cw3d:mount-result';

function report(event){
  if(event.source!==frame?.contentWindow||event.origin!==location.origin
    ||event.data?.type!==RESULT)return;
  window.dispatchEvent(new CustomEvent('structure:cw3d:status',{
    detail:{ok:event.data.ok===true,
      message:String(event.data.message??''),source_id:event.data.source_id},
  }));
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
  frame.contentWindow?.postMessage({
    type:'structure:cw3d:mount-source',...currentSource,
  },location.origin);
}
async function deactivate(){if(frame)frame.hidden=true;}
async function unmount(){
  window.removeEventListener('message',report);
  frame?.remove();frame=null;loaded=null;currentSource=null;
}
export const Cw3dSurface=Object.freeze({
  id:'cw3d',label:'CW 3D',hidden:false,
  mount,activate,deactivate,unmount,
});
