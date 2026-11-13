// Structure workspace: ONE spatial scene containing planar 2D and 3D
// Projection instances from the same canonical CW source. WebSVG is a
// separate authoring view, not a concurrent canvas or spatial overlay.
// Server CWEditorStore remains the sole canonical writer.
import {Cw2dSurface} from './cw2d.js';
import {Cw3dSurface} from './cw3d.js';

const MODE_KEY='structure.composition.mode.v2';
const SOURCE='structure:cw2d:source';
const VIEW='structure:cw2d:view';
const TWO_SELECTION='structure:cw2d:selection';
const THREE_SELECTION='structure:cw3d:selection';
const REVISION='structure:cw3d:revision';
let mounted=false,active=false;
let mode='spatial';
let panel=null,style=null,controls=null;
let lastKey=null,lastRevision=null,latestSelection=null;
let pending=Promise.resolve(),serial=0;
const validMode=value=>value==='spatial'||value==='authoring';
const error=(failure,context)=>{
  window.dispatchEvent(new CustomEvent('structure:error',{
    detail:{context,message:failure?.message??String(failure)},
  }));
};
function editorSource(){
  const editor=Cw2dSurface.editor();
  if(!editor?.source?.id||!editor.sourceRevision)return null;
  return {
    source_id:editor.source.id,
    source_name:editor.source.name,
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
    },
  };
}
function keyOf(source){
  return JSON.stringify([source.source_id,source.ruleset_context]);
}
async function synchronize(){
  const source=editorSource();
  if(!active||mode!=='spatial'||!source)return;
  const key=keyOf(source);
  const token=++serial;
  pending=pending.catch(()=>{}).then(async()=>{
    if(token!==serial||!active||mode!=='spatial')return;
    const changed=key!==lastKey;
    if(!changed&&lastRevision===source.source_revision)return;
    const result=changed
      ?await Cw3dSurface.activate(source)
      :await Cw3dSurface.refreshSource();
    if(token!==serial||!active)return;
    lastKey=key;
    lastRevision=result?.source_revision??source.source_revision;
    Cw3dSurface.selectEntities(source.source_id,
      latestSelection?.source_id===source.source_id
        ?latestSelection.entity_refs
        :[...Cw2dSurface.editor().selected]);
  }).catch(e=>error(e,'cw_spatial_source_sync'));
  return pending;
}
function setMode(next,{persist=true}={}){
  if(!validMode(next))throw Error('Unknown Structure view mode');
  mode=next;
  const editor=Cw2dSurface.editor();
  if(!panel||!editor)return;
  editor.stage.classList.toggle('structure-spatial-active',mode==='spatial');
  panel.hidden=mode!=='spatial';
  editor.overview.hidden=mode==='spatial';
  editor.viewControls.hidden=mode==='spatial';
  document.documentElement.dataset.structureViewMode=mode;
  for(const button of controls.querySelectorAll('button[data-view-mode]'))
    button.setAttribute('aria-pressed',
      String(button.dataset.viewMode===mode));
  if(persist)try{localStorage.setItem(MODE_KEY,mode)}catch{}
  // Hiding an already mounted renderer does not destroy its accepted source
  // identity. Re-entering spatial mode must not leave the iframe hidden.
  if(mode==='spatial')void synchronize();
}
function onSource(event){
  if(!event.detail?.source_id)return;
  if(mode==='spatial')void synchronize();
}
function onView(event){
  if(!active||mode!=='spatial'||!event.detail?.source_id)return;
  if(Cw3dSurface.source()?.source_id!==event.detail.source_id)return;
  // View settings are presentation hints only. They never copy CW data.
  Cw3dSurface.updateView(event.detail.source_id,event.detail.projection);
}
function onTwoSelection(event){
  const selection=event.detail;
  if(!selection?.source_id||!Array.isArray(selection.entity_refs))return;
  latestSelection=selection;
  if(active&&mode==='spatial')
    Cw3dSurface.selectEntities(selection.source_id,selection.entity_refs);
}
function onThreeSelection(event){
  const selection=event.detail;
  const editor=Cw2dSurface.editor();
  if(!active||mode!=='spatial'||!editor?.navigation
    ||editor.source?.id!==selection?.source_id
    ||!Array.isArray(selection.entity_refs))return;
  const selected=new Set(selection.entity_refs.filter(ref=>
    editor.navigation.byRef.has(ref)));
  if(selected.size===editor.selected.size
    &&[...selected].every(ref=>editor.selected.has(ref)))return;
  editor.selected=selected;
  editor.selectedProperty=null;
  editor.selectedLink=null;
  editor.render();
}
function onRevision(event){
  const source=event.detail;
  if(!source?.source_revision||!source.source_id)return;
  const editor=Cw2dSurface.editor();
  if(editor?.source?.id!==source.source_id
    ||editor.sourceRevision===source.source_revision
    ||editor.isCommitting)return;
  void Cw2dSurface.refreshAccepted()
    .catch(e=>error(e,'cw_spatial_revision_refresh'));
}
function buttons(){
  controls=document.createElement('nav');
  controls.className='structure-composition-controls';
  controls.setAttribute('aria-label','Structure view');
  for(const [id,label] of [
    ['spatial','Spatial · 2D + 3D'],
    ['authoring','WebSVG authoring'],
  ]){
    const button=document.createElement('button');
    button.type='button';button.textContent=label;
    button.dataset.viewMode=id;
    button.addEventListener('click',()=>setMode(id));
    controls.append(button);
  }
  return controls;
}
async function mount(){
  if(mounted)return;
  await Cw2dSurface.mount();
  const editor=Cw2dSurface.editor();
  if(!editor?.stage)throw Error('Structure authoring stage unavailable');
  style=document.createElement('link');
  style.rel='stylesheet';
  style.href='/static/surfaces/composition.css';
  document.head.append(style);
  panel=document.createElement('section');
  panel.className='structure-spatial-scene';
  panel.setAttribute('aria-label',
    'Shared spatial scene: planar and volumetric canonical CW Projections');
  panel.hidden=true;
  editor.stage.append(panel);
  editor.toolbar.append(buttons());
  await Cw3dSurface.mount({container:panel});
  window.addEventListener(SOURCE,onSource);
  window.addEventListener(VIEW,onView);
  window.addEventListener(TWO_SELECTION,onTwoSelection);
  window.addEventListener(THREE_SELECTION,onThreeSelection);
  window.addEventListener(REVISION,onRevision);
  // Old split/overlay preferences are intentionally ignored. They represent
  // a rejected composition design, not this spatial workspace.
  try{
    const saved=localStorage.getItem(MODE_KEY);
    if(validMode(saved))mode=saved;
  }catch{}
  mounted=true;
}
async function activate(context=null){
  if(!mounted)await mount();
  active=true;
  await Cw2dSurface.activate(context);
  setMode(mode,{persist:false});
}
async function deactivate(){
  active=false;++serial;
  await Cw3dSurface.deactivate();
  await Cw2dSurface.deactivate();
  document.documentElement.dataset.structureViewMode='';
}
async function unmount(){
  if(!mounted)return;
  await deactivate();
  window.removeEventListener(SOURCE,onSource);
  window.removeEventListener(VIEW,onView);
  window.removeEventListener(TWO_SELECTION,onTwoSelection);
  window.removeEventListener(THREE_SELECTION,onThreeSelection);
  window.removeEventListener(REVISION,onRevision);
  await Cw3dSurface.unmount();
  await Cw2dSurface.unmount();
  panel?.remove();controls?.remove();style?.remove();
  panel=null;controls=null;style=null;
  mounted=false;lastKey=null;lastRevision=null;latestSelection=null;
}
export const CwCompositionSurface=Object.freeze({
  id:'cw-composition',label:'CW spatial workspace',
  mount,activate,deactivate,unmount,mode:()=>mode,setMode,
});
