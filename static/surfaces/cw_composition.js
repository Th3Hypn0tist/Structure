// Structure composes WebSVG and S3D as independent renderers of one CW source.
// The two renderers retain their own presentation state; the server CWEditorStore
// remains the only canonical writer. No DOM/canvas geometry is converted to CW.
import {Cw2dSurface} from './cw2d.js';
import {Cw3dSurface} from './cw3d.js';

let panel=null,style=null,controls=null,divider=null;
let drag=null,splitPercent=50;
const SPLIT_KEY='structure.composition.split.v1';
let mode='split',mounted=false,active=false;
let requestedKey=null,loadedKey=null,loadedRevision=null;
let serial=Promise.resolve();
let lastSelectionSignature=null;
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
function twoDSelection(event){
  const detail=event.detail;
  if(!active||!detail?.source_id||!Array.isArray(detail.entity_refs))return;
  const signature=JSON.stringify([detail.source_id,[...detail.entity_refs].sort()]);
  if(signature===lastSelectionSignature)return;
  lastSelectionSignature=signature;
  Cw3dSurface.selectEntities(detail.source_id,detail.entity_refs);
}
function threeDSelection(event){
  const detail=event.detail;
  const editor=Cw2dSurface.editor();
  if(!active||!detail?.source_id||editor?.source?.id!==detail.source_id
    ||!Array.isArray(detail.entity_refs))return;
  const refs=new Set(detail.entity_refs.filter(ref=>editor.navigation?.byRef.has(ref)));
  const signature=JSON.stringify([detail.source_id,[...refs].sort()]);
  if(signature===lastSelectionSignature)return;
  lastSelectionSignature=signature;
  editor.selected=refs;
  editor.selectedProperty=null;
  editor.selectedLink=null;
  editor.render();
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
  if(divider)divider.hidden=(mode!=='split');
  stage.classList.toggle('structure-composition-split',mode==='split');
  stage.classList.toggle('structure-composition-three',mode==='3d');
  stage.style.setProperty('--structure-2d-width',splitPercent+'%');
  for(const button of controls?.querySelectorAll('button[data-view-mode]')??[])
    button.setAttribute('aria-pressed',String(button.dataset.viewMode===mode));
  if(persist)try{localStorage.setItem(MODE_KEY,mode)}catch{}
  if(mode!=='2d')void sync3d(editorSource());
}
function resizeSplit(next,{persist=true}={}){
  if(!Number.isFinite(next))return;
  splitPercent=Math.max(20,Math.min(80,next));
  const stage=Cw2dSurface.editor()?.stage;
  stage?.style.setProperty('--structure-2d-width',splitPercent+'%');
  divider?.setAttribute('aria-valuenow',String(Math.round(splitPercent)));
  if(persist)try{localStorage.setItem(SPLIT_KEY,String(splitPercent))}catch{}
}
function createDivider(stage){
  divider=document.createElement('div');
  divider.className='structure-composition-divider';
  divider.tabIndex=0;
  divider.setAttribute('role','separator');
  divider.setAttribute('aria-label','Resize 2D and 3D projection views');
  divider.setAttribute('aria-orientation','vertical');
  divider.setAttribute('aria-valuemin','20');
  divider.setAttribute('aria-valuemax','80');
  divider.setAttribute('aria-valuenow',String(splitPercent));
  const move=event=>{
    if(!drag||drag.pointerId!==event.pointerId)return;
    const bounds=stage.getBoundingClientRect();
    if(!bounds.width)return;
    resizeSplit(100*(event.clientX-bounds.left)/bounds.width,{persist:false});
  };
  const finish=event=>{
    if(!drag||drag.pointerId!==event.pointerId)return;
    drag=null;
    if(divider.hasPointerCapture(event.pointerId))
      divider.releasePointerCapture(event.pointerId);
    resizeSplit(splitPercent);
  };
  divider.addEventListener('pointerdown',event=>{
    if(mode!=='split'||event.button!==0)return;
    event.preventDefault();
    drag={pointerId:event.pointerId};
    divider.setPointerCapture(event.pointerId);
  });
  divider.addEventListener('pointermove',move);
  divider.addEventListener('pointerup',finish);
  divider.addEventListener('pointercancel',finish);
  divider.addEventListener('keydown',event=>{
    if(mode!=='split')return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      resizeSplit(splitPercent+(event.key==='ArrowRight'?2:-2));
    }
  });
  return divider;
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
  stage.append(createDivider(stage));
  editor.toolbar.append(createControls());
  await Cw3dSurface.mount({container:panel});
  window.addEventListener('structure:cw2d:source',sourceUpdated);
  window.addEventListener('structure:cw2d:selection',twoDSelection);
  window.addEventListener('structure:cw3d:selection',threeDSelection);
  window.addEventListener('structure:cw3d:revision',threeDUpdated);
  try{
    const saved=localStorage.getItem(MODE_KEY);
    if(validMode(saved))mode=saved;
    const storedSplit=Number(localStorage.getItem(SPLIT_KEY));
    if(Number.isFinite(storedSplit)&&storedSplit>=20&&storedSplit<=80)
      splitPercent=storedSplit;
  }catch{}
  resizeSplit(splitPercent,{persist:false});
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
  window.removeEventListener('structure:cw2d:selection',twoDSelection);
  window.removeEventListener('structure:cw3d:selection',threeDSelection);
  window.removeEventListener('structure:cw3d:revision',threeDUpdated);
  await Cw3dSurface.unmount();
  await Cw2dSurface.unmount();
  controls?.remove();divider?.remove();panel?.remove();style?.remove();
  controls=null;divider=null;drag=null;panel=null;style=null;mounted=false;
  requestedKey=null;loadedKey=null;loadedRevision=null;
  lastSelectionSignature=null;
}
export const CwCompositionSurface=Object.freeze({
  id:'cw-composition',label:'CW composition',
  mount,activate,deactivate,unmount,mode:()=>mode,setMode,
});
