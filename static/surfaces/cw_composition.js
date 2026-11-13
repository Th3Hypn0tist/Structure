// Structure composes WebSVG and S3D as independent renderers of one CW source.
// The two renderers retain their own presentation state; the server CWEditorStore
// remains the only canonical writer. No DOM/canvas geometry is converted to CW.
import {Cw2dSurface} from './cw2d.js';
import {Cw3dSurface} from './cw3d.js';
import {exactSpatialCorrespondence,stageLocalPoint,normalizedViewportPoint}
  from '../cw/spatial_composition.js';

let panel=null,style=null,controls=null,divider=null,overlayGrip=null;
let guideLayer=null,guideObserver=null,guideFrame=0,guideToggle=null;
let s3dAnchors=[],guideEnabled=true;
let sizeGrip=null,viewportObserver=null;
let drag=null,splitPercent=50;
let overlay={right:18,bottom:18,width:44,height:65};
const OVERLAY_KEY='structure.composition.overlay.v1';
const SPLIT_KEY='structure.composition.split.v1';
let mode='split',mounted=false,active=false;
let requestedKey=null,loadedKey=null,loadedRevision=null;
let initialSelectionPending=false;
let serial=Promise.resolve();
let lastSelectionSignature=null,lastViewSignature=null;
let syncEpoch=0;
const MODE_KEY='structure.composition.mode.v1';
const GUIDES_KEY='structure.composition.guides.v1';
const SVG_NS='http://www.w3.org/2000/svg';
const report=(error,context='structure_composition')=>{
  window.dispatchEvent(new CustomEvent('structure:error',{
    detail:{context,message:error?.message??String(error)},
  }));
};
const validMode=value=>['2d','3d','split','overlay'].includes(value);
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
  if(!mounted||!active||!info||mode==='2d')return;
  const key=sourceKey(info);
  if(!force&&key===loadedKey&&info.source_revision===loadedRevision){
    if(initialSelectionPending){
      initialSelectionPending=false;
      const editor=Cw2dSurface.editor();
      if(editor?.source?.id===info.source_id)
        Cw3dSurface.selectEntities(info.source_id,[...editor.selected]);
    }
    return;
  }
  const epoch=++syncEpoch;
  return queued(async()=>{
    if(epoch!==syncEpoch||!active)return;
    if(key!==loadedKey){
      requestedKey=key;
      const result=await Cw3dSurface.activate(info);
      loadedKey=key;
      loadedRevision=result?.source_revision??info.source_revision;
      lastViewSignature=JSON.stringify([info.source_id,info.projection]);
      initialSelectionPending=true;
    }else{
      const result=await Cw3dSurface.refreshSource();
      loadedRevision=result?.source_revision??info.source_revision;
    }
    if(initialSelectionPending){
      initialSelectionPending=false;
      const editor=Cw2dSurface.editor();
      if(editor?.source?.id===info.source_id)
        Cw3dSurface.selectEntities(info.source_id,[...editor.selected]);
    }
    scheduleGuides();
  });
}
function sourceUpdated(event){
  const info=event.detail;
  if(!info?.source_id||!info.source_revision)return;
  // Screen anchors are presentation-local and must never leak across source
  // identities, including when two packages reuse the same Entity ids.
  const previousSource=Cw3dSurface.source()?.source_id;
  if(previousSource!==info.source_id){
    s3dAnchors=[];
    lastSelectionSignature=null;
    lastViewSignature=null;
    loadedRevision=null;
    initialSelectionPending=true;
    scheduleGuides();
  }
  // The source id is the only semantic identity crossing the view boundary.
  // Any revision change reloads the S3D projection from the accepted server.
  if(mode!=='2d')void sync3d(editorSource());
}
function scheduleGuides(){
  if(guideFrame||!active||!guideLayer)return;
  guideFrame=requestAnimationFrame(()=>{
    guideFrame=0;
    drawGuides();
  });
}
function websvgAnchors(sourceId){
  const editor=Cw2dSurface.editor();
  if(editor?.source?.id!==sourceId)return [];
  const stageBounds=editor.stage.getBoundingClientRect();
  const result=[];
  const refs=editor.selected;
  if(!refs?.size)return result;
  for(const node of editor.overview.querySelectorAll(
    '.cw2d-composition-node[data-canonical-ref]')){
    const ref=node.dataset.canonicalRef;
    if(!refs.has(ref))continue;
    const box=node.getBoundingClientRect();
    if(!box.width||!box.height)continue;
    const point=stageLocalPoint(box.left+box.width/2,
      box.top+box.height/2,stageBounds);
    result.push({entity_ref:ref,
      projection_instance_id:node.dataset.projectionInstances??null,
      ...point});
  }
  return result;
}
function drawGuides(){
  if(!guideLayer)return;
  guideLayer.replaceChildren();
  const editor=Cw2dSurface.editor();
  const currentSource=editor?.source?.id;
  if(!active||!guideEnabled||!currentSource||mode==='2d'||mode==='3d'
    ||panel?.hidden||editor.overview?.hidden)return;
  const frame=Cw3dSurface.frame();
  if(!frame)return;
  const stageBounds=editor.stage.getBoundingClientRect();
  const stageWidth=editor.stage.clientWidth;
  const stageHeight=editor.stage.clientHeight;
  if(stageWidth<=0||stageHeight<=0)return;
  guideLayer.setAttribute('viewBox',
    '0 0 '+stageWidth+' '+stageHeight);
  const viewport=frame.getBoundingClientRect();
  if(!viewport.width||!viewport.height)return;
  const three=[];
  for(const point of s3dAnchors){
    if(typeof point.entity_ref!=='string')continue;
    const mapped=normalizedViewportPoint(point.x,point.y,
      viewport,stageBounds);
    if(!mapped)continue;
    three.push({...mapped,entity_ref:point.entity_ref,
      projection_instance_id:point.projection_instance_id});
  }
  const pairs=exactSpatialCorrespondence(
    websvgAnchors(currentSource),three);
  for(const pair of pairs){
    const line=document.createElementNS(SVG_NS,'line');
    line.setAttribute('x1',pair.websvg.x);
    line.setAttribute('y1',pair.websvg.y);
    line.setAttribute('x2',pair.s3d.x);
    line.setAttribute('y2',pair.s3d.y);
    line.setAttribute('class','structure-spatial-correspondence');
    const tooltip=document.createElementNS(SVG_NS,'title');
    tooltip.textContent=pair.entity_ref+' · WebSVG / S3D';
    line.append(tooltip);
    guideLayer.append(line);
    for(const point of [pair.websvg,pair.s3d]){
      const dot=document.createElementNS(SVG_NS,'circle');
      dot.setAttribute('cx',point.x);
      dot.setAttribute('cy',point.y);
      dot.setAttribute('r','4');
      dot.setAttribute('class','structure-spatial-correspondence-anchor');
      guideLayer.append(dot);
    }
  }
}
function spatialAnchorsUpdated(event){
  const source=event.detail?.source_id;
  if(source!==Cw2dSurface.editor()?.source?.id)return;
  const anchors=event.detail?.anchors;
  s3dAnchors=Array.isArray(anchors)?anchors:[];
  scheduleGuides();
}
function twoDView(event){
  const detail=event.detail;
  if(!active||!detail?.source_id||!detail.projection
    ||detail.source_id!==Cw3dSurface.source()?.source_id)return;
  const signature=JSON.stringify([detail.source_id,detail.projection]);
  if(signature===lastViewSignature)return;
  lastViewSignature=signature;
  Cw3dSurface.updateView(detail.source_id,detail.projection);
}
function twoDSelection(event){
  const detail=event.detail;
  if(!active||!detail?.source_id||!Array.isArray(detail.entity_refs))return;
  const signature=JSON.stringify([detail.source_id,[...detail.entity_refs].sort()]);
  scheduleGuides();
  if(signature===lastSelectionSignature)return;
  lastSelectionSignature=signature;
  const current=editorSource();
  if(mode==='2d'||!current||loadedKey!==sourceKey(current)){
    initialSelectionPending=true;
    return;
  }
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
  scheduleGuides();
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
  stage.classList.toggle('structure-composition-overlay',mode==='overlay');
  stage.style.setProperty('--structure-2d-width',splitPercent+'%');
  applyOverlay();
  scheduleGuides();
  for(const button of controls?.querySelectorAll('button[data-view-mode]')??[])
    button.setAttribute('aria-pressed',String(button.dataset.viewMode===mode));
  if(persist)try{localStorage.setItem(MODE_KEY,mode)}catch{}
  if(mode!=='2d')void sync3d(editorSource());
  else s3dAnchors=[];
}
function resizeSplit(next,{persist=true}={}){
  if(!Number.isFinite(next))return;
  splitPercent=Math.max(20,Math.min(80,next));
  const stage=Cw2dSurface.editor()?.stage;
  stage?.style.setProperty('--structure-2d-width',splitPercent+'%');
  divider?.setAttribute('aria-valuenow',String(Math.round(splitPercent)));
  if(persist)try{localStorage.setItem(SPLIT_KEY,String(splitPercent))}catch{}
  scheduleGuides();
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
function overlayViewport(){
  const stage=Cw2dSurface.editor()?.stage;
  const box=stage?.getBoundingClientRect();
  return {width:Math.max(1,box?.width??1),
    height:Math.max(1,(box?.height??1)-
      (Cw2dSurface.editor()?.viewControls?.getBoundingClientRect().height??0))};
}
function applyOverlay(){
  if(!panel)return;
  const view=overlayViewport();
  overlay.width=Math.max(25,Math.min(85,overlay.width));
  overlay.height=Math.max(25,Math.min(90,overlay.height));
  const w=view.width*overlay.width/100;
  const h=view.height*overlay.height/100;
  overlay.right=Math.max(0,Math.min(view.width-w,overlay.right));
  overlay.bottom=Math.max(0,Math.min(view.height-h,overlay.bottom));
  panel.style.setProperty('--structure-overlay-right',overlay.right+'px');
  panel.style.setProperty('--structure-overlay-bottom',overlay.bottom+'px');
  panel.style.setProperty('--structure-overlay-width',overlay.width+'%');
  panel.style.setProperty('--structure-overlay-height',overlay.height+'%');
  scheduleGuides();
}
function persistOverlay(){
  try{localStorage.setItem(OVERLAY_KEY,JSON.stringify(overlay))}catch{}
}
function startOverlayHandle(node,kind){
  let origin=null;
  node.addEventListener('pointerdown',event=>{
    if(mode!=='overlay'||event.button!==0)return;
    event.preventDefault();
    event.stopPropagation();
    origin={id:event.pointerId,x:event.clientX,y:event.clientY,
      values:{...overlay},view:overlayViewport()};
    node.setPointerCapture(event.pointerId);
  });
  node.addEventListener('pointermove',event=>{
    if(!origin||origin.id!==event.pointerId)return;
    const dx=event.clientX-origin.x;
    const dy=event.clientY-origin.y;
    const start=origin.values;
    if(kind==='move'){
      overlay.right=start.right-dx;
      overlay.bottom=start.bottom-dy;
    }else{
      // Bottom-left resize; the panel remains anchored by right/bottom.
      overlay.width=start.width-100*dx/origin.view.width;
      overlay.height=start.height-100*dy/origin.view.height;
    }
    applyOverlay();
  });
  for(const type of ['pointerup','pointercancel'])
    node.addEventListener(type,event=>{
      if(!origin||origin.id!==event.pointerId)return;
      origin=null;
      if(node.hasPointerCapture(event.pointerId))
        node.releasePointerCapture(event.pointerId);
      applyOverlay();
      persistOverlay();
    });
}
function createOverlayHandles(){
  overlayGrip=document.createElement('div');
  overlayGrip.className='structure-composition-grip';
  overlayGrip.textContent='S3D · move';
  overlayGrip.title='Drag to move the spatial viewport';
  overlayGrip.setAttribute('aria-label','Move 3D viewport');
  startOverlayHandle(overlayGrip,'move');
  sizeGrip=document.createElement('div');
  sizeGrip.className='structure-composition-size-grip';
  sizeGrip.title='Drag to resize the spatial viewport';
  sizeGrip.setAttribute('aria-label','Resize 3D viewport');
  startOverlayHandle(sizeGrip,'resize');
  panel.append(overlayGrip,sizeGrip);
}
function createControls(){
  controls=document.createElement('nav');
  controls.className='structure-composition-controls';
  controls.setAttribute('aria-label','Structure composition');
  for(const [id,label] of [['2d','2D'],['split','2D + 3D'],['overlay','Overlay'],['3d','3D']]){
    const button=document.createElement('button');
    button.type='button';button.textContent=label;button.dataset.viewMode=id;
    button.addEventListener('click',()=>setMode(id));
    controls.append(button);
  }
  guideToggle=document.createElement('button');
  guideToggle.type='button';
  guideToggle.textContent='Guides';
  guideToggle.title='Show exact canonical Entity correspondences between renderers';
  guideToggle.setAttribute('aria-pressed',String(guideEnabled));
  guideToggle.addEventListener('click',()=>{
    guideEnabled=!guideEnabled;
    guideToggle.setAttribute('aria-pressed',String(guideEnabled));
    try{localStorage.setItem(GUIDES_KEY,String(guideEnabled))}catch{}
    scheduleGuides();
  });
  controls.append(guideToggle);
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
  guideLayer=document.createElementNS(SVG_NS,'svg');
  guideLayer.setAttribute('class','structure-spatial-guides');
  guideLayer.setAttribute('aria-hidden','true');
  stage.append(guideLayer);
  stage.append(panel);
  createOverlayHandles();
  stage.append(createDivider(stage));
  editor.toolbar.append(createControls());
  const resizeTop=()=>{
    stage.style.setProperty('--structure-view-top',
      editor.viewControls.getBoundingClientRect().height+'px');
    applyOverlay();
  };
  viewportObserver=new ResizeObserver(resizeTop);
  viewportObserver.observe(editor.viewControls);
  viewportObserver.observe(stage);
  guideObserver=new MutationObserver(scheduleGuides);
  guideObserver.observe(editor.overview,{childList:true,subtree:true,
    attributes:true,attributeFilter:['transform','viewBox']});
  resizeTop();
  await Cw3dSurface.mount({container:panel});
  window.addEventListener('structure:cw2d:source',sourceUpdated);
  window.addEventListener('structure:cw2d:view',twoDView);
  window.addEventListener('structure:cw2d:selection',twoDSelection);
  window.addEventListener('structure:cw3d:selection',threeDSelection);
  window.addEventListener('structure:cw3d:revision',threeDUpdated);
  window.addEventListener('structure:cw3d:spatial-anchors',spatialAnchorsUpdated);
  try{
    const saved=localStorage.getItem(MODE_KEY);
    if(validMode(saved))mode=saved;
    const storedSplit=Number(localStorage.getItem(SPLIT_KEY));
    if(Number.isFinite(storedSplit)&&storedSplit>=20&&storedSplit<=80)
      splitPercent=storedSplit;
    const savedGuides=localStorage.getItem(GUIDES_KEY);
    if(savedGuides==='false')guideEnabled=false;
    guideToggle.setAttribute('aria-pressed',String(guideEnabled));
    const savedOverlay=JSON.parse(localStorage.getItem(OVERLAY_KEY)||'null');
    if(savedOverlay&&typeof savedOverlay==='object'
      &&['right','bottom','width','height'].every(key=>
        Number.isFinite(savedOverlay[key])))
      overlay={...savedOverlay};
  }catch{}
  resizeSplit(splitPercent,{persist:false});
  applyOverlay();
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
  window.removeEventListener('structure:cw2d:view',twoDView);
  window.removeEventListener('structure:cw2d:selection',twoDSelection);
  window.removeEventListener('structure:cw3d:selection',threeDSelection);
  window.removeEventListener('structure:cw3d:revision',threeDUpdated);
  window.removeEventListener('structure:cw3d:spatial-anchors',spatialAnchorsUpdated);
  await Cw3dSurface.unmount();
  await Cw2dSurface.unmount();
  viewportObserver?.disconnect();viewportObserver=null;
  guideObserver?.disconnect();guideObserver=null;
  if(guideFrame)cancelAnimationFrame(guideFrame);
  guideFrame=0;
  guideLayer?.remove();guideLayer=null;
  controls?.remove();divider?.remove();overlayGrip?.remove();
  sizeGrip?.remove();panel?.remove();style?.remove();
  controls=null;divider=null;overlayGrip=null;sizeGrip=null;
  drag=null;panel=null;style=null;mounted=false;
  requestedKey=null;loadedKey=null;loadedRevision=null;
  lastSelectionSignature=null;lastViewSignature=null;
  initialSelectionPending=false;
  s3dAnchors=[];
}
export const CwCompositionSurface=Object.freeze({
  id:'cw-composition',label:'CW composition',
  mount,activate,deactivate,unmount,mode:()=>mode,setMode,
});
