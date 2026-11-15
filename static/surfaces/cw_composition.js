// Structure workspace: ONE spatial scene containing planar 2D and 3D
// Projection instances from the same canonical CW source. WebSVG is a
// separate authoring view, not a concurrent canvas or spatial overlay.
// Server CWEditorStore remains the sole canonical writer.
import {Cw2dSurface} from './cw2d.js';
import {Cw3dSurface} from './cw3d.js';
import {createSpatialControls} from './spatial_controls.js';

const SOURCE='structure:cw2d:source';
const TWO_SELECTION='structure:cw2d:selection';
const THREE_SELECTION='structure:cw3d:selection';
const REVISION='structure:cw3d:revision';
const CREATE_PROJECTION='structure:spatial-projection-create';
const ENTITY_INTENT='structure:cw3d:entity-intent';
let mounted=false,active=false;
let panel=null,style=null,controls=null;
let lastKey=null,lastRevision=null;
let pending=Promise.resolve(),serial=0;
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
  if(!active||!source)return;
  const key=keyOf(source);
  const token=++serial;
  pending=pending.catch(()=>{}).then(async()=>{
    if(token!==serial||!active)return;
    const changed=key!==lastKey;
    if(!changed&&lastRevision===source.source_revision)return;
    if(changed)Cw2dSurface.editor()?.cancelLinkIntent();
    // The source is revision-conditional at the canonical writer. A stale
    // renderer acknowledgment must never be treated as the accepted CW.
    // One bounded refresh handles a representation request racing a commit.
    let result=changed
      ?await Cw3dSurface.activate(source)
      :await Cw3dSurface.refreshSource();
    if(token!==serial||!active)return;
    if(result?.source_revision!==source.source_revision){
      result=await Cw3dSurface.refreshSource();
      if(token!==serial||!active)return;
    }
    if(result?.source_revision!==source.source_revision)
      throw Error('Spatial CW revision mismatch: accepted '+
        source.source_revision+', rendered '+String(result?.source_revision));
    lastKey=key;
    lastRevision=source.source_revision;
    // Read the one canonical selection at the point the spatial renderer
    // becomes ready; do not reapply a stale copied 2D/3D selection.
    const editor=Cw2dSurface.editor();
    if(editor?.source?.id===source.source_id)
      Cw3dSurface.selectEntities(source.source_id,
        editor.canonicalSelection().entity_refs,source.source_revision);
    await controls?.refresh();
  }).catch(e=>error(e,'cw_spatial_source_sync'));
  return pending;
}
function onSource(event){
  if(!event.detail?.source_id)return;
  void synchronize();
}
function onTwoSelection(event){
  const selection=event.detail;
  const editor=Cw2dSurface.editor();
  if(!active||selection?.source_id!==editor?.source?.id
    ||selection.source_revision!==editor.sourceRevision
    ||lastKey!==keyOf(editorSource())
    ||lastRevision!==selection.source_revision
    ||!Array.isArray(selection.entity_refs))return;
  Cw3dSurface.selectEntities(selection.source_id,selection.entity_refs,
    selection.source_revision);
}
function onThreeSelection(event){
  const selection=event.detail;
  const editor=Cw2dSurface.editor();
  if(!active||!editor?.navigation
    ||editor.source?.id!==selection?.source_id
    ||selection?.source_revision!==editor.sourceRevision
    ||lastKey!==keyOf(editorSource())
    ||lastRevision!==editor.sourceRevision
    ||!Array.isArray(selection.entity_refs))return;
  const selected=new Set(selection.entity_refs.filter(ref=>
    editor.navigation.byRef.has(ref)));
  // Selection is canonical-identity scoped; each renderer may show several
  // representations of the same Entity. Do not feed the remote selection
  // straight back to S3D or reset the active Projection instance.
  // The active spatial instance may have changed even when the selected
  // canonical Entity set did not (same Entity rendered by two Projections).
  void controls?.refresh();
  // Exact Property/Link targets are only changed by a direct authored
  // identity gesture, never by an asynchronous renderer-node echo.
  if(editor.selectedProperty||editor.selectedLink)return;
  if(selected.size===editor.selected.size
    &&[...selected].every(ref=>editor.selected.has(ref)))return;
  editor.selectCanonical({entity_refs:[...selected]},{publish:false});
}
async function onCreateProjection(){
  if(!active)return;
  try{
    const state=await Cw3dSurface.spatialCommand('state');
    const selected=state.instances?.find(item=>
      item.id===state.active_instance_id);
    await Cw3dSurface.spatialCommand('create',{
      dimensionality:selected?.dimensionality??'2d',
    });
    await controls?.refresh();
  }catch(e){error(e,'cw_spatial_projection_create');}
}
function onEntityIntent(event){
  const intent=event.detail;
  const editor=Cw2dSurface.editor();
  if(!active||!editor?.source?.id
    ||intent?.source_id!==editor.source.id
    ||intent?.source_revision!==editor.sourceRevision
    ||lastKey!==keyOf(editorSource())
    ||lastRevision!==editor.sourceRevision)return;
  const pos=intent.position;
  if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return;
  const position={x:pos.x,y:pos.y};
  if(intent.kind==='cancel'){
    editor.cancelLinkIntent();
    editor.showStatus('Canonical Link gesture cancelled');
    return;
  }
  if(intent.kind==='clear'){
    editor.cancelLinkIntent();
    editor.selectCanonical({entity_refs:[]},{publish:false});
    return;
  }
  if(intent.kind==='background'){
    editor.cancelLinkIntent();
    editor.menu.open({
      kind:'choices',title:'Spatial CW actions',position,
      choices:[
        {id:'create',label:'Create canonical Entity'},
        {id:'actions',label:'CW Actions'},
        {id:'projection',label:'Add spatial Projection'},
      ],
      onChoose:choice=>{
        if(choice.id==='create')editor.openCanonicalEntityCreate();
        else if(choice.id==='actions')editor.openCanonicalActions(position);
        else if(choice.id==='projection')void onCreateProjection();
        return false;
      },
    });
    return;
  }
  const ref=intent.entity_ref;
  const kind=intent.target_kind??'entity';
  const owner=typeof ref==='string'?editor.navigation?.byRef.get(ref):null;
  if(!owner||!['entity','property','link','state_value'].includes(kind))return;
  const propertyRef=intent.property_ref;
  const property=kind!=='entity'
    ?owner.properties?.find(p=>p.id===propertyRef):null;
  if(kind!=='entity'&&(!property
    ||(kind==='link')!==(property.property_type_ref==='link')))return;
  const endpoint=kind==='entity'
    ?{type:'main',entity_ref:ref}
    :{type:'prop',entity_ref:ref,property_ref:propertyRef,
      target_kind:kind==='state_value'?'state_value':'schema_property'};
  const address=ref+(kind==='entity'?'':'/'+propertyRef);
  if(kind==='link'&&Array.isArray(intent.link_candidates)){
    const backing=[...new Map(intent.link_candidates.filter(item=>
      typeof item?.owner_entity_ref==='string'
      &&typeof item?.property_ref==='string'
      &&editor.navigation.byRef.get(item.owner_entity_ref)?.properties
        ?.some(p=>p.id===item.property_ref
          &&p.property_type_ref==='link'))
      .map(item=>[JSON.stringify([item.owner_entity_ref,item.property_ref]),item]))
      .values()];
    if(backing.length>1){
      editor.cancelLinkIntent();
      editor.inspectCrossProjectionLink(backing,
        {clientX:position.x,clientY:position.y});
      return;
    }
  }
  // VALUE is a simulation target, never an independent canonical Property.
  if(kind==='state_value'&&editor.linkGesture.mode==='idle'){
    editor.selectCanonical({
      entity_refs:[],property:{entity_ref:ref,property_ref:propertyRef},
    },{publish:false});
    if(intent.kind==='primary'){
      editor.openRuntimeValueEditor(ref,propertyRef);
      return;
    }
  }
  if(intent.kind==='primary'&&editor.linkGesture.mode==='rewire'){
    const rewire=editor.linkGesture.rewire;
    const current=editor.links().find(link=>
      link.owner_entity_ref===rewire.owner_entity_ref
      &&link.property_ref===rewire.property_ref);
    if(current?.link_type_ref==='state_bind'
      &&rewire.endpoint==='target'&&endpoint.target_kind!=='state_value'){
      editor.showStatus('StateBind requires an explicit VALUE target, not a Schema Property row');
      return;
    }
    editor.beginAnchorLink(endpoint,intent.projection_instance_id??null,
      {clientX:position.x,clientY:position.y});
    return;
  }
  if(intent.kind==='primary'&&editor.linkGesture.mode==='link'){
    const decision=editor.linkGesture.offer(endpoint);
    editor.cancelLinkIntent();
    if(decision.kind==='cancelled'){
      editor.showStatus('Canonical Link selection cancelled');
      return;
    }
    if(decision.kind==='link')
      editor.openLinkMenu(decision.source,decision.target,
        {clientX:position.x,clientY:position.y});
    return;
  }
  if(intent.kind!=='primary'&&intent.kind!=='context')return;
  if(intent.kind==='context')editor.cancelLinkIntent();
  // Change the shared Inspector selection without repainting the hidden
  // WebSVG canvas or inventing a second Property/Link selection store.
  editor.selectCanonical({
    entity_refs:kind==='entity'?[ref]:[],
    property:kind==='property'||kind==='state_value'
      ?{entity_ref:ref,property_ref:propertyRef}:null,
    link:kind==='link'
      ?{entity_ref:ref,property_ref:propertyRef}:null,
  },{publish:false});
  if(intent.kind==='primary')return;
  const choices=[
    {id:'inspect',label:'Inspect '+(kind==='state_value'?'simulation VALUE'
      :kind==='entity'?'Entity':kind==='link'?'Link':'Property'),
      detail:kind==='state_value'?'View-only runtime target':'Exact canonical identity'},
    {id:'actions',label:'CW Actions',detail:'Shared canonical authoring'},
    ...(!['link','state_value'].includes(kind)?[
      {id:'link',label:'Link from '+(kind==='entity'?'Entity':'Property'),
        detail:'Choose an exact destination'}]:[]),
    ...(kind==='state_value'?[{id:'value',label:'Edit simulation VALUE',
      detail:'Noncanonical runtime state only'}]:[]),
    ...(kind==='property'&&owner.status!=='locked'
      &&property.status!=='locked'?[
        {id:'edit',label:'Edit Property',detail:'Canonical owner-scoped mutation'},
        {id:'delete',label:'Delete Property',detail:'Canonical mutation'},
      ]:[]),
    ...(kind==='link'&&owner.status!=='locked'
      &&property.status!=='locked'?[
        {id:'edit-link',label:'Edit Link metadata'},
        {id:'rewire',label:'Rewire Link endpoint'},
        {id:'delete-link',label:'Delete Link'},
      ]:[]),
  ];
  editor.menu.open({
    kind:'choices',
    title:(kind==='state_value'?'Simulation VALUE':'Canonical '+kind)
      +' · '+address,position,
    choices,
    onChoose:choice=>{
      if(choice.id==='inspect')editor.renderDetails();
      else if(choice.id==='actions')editor.openCanonicalActions(position);
      else if(choice.id==='link'){
        editor.cancelLinkIntent();
        editor.linkGesture.armSource(endpoint,intent.projection_instance_id??null);
        editor.showStatus('Link source '+address+
          ' · click a destination Entity or Property to choose a pinned Link Ruleset');
      }else if(choice.id==='value')
        editor.openRuntimeValueEditor(ref,propertyRef);
      else if(choice.id==='edit')
        editor.editCanonicalProperty(ref,propertyRef);
      else if(choice.id==='delete')
        editor.deleteCanonicalProperty(ref,propertyRef);
      else if(choice.id==='edit-link')
        editor.openLinkMetadataEdit();
      else if(choice.id==='rewire')
        editor.openLinkRewire();
      else if(choice.id==='delete-link')
        editor.confirmLinkDelete();
      return false;
    },
  });
}
function onSpatialEscape(event){
  if(!active||event.key!=='Escape'||event.defaultPrevented)return;
  if(event.target?.closest?.('input,textarea,select,[contenteditable]'))
    return;
  const editor=Cw2dSurface.editor();
  if(editor?.linkGesture.mode!=='idle'){
    editor.cancelLinkIntent();
    editor.showStatus('Canonical Link gesture cancelled');
  }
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
  editor.stage.append(panel);
  await Cw3dSurface.mount({container:panel});
  controls=createSpatialControls({
    read:()=>Cw3dSurface.spatialCommand('state'),
    execute:(command,args)=>Cw3dSurface.spatialCommand(command,args),
    onError:error,
  });
  editor.stage.prepend(controls.root);
  controls.root.addEventListener('structure:canonical-actions',event=>{
    const editor=Cw2dSurface.editor();
    if(editor?.source?.id)editor.openCanonicalActions(event.detail?.position??null);
  });
  window.addEventListener(SOURCE,onSource);
  window.addEventListener(TWO_SELECTION,onTwoSelection);
  window.addEventListener(THREE_SELECTION,onThreeSelection);
  window.addEventListener(REVISION,onRevision);
  window.addEventListener(CREATE_PROJECTION,onCreateProjection);
  window.addEventListener(ENTITY_INTENT,onEntityIntent);
  window.addEventListener('keydown',onSpatialEscape);
  mounted=true;
}
async function activate(context=null){
  if(!mounted)await mount();
  active=true;
  await Cw2dSurface.activate(context);
  const editor=Cw2dSurface.editor();
  if(!editor?.stage)throw Error('Structure CW stage is not mounted');
  editor.stage.classList.add('structure-spatial-active');
  editor.overview.hidden=true;
  editor.viewControls.hidden=true;
  document.documentElement.dataset.structureViewMode='spatial';
  panel.hidden=false;
  // S3D owns the view settings; the 2D editor supplies only shared
  // Navigation/Inspector and canonical transactions, not another canvas.
  // Selection changes never overwrite user-authored spatial layout.
  await synchronize();
}
async function deactivate(){
  active=false;++serial;Cw2dSurface.editor()?.cancelLinkIntent();
  await Cw3dSurface.deactivate();
  await Cw2dSurface.deactivate();
  document.documentElement.dataset.structureViewMode='';
}
async function unmount(){
  if(!mounted)return;
  await deactivate();
  window.removeEventListener(SOURCE,onSource);
  window.removeEventListener(TWO_SELECTION,onTwoSelection);
  window.removeEventListener(THREE_SELECTION,onThreeSelection);
  window.removeEventListener(REVISION,onRevision);
  window.removeEventListener(CREATE_PROJECTION,onCreateProjection);
  window.removeEventListener(ENTITY_INTENT,onEntityIntent);
  window.removeEventListener('keydown',onSpatialEscape);
  await Cw3dSurface.unmount();
  await Cw2dSurface.unmount();
  panel?.remove();controls?.root.remove();style?.remove();
  panel=null;controls=null;style=null;
  mounted=false;lastKey=null;lastRevision=null;
}
export const CwCompositionSurface=Object.freeze({
  id:'cw-composition',label:'CW spatial workspace',
  mount,activate,deactivate,unmount,
});
