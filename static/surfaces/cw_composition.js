// Structure composes WebSVG and S3D as independent renderers of one CW source.
// The two renderers retain their own presentation state; the server CWEditorStore
// remains the only canonical writer. No DOM/canvas geometry is converted to CW.
import {Cw2dSurface} from './cw2d.js';
import {Cw3dSurface} from './cw3d.js';

let panel=null,style=null,controls=null;
let mode='split',mounted=false,active=false;
let requestedKey=null,loadedKey=null,loadedRevision=null;
let serial=Promise.resolve();
let syncEpoch=0;
const MODE_KEY='structure.composition.mode.v1';
const report=(error,context='structure_composition')=>{
  window.dispatchEvent(new CustomEvent('structure:error',{
    detail:{context,message:error?.message??String(error)},
  }));
};
const validMode=value=>['2d','3d','split'].includes(value);
function editorSource(){
  const editor=Cw2dSurface.editor();
  return editor?.source?.id&&editor.sourceRevision
    ?{source_id:editor.source.id,source_name:editor.source.name,
      source_revision:editor.sourceRevision,
      ruleset_context:editor.rulesetContext,
      projection:{
        focus_ref:editor.focus,
        topology_ref:editor.workingTopology,
        generation_depth:editor.focusView().generations??null,
        hidden_link_types:{...(editor.hiddenLinkTypes??{})},
        events_visible:editor.eventsVisible!==false,
        structure_tree_visible:editor.structureTreeVisible!==false,
        vertical_sort:editor.verticalSort??'structure_tree',
      }}
    :null;
}
function queued(task){
  serial=serial.catch(()=>{}).then(task);
  serial.catch(error=>report(error));
  return serial;
}
function sourceKey(info){
  return JSON.stringify([info.source_id,info.ruleset_context]);
}
async function sync3d(info,{force=false}={}){
  if(!mounted||!active||!info)return;
  const key=sourceKey(info);
  if(!force&&key===loadedKey&&info.source_revision===loadedRevision)return;
  const epoch=++syncEpoch;
  return queued(async()=>{
    if(epoch!==syncEpoch||!active)return;
    if(key!==loadedKey){
      requestedKey=key;
      const result=await Cw3dSurface.activate(info);
      loadedKey=key;
      loadedRevision=result?.source_revision??info.source_revision;
    }else{
      const result=await Cw3dSurface.refreshSource();
      loadedRevision=result?.source_revision??info.source_revision;
    }
  });
}
function sourceUpdated(event){
  const info=event.detail;
  if(!info?.source_id||!info.source_revision)return;
  // The source id is the only semantic identity crossing the view boundary.
  // Any revision change reloads the S3D projection from the accepted server.
  void sync3d(editorSource());
}
function threeDUpdated(event){
  const info=event.detail;
  const editor=Cw2dSurface.editor();
  if(!info?.source_id||editor?.source?.id!==info.source_id)return;
  if(info.source_revision===editor.sourceRevision)return;
  void queued(async()=>{
    // Do not overwrite an in-flight canonical edit. A subsequent accepted
    // editor commit or explicit Reload resolves the revision conflict.
    if(editor.isCommitting)return;
    await Cw2dSurface.refreshAccepted();
    loadedRevision=info.source_revision;
  });
}
function setMode(next,{persist=true}={}){
  if(!validMode(next))throw Error('Unknown composition view: '+next);
  mode=next;
  const stage=Cw2dSurface.editor()?.stage;
  if(!stage||!panel)return;
  stage.dataset.compositionMode=mode;
  document.documentElement.dataset.structureViewMode=mode;
  const overview=Cw2dSurface.editor()?.overview;
  if(overview)overview.hidden=(mode==='3d');
  panel.hidden=(mode==='2d');
  stage.classList.toggle('structure-composition-split',mode==='split');
  stage.classList.toggle('structure-composition-three',mode==='3d');
  for(const button of controls?.querySelectorAll('button[data-view-mode]')??[])
    button.setAttribute('aria-pressed',String(button.dataset.viewMode===mode));
  if(persist)try{localStorage.setItem(MODE_KEY,mode)}catch{}
  if(mode!=='2d')void sync3d(editorSource());
}
function createControls(){
  controls=document.createElement('nav');
  controls.className='structure-composition-controls';
  controls.setAttribute('aria-label','Structure composition');
  for(const [id,label] of [['2d','2D'],['split','2D + 3D'],['3d','3D']]){
    const button=document.createElement('button');
    button.type='button';button.textContent=label;button.dataset.viewMode=id;
    button.addEventListener('click',()=>setMode(id));
    controls.append(button);
  }
  return controls;
}
async function mount(){
  if(mounted)return;
  await Cw2dSurface.mount();
  const editor=Cw2dSurface.editor();
  const stage=editor?.stage;
  if(!stage)throw Error('Canonical 2D stage is not mounted');
  style=document.createElement('link');
  style.rel='stylesheet';style.href='/static/surfaces/composition.css';
  document.head.append(style);
  panel=document.createElement('section');
  panel.className='structure-composition-three-panel';
  panel.setAttribute('aria-label','Structure S3D spatial projection');
  panel.hidden=true;
  stage.append(panel);
  editor.toolbar.append(createControls());
  await Cw3dSurface.mount({container:panel});
  window.addEventListener('structure:cw2d:source',sourceUpdated);
  window.addEventListener('structure:cw3d:revision',threeDUpdated);
  try{
    const saved=localStorage.getItem(MODE_KEY);
    if(validMode(saved))mode=saved;
  }catch{}
  mounted=true;
}
async function activate(context=null){
  if(!mounted)await mount();
  await Cw2dSurface.activate(context);
  active=true;
  setMode(mode,{persist:false});
  await sync3d(editorSource());
}
async function deactivate(){
  active=false;
  ++syncEpoch;
  await Cw3dSurface.deactivate();
  await Cw2dSurface.deactivate();
  document.documentElement.dataset.structureViewMode='';
}
async function unmount(){
  if(!mounted)return;
  await deactivate();
  window.removeEventListener('structure:cw2d:source',sourceUpdated);
  window.removeEventListener('structure:cw3d:revision',threeDUpdated);
  await Cw3dSurface.unmount();
  await Cw2dSurface.unmount();
  controls?.remove();panel?.remove();style?.remove();
  controls=null;panel=null;style=null;mounted=false;
  requestedKey=null;loadedKey=null;loadedRevision=null;
}
export const CwCompositionSurface=Object.freeze({
  id:'cw-composition',label:'CW composition',
  mount,activate,deactivate,unmount,mode:()=>mode,setMode,
});
