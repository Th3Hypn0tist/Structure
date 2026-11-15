// Structure CW-first 2D surface.
// Canonical authority: server CWEditorStore. WebSVG only renders and handles geometry.
import '../structure_brand.js';
import '../webgui/context_menu.js';
import { svg } from '../websvg/svg.js';
import { WebSvgAnchors } from '../websvg/anchors.js';
import { fitViewToNodes, wheelZoomAtCursor } from '../websvg/viewport.js';
import { DEFAULT_MOUSE_PREFERENCES, loadMousePreferences,
  saveMousePreferences } from '../cw/mouse_preferences.js';
import {
  projectWebSvgLayout,WEB_SVG_PROJECTIONS,LEGACY_GENERAL_VIEW_ID,
  isRestorableWebSvgProjection,parseBoundTime
} from '../websvg/layout/projections.js';
import { cwNavigation } from '../cw/navigation.js';
import {GENERAL_CONTEXT,CW_RULESET_CONTEXT,rulesetContextAvailable,
  displayDocument,displayLinks,displayProjectionModel,assertRulesetMutation,
  mentionsLogic
} from '../cw/ruleset_scope.js';
import { RuntimeValueStore } from '../cw/runtime_value_store.js';
import { CwTargetExportRegistry } from '../cw/target_export.js';
import { createFlowSimulation,stepFlowSimulation,simulationChoices,
  simulationSnapshot,applySimulatedStateSource } from '../cw/flow_simulator.js';
import { verticalSortSources } from '../cw/vertical_sort.js';
import { navigationRelations, navigationCandidates } from '../cw/surgical_navigation.js';
import { CwProjectionInstances } from '../cw/projection_instances.js';
import { projectionOverviewScene, renderProjectionComposition }
  from '../cw/projection_overview.js';
import { ProjectionOverviewInteraction } from '../cw/overview_interaction.js';
import { structureTreeNodes, structureTreeView, canonicalLinkHierarchyView }
  from '../cw/hierarchy_projection.js';
import { inspectCanonicalLinks, visibleCanonicalLinks }
  from '../cw/link_projection.js';
import { commitCwOperation } from './operations.js';
import { createDependencyLink, deleteCanonicalLink, batchDependencyOnProvider,
  batchCanonicalLinks,createCanonicalLink, rewireCanonicalLink }
  from '../cw/link_authoring.js';
import {availableCanonicalLinkCandidates,availableCanonicalLinkBatchRules}
  from '../cw/link_candidates.js';
import {canonicalLinkProperty,editableCanonicalLink,
  prepareCanonicalLinkMetadataEdit} from '../cw/link_management.js';
import {prepareCanonicalEntityMutations,
  prepareCanonicalEntity,prepareCanonicalProperty}
  from '../cw/entity_property.js';
import {canonicalActions,dispatchCanonicalAction} from '../cw/action_model.js';
import {CanonicalLinkGesture,sameGestureEndpoint} from '../cw/link_gesture.js';
import {normalizeCanonicalSelection,canonicalSelectionKey,
  reconcileCanonicalSelection} from '../cw/selection_identity.js';
import {webSvgTopology} from '../cw/projection_render_policy.js';
import {availableCanonicalPropertyBatchChoices,prepareCanonicalPropertyBatch}
  from '../cw/property_batch.js';
import { linkTopologyView } from '../cw/topology.js';
import { modelClosureView } from '../cw/model_projection.js';
import { availableFlowProfiles, createFlowNodeByType,
  compatibleFlowChildProfiles } from '../cw/flow_node_authoring.js';
import { preflightEntityMerge } from '../cw/merge_preflight.js';
import { prepareSafeEntityMerge } from '../cw/merge_authoring.js';
import { analyzeMergePropertyConflicts, resolveMergePropertyConflicts } from '../cw/merge_conflicts.js';
import {flowVisualProfile,flowLinkVisual,flowProjectionDiagnostics} from '../cw/flow_projection.js';
import {projectBehavior} from '../cw/behavior_projection.js';
import { createGeneral, renameGeneral, deleteLeafGeneral, duplicateLeafGeneral, reorderMember } from '../cw/authoring.js';
import { readZipEntries } from '../core/zip_reader.js';
import { cwPackageEntries, cwPayloadEntries } from '../core/cw_package.js';

const VIEW_KEY = 'structure.cw2d.views.v1';
const ACTIVE_KEY = 'structure.cw2d.active.v1';
const PRESET_KEY = 'structure.cw2d.presets.v1';
const SIDES = WebSvgAnchors.SIDES;
const clone = value => structuredClone(value);
const DEFAULT_STATUS = 'Open a canonical CW package (.cwpkg)';
const requestJson = async (url, body) => {
  const response = await fetch(url, body == null ? { cache: 'no-store' } : {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.error || `HTTP ${response.status}`);
  return result;
};
function visualEndpoint(value) {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return null;
  if (typeof value.entity_ref === 'string') return value.entity_ref;
  return null;
}
const encode = value => JSON.stringify(value);
const control = (label, onClick, title = '') => {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = label;
  if (title) button.title = title;
  button.addEventListener('click', onClick);
  return button;
};
const point = (node, side) => WebSvgAnchors.anchorPoint(node, side);

export class StructureCwEditor {
  constructor(root) {
    this.root = root;
    // All global event subscriptions belong to one mounted CW surface.
    // Unmounting must not leave another hidden editor handling shortcuts.
    this.lifecycle=new AbortController();
    this.cw = null;
    this.source = null;
    this.catalog = null;
    this.linkIndex = [];
    this.navigation = null;
    this.rulesetContext=GENERAL_CONTEXT;
    this.displayCw=null;
    this.fullProjectionModel=null;
    this.sourceRevision=null;
    this.focus = null;
    this.page = 0;
    this.selected = new Set();
    this.lastPublishedSelection=null;
    this.lastPublishedView=null;
    this.selectedProperty = null;
    this.selectedLink = null;
    this.lastCanvasClick=null;
    this.linkGesture=new CanonicalLinkGesture();
    this.showLinkLines = true;
    this.linkTypeFilter = '*';
    this.hiddenLinkTypes = {};
    this.structureTreeVisible = true;
    this.eventsVisible = true;
    this.verticalSort = 'structure_tree';
    this.navSearch = '';
    this.navigationCursor = null;
    this.navigationParentContext = null;
    this.workingTopology = 'members';
    this.projectionType = 'hierarchy';
    this.projections=new CwProjectionInstances();
    this.runtimeValues=new RuntimeValueStore();
    this.targetExports=new CwTargetExportRegistry();
    this.flowSimulation=null;
    this.projectionModel=null;
    this.virtualNodes=new Map();
    this.primaryLinkTypeRef = null; // Layout selector; distinct from working topology.
    this.undoStack = [];
    this.redoStack = [];
    this.isCommitting = false;
    this.layout = null;
    this.views = new Map();
    this.presets = new Map();
    this.view = { x: 0, y: 0, zoom: 1 };
    this.mousePreferences=loadMousePreferences();
    this.gesture = null;
    this.linkStart = null;
    this.onError = null;
    this.setup();
    this.restoreViews();
    this.restorePresets();
    this.showStatus(DEFAULT_STATUS);
  }

  setup() {
    this.root.replaceChildren();
    this.root.className = 'structure-cw2d';
    this.toolbar = document.createElement('header');
    this.toolbar.className = 'cw2d-toolbar';
    this.title = document.createElement('structure-brand');
    this.openButton = control('Open', () => this.picker.click(), 'Open .cwpkg');
    this.saveButton = control('Save', () => void this.save(), 'Export canonical .cwpkg');
    this.reloadButton=control('Reload CW',()=>void this.reloadAcceptedSource(),
      'Discard stale local history and read the currently accepted package');
    this.targetExportButton=control('Target Export',()=>this.openTargetExport(),
      'Generate derived artifacts through a registered target adapter; no execution');
    this.actionsButton=control('Actions',()=>this.openCanonicalActions(),
      'Context-aware canonical CW operations (WebSVG and S3D)');
    this.newButton = control('+ General', () => this.openCreate());
    this.flowNodeButton = control('+ FlowNode',()=>this.openFlowNodeCreate(),
      'Create a canonical FlowNode from an existing declared profile');
    this.flowNodeButton.hidden=true;
    this.addButton=control('+ Add',()=>this.openAddMenu(),
      'Create a canonical node or a new presentation Projection');
    this.renameButton = control('Rename', () => this.rename());
    this.duplicateButton = control('Duplicate', () => this.duplicate());
    this.deleteButton = control('Delete', () => this.delete());
    this.batchLinkButton=control('Multi Link',()=>this.openBatchLink(),
      'Create exact canonical Links for selected Entities');
    this.batchPropertyButton=control('Batch Property',()=>
      this.openBatchPropertyEdit(),
      'Set one explicit owner-local Property value on multiple canonical Entities');
    this.mergeCheckButton=control('Merge Check',()=>this.openMergePreflight(),
      'Inspect canonical Entity conflicts and references, no mutation');
    this.mergeButton=control('Merge',()=>this.openMerge(),
      'Merge two canonical Entities after explicit direction and conflict checks');
    this.undoButton = control('Undo', () => void this.undo());
    this.redoButton = control('Redo', () => void this.redo());
    this.settingsButton=control('Settings',()=>this.openMouseSettings());
    this.rulesetContextLabel=document.createElement('label');
    this.rulesetContextLabel.className='cw2d-ruleset-context';
    this.rulesetContextLabel.textContent='Context ';
    this.rulesetContextSelect=document.createElement('select');
    this.rulesetContextSelect.setAttribute('aria-label','CW Ruleset scope');
    for(const [id,label] of [
      [GENERAL_CONTEXT,'General'],[CW_RULESET_CONTEXT,'CW Ruleset']]){
      const opt=document.createElement('option');
      opt.value=id;opt.textContent=label;this.rulesetContextSelect.append(opt);
    }
    this.rulesetContextSelect.value=GENERAL_CONTEXT;
    this.rulesetContextSelect.addEventListener('change',()=>{
      this.selectRulesetContext(this.rulesetContextSelect.value);
    });
    this.rulesetContextLabel.append(this.rulesetContextSelect);
    this.alignButton = control('Reset Layout', () => this.align(), 'Clear this view’s authored positions after confirmation');
    this.projectionSelect = document.createElement('select');
    this.projectionSelect.className = 'cw2d-projection-select';
    this.projectionSelect.setAttribute('aria-label','2D projection');
    for(const item of WEB_SVG_PROJECTIONS){
      const option=document.createElement('option');
      option.value=item.id;option.textContent=item.label;
      this.projectionSelect.append(option);
    }
    this.projectionSelect.value=this.projectionType;
    this.projectionSelect.addEventListener('change',()=>{
      this.setProjection(this.projectionSelect.value);
    });
    this.generationLabel=document.createElement('label');
    this.generationLabel.className='cw2d-generations';
    this.generationLabel.append(document.createTextNode('Generations ↓'));
    this.generationSelect=document.createElement('select');
    this.generationSelect.setAttribute('aria-label','Generations downward');
    for(let depth=0;depth<=8;depth++){
      const option=document.createElement('option');
      option.value=String(depth);
      option.textContent=String(depth);
      this.generationSelect.append(option);
    }
    this.generationSelect.value='1';
    this.generationSelect.disabled=true;
    this.generationSelect.addEventListener('change',()=>{
      if(!this.source||this.workingTopology==='model')return;
      const count=Number(this.generationSelect.value);
      if(!Number.isInteger(count)||count<0||count>8)return;
      this.focusView().generations=count;
      this.page=0;
      this.persistView();
      this.saveActiveSource();
      this.render();
    });
    this.generationLabel.append(this.generationSelect);
    this.presetsButton = control('Presets', () => this.openPresets());
    this.linksButton = control('Links: ON', () => {
      this.showLinkLines = !this.showLinkLines;
      this.linksButton.textContent = this.showLinkLines ? 'Links: ON' : 'Links: OFF';
      this.saveActiveSource();this.render();
    }, 'Toggle the explicit canonical Link Property overlay');
    this.resetButton=control('Center',()=>this.overviewInteraction.center(),
      'Center all Projections on the same canvas without changing zoom');
    this.fitButton=control('Fit',()=>this.overviewInteraction.fit(),
      'Fit all Projections of the same CW on the canvas');
    this.picker = document.createElement('input');
    Object.assign(this.picker, { type:'file', accept:'.cwpkg,application/zip', hidden:true });
    this.picker.addEventListener('change', async () => {
      try { if (this.picker.files[0]) await this.openPackage(this.picker.files[0]); }
      catch (error) { this.report(error, 'cw_import'); }
      finally { this.picker.value=''; }
    });
    // Global toolbar owns only document-level actions. Creation and
    // selection-dependent operations belong to Navigation / Inspector.
    this.toolbar.append(this.title,this.openButton,this.actionsButton,this.reloadButton,
      this.saveButton,this.targetExportButton,this.undoButton,this.redoButton,this.rulesetContextLabel,this.settingsButton,this.picker);
    this.status = document.createElement('span'); this.status.className = 'cw2d-status';
    this.toolbar.append(this.status);

    this.shell = document.createElement('div'); this.shell.className='cw2d-shell';
    this.nav = document.createElement('aside'); this.nav.className='cw2d-navigation';
    this.stage = document.createElement('section'); this.stage.className='cw2d-stage';
    this.viewControls = document.createElement('div');
    this.viewControls.className = 'cw2d-view-controls';
    const projectionLabel=document.createElement('label');
    projectionLabel.className='cw2d-control-label';
    projectionLabel.textContent='Projection';
    this.projectionInstanceSelect=document.createElement('select');
    this.projectionInstanceSelect.setAttribute('aria-label','Projection instance');
    this.projectionInstanceSelect.addEventListener('change',()=>{
      this.selectProjectionInstance(this.projectionInstanceSelect.value);
    });
    projectionLabel.append(this.projectionInstanceSelect);
    this.projectionAddButton=control('+ Projection',()=>this.openProjectionCreate());
    this.projectionRemoveButton=control('Remove Projection',()=>this.removeProjectionInstance());
    this.projectionVisibilityButton=control('Hide Projection',()=>{
      if(!this.source)return;
      try{
        const active=this.projections.active(this.source.id);
        if(!active)return;
        this.projections.update(this.source.id,{visible:active.visible===false});
        this.render();
      }catch(error){this.report(error,'projection_visibility');}
    },'Toggle only the selected Projection on this shared canvas');
    this.projectionEqualButton=control('== Selected',()=>{
      if(!this.source)return;
      const instance=this.projections.active(this.source.id);
      const enabled=instance.collapseEqual!==true;
      this.projections.update(this.source.id,{collapseEqual:enabled});
      this.render();
      const participating=this.projections.list(this.source.id).filter(p=>
        p.visible!==false&&p.collapseEqual===true).length;
      this.showStatus('== '+instance.name+': '+(enabled?'ON':'OFF')+
        (enabled&&participating<2?' · another participating Projection required':''));
    },'== applies to this Projection only; two or more must participate');
    this.projectionEqualAllButton=control('== All visible',()=>{
      if(!this.source)return;
      const instances=this.projections.list(this.source.id)
        .filter(p=>p.visible!==false);
      if(instances.length<2)return this.showStatus(
        '== requires two or more visible Projections');
      const enabled=!instances.every(p=>p.collapseEqual===true);
      for(const instance of instances){
        this.projections.updateInstance(this.source.id,instance.id,{
          collapseEqual:enabled,
        });
      }
      this.render();
      this.showStatus('== '+(enabled?'enabled':'disabled')+
        ' for all '+instances.length+' visible Projections');
    },'Explicit batch toggle: exact identities across all visible Projections');
    this.viewControls.append(projectionLabel,this.projectionAddButton,
      this.projectionRemoveButton,this.projectionVisibilityButton,
      this.projectionEqualButton,this.projectionEqualAllButton);
    const hierarchyLabel=document.createElement('label');
    hierarchyLabel.className='cw2d-control-label';
    hierarchyLabel.textContent='Hierarchy';
    this.hierarchySelect=document.createElement('select');
    this.hierarchySelect.className='cw2d-filter';
    this.hierarchySelect.setAttribute('aria-label','Hierarchy topology');
    this.hierarchySelect.addEventListener('change',()=>{
      this.selectWorkingTopology(this.hierarchySelect.value);
    });
    hierarchyLabel.append(this.hierarchySelect);
    const sortLabel=document.createElement('label');
    sortLabel.className='cw2d-control-label';
    sortLabel.textContent='Vertical Sort';
    this.verticalSortSelect=document.createElement('select');
    this.verticalSortSelect.className='cw2d-filter';
    this.verticalSortSelect.setAttribute('aria-label','Vertical Sort topology');
    this.verticalSortSelect.addEventListener('change',()=>{
      if(!this.source)return;
      this.verticalSort=this.verticalSortSelect.value;
      this.saveActiveSource();
      this.render();
    });
    sortLabel.append(this.verticalSortSelect);
    // Projection layout is an instance property, never a canonical node type.
    const viewLabel=document.createElement('label');
    viewLabel.className='cw2d-layout-label';
    viewLabel.append(document.createTextNode('Layout '),this.projectionSelect);
    this.viewLayoutLabel=null;
    this.layoutSideButtons=new Map();
    const layoutSides=document.createElement('span');
    layoutSides.className='cw2d-sides';
    for(const side of SIDES){
      const button=control(side,()=>this.setAnchorSide(side));
      this.layoutSideButtons.set(side,button);
      layoutSides.append(button);
    }
    this.layoutButton=control('Layout settings',()=>this.openLayoutSettings());
    // Four-way navigation follows the selected hierarchy, not visual proximity.
    const navigationButtons=document.createElement('span');
    navigationButtons.className='cw2d-hierarchy-navigation';
    for(const [direction,symbol] of [
      ['left','←'],['up','↑'],['down','↓'],['right','→']]){
      const button=control(symbol,()=>this.navigateDirectional(direction),
        'Navigate '+direction+' in the active hierarchy');
      navigationButtons.append(button);
    }
    this.viewControls.append(hierarchyLabel,sortLabel,navigationButtons,viewLabel,this.generationLabel,
      layoutSides,this.layoutButton,this.presetsButton,this.linksButton,this.alignButton);
    const cameraControls=document.createElement('span');
    cameraControls.className='cw2d-camera-controls';
    cameraControls.append(this.fitButton,this.resetButton);
    this.viewControls.append(cameraControls);
    this.stage.append(this.viewControls);
    // There is exactly one mounted canvas. One CW owns every Projection
    // instance; the select merely scopes controls and the Inspector.
    this.stage.classList.add('cw2d-shared-mode');
    this.overview=document.createElement('section');
    this.overview.className='cw2d-overview';
    this.overview.setAttribute('aria-label','Canonical CW Projection canvas');
    this.stage.append(this.overview);
    this.svg=svg('svg',{class:'cw2d-composition-svg',
      viewBox:'-1100 -760 2200 1520',role:'img',
      'aria-label':'Canonical CW · all Projections'});
    this.overview.append(this.svg);
    // Keep existing editor layout calculations and view-state controls, but
    // do not mount a second, competing SVG canvas.
    this.world=svg('g',{class:'cw2d-world'});
    this.overviewInteraction=new ProjectionOverviewInteraction(this);
    this.details = document.createElement('aside'); this.details.className='cw2d-details';
    this.shell.append(this.nav,this.stage,this.details);
    this.root.append(this.toolbar,this.shell);
    this.menu=document.createElement('webgui-context-menu');
    this.root.append(this.menu);
    this.overview.addEventListener('contextmenu',event=>{
      event.preventDefault();
      if(event.target===this.svg||event.target===this.overview)
        this.openAddMenu({x:event.clientX,y:event.clientY});
    });
    this.overview.addEventListener('dblclick',event=>{
      if(event.target!==this.svg&&event.target!==this.overview
        &&!event.target.closest?.('.cw2d-composition-frame'))return;
      event.preventDefault();
      this.openProjectionPalette({x:event.clientX,y:event.clientY});
    });
    window.addEventListener('keydown', event => {
      // The old keyboard listener is global; without a surface guard it
      // edits CW2D while CW3D is active or a dialog has focus.
      if(this.root.hidden||this.root.closest('[hidden]')
        ||document.documentElement.dataset.structureSurface==='cw3d'
         ||document.documentElement.dataset.structureViewMode==='3d'
         ||document.documentElement.dataset.structureViewMode==='spatial')return;
      if (event.defaultPrevented||event.altKey||event.metaKey)return;
      if (this.menu.hasAttribute('open'))return;
      if (event.target.closest?.('input,textarea,select,button,[contenteditable]'))return;
      if (!event.ctrlKey&&!event.shiftKey&&this.source
        &&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
        event.preventDefault();
        this.navigateDirectional({ArrowLeft:'left',ArrowRight:'right',
          ArrowUp:'up',ArrowDown:'down'}[event.key]);
        return;
      }
      if (event.key === 'Escape') {
        this.cancelLinkIntent();
        this.cancelGesture();
      }
      if (event.key === 'Delete'||event.key === 'Backspace') {
        if(this.selectedLink)this.confirmLinkDelete();
        else this.delete();
      }
      if (event.key.toLowerCase() === 'd' && event.ctrlKey) { event.preventDefault(); this.duplicate(); }
      if (event.key.toLowerCase() === 'f' && !event.ctrlKey && !event.altKey) {
        this.overviewInteraction.fit();
      }
      if (event.ctrlKey && !event.shiftKey && event.key.toLowerCase()==='z') {
        event.preventDefault();void this.undo();
      }
      if (event.ctrlKey && ((event.shiftKey && event.key.toLowerCase()==='z')
        || event.key.toLowerCase()==='y')) {
        event.preventDefault();void this.redo();
      }
    },{signal:this.lifecycle.signal});
  }

  dispose(){
    this.lifecycle.abort();
    this.overviewInteraction?.cancel();
    this.menu?.close();
  }

  report(error, context) {
    const message = error?.message ?? String(error);
    this.showStatus(`${context}: ${message}`);
    if (typeof this.onError === 'function') this.onError(error,context);
  }
  showStatus(message) { this.status.textContent = String(message); }
  focusKey() {
    // Preserve existing hierarchy view keys for backward-compatible positions.
    const instanceId=this.projections.active(this.source?.id)?.id??'p1';
    const key=encode([this.source?.id,instanceId,this.focus,this.page,
      this.workingTopology,this.projectionType]);
    // Migrate authored positions from the former single-Projection state only.
    if(instanceId==='p1'&&!this.views.has(key)){
      const oldKey=this.projectionType==='hierarchy'
        ? this.workingTopology==='members'
          ?encode([this.source?.id,this.focus,this.page])
          :encode([this.source?.id,this.focus,this.page,this.workingTopology])
        :encode([this.source?.id,this.focus,this.page,this.workingTopology,this.projectionType]);
      if(this.views.has(oldKey))this.views.set(key,clone(this.views.get(oldKey)));
    }
    return key;
  }
  focusView() {
    const key = this.focusKey();
    if (!this.views.has(key)) this.views.set(key,{
      positions:{},nodeModes:{},offset:[0,0],side:'right',auto:true,
      layoutMode:null,arrayWidth:4,connectorType:'curved',generations:1,
    });
    return this.views.get(key);
  }
  restoreViews() {
    try {
      const previous = JSON.parse(localStorage.getItem(VIEW_KEY) || '[]');
      if (Array.isArray(previous)) this.views = new Map(previous.filter(row =>
        Array.isArray(row)&&row.length===2&&typeof row[0]==='string'&&row[1]&&typeof row[1]==='object'));
    } catch { this.views = new Map(); }
  }
  persistView() {
    try { localStorage.setItem(VIEW_KEY,JSON.stringify([...this.views])); }
    catch (error) { this.report(error,'projection_persist'); }
  }
  restorePresets(){
    try{
      const data=JSON.parse(localStorage.getItem(PRESET_KEY)||'[]');
      if(Array.isArray(data))this.presets=new Map(data.filter(item=>
        Array.isArray(item)&&item.length===2&&typeof item[0]==='string'
        &&item[1]&&typeof item[1]==='object'));
    }catch{this.presets=new Map();}
  }
  persistPresets(){
    try{localStorage.setItem(PRESET_KEY,JSON.stringify([...this.presets]));}
    catch(error){this.report(error,'preset_persist');}
  }
  openPresets(){
    if(!this.source||!this.focus)return this.showStatus('Open a CW package first');
    const prefix=[this.source.id,this.focus,this.page,this.workingTopology];
    const entries=[...this.presets.entries()].filter(([key])=>{
      try{
        const parsed=JSON.parse(key);
        return Array.isArray(parsed)&&prefix.every((v,i)=>v===parsed[i]);
      }catch{return false;}
    });
    this.menu.open({
      kind:'choices',title:'Projection presets · view only',
      choices:[
        {id:'save',label:'Save current view as preset'},
        ...entries.map(([key])=>({id:key,label:JSON.parse(key)[4]})),
      ],
      onChoose:choice=>{
        if(choice.id==='save'){
          this.menu.open({
            kind:'form',title:'Save layout preset',
            fields:[{id:'name',label:'Preset name',type:'text',value:''}],
            submitLabel:'Save',
            onSubmit:values=>{
              const name=String(values.name??'').trim();
              if(!name)return false;
              const key=encode([...prefix,name]);
              this.presets.set(key,clone(this.focusView()));
              this.persistPresets();
              this.showStatus(`Saved projection preset: ${name}`);
              return true;
            },
          });
          return false;
        }
        const selected=this.presets.get(choice.id);
        if(!selected)return false;
        this.views.set(this.focusKey(),clone(selected));
        this.persistView();this.render();
        this.showStatus(`Applied projection preset: ${JSON.parse(choice.id)[4]}`);
        return true;
      },
    });
  }
  async openPackage(file) {
    if(this.isCommitting)throw Error('Complete the CW transaction before opening another package');
    // A pending source switch excludes edits to the previous canonical CW.
    this.isCommitting=true;
    try{
      const entries = await readZipEntries(file);
      const selection = cwPackageEntries(entries);
      const sourceId = `cw:package:${crypto.randomUUID()}`;
      const result = await requestJson('/api/cw/projection',{
        source_id:sourceId,files:cwPayloadEntries(entries,selection),
      });
      this.rulesetContext=GENERAL_CONTEXT;
      this.loadCw(result.document,{id:sourceId,name:selection.name || file.name},
        {catalog:result.projection?.authoring_catalog,
          projectionModel:result.projection});
      this.showStatus(`CW loaded: ${this.cw.entities.length} Entities`);
    }finally{this.isCommitting=false;}
  }
  loadCw(document,source,{ focus=null,page=0,catalog=this.catalog,
    topology=this.workingTopology,projection=this.projectionType,
    projectionModel=this.fullProjectionModel??this.projectionModel,
    rulesetContext=this.rulesetContext }={}) {
    const changedSource=!!this.source&&this.source.id!==source.id;
    // A newly accepted canonical snapshot invalidates all outstanding
    // edit intents, even when the source identifier stays unchanged.
    this.cancelLinkIntent();
    const requestedScope=changedSource?GENERAL_CONTEXT:rulesetContext;
    const scope=requestedScope===CW_RULESET_CONTEXT
      &&rulesetContextAvailable(catalog)?CW_RULESET_CONTEXT:GENERAL_CONTEXT;
    const visibleDocument=displayDocument(document,scope);
    const nav=cwNavigation(visibleDocument);
    // A same-source accepted revision can retain selections only when their
    // exact identities still exist in the newly resolved visible CW scope.
    // Changing Ruleset context or source always discards prior selection.
    const previousSelection=!changedSource&&this.source?.id===source.id
      &&this.rulesetContext===scope&&this.navigation
      ?this.canonicalSelection():null;
    if(changedSource){
      this.flowSimulation=null;
      this.undoStack=[];this.redoStack=[];
    }
    this.cw = clone(document);
    this.rulesetContext=scope;
    this.displayCw=displayDocument(this.cw,scope);
    this.linkIndex=displayLinks(inspectCanonicalLinks(this.cw),scope);
    this.source={...source};
    this.catalog=catalog??null;
    this.flowNodeButton.hidden=!availableFlowProfiles(this.displayCw,this.catalog).length;
    this.navigation = nav;
    this.navigationCursor=null;
    this.navigationParentContext=null;
    this.fullProjectionModel=projectionModel;
    this.sourceRevision=projectionModel?.source_revision??null;
    this.projectionModel=displayProjectionModel(projectionModel,scope);
    this.virtualNodes=structureTreeNodes(this.projectionModel);
    // Some valid CW packages (including FlowNode) have FILE Entities but no ABS.
    // Focus the first *existing* canonical Entity; never materialize a fake ABS.
    this.focus=focus&&nav.byRef.has(focus)?focus:
      nav.roots[0]??nav.byRef.keys().next().value??null;
    this.projectionType=isRestorableWebSvgProjection(projection)
      ?projection:'hierarchy';
    if(this.projectionSelect)this.syncProjectionPicker();
    const restoredTopology=webSvgTopology(topology,{
      hasMembers:nav.absRefs.length>0,
    });
    this.workingTopology=(restoredTopology==='model'
      ||restoredTopology==='members'
      ||(typeof restoredTopology==='string'
        &&(restoredTopology.startsWith('link:')
          ||restoredTopology.startsWith('members:'))))
      ?restoredTopology:'members';
    if(!nav.absRefs.length&&this.workingTopology==='members')this.workingTopology='model';
    this.page = Math.max(0,Number(page)||0);
    const instances=this.projections.ensure(source.id,{
      focus:this.focus,page:this.page,
      topology:this.workingTopology,layout:this.projectionType,
      camera:this.view,showLinks:this.showLinkLines,linkFilter:this.linkTypeFilter,
      hiddenLinkTypes:this.hiddenLinkTypes,
      structureTreeVisible:this.structureTreeVisible,
      eventsVisible:this.eventsVisible,verticalSort:this.verticalSort,
    });
    // Migrate old WebSVG Tree instances to ordinary 2D topologies.
    // This changes presentation metadata only, never the canonical CW.
    for(const instance of this.projections.list(source.id)){
      if(instance.topology!=='structure_tree')continue;
      this.projections.updateInstance(source.id,instance.id,{
        topology:webSvgTopology(instance.topology,{
          hasMembers:nav.absRefs.length>0,
        }),
        focus:nav.byRef.has(instance.focus)
          ?instance.focus:this.focus,
        page:0,
      });
    }
    // Import and reload restore the source's persisted active instance.
    // A validated canonical commit preserves the already active instance.
    if(changedSource||!this.activeProjectionSource){
      this.applyProjectionInstance(this.projections.active(source.id));
    }else if(this.activeProjectionSource!==source.id){
      this.applyProjectionInstance(this.projections.active(source.id));
    }
    this.activeProjectionSource=source.id;
    const retained=reconcileCanonicalSelection(nav,previousSelection);
    this.selected=new Set(retained.entity_refs);
    this.selectedProperty=retained.property;
    this.selectedLink=retained.link;
    this.linkStart=null;
    this.saveActiveSource();
    this.render();
    window.dispatchEvent(new CustomEvent('structure:cw2d:source',{
      detail:{source_id:this.source.id,
        source_name:this.source.name,
        source_revision:this.sourceRevision,
        ruleset_context:this.rulesetContext},
    }));
  }
  selectRulesetContext(context){
    if(!this.source)return;
    if(![GENERAL_CONTEXT,CW_RULESET_CONTEXT].includes(context))return;
    if(context===CW_RULESET_CONTEXT&&!rulesetContextAvailable(this.catalog)){
      this.showStatus('CW Ruleset context is not available in this package');
      this.rulesetContextSelect.value=this.rulesetContext;
      return;
    }
    if(this.rulesetContext===context)return;
    if(this.isCommitting){
      this.showStatus('Finish the canonical transaction before changing context');
      return;
    }
    // Presentation scope changes do not commit or alter the CW document.
    this.saveActiveSource();
    // No transient edit or target selection may cross the visibility boundary.
    this.cancelLinkIntent();
    this.flowSimulation=null;
    this.gesture=null;
    this.menu.close();
    this.lastCanvasClick=null;
    this.rulesetContext=context;
    this.loadCw(this.cw,this.source,{
      focus:this.focus,page:this.page,catalog:this.catalog,
      topology:this.workingTopology,projection:this.projectionType,
      projectionModel:this.fullProjectionModel,
      rulesetContext:context,
    });
    this.showStatus(context===CW_RULESET_CONTEXT
      ?'CW Ruleset · #LOGIC available in both 2D and 3D'
      :'General · #LOGIC excluded from presentation');
  }
  saveActiveSource() {
    if (!this.source) return;
    try {
      const active=this.projections.active(this.source.id);
      const hierarchyStates={
        ...(active?.hierarchyStates??{}),
        [this.workingTopology]:{root:this.focus,page:this.page},
      };
      this.projections.update(this.source.id,{
        focus:this.focus,page:this.page,
        topology:this.workingTopology,layout:this.projectionType,
        camera:this.view,showLinks:this.showLinkLines,linkFilter:this.linkTypeFilter,
        hiddenLinkTypes:this.hiddenLinkTypes,
        structureTreeVisible:this.structureTreeVisible,eventsVisible:this.eventsVisible,
        verticalSort:this.verticalSort,hierarchyStates,
      });
      localStorage.setItem(ACTIVE_KEY,JSON.stringify({
        source:this.source,focus:this.focus,page:this.page,
        active_projection_id:this.projections.active(this.source.id)?.id,
        workingTopology:this.workingTopology,projectionType:this.projectionType,
        rulesetContext:this.rulesetContext,
      }));
      this.publishView();
    }catch(error){this.report(error,'workspace_persist');}
  }
  applyProjectionInstance(instance){
    if(!instance)return;
    const nav=this.navigation;
    this.focus=nav?.byRef.has(instance.focus)||this.virtualNodes.has(instance.focus)
      ?instance.focus:nav?.roots[0]??nav?.byRef.keys().next().value??null;
    this.page=Math.max(0,Number(instance.page)||0);
    this.workingTopology=instance.topology==='model'||instance.topology==='members'
      ||(typeof instance.topology==='string'&&(
        instance.topology.startsWith('link:')
        ||(instance.topology.startsWith('members:')&&this.projectionModel?.hierarchies
          ?.some(h=>h.kind==='members'
            &&'members:'+h.hierarchy_id===instance.topology))))
        ?instance.topology:'model';
    this.workingTopology=webSvgTopology(this.workingTopology,{
      hasMembers:!!nav?.absRefs?.length,
    });
    if((this.workingTopology==='members'||this.workingTopology.startsWith('members:'))
      &&!nav?.absRefs?.length)this.workingTopology='model';
    this.projectionType=isRestorableWebSvgProjection(instance.layout)
      ?instance.layout:'hierarchy';
    this.syncProjectionPicker();
    this.view=instance.camera&&typeof instance.camera==='object'
      ?clone(instance.camera):{x:0,y:0,zoom:1};
    this.showLinkLines=instance.showLinks!==false;
    this.linkTypeFilter=instance.linkFilter??'*';
    this.hiddenLinkTypes=clone(instance.hiddenLinkTypes??{});
    this.structureTreeVisible=instance.structureTreeVisible!==false;
    this.eventsVisible=instance.eventsVisible!==false;
    this.verticalSort=instance.verticalSort??'structure_tree';
    this.linksButton.textContent=this.showLinkLines?'Links: ON':'Links: OFF';
    if(this.workingTopology==='structure_tree'&&!this.virtualNodes.has(this.focus)
      &&!this.navigation.byRef.has(this.focus))
      this.focus=this.projectionModel?.structure_tree?.root_ref??this.focus;
    this.selected.clear();
    this.selectedLink=null;this.selectedProperty=null;this.linkStart=null;
    this.navigationCursor=null;this.navigationParentContext=null;
  }
  selectProjectionInstance(id,{preserveSelection=true}={}){
    if(!this.source)return;
    if(this.projections.active(this.source.id)?.id===id)return;
    // Focus and camera belong to the Projection instance. Exact canonical
    // selection belongs to the CW source and survives representation changes.
    const retained=preserveSelection?this.canonicalSelection():null;
    this.saveActiveSource();
    this.applyProjectionInstance(this.projections.select(this.source.id,id));
    if(retained){
      this.selected=new Set(retained.entity_refs);
      this.selectedProperty=retained.property;
      this.selectedLink=retained.link;
    }
    this.saveActiveSource();
    this.render();
  }
  openProjectionPalette(position=null){
    if(!this.source)return this.showStatus('Open a canonical CW package first');
    this.menu.open({
      kind:'choices',title:'Projection palette · existing canonical CW',
      position,
      choices:WEB_SVG_PROJECTIONS.map(record=>({
        id:record.id,label:record.label,
        detail:'New projection instance · presentation only',
      })),
      onChoose:choice=>{
        try{
          if(!WEB_SVG_PROJECTIONS.some(record=>record.id===choice.id))
            return false;
          const instance=this.projections.create(this.source.id,{
            name:WEB_SVG_PROJECTIONS.find(record=>record.id===choice.id).label,
            focus:this.focus,topology:this.workingTopology,layout:choice.id,
          });
          this.applyProjectionInstance(instance);
          this.saveActiveSource();this.render();
          this.overviewInteraction.fit();
          return true;
        }catch(error){this.report(error,'projection_palette_create');return false;}
      },
    });
  }
  canonicalActionContext(){
    const selected=[...this.selected].filter(ref=>this.navigation?.byRef.has(ref));
    const sole=selected.length===1?this.navigation.byRef.get(selected[0]):null;
    const ownerRef=this.selectedProperty?.entity_ref;
    const propertyRef=this.selectedProperty?.property_ref;
    const owner=ownerRef?this.navigation?.byRef.get(ownerRef):null;
    const property=owner?.properties?.find(p=>p.id===propertyRef);
    const focused=sole??this.navigation?.byRef.get(this.focus);
    const handlers={
      'entity.create':()=>this.openCanonicalEntityCreate(),
      'entity.delete':()=>this.delete(),
      'property.create':()=>this.openCanonicalPropertyCreate(focused.id),
      'property.edit':()=>this.editCanonicalProperty(ownerRef,propertyRef),
      'property.delete':()=>this.deleteCanonicalProperty(ownerRef,propertyRef),
      'property.batch':()=>this.openBatchPropertyEdit(),
      'link.create':()=>{
        // Spatial workspace hides the legacy SVG overview. Position the
        // existing canonical Link chooser inside the visible viewport.
        const box=this.overview.getBoundingClientRect();
        const x=box.width>0?box.left+box.width/2:window.innerWidth/2;
        const y=box.height>0?box.top+box.height/2:window.innerHeight/2;
        this.openLinkMenu({type:'main',entity_ref:selected[0]},
          {type:'main',entity_ref:selected[1]},{clientX:x,clientY:y});
      },
      'link.batch':()=>this.openBatchLink(),
      'link.manage':()=>this.openLinkMetadataEdit(),
      'merge.check':()=>this.openMergePreflight(),
      'merge.execute':()=>this.openMerge(),
      'projection.create':()=>{
        if(document.documentElement.dataset.structureViewMode==='spatial')
          window.dispatchEvent(new CustomEvent('structure:spatial-projection-create'));
        else this.openProjectionCreate();
      },
      'source.reload':()=>this.reloadAcceptedSource(),
      'source.export':()=>this.save(),
    };
    return {source_id:this.source?.id,read_only:this.source?.read_only===true,
      accepted_revision:/^[a-f0-9]{64}$/.test(this.sourceRevision??''),
      busy:this.isCommitting,selection_count:selected.length,handlers,
      capabilities:{
        nodeTypes:!!this.catalog?.node_types?.length,
        entity:sole?.entity_type_ref==='ABS'&&sole.status!=='locked',
        propertyOwner:!!focused&&focused.status!=='locked'
          &&(this.catalog?.property_rulesets??[]).some(r=>r.property_type_ref!=='link'),
        property:!!property&&property.property_type_ref!=='link'
          &&property.status!=='locked'&&owner.status!=='locked',
        links:selected.length===2&&!!this.catalog?.link_rulesets?.length,
        linkBatch:selected.length>0&&this.availableMainLinks().length>0,
        linkOwner:!!this.selectedLink,
      }};
  }
  openCanonicalActions(position=null){
    const context=this.canonicalActionContext();
    const actions=canonicalActions(context);
    if(!actions.length)return this.showStatus('No available canonical action');
    this.menu.open({
      kind:'choices',title:'Canonical CW actions',position,
      choices:actions.map(a=>({id:a.id,label:a.label,detail:a.group})),
      onChoose:choice=>{
        void dispatchCanonicalAction(choice.id,this.canonicalActionContext())
          .catch(error=>this.report(error,'cw_action'));
        return false;
      },
    });
  }
  openAddMenu(position=null){
    if(!this.source)return this.showStatus('Open a canonical CW package first');
    const choices=[
      ...(this.catalog?.node_types?.length
        ?[{id:'canonical_entity',label:'Canonical Entity · package NodeType',
          detail:'Create a real Entity using this CW package Format'}]:[]),
      ...(this.navigation.absRefs.includes(this.focus)
        ?[{id:'general',label:'General · #ABS'}]:[]),
      ...(availableFlowProfiles(this.displayCw,this.catalog).length
        ?[{id:'flownode',label:'FlowNode · canonical profile'}]:[]),
      // These are Add-node/presentation choices, NOT Projection instance types.
      // A renderer grammar is not sufficient authority to author a CW node.
      {
        id:'presentation_nodes',label:'Presentation node types',
        childTitle:'Add node / presentation type',
        children:WEB_SVG_PROJECTIONS.map(item=>({
          id:'node:'+item.id,label:item.label,
          detail:'Requires canonical authoring capability',
        })),
      },
    ];
    this.menu.open({
      kind:'choices',title:'Add new',position,
      choices,
      onChoose:choice=>{
        if(choice.id==='canonical_entity'){
          this.openCanonicalEntityCreate();return false;
        }
        if(choice.id==='general'){this.openCreate();return false;}
        if(choice.id==='flownode'){this.openFlowNodeCreate();return false;}
        if(choice.id.startsWith('node:')){
          // No silent creation of a Projection in response to Add Node.
          // A valid node-creation implementation must resolve its actual
          // canonical Entity/Property authoring contract first.
          this.showStatus('Add '+choice.label+
            ': canonical node authoring is not yet available; CW unchanged');
          return true;
        }
        return false;
      },
    });
  }
  async reloadAcceptedSource(){
    if(!this.source)return this.showStatus('Open CW before reloading');
    if(this.isCommitting)return this.showStatus(
      'Cannot reload while a canonical transaction is in progress');
    const sourceId=this.source.id;
    try{
      await this.refreshCanonicalAfterExternalAuthoring(sourceId);
      this.showStatus('CW reloaded from accepted package · stale history cleared');
    }catch(error){this.report(error,'cw_reload');}
  }
    acceptedSourceRevision(){
    if(typeof this.sourceRevision!=='string'
      ||!/^[a-f0-9]{64}$/.test(this.sourceRevision))
      throw Error('Accepted CW revision missing; reload before editing');
    return this.sourceRevision;
  }
    openCanonicalEntityCreate(){
    if(!this.source||!this.catalog?.node_types?.length)
      return this.showStatus('CW package has no authorable NodeType catalog');
    this.menu.open({
      kind:'form',title:'Create canonical Entity · package NodeType',
      fields:[
        {id:'id',label:'Canonical Entity ID',type:'text',value:''},
        {id:'name',label:'Entity name',type:'text',value:''},
        {id:'node_type',label:'Package NodeType',type:'select',
          options:this.catalog.node_types,
          value:this.catalog.node_types[0]},
        {id:'artifact_ref',label:'Artifact ref (optional)',type:'text',value:''},
      ],
      submitLabel:'Create Entity',
      onSubmit:values=>{
        const id=String(values.id??'').trim();
        const name=String(values.name??'').trim();
        const nodeType=String(values.node_type??'');
        if(!id||!name||!this.catalog.node_types.includes(nodeType)){
          this.showStatus('Entity ID, name and declared NodeType required');
          return false;
        }
        if(id.startsWith('#LOGIC:')
          &&this.rulesetContext!==CW_RULESET_CONTEXT){
          this.showStatus('#LOGIC creation requires CW Ruleset context');
          return false;
        }
        if(this.isCommitting)return false;
        const sourceId=this.source.id;
        this.isCommitting=true;
        void (async()=>{
          // Package-specific artifact ownership and validation belong to
          // the server. Do not synthesize a local Entity or Model shard.
          await commitCwOperation('create_entity',{
            source_id:sourceId,expected_revision:this.acceptedSourceRevision(),
            artifact_ref:String(values.artifact_ref??'').trim()||null,
            entity:prepareCanonicalEntity({
              id,name,entity_type_ref:nodeType,
            }),
          });
          await this.refreshCanonicalAfterExternalAuthoring(sourceId,{
            focus:id,topology:'model',
          });
          this.showStatus('Created canonical Entity '+id+
            ' · one CW Model shard · shared canvas');
        })().catch(error=>this.report(error,'cw_entity_create'))
          .finally(()=>{this.isCommitting=false;});
        return true;
      },
    });
  }
  openCanonicalPropertyCreate(ownerRef){
    const entity=this.navigation?.byRef.get(ownerRef);
    const rules=(this.catalog?.property_rulesets??[])
      .filter(rule=>rule.property_type_ref!=='link');
    if(!entity||!rules.length)return this.showStatus(
      'Exact Entity and package Property Rulesets are required');
    if(entity.id.startsWith('#LOGIC:')
      &&this.rulesetContext!==CW_RULESET_CONTEXT)
      return this.showStatus('#LOGIC authoring requires CW Ruleset context');
    this.menu.open({
      kind:'form',title:'Create owner-scoped Property · '+ownerRef,
      fields:[
        {id:'id',label:'Property ID',type:'text',value:''},
        {id:'ruleset_ref',label:'Package Ruleset',type:'select',
          options:rules.map(rule=>({
            value:rule.id,label:rule.id+' · '+rule.property_type_ref,
          })),value:rules[0].id},
        {id:'value',label:'Canonical value JSON',type:'textarea',
          rows:8,value:'{}'},
      ],
      submitLabel:'Create Property',
      onSubmit:values=>{
        const id=String(values.id??'').trim();
        const rule=rules.find(row=>row.id===values.ruleset_ref);
        if(!id||!rule){
          this.showStatus('Property ID and exact Ruleset are required');
          return false;
        }
        if(entity.properties.some(row=>row.id===id)){
          this.showStatus('Property ID already exists in this Entity');
          return false;
        }
        let value;
        try{
          value=JSON.parse(String(values.value??''));
          if(!value||Array.isArray(value)||typeof value!=='object')
            throw Error('Canonical Property value must be JSON object');
        }catch(error){this.report(error,'cw_property_value');return false;}
        if(this.rulesetContext!==CW_RULESET_CONTEXT&&mentionsLogic(value)){
          this.showStatus('#LOGIC references require CW Ruleset context');
          return false;
        }
        if(this.isCommitting)return false;
        const sourceId=this.source.id;
        this.isCommitting=true;
        void (async()=>{
          const draft=prepareCanonicalProperty({id,rule,value});
          await commitCwOperation('create_property',{
            source_id:sourceId,expected_revision:this.acceptedSourceRevision(),
            owner_entity_ref:ownerRef,property:draft,
          });
          await this.refreshCanonicalAfterExternalAuthoring(sourceId);
          if(this.navigation?.byRef.has(ownerRef))
            this.chooseProperty(ownerRef,id);
          this.showStatus('Created Property '+ownerRef+'/'+id+
            ' · server-validated CW');
        })().catch(error=>this.report(error,'cw_property_create'))
          .finally(()=>{this.isCommitting=false;});
        return true;
      },
    });
  }
    editCanonicalProperty(ownerRef,propertyRef){
    const entity=this.navigation?.byRef.get(ownerRef);
    const property=entity?.properties?.find(row=>row.id===propertyRef);
    if(!property)return this.showStatus('Exact owner-local Property not found');
    if(entity.status==='locked'||property.status==='locked')
      return this.showStatus('Locked canonical Property cannot be edited in place');
    if(property.property_type_ref==='link')
      return this.showStatus('Use canonical Link Management for Link Properties');
    if(this.rulesetContext!==CW_RULESET_CONTEXT
      &&(ownerRef.startsWith('#LOGIC:')||mentionsLogic(property.value)))
      return this.showStatus('#LOGIC Property editing requires CW Ruleset context');
    if(this.isCommitting)return this.showStatus('Canonical transaction in progress');
    this.menu.open({
      kind:'form',title:'Edit Property value · '+ownerRef+'/'+propertyRef,
      fields:[{id:'value',label:'Canonical value JSON',type:'textarea',
        rows:14,value:JSON.stringify(property.value,null,2)}],
      submitLabel:'Apply Property value',
      onSubmit:values=>{
        let value;
        try{
          value=JSON.parse(String(values.value??''));
          if(!value||typeof value!=='object'||Array.isArray(value))
            throw Error('Canonical Property value requires JSON object');
          if(this.rulesetContext!==CW_RULESET_CONTEXT&&mentionsLogic(value))
            throw Error('#LOGIC Property references require CW Ruleset context');
        }catch(error){this.report(error,'cw_property_edit');return false;}
        if(JSON.stringify(value)===JSON.stringify(property.value)){
          this.showStatus('Canonical Property unchanged');
          return true;
        }
        if(!this.sourceRevision){
          this.showStatus('CW revision missing; reload accepted source before editing');
          return false;
        }
        const sourceId=this.source.id;
        const revision=this.sourceRevision;
        this.isCommitting=true;
        void (async()=>{
          const proposed=entity.properties.map(item=>({
            id:item.id,property_type_ref:item.property_type_ref,
            ruleset_ref:item.ruleset_ref,
            value:item.id===propertyRef?value:item.value,
          }));
          const mutations=prepareCanonicalEntityMutations({
            entity,name:entity.name,entity_type_ref:entity.entity_type_ref,
            properties:proposed,
          });
          if(!mutations.length)return;
          await commitCwOperation('mutate',{
            source_id:sourceId,expected_revision:revision,mutations,
          });
          await this.refreshCanonicalAfterExternalAuthoring(sourceId);
          if(this.source?.id===sourceId)this.chooseProperty(ownerRef,propertyRef);
          this.showStatus('Updated owner-local Property value · server-validated');
        })().catch(error=>this.report(error,'cw_property_edit'))
          .finally(()=>{this.isCommitting=false;});
        return true;
      },
    });
  }
    deleteCanonicalProperty(ownerRef,propertyRef){
    const entity=this.navigation?.byRef.get(ownerRef);
    const property=entity?.properties?.find(row=>row.id===propertyRef);
    if(!property||property.status!=='unlocked')
      return this.showStatus('Only an explicitly unlocked Property can be deleted');
    if(ownerRef.startsWith('#LOGIC:')
      &&this.rulesetContext!==CW_RULESET_CONTEXT)
      return this.showStatus('#LOGIC editing requires CW Ruleset context');
    if(this.isCommitting)return this.showStatus('Canonical transaction in progress');
    if(!window.confirm('Delete canonical Property '+ownerRef+'/'+propertyRef+
      '?\nReferenced Properties cannot be removed if CW validation rejects the change.'))
      return;
    const sourceId=this.source.id;
    this.isCommitting=true;
    void (async()=>{
      await commitCwOperation('delete_property',{
        source_id:sourceId,expected_revision:this.acceptedSourceRevision(),
        owner_entity_ref:ownerRef,property_id:propertyRef,
      });
      await this.refreshCanonicalAfterExternalAuthoring(sourceId);
      if(this.source?.id===sourceId){
        this.runtimeValues.clear(sourceId,ownerRef,propertyRef);
        this.showStatus('Deleted canonical Property '+ownerRef+'/'+propertyRef);
      }
    })().catch(error=>this.report(error,'cw_property_delete'))
      .finally(()=>{this.isCommitting=false;});
  }
    async refreshCanonicalAfterExternalAuthoring(sourceId,{
    focus=this.focus,topology=this.workingTopology,
  }={}){
    const snapshot=await requestJson('/api/cw/source-snapshot?source_id='+
      encodeURIComponent(sourceId));
    if(!snapshot.document||!snapshot.projection?.authoring_catalog)
      throw Error('Accepted CW source snapshot is incomplete');
    if(this.source?.id!==sourceId)return;
    // Server-native shard operations are external to local model-replace
    // history. Never leave stale Undo/Redo capable of overwriting accepted
    // package changes.
    this.undoStack=[];this.redoStack=[];this.flowSimulation=null;
    this.loadCw(snapshot.document,this.source,{
      focus,catalog:snapshot.projection.authoring_catalog,
      topology,projection:this.projectionType,
      projectionModel:snapshot.projection,
      rulesetContext:this.rulesetContext,
    });
    if(topology!==this.workingTopology)this.selectWorkingTopology(topology);
    if(focus&&this.navigation.byRef.has(focus))this.navigate(focus);
  }
    openProjectionCreate(){
    if(!this.source)return this.showStatus('Open a canonical CW package first');
    this.menu.open({
      kind:'form',title:'Create Projection · existing canonical CW',
      fields:[
        {id:'name',label:'Projection name',type:'text',value:''},
      ],
      submitLabel:'Create Projection',
      onSubmit:values=>{
        try{
          this.saveActiveSource();
          const instance=this.projections.create(this.source.id,{
            name:values.name,focus:this.focus,
            // A new instance inherits the current projection's presentation
            // defaults, which remain independently editable after creation.
            topology:this.workingTopology,layout:this.projectionType,
          });
          this.applyProjectionInstance(instance);
          this.saveActiveSource();this.render();
          // A new Projection is placed on the SAME canvas. Include it in the
          // viewport immediately; do not require a separate All-mode toggle.
          this.overviewInteraction.fit();
          this.showStatus('Created '+instance.name+' · shared canvas · CW unchanged');
          return true;
        }catch(error){this.report(error,'projection_create');return false;}
      },
    });
  }
  removeProjectionInstance(){
    if(!this.source)return;
    const active=this.projections.active(this.source.id);
    if(this.projections.list(this.source.id).length<=1)
      return this.showStatus('The last Projection cannot be removed');
    if(!window.confirm('Remove Projection '+active.name+'? Canonical CW is unaffected.'))return;
    try{
      this.applyProjectionInstance(this.projections.remove(this.source.id,active.id));
      this.saveActiveSource();this.render();
      this.overviewInteraction.fit();
    }catch(error){this.report(error,'projection_remove');}
  }
  publishView(){
    if(!this.source?.id)return;
    const projection={
      focus_ref:this.focus,topology_ref:this.workingTopology,
      generation_depth:this.focusView().generations??null,
      hidden_link_types:{...this.hiddenLinkTypes},
      events_visible:this.eventsVisible!==false,
      structure_tree_visible:this.structureTreeVisible!==false,
      vertical_sort:this.verticalSort??'structure_tree',
    };
    const signature=JSON.stringify([this.source.id,projection]);
    if(signature===this.lastPublishedView)return;
    this.lastPublishedView=signature;
    window.dispatchEvent(new CustomEvent('structure:cw2d:view',{
      detail:{source_id:this.source.id,projection},
    }));
  }
  canonicalSelection(){
    return normalizeCanonicalSelection(this.navigation,{
      entity_refs:[...this.selected],property:this.selectedProperty,
      link:this.selectedLink,
    });
  }
  selectCanonical(selection,{render=false,publish=true}={}){
    // Validate before altering any selection state.
    const exact=normalizeCanonicalSelection(this.navigation,selection);
    this.selected=new Set(exact.entity_refs);
    this.selectedProperty=exact.property;
    this.selectedLink=exact.link;
    if(!publish&&this.source?.id)
      // A renderer-originated selection has already been synchronized.
      // Record its canonical identity to prevent a later paint echo.
      this.lastPublishedSelection=canonicalSelectionKey(this.source.id,exact);
    if(render)this.render();
    else{
      this.renderDetails();
      if(publish)this.publishSelection();
    }
    return exact;
  }
  publishSelection(){
    const source=this.source?.id;
    if(!source||!this.navigation)return;
    const exact=this.canonicalSelection();
    const signature=canonicalSelectionKey(source,exact);
    if(this.lastPublishedSelection===signature)return;
    this.lastPublishedSelection=signature;
    window.dispatchEvent(new CustomEvent('structure:cw2d:selection',{
      detail:{source_id:source,source_revision:this.sourceRevision,...exact},
    }));
  }
  renderProjectionOverview(){
    this.publishSelection();
    if(!this.overview)return;
    const instances=this.source?this.projections.list(this.source.id):[];
    this.overview.replaceChildren();
    if(!this.source||!this.cw){
      this.overview.append(this.svg);
      return;
    }
    const scenes=[];
    for(const [ordinal,instance] of instances.entries()){
      if(instance.visible===false)continue;
      // Saved WebSVG instances from older versions may still request Tree.
      // Never compute the expensive 2D StructureTree geometry.
      if(instance.topology==='structure_tree')continue;
      try{
        scenes.push(projectionOverviewScene({
          instance,sourceId:this.source.id,document:this.displayCw,
          navigation:this.navigation,projectionModel:this.projectionModel,
          links:this.links(),views:this.views,ordinal,
          runtimeValues:this.runtimeValues,
        }));
      }catch(error){
        const errorCard=document.createElement('div');
        errorCard.className='cw2d-overview-error';
        errorCard.textContent=instance.name+': '+String(error.message??error);
        this.overview.append(errorCard);
      }
    }
    this.overviewScenes=scenes;
    if(scenes.length){
      this.overview.append(renderProjectionComposition(scenes,this.links(),{
        activeId:this.projections.active(this.source.id)?.id,
        onActivate:id=>this.selectProjectionInstance(id),
        onNodeSelect:(ref,id,event)=>this.selectCrossProjectionNode(ref,id,event),
        onNodeOpen:(ref,id,event)=>this.openCrossProjectionNode(ref,id,event),
        onNodeContext:(ref,id,event)=>this.openCrossProjectionNodeContext(ref,id,event),
        onPropertySelect:(entityRef,propertyRef,id,event)=>{
          if(this.projections.active(this.source.id)?.id!==id)
            this.selectProjectionInstance(id);
          const endpoint={type:'prop',entity_ref:entityRef,property_ref:propertyRef,
            target_kind:'schema_property'};
          if(this.linkGesture.mode==='rewire')
            return this.beginAnchorLink(endpoint,id,event);
          if(this.linkGesture.mode==='link')
            return this.endAnchorLink(endpoint,id,event);
          this.chooseProperty(entityRef,propertyRef);
        },
        onValueSelect:(entityRef,propertyRef,id,event)=>{
          if(this.projections.active(this.source.id)?.id!==id)
            this.selectProjectionInstance(id);
          const endpoint={type:'prop',entity_ref:entityRef,property_ref:propertyRef,
            target_kind:'state_value'};
          if(this.linkGesture.mode==='rewire')
            return this.beginAnchorLink(endpoint,id,event);
          if(this.linkGesture.mode==='link')
            return this.endAnchorLink(endpoint,id,event);
          this.openRuntimeValueEditor(entityRef,propertyRef);
        },
        onCanonicalLink:(backing,event)=>this.inspectCrossProjectionLink(backing,event),
        onAnchorStart:(endpoint,id,event)=>this.beginAnchorLink(endpoint,id,event),
        onAnchorEnd:(endpoint,id,event)=>this.endAnchorLink(endpoint,id,event),
        canonicalDocument:this.displayCw,
        onDecisionPortSettings:(entityRef,id,event)=>{
          if(this.projections.active(this.source.id)?.id!==id)
            this.selectProjectionInstance(id);
          this.openDecisionPortSettings(entityRef,{x:event.clientX,y:event.clientY});
        },
        onLayoutSettings:(id,event,parentRef,side)=>{
          if(this.projections.active(this.source.id)?.id!==id)
            this.selectProjectionInstance(id);
          this.openLayoutSettings({x:event.clientX,y:event.clientY},
            {parentRef,side});
        },
        selectedCrossRef:this.linkGesture.mode==='link'
          &&this.linkGesture.source?.type==='main'
          ?this.linkGesture.source.entity_ref:null,
        selectedRefs:new Set(this.selected),
        viewBox:this.overviewInteraction.viewBox(),
        drawing:this.svg,
      }));
      this.overviewInteraction.ensureViewBox();
    }else{
      this.overview.append(this.svg);
    }
  }
  selectCrossProjectionNode(ref,instanceId,event){
    // One canonical Entity may appear in several Projections, but appears at
    // most once in the accumulated selection (owner-local identities intact).
    if(!this.navigation?.byRef.has(ref))
      return this.selectProjectionInstance(instanceId);
    const multiple=event.ctrlKey||event.shiftKey;
    const previous=this.lastCanvasClick;
    const now=event.timeStamp;
    const doubleClick=!multiple&&previous?.ref===ref
      &&previous?.instanceId===instanceId
      &&Number.isFinite(now)&&now>=previous.time
      &&now-previous.time<=380;
    this.lastCanvasClick=multiple?null:{ref,instanceId,time:now};
    if(doubleClick){
      this.lastCanvasClick=null;
      // The first click may have repainted the node, preventing the browser
      // from dispatching dblclick to its original SVG element.
      this.openCrossProjectionNode(ref,instanceId,event);
      return;
    }
    if(this.linkGesture.mode==='rewire'&&!multiple){
      // Entity targets use the same canonical rewire path as a Schema row
      // or VALUE. A view-specific click must not silently switch to select.
      this.beginAnchorLink({type:'main',entity_ref:ref},instanceId,event);
      return;
    }
    if(this.linkGesture.mode==='link'&&!multiple){
      const decision=this.linkGesture.offer({type:'main',entity_ref:ref});
      this.cancelLinkIntent();
      this.renderProjectionOverview();
      if(decision.kind==='link'){
        this.openLinkMenu(decision.source,decision.target,event);
        return;
      }
      this.showStatus('Canonical Link selection cancelled');
      return;
    }
    this.selectProjectionInstance(instanceId,{preserveSelection:multiple});
    if(multiple){
      if(this.selected.has(ref))this.selected.delete(ref);
      else this.selected.add(ref);
    }else{
      this.selected.clear();
      this.selected.add(ref);
    }
    this.selectCanonical({entity_refs:[...this.selected]});
    this.showStatus(this.selected.size+' canonical Entit'+
      (this.selected.size===1?'y':'ies')+' selected · Ctrl/Shift-click to toggle; '+
      'right-click Entity or use anchors to create a Link');
    this.renderProjectionOverview();
  }
  openCrossProjectionNode(ref,instanceId,event){
    if(!this.source||!this.navigation?.byRef.has(ref))return;
    if(this.projections.active(this.source.id)?.id!==instanceId)
      this.selectProjectionInstance(instanceId);
    // Double-click navigates the selected Projection to the actual canonical
    // Entity. It never changes its identity or creates another node.
    if(this.workingTopology==='members'||this.workingTopology.startsWith('members:')){
      this.locateEntity(ref);
    }else this.navigate(ref);
  }
  openCrossProjectionNodeContext(ref,instanceId,event){
    this.lastCanvasClick=null;
    if(!this.navigation?.byRef.has(ref))return;
    if(this.projections.active(this.source.id)?.id!==instanceId)
      this.selectProjectionInstance(instanceId);
    this.selectCanonical({entity_refs:[ref]});
    this.renderProjectionOverview();
    this.menu.open({
      kind:'choices',title:'Canonical Entity · '+ref,
      position:{x:event.clientX,y:event.clientY},
      choices:[
        {id:'inspect',label:'Inspect Entity',detail:'Exact canonical Entity'},
        {id:'focus',label:'Focus in Projection',detail:'Navigate this view only'},
        {id:'link',label:'Link from Entity',detail:'Select another exact endpoint'},
        ...(this.navigation.byRef.get(ref)?.entity_type_ref==='ABS'
          ?[{id:'rename',label:'Rename General'},
            {id:'duplicate',label:'Duplicate General'},
            {id:'delete',label:'Delete unreferenced General'}]:[]),
      ],
      onChoose:choice=>{
        if(choice.id==='inspect'){
          this.selectCanonical({entity_refs:[ref]});
        }else if(choice.id==='focus')this.openCrossProjectionNode(ref,instanceId,event);
        else if(choice.id==='link'){
          // Explicit cross-Projection source intent. A normal node click
          // remains selection, never silently initiates a canonical Link.
          this.cancelLinkIntent();
          this.linkGesture.armSource({type:'main',entity_ref:ref},instanceId);
          this.showStatus('Link source '+ref+
            ' · click another canonical Entity to select the exact Link Ruleset');
          this.renderProjectionOverview();
        }
        else if(choice.id==='rename')this.rename();
        else if(choice.id==='duplicate')this.duplicate();
        else if(choice.id==='delete')this.delete();
        return true;
      },
    });
  }
    openRuntimeValueEditor(entityRef,propertyRef){
    const entity=this.navigation?.byRef.get(entityRef);
    if(!entity?.properties?.some(p=>p.id===propertyRef))
      return this.showStatus('Simulation VALUE must target an exact canonical Property');
    const prior=this.runtimeValues.get(this.source.id,entityRef,propertyRef);
    this.menu.open({
      kind:'form',title:'Simulation VALUE · '+entityRef+'/'+propertyRef,
      fields:[{id:'json',label:'JSON value (empty clears)',type:'text',
        value:prior.present?JSON.stringify(prior.value):''}],
      submitLabel:'Set simulation VALUE',
      onSubmit:values=>{
        try{
          const raw=String(values.json??'').trim();
          if(raw)this.runtimeValues.set(this.source.id,this.cw,entityRef,
            propertyRef,JSON.parse(raw));
          else this.runtimeValues.clear(this.source.id,entityRef,propertyRef);
          this.render();
          this.showStatus('Noncanonical simulation VALUE '+(raw?'updated':'cleared'));
          return true;
        }catch(error){this.report(error,'cw_simulation_value');return false;}
      },
    });
  }
  cancelLinkIntent(){
    this.linkGesture.clear();
  }
  beginAnchorLink(endpoint,instanceId,event){
    if(!this.navigation?.byRef.has(endpoint.entity_ref))return false;
    if(this.linkGesture.mode==='rewire'){
      const offered=this.linkGesture.offer(endpoint);
      const rewire=offered.rewire;
      const replacement=offered.target;
      const current=this.links().find(link=>
        link.owner_entity_ref===rewire.owner_entity_ref
        &&link.property_ref===rewire.property_ref);
      // Schema row and VALUE represent the same Property identity but are
      // NOT interchangeable semantic target kinds.
      if(replacement.target_kind==='state_value'
        &&(rewire.endpoint!=='target'||current?.link_type_ref!=='state_bind')){
        this.showStatus('VALUE is an explicit StateBind target only');
        return false;
      }
      if(rewire.endpoint==='target'&&current?.link_type_ref==='state_bind'
        &&replacement.target_kind!=='state_value'){
        this.showStatus('StateBind requires an explicit Schema VALUE target');
        return false;
      }
      try{
        const result=rewireCanonicalLink(this.cw,this.catalog,{
          ...rewire,replacement,
        });
        // Failed Ruleset/identity validation must leave the intent armed,
        // allowing the operator to choose another exact target or Escape.
        this.cancelLinkIntent();
        if(result.unchanged){
          this.showStatus('Canonical Link endpoint unchanged');
          return true;
        }
        void this.commit(result.model,
          'Rewired '+rewire.owner_entity_ref+'/'+rewire.property_ref)
          .catch(error=>this.report(error,'cw_link_rewire_commit'));
        return true;
      }catch(error){this.report(error,'cw_link_rewire');return false;}
    }
    const decision=this.linkGesture.offer(endpoint);
    if(decision.kind==='cancelled'){

      this.showStatus('Canonical Link selection cancelled');
      return true;
    }
    if(decision.kind==='link'){

      this.linkGesture.complete();
      this.openLinkMenu(decision.source,decision.target,event);
      return true;
    }
    this.linkGesture.armSource(endpoint,instanceId);
    this.showStatus('Link source · '+endpoint.entity_ref+
      (endpoint.property_ref?'/'+endpoint.property_ref:'')+
      ' · drag or click a second canonical endpoint');
    return true;
  }
  endAnchorLink(endpoint,instanceId,event){
    if(this.linkGesture.mode!=='link')return false;
    // Releasing on the source anchor after pointerdown is not cancellation.
    // The user may still click/drag to a second anchor in either projection.
    if(sameGestureEndpoint(this.linkGesture.source,endpoint))return false;
    const decision=this.linkGesture.offer(endpoint);
    if(decision.kind==='cancelled'){

      this.showStatus('Canonical Link selection cancelled');
      return true;
    }
    if(decision.kind!=='link')return false;
    this.linkGesture.complete();
    this.openLinkMenu(decision.source,decision.target,event);
    return true;
  }
  inspectCrossProjectionLink(backing,event){
    const exact=[...new Map(backing.map(item=>[
      JSON.stringify([item.owner_entity_ref,item.property_ref]),item,
    ])).values()];
    if(!exact.length)return;
    if(exact.length===1){this.chooseLink(exact[0]);return;}
    this.menu.open({
      kind:'choices',title:'Canonical Link Properties · choose exact identity',
      position:{x:event.clientX,y:event.clientY},
      choices:exact.map((item,index)=>({
        id:String(index),label:item.owner_entity_ref+'/'+item.property_ref,
      })),
      onChoose:choice=>{
        const item=exact[Number(choice.id)];
        if(item)this.chooseLink(item);
        return true;
      },
    });
  }
  renderProjectionInstances(){
    if(!this.projectionInstanceSelect)return;
    this.projectionInstanceSelect.replaceChildren();
    const instances=this.source?this.projections.list(this.source.id):[];
    for(const instance of instances){
      const option=document.createElement('option');
      option.value=instance.id;
      option.textContent=instance.name+(instance.visible===false?' (hidden)':'');
      this.projectionInstanceSelect.append(option);
    }
    const active=this.source?this.projections.active(this.source.id):null;
    if(active)this.projectionInstanceSelect.value=active.id;
    this.projectionInstanceSelect.disabled=!active;
    this.projectionAddButton.disabled=!active;
    this.projectionRemoveButton.disabled=instances.length<=1;
    const visibleCount=instances.filter(instance=>instance.visible!==false).length;
    this.projectionVisibilityButton.disabled=!active||
      (active.visible!==false&&visibleCount<=1);
    this.projectionVisibilityButton.textContent=active?.visible===false
      ?'Show Projection':'Hide Projection';
    this.projectionVisibilityButton.setAttribute('aria-pressed',
      String(active?.visible!==false));
    this.projectionEqualButton.disabled=!active;
    this.projectionEqualButton.setAttribute('aria-pressed',
      String(active?.collapseEqual===true));
    const visibleInstances=instances.filter(p=>p.visible!==false);
    this.projectionEqualAllButton.disabled=visibleInstances.length<2;
    this.projectionEqualAllButton.setAttribute('aria-pressed',
      String(visibleInstances.length>=2&&
        visibleInstances.every(p=>p.collapseEqual===true)));
  }
  async restoreLastSource() {
    let state;
    try { state=JSON.parse(localStorage.getItem(ACTIVE_KEY)||'null'); }
    catch { return; }
    if (!state?.source?.id) return;
    try {
      // A restored document, its projection and package Ruleset catalog
      // must be from the same accepted source snapshot.
      const snapshot=await requestJson('/api/cw/source-snapshot?source_id='+
        encodeURIComponent(state.source.id));
      if(!snapshot.document||!snapshot.projection?.authoring_catalog)
        throw Error('Restored CW source snapshot is incomplete');
      this.loadCw(snapshot.document,state.source,{
        focus:state.focus,page:state.page,
        catalog:snapshot.projection.authoring_catalog,
        topology:state.workingTopology??'members',
        projection:state.projectionType??'hierarchy',
        projectionModel:snapshot.projection,
        rulesetContext:state.rulesetContext??GENERAL_CONTEXT,
      });
      this.showStatus(`CW restored: ${this.cw.entities.length} Entities`);
    } catch(error) {
      this.report(error,'cw_restore');
      localStorage.removeItem(ACTIVE_KEY);
    }
  }
  async commit(next,description, {
    focus=this.focus,page=this.page,historyAction='normal',
  }={}) {
    if(!this.source||!this.cw)throw Error('Open a canonical CW package first');
    if(this.isCommitting)throw Error('Canonical CW transaction already in progress');
    assertRulesetMutation(this.cw,next,this.rulesetContext);
    const nav=cwNavigation(displayDocument(next,this.rulesetContext));
    if(focus&&!nav.byRef.has(focus))
      focus=nav.roots[0]??nav.byRef.keys().next().value??null;
    const before=clone(this.cw);
    this.isCommitting=true;
    try{
      // Conditional commit prevents a second editor/surface from silently
      // overwriting an accepted package revision with a stale browser model.
      if(!this.sourceRevision)throw Error(
        'CW source revision unavailable; reload before canonical edit');
      const accepted=await commitCwOperation('replace_document',{
        source_id:this.source.id,document:next,
        expected_revision:this.sourceRevision,
      });
      // History changes only after a server-validated atomic commit. Failed
      // candidates never mutate the local model or undo/redo stacks.
      if(historyAction==='undo'){
        this.undoStack.pop();this.redoStack.push(before);
      }else if(historyAction==='redo'){
        this.redoStack.pop();this.undoStack.push(before);
      }else{
        this.undoStack.push(before);
        if(this.undoStack.length>50)this.undoStack.shift();
        this.redoStack=[];
      }
      this.flowSimulation=null; // Canonical changes invalidate the derived trace.
      this.loadCw(accepted.document??next,this.source,{
        focus,page,catalog:accepted.projection?.authoring_catalog??this.catalog,
        topology:this.workingTopology,projection:this.projectionType,
        projectionModel:accepted.projection??this.projectionModel,
      });
      this.showStatus(description);
    } finally {this.isCommitting=false;}
  }
  async undo(){
    if(!this.undoStack.length)return this.showStatus('Nothing to undo');
    try{
      await this.commit(clone(this.undoStack.at(-1)),'Canonical Undo',
        {historyAction:'undo'});
    }catch(error){this.report(error,'cw_undo');}
  }
  async redo(){
    if(!this.redoStack.length)return this.showStatus('Nothing to redo');
    try{
      await this.commit(clone(this.redoStack.at(-1)),'Canonical Redo',
        {historyAction:'redo'});
    }catch(error){this.report(error,'cw_redo');}
  }
  async save() {
    try {
      if(!this.source)throw Error('Open a canonical CW package first');
      if(this.isCommitting)
        throw Error('Complete the canonical transaction before exporting');
      // Export is read-only. The package is already committed by each
      // accepted edit; never resend a possibly stale browser document
      // through Model Replace merely to download a package.
      const response=await fetch('/api/cw/export',{
        method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({source_id:this.source.id,
          expected_revision:this.acceptedSourceRevision(),
          filename:`${this.source.name||'CW'}.cwpkg`}),
      });
      if(!response.ok) {
        const error=await response.json().catch(()=>({error:response.statusText}));
        throw Error(error.error || `Export failed ${response.status}`);
      }
      const blob = await response.blob(); const url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;
      a.download=`${this.source.name||'CW'}.cwpkg`;
      document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
      this.showStatus('Canonical CW package exported');
    } catch(error) { this.report(error,'cw_save'); }
  }
  openTargetExport(){
    if(!this.source||!this.cw)
      return this.showStatus('Open a canonical CW package first');
    if(this.rulesetContext!==CW_RULESET_CONTEXT
      &&this.cw.entities.some(e=>e.id?.startsWith('#LOGIC:')))
      return this.showStatus('Target Export requires CW Ruleset context when #LOGIC exists; no silent omission');
    const targets=this.targetExports.list();
    if(!targets.length){
      this.showStatus('No target adapters registered · no backend or implicit execution');
      return;
    }
    this.menu.open({
      kind:'choices',title:'Target Export · rebuildable artifacts only',
      choices:targets.map(target=>({
        id:target.id,label:target.id+' @ '+target.version,
        detail:target.capabilities.length+' declared capabilities',
      })),
      onChoose:choice=>{
        const readiness=this.targetExports.readiness(this.cw,choice.id,{
          runtimeValues:this.runtimeValues,sourceId:this.source.id,
        });
        if(!readiness.target_ready){
          this.menu.open({
            kind:'choices',title:'Target not ready · no export',
            choices:[{id:'diagnostics',
              label:readiness.diagnostics.length+' explicit diagnostics',
              detail:readiness.diagnostics.map(d=>d.code).join(', ').slice(0,200)},
            ],
            onChoose:()=>{
              this.showStatus(JSON.stringify(readiness.diagnostics).slice(0,700));
              return true;
            },
          });
          return true;
        }
        try{
          const output=this.targetExports.materialize(this.cw,choice.id,{
            runtimeValues:this.runtimeValues,sourceId:this.source.id,
          });
          const blob=new Blob([JSON.stringify(output,null,2)],
            {type:'application/json'});
          const url=URL.createObjectURL(blob);
          const anchor=document.createElement('a');
          anchor.href=url;
          anchor.download='structure-target-'+
            choice.id.replace(/[^a-zA-Z0-9_.-]/g,'_')+'.json';
          document.body.append(anchor);anchor.click();anchor.remove();
          URL.revokeObjectURL(url);
          this.showStatus('Exported derived target artifacts · no target executed');
          return true;
        }catch(error){this.report(error,'cw_target_export');return false;}
      },
    });
  }
  currentView() {
    if (!this.focus || !this.navigation) return null;
    if(this.workingTopology==='model')
      return modelClosureView(this.displayCw,this.focus,this.page);
    const depth=this.focusView().generations??1;
    if(this.workingTopology==='members'||this.workingTopology.startsWith('members:'))
      return this.navigation.view(this.focus,this.page,depth);
    if(this.workingTopology==='structure_tree')
      return structureTreeView(this.projectionModel,this.focus,this.page,depth);
    if(this.workingTopology.startsWith('link:'))
      return canonicalLinkHierarchyView(this.links(),
        this.navigation.byRef.keys(),this.focus,
        this.workingTopology.slice('link:'.length),this.page,depth);
    throw Error('Unsupported hierarchy selection: '+this.workingTopology);
  }
  // Archived General visualization may still have the old id "mindmap".
  // Keep it selectable only while restoring that exact saved instance.
  // New Projection creation and active layout selection never offer it.
  syncProjectionPicker(){
    if(!this.projectionSelect)return;
    let old=this.projectionSelect.querySelector(
      'option[value="'+LEGACY_GENERAL_VIEW_ID+'"]');
    if(this.projectionType===LEGACY_GENERAL_VIEW_ID){
      if(!old){
        old=document.createElement('option');
        old.value=LEGACY_GENERAL_VIEW_ID;
        old.textContent='Legacy General view (archived)';
        this.projectionSelect.append(old);
      }
    }else old?.remove();
    this.projectionSelect.value=this.projectionType;
  }
  setProjection(id){
    if(!WEB_SVG_PROJECTIONS.some(record=>record.id===id))return;
    this.projectionType=id;
    this.syncProjectionPicker();
    this.page=0;
    this.selected.clear();this.selectedProperty=null;this.selectedLink=null;
    this.saveActiveSource();
    this.render();
  }
  editTimelineBinding(entityRef){
    if(this.projectionType!=='timeline')return;
    if(!this.navigation?.byRef.has(entityRef))return;
    const view=this.focusView();
    const existing=view.timeBindings?.[entityRef]??'';
    this.menu.open({
      kind:'form',title:'Explicit timeline date · view-only',
      fields:[{
        id:'when',label:'Date (UTC)',type:'date',value:existing,
      }],
      submitLabel:'Set date',
      onSubmit:values=>{
        const date=String(values.when??'');
        if(date&&!Number.isFinite(parseBoundTime(date))){
          this.showStatus('Invalid explicit timeline date');
          return false;
        }
        view.timeBindings??={};
        if(date)view.timeBindings[entityRef]=date;
        else delete view.timeBindings[entityRef];
        this.persistView();this.render();
        this.showStatus(date?`Bound ${entityRef} to ${date} (view-only)`:
          `Cleared timeline binding: ${entityRef}`);
        return true;
      },
    });
  }
  selectWorkingTopology(topology) {
    if(topology!=='members'&&topology!=='model'&&topology!=='structure_tree'
      &&!topology.startsWith('link:')&&!topology.startsWith('members:'))return;
    if((topology==='members'||topology.startsWith('members:'))
      &&!this.navigation?.absRefs.length)
      return this.showStatus('This CW package has no #ABS hierarchy');
    if(topology.startsWith('members:')&&!this.projectionModel?.hierarchies
      ?.some(h=>h.kind==='members'&&'members:'+h.hierarchy_id===topology))
      return this.showStatus('The selected MEMBERS hierarchy does not exist');
    if(topology==='structure_tree')
      return this.showStatus('StructureTree is 3D-only · use the spatial workspace');
    this.saveActiveSource();
    const previous=this.projections.active(this.source?.id)?.hierarchyStates?.[topology];
    this.workingTopology=topology;
    this.navigationCursor=null;this.navigationParentContext=null;
    if(previous && (this.navigation.byRef.has(previous.root)
      ||(topology==='structure_tree'&&this.virtualNodes.has(previous.root)))){
      this.focus=previous.root;
      this.page=Math.max(0,Number(previous.page)||0);
    }else{
      if(topology==='structure_tree')
        this.focus=this.projectionModel.structure_tree.root_ref;
      else if(topology.startsWith('members:'))
        this.focus=topology.slice('members:'.length);
      else if(!this.navigation.byRef.has(this.focus))
        this.focus=this.navigation.roots[0]??this.navigation.byRef.keys().next().value;
      if((topology==='members'||topology.startsWith('members:'))
        &&!this.navigation.absRefs.includes(this.focus))
        this.focus=this.navigation.roots[0]??this.navigation.absRefs[0];
      this.page=0;
    }
    // Switching the view's topology changes focus/navigation, not the
    // identity of the canonical selection owned by the CW source.
    this.saveActiveSource();this.render();
  }
  navigate(ref,page=0) {
    if(!this.navigation?.byRef.has(ref)
      &&!(this.workingTopology==='structure_tree'&&this.virtualNodes.has(ref)))return;
    if((this.workingTopology==='members'||this.workingTopology.startsWith('members:'))
      &&!this.navigation.absRefs.includes(ref))return;
    this.focus=ref;this.page=page;
    this.navigationCursor=ref;
    // Focus movement is a view operation. Selection changes only through
    // an explicit selection gesture, and must survive navigation.
    this.saveActiveSource();this.render();
  }
  navigateDirectional(direction) {
    if(!this.cw||!this.navigation||this.workingTopology==='model')return false;
    const relations=navigationRelations({
      topology:this.workingTopology,document:this.cw,
      projectionModel:this.projectionModel,links:this.links(),
    });
    const cursor=this.navigationCursor??this.focus;
    if(!cursor)return false;
    const result=navigationCandidates(relations,cursor,direction,
      this.navigationParentContext);
    const choose=(ref,parent)=>{
      if(parent!==undefined)this.navigationParentContext=parent;
      this.navigationCursor=ref;
      const isMember=this.workingTopology==='members'
        ||this.workingTopology.startsWith('members:');
      if(isMember&&!this.navigation.absRefs.includes(ref)){
        // A non-ABS leaf is selected without forging an ABS navigation root.
        this.selected.clear();this.selected.add(ref);
        this.selectedProperty=null;this.selectedLink=null;
        this.showStatus('Hierarchy member · '+ref);
        this.render();
      }else this.navigate(ref);
      this.navigationCursor=ref;
    };
    const offer=(refs,parent,title,callback)=>{
      const unique=[...new Set(refs)];
      if(!unique.length){
        this.showStatus('Hierarchy · no '+direction+' navigation from '+cursor);
        return false;
      }
      if(unique.length===1){callback(unique[0]);return true;}
      this.menu.open({
        kind:'choices',title,
        choices:unique.map(ref=>({id:ref,
          label:this.navigation.byRef.get(ref)?.name
            ??this.virtualNodes.get(ref)?.name??ref,
          detail:ref})),
        onChoose:choice=>{callback(choice.id);return true;},
      });
      return true;
    };
    if(result.parentChoices?.length){
      return offer(result.parentChoices,null,'Select parent context',ref=>{
        this.navigationParentContext=ref;
        this.navigateDirectional(direction);
      });
    }
    return offer(result.refs,result.parent,'Hierarchy · '+direction,ref=>{
      // Up follows an explicit child relation; left/right retain the exact
      // parent context. Down preserves that context for sibling navigation.
      const context=direction==='up'?cursor:
        direction==='down'?null:result.parent;
      choose(ref,context);
    });
  }

  selectedEntity() {
    if (this.selected.size!==1) return null;
    return this.navigation?.byRef.get([...this.selected][0]) ?? null;
  }
  links() { return this.linkIndex; }
  chooseProperty(entityRef, propertyRef) {
    try{
      this.selectCanonical({entity_refs:[],
        property:{entity_ref:entityRef,property_ref:propertyRef}},
        {render:true});
    }catch(error){this.showStatus(error.message);}
  }
  chooseLink(link) {
    try{
      this.selectCanonical({entity_refs:[],
        link:{entity_ref:link.owner_entity_ref,property_ref:link.property_ref}},
        {render:true});
    }catch(error){this.showStatus(error.message);}
  }
  locateEntity(ref) {
    if(!this.navigation?.byRef.has(ref))return this.showStatus('Entity does not resolve');
    if(this.workingTopology==='model'||this.workingTopology==='structure_tree'
      ||this.workingTopology.startsWith('link:'))return this.navigate(ref);
    if(this.navigation.absRefs.includes(ref))return this.navigate(ref);
    // Navigation requires explicit MEMBERS evidence, not geometry/proximity.
    for(const parentRef of this.navigation.absRefs){
      const refs=this.navigation.members(parentRef);
      const index=refs.indexOf(ref);
      if(index<0)continue;
      this.navigate(parentRef,Math.floor(index/48));
      this.selected.add(ref);
      this.render();return;
    }
    this.showStatus('Entity has no resolvable #ABS MEMBERS parent in this projection');
  }
  openFlowNodeTypeMenu(profiles,{sourceRef=null}={}){
    profiles=profiles.filter(profile=>
      this.navigation?.byRef.has(profile.prototype_entity_ref));
    if(!profiles.length)return this.showStatus(
      sourceRef?'No compatible canonical FlowNode child types':
        'Package has no explicitly supported Flowchart node types');
    // Type-only creation: optional IDs, names and runtime bindings never
    // become a prerequisite for drawing a canonical Flowchart node.
    this.menu.open({
      kind:'choices',
      title:sourceRef?'Add Flowchart node + Flow Link':'Add Flowchart node',
      choices:profiles.map(profile=>({
        id:profile.id,
        label:profile.node_flow_type_ref+' · '+profile.entity_type_ref,
      })),
      onChoose:choice=>{
        try{
          const result=createFlowNodeByType(this.cw,this.catalog,{
            profile_id:choice.id,source_entity_ref:sourceRef,
          });
          void this.commit(result.model,
            'Created '+result.entity_ref+
              (sourceRef?' + canonical Flow Link':''),
            {focus:result.entity_ref,page:0})
            .then(()=>{
              this.selectWorkingTopology('model');
              this.navigate(result.entity_ref);
            })
            .catch(error=>this.report(error,'cw_flow_type_create'));
          return true;
        }catch(error){this.report(error,'cw_flow_type_create');return false;}
      },
    });
  }
  openFlowChildCreate(sourceRef){
    if(!this.source||!this.catalog||!this.cw)return;
    return this.openFlowNodeTypeMenu(
      compatibleFlowChildProfiles(this.cw,this.catalog,sourceRef).filter(
        profile=>this.navigation.byRef.has(profile.prototype_entity_ref)),
      {sourceRef});
  }
  openFlowNodeCreate(){
    if(!this.cw||!this.source||!this.catalog)
      return this.showStatus('Open a canonical CW package first');
    return this.openFlowNodeTypeMenu(
      availableFlowProfiles(this.displayCw,this.catalog));
  }
  openCreate(parentRef=this.focus) {
    if(!this.source || !parentRef || !this.navigation?.absRefs.includes(parentRef))
      return this.showStatus('Select an explicit canonical #ABS parent');
    this.menu.open({
      kind:'form',title:'Create canonical General',
      fields:[{id:'name',label:'Name',type:'text',value:''}],
      submitLabel:'Create',
      onSubmit:values=>{
        try{
          const {model,entity_ref}=createGeneral(this.cw,parentRef,values.name);
          void this.commit(model,`Created ${entity_ref}`,{
            focus:parentRef,page:Math.floor(this.navigation.members(parentRef).length/48),
          }).catch(error=>this.report(error,'cw_create'));
          return true;
        }catch(error){this.report(error,'cw_create');return false;}
      },
    });
  }
  rename() {
    const entity=this.selectedEntity();
    if(!entity)return this.showStatus('Select exactly one Entity to rename');
    this.menu.open({
      kind:'form',title:'Rename canonical Entity',
      fields:[{id:'name',label:'Name',type:'text',value:entity.name||''}],
      submitLabel:'Rename',
      onSubmit:values=>{
        try{
          const {model}=renameGeneral(this.cw,entity.id,values.name);
          void this.commit(model,`Renamed ${entity.id}`)
            .catch(error=>this.report(error,'cw_rename'));
          return true;
        }catch(error){this.report(error,'cw_rename');return false;}
      },
    });
  }
  duplicate(){
    const entity=this.selectedEntity();
    if(!entity)return this.showStatus('Select exactly one Entity to duplicate');
    try{
      const {model,entity_ref}=duplicateLeafGeneral(this.cw,entity.id);
      void this.commit(model,`Duplicated ${entity_ref}`).catch(error=>this.report(error,'cw_duplicate'));
    }catch(error){this.report(error,'cw_duplicate');}
  }
  delete(){
    const entity=this.selectedEntity();
    if(!entity)return this.showStatus('Select exactly one Entity to delete');
    if(!window.confirm(`Delete canonical Entity ${entity.id}?\nOnly an unreferenced leaf can be deleted.`))return;
    try{
      const {model,parent_ref}=deleteLeafGeneral(this.cw,entity.id);
      void this.commit(model,`Deleted ${entity.id}`,{focus:this.focus===entity.id?parent_ref:this.focus})
        .catch(error=>this.report(error,'cw_delete'));
    }catch(error){this.report(error,'cw_delete');}
  }
  fitToView(){
    if(!this.layout?.nodes?.size)return this.showStatus('Open a CW projection to fit');
    this.view=fitViewToNodes(this.layout.nodes);
    this.saveActiveSource();this.render();
  }
  centerView(){
    if(!this.layout?.nodes?.size)return;
    const nodes=[...this.layout.nodes.values()];
    const cx=(Math.min(...nodes.map(n=>n.x-n.w/2))+
      Math.max(...nodes.map(n=>n.x+n.w/2)))/2;
    const cy=(Math.min(...nodes.map(n=>n.y-n.h/2))+
      Math.max(...nodes.map(n=>n.y+n.h/2)))/2;
    this.view={...this.view,x:-cx*this.view.zoom,y:-cy*this.view.zoom};
    this.saveActiveSource();this.render();
  }
  align(){
    if(!this.focus)return;
    if(!window.confirm('Reset this view’s authored layout positions and node Auto Align choices? CW semantics are unaffected.'))return;
    const view=this.focusView();
    view.positions={};view.nodeModes={};view.offset=[0,0];
    this.persistView();this.render();
  }
  setAnchorSide(side){
    if(!SIDES.includes(side))return;
    this.focusView().side=side;
    this.persistView();this.render();
  }
  reorderSelectedMember(direction){
    const entity=this.selectedEntity();
    if(!entity||!this.focus)return this.showStatus('Select one canonical MEMBER first');
    try{
      const result=reorderMember(this.cw,this.focus,entity.id,direction);
      if(!result.changed)return this.showStatus('MEMBERS order unchanged at boundary');
      const position=this.navigation.members(this.focus).indexOf(entity.id);
      const nextPage=Math.floor((position+direction)/48);
      void this.commit(result.model,`Moved ${entity.id} in MEMBERS`,{
        focus:this.focus,page:nextPage,
      }).catch(error=>this.report(error,'cw_members_reorder'));
    }catch(error){this.report(error,'cw_members_reorder');}
  }
  openMerge(){
    const refs=[...this.selected];
    if(refs.length!==2)
      return this.showStatus('Select exactly two canonical Entities to merge');
    const source=refs[0],target=refs[1];
    const snapshot=JSON.stringify(this.cw);
    let analysis,prepared=null;
    try{
      analysis=analyzeMergePropertyConflicts(this.cw,source,target);
      if(!analysis.conflicts.length)
        prepared=prepareSafeEntityMerge(this.cw,source,target);
      else if(!analysis.can_choose)
        throw Error('Merge conflicts require explicit reference mapping: '
          +analysis.conflicts.flatMap(c=>c.block_reasons).join('; ')
          +analysis.blocked.join('; '));
    }catch(error){
      this.report(error,'cw_merge_preflight');return;
    }
    const selectors=analysis.conflicts.flatMap((conflict,index)=>[
      {
        id:'choice_'+index,
        label:conflict.property_ref+' ('+conflict.source_type+')',
        type:'select',
        options:[
          {value:'',label:'Choose explicitly'},
          ...(conflict.allowed_decisions.includes('keep_target')
            ?[{value:'keep_target',label:'Keep target Property'}]:[]),
          ...(conflict.allowed_decisions.includes('keep_source')
            ?[{value:'keep_source',label:'Keep source Property'}]:[]),
          ...(conflict.allowed_decisions.includes('keep_both')
            ?[{value:'keep_both',label:'Keep both (new Property id)'}]:[]),
        ],value:'',
      },
      ...(conflict.allowed_decisions.includes('keep_both')?[{
        id:'property_id_'+index,label:'New source Property.id',
        type:'text',value:conflict.suggested_property_ref,
        enabledWhen:values=>values['choice_'+index]==='keep_both',
      }]:[]),
    ]);
    this.menu.open({
      kind:'form',title:'Merge canonical Entities · explicit confirmation',
      fields:[
        {id:'source',label:'Remove Entity',type:'text',value:source,disabled:true},
        {id:'target',label:'Keep Entity',type:'text',value:target,disabled:true},
        {id:'properties',label:'Review exact Property payloads',
          type:'textarea',rows:15,disabled:true,
          value:JSON.stringify(prepared?{
            added_properties:prepared.merged_property_ids,
            exact_properties:prepared.exact_property_ids,
            remapped:prepared.remapped_references,
            collapsed_memberships:prepared.collapsed_memberships,
          }:{
            conflicts:analysis.conflicts.map(c=>({
              property_ref:c.property_ref,
              removed_entity_property:this.navigation.byRef.get(source)
                ?.properties?.find(p=>p.id===c.property_ref),
              surviving_entity_property:this.navigation.byRef.get(target)
                ?.properties?.find(p=>p.id===c.property_ref),
              allowed_decisions:c.allowed_decisions,
              suggested_property_ref:c.suggested_property_ref??null,
            })),
          },null,2)},
        ...selectors,
        {id:'confirm',label:'Type MERGE',type:'text',value:''},
      ],
      submitLabel:'Commit canonical merge',
      onSubmit:values=>{
        if(values.confirm!=='MERGE'){
          this.showStatus('Merge requires explicit MERGE confirmation');
          return false;
        }
        if(JSON.stringify(this.cw)!==snapshot){
          this.showStatus('Canonical CW changed since merge preflight; reopen Merge');
          return false;
        }
        try{
          const decisions=Object.fromEntries(analysis.conflicts.map((c,i)=>{
            const action=values['choice_'+i];
            return [c.property_ref,action==='keep_both'
              ?{action,new_property_ref:String(values['property_id_'+i]??'').trim()}
              :action];
          }));
          const next=prepared
            ?prepareSafeEntityMerge(this.cw,source,target)
            :resolveMergePropertyConflicts(this.cw,source,target,decisions);
          void this.commit(next.model,`Merged ${source} → ${target}`,{
            focus:target,page:0,
          }).then(()=>{
            this.workingTopology='model';
            this.navigate(target);
          }).catch(error=>this.report(error,'cw_merge_commit'));
          return true;
        }catch(error){this.report(error,'cw_merge_commit');return false;}
      },
    });
  }
  openMergePreflight(){
    const refs=[...this.selected];
    if(refs.length!==2){
      this.showStatus('Select exactly two canonical Entities for merge preflight');
      return;
    }
    try{
      const report=preflightEntityMerge(this.cw,refs[0],refs[1]);
      this.menu.open({
        kind:'form',title:'CW Entity merge preflight · read-only',
        fields:[{id:'report',label:'Identity & references',
          type:'textarea',rows:18,disabled:true,
          value:JSON.stringify(report,null,2)}],
        submitLabel:'Close',
        onSubmit:()=>true,
      });
      this.showStatus(`Merge preflight: ${report.property_conflicts.length} Property collisions, ${report.reference_sites.length} reference sites; no change made`);
    }catch(error){this.report(error,'cw_merge_preflight');}
  }
  openBatchLink(){
    const targets=[...this.selected].filter(ref=>this.navigation?.byRef.has(ref));
    if(!targets.length){
      this.showStatus('Select one or more target Entities with Ctrl/Shift+click');
      return;
    }
    const rules=this.availableMainLinks();
    if(!rules.length){
      this.showStatus('No mounted Link Ruleset supports batch authoring');
      return;
    }
    this.menu.open({
      kind:'form',title:'Batch canonical Links · '+targets.length+' target(s)',
      fields:[
        {id:'source',label:'parent_ref Entity.id',
          type:'text',value:this.focus||''},
        {id:'rule_id',label:'Mounted Link Ruleset',
          type:'select',options:rules.map(rule=>rule.id),value:rules[0].id},
        {id:'relation_label',label:'Open relation label / #topology ref',
          type:'text',value:'',
          enabledWhen:values=>rules.find(rule=>rule.id===values.rule_id)
            ?.link_type_ref==='*'},
        {id:'generic_owner_slot',label:'Generic Link declaring endpoint',
          type:'select',options:['parent','child'],value:'child',
          enabledWhen:values=>rules.find(rule=>rule.id===values.rule_id)
            ?.link_type_ref==='*'},
      ],
      submitLabel:'Create canonical Links',
      onSubmit:values=>{
        try{
          const rule=rules.find(item=>item.id===values.rule_id);
          if(!rule)throw Error('Batch Ruleset selection does not resolve');
          const result=batchCanonicalLinks(this.cw,this.catalog,{
            rule_id:rule.id,
            source_entity_ref:String(values.source??'').trim(),
            target_entity_refs:targets,
            relation_label:rule.link_type_ref==='*'
              ?String(values.relation_label??'').trim():null,
            generic_owner_slot:rule.link_type_ref==='*'
              ?values.generic_owner_slot:null,
          });
          if(!result.created.length){
            this.showStatus('Every selected canonical Link already exists');
            return true;
          }
          void this.commit(result.model,
            'Created '+result.created.length+' canonical Links')
            .catch(error=>this.report(error,'cw_batch_link_commit'));
          return true;
        }catch(error){
          this.report(error,'cw_batch_link');
          return false;
        }
      },
    });
  }
  availableMainLinks(){
    return availableCanonicalLinkBatchRules(this.catalog);
  }

  openLinkMenu(source,target,event){
    let options;
    try{
      // The shared Ruleset-driven candidate filter owns the explicit
      // schema_property vs state_value distinction for every authoring view.
      options=availableCanonicalLinkCandidates(this.cw,this.catalog,source,target);
    }catch(error){this.report(error,'cw_link_candidates');return;}
    if(!options.length){
      this.showStatus('No compatible pinned Link Ruleset for the selected endpoints');
      return;
    }
    this.menu.open({
      kind:'choices',title:'Canonical Link · source → target',
      position:{x:event.clientX,y:event.clientY},
      choices:options.map(rule=>({
        id:rule.id,label:rule.link_type_ref==='*'
          ?'Generic Link · open relation':rule.link_type_ref,
        detail:rule.link_type_ref==='*'
          ?'Explicit relation label and declaring Entity'
          :`${rule.parent_role??'source'} → ${rule.child_role??'target'}`,
      })),
      onChoose:choice=>{
        const selected=options.find(rule=>rule.id===choice.id);
        if(!selected)return false;
        if(selected.link_type_ref==='*'){
          this.menu.open({
            kind:'form',title:'Generic Link · relation and declaring owner',
            fields:[
              {id:'relation_label',label:'Relation label / #topology ref',
                type:'text',value:''},
              {id:'owner_entity_ref',label:'Declaring Entity.id',
                type:'text',value:''},
            ],
            submitLabel:'Create canonical Link',
            onSubmit:values=>{
              try{
                const result=createCanonicalLink(this.cw,this.catalog,{
                  ...selected,
                  relation_label:String(values.relation_label??'').trim(),
                  owner_entity_ref:String(values.owner_entity_ref??'').trim(),
                });
                if(result.existing){
                  this.showStatus('This exact generic Link already exists');
                  return true;
                }
                void this.commit(result.model,
                  'Created '+result.owner_entity_ref+'/'+result.property_ref)
                  .catch(error=>this.report(error,'cw_generic_link_commit'));
                return true;
              }catch(error){
                this.report(error,'cw_generic_link_create');
                return false;
              }
            },
          });
          return false;
        }
        if(selected.link_type_ref==='state_bind'){
          this.menu.open({
            kind:'form',title:'StateBind · explicit target bind point',
            fields:[{id:'bind_point_ref',label:'bind_point_ref',
              type:'text',value:''}],
            submitLabel:'Create StateBind',
            onSubmit:values=>{
              try{
                const result=createCanonicalLink(this.cw,this.catalog,{
                  ...selected,bind_point_ref:values.bind_point_ref,
                });
                if(result.existing){
                  this.showStatus('This exact canonical StateBind already exists');
                  return true;
                }
                void this.commit(result.model,
                  `Created ${result.owner_entity_ref}/${result.property_ref}`)
                  .catch(error=>this.report(error,'cw_state_bind_create'));
                return true;
              }catch(error){this.report(error,'cw_state_bind_create');return false;}
            },
          });
          return false;
        }
        if(selected.link_type_ref==='event_condition'){
          const modes=selected.condition_modes??[];
          if(!modes.length)return false;
          const types=selected.expected_value_types??[];
          this.menu.open({
            kind:'form',title:'Event Condition · package Ruleset',
            fields:[
              {id:'condition_mode',label:'Condition mode',type:'select',
                options:modes,value:modes[0]},
              {id:'expected_value_type',label:'Expected type',type:'select',
                options:types,value:types[0]??'',
                enabledWhen:values=>values.condition_mode==='value_equals'},
              {id:'expected_value',label:'Expected value',type:'text',value:'',
                enabledWhen:values=>values.condition_mode==='value_equals'},
            ],
            submitLabel:'Create Event Condition',
            onSubmit:values=>{
              try{
                const mode=values.condition_mode;
                const args={...selected,condition_mode:mode};
                if(mode==='value_equals'){
                  const type=values.expected_value_type;
                  if(type==='boolean'){
                    if(!['true','false'].includes(values.expected_value))
                      throw Error('Boolean expected value must be true or false');
                    args.expected_value=values.expected_value==='true';
                  }else if(type==='integer'){
                    if(!/^-?(?:0|[1-9]\\d*)$/.test(values.expected_value))
                      throw Error('Integer expected value must be a decimal integer');
                    args.expected_value=Number(values.expected_value);
                  }else if(type==='string'){
                    args.expected_value=values.expected_value;
                  }else throw Error('Expected value type is not supported');
                  args.expected_value_type=type;
                }
                const result=createCanonicalLink(this.cw,this.catalog,args);
                if(result.existing){
                  this.showStatus('This exact canonical Event Condition already exists');
                  return true;
                }
                void this.commit(result.model,
                  `Created ${result.owner_entity_ref}/${result.property_ref}`)
                  .catch(error=>this.report(error,'cw_event_condition_create'));
                return true;
              }catch(error){this.report(error,'cw_event_condition_create');return false;}
            },
          });
          return false;
        }
        if(selected.link_type_ref==='function_call'){
          const owner=this.navigation?.byRef.get(selected.source.entity_ref);
          const local=owner?.properties?.filter(p=>p.property_type_ref==='data')
            .map(p=>p.id)??[];
          this.menu.open({
            kind:'form',title:'Function Call · owner-local Data',
            fields:[
              {id:'input_refs',label:'Input Data refs',type:'text',value:''},
              {id:'output_refs',label:'Output Data refs',type:'text',value:''},
            ],
            submitLabel:'Create Function Call',
            onSubmit:values=>{
              try{
                const parse=value=>String(value??'').split(',')
                  .map(x=>x.trim()).filter(Boolean);
                const inputs=parse(values.input_refs),outputs=parse(values.output_refs);
                const all=[...inputs,...outputs];
                if(all.some(ref=>!local.includes(ref)))
                  throw Error('Function Call Data refs must resolve in the same owner');
                const result=createCanonicalLink(this.cw,this.catalog,{
                  ...selected,input_refs:inputs,output_refs:outputs,
                });
                if(result.existing){
                  this.showStatus('This exact canonical Function Call already exists');
                  return true;
                }
                void this.commit(result.model,
                  `Created ${result.owner_entity_ref}/${result.property_ref}`)
                  .catch(error=>this.report(error,'cw_function_call_create'));
                return true;
              }catch(error){this.report(error,'cw_function_call_create');return false;}
            },
          });
          return false;
        }
        try{
          const result=createCanonicalLink(this.cw,this.catalog,selected);
          if(result.existing){
            this.showStatus('This exact canonical Link already exists');
            return true;
          }
          void this.commit(result.model,
            `Created ${result.owner_entity_ref}/${result.property_ref}`)
            .catch(error=>this.report(error,'cw_link_create'));
        }catch(error){this.report(error,'cw_link_create');return false;}
        return true;
      },
    });
  }
  openDecisionBranchEditor(){
    const selected=this.selectedLink;
    if(!selected)return;
    const owner=this.navigation?.byRef.get(selected.entity_ref);
    const original=owner?.properties?.find(p=>
      p.id===selected.property_ref&&p.property_type_ref==='link'
      &&p.value?.link_type_ref==='flow');
    if(!original)return;
    const declaration=original.value?.properties??{};
    this.menu.open({
      kind:'form',title:'Decision branch · exact canonical Flow Link',
      fields:[
        {id:'name',label:'Branch name',type:'text',
          value:declaration.branch_name??''},
        {id:'condition',label:'Condition JSON (blank clears)',type:'text',
          value:declaration.condition===undefined?''
            :JSON.stringify(declaration.condition)},
      ],
      submitLabel:'Validate and save branch',
      onSubmit:values=>{
        try{
          const name=String(values.name??'').trim();
          const raw=String(values.condition??'').trim();
          const condition=raw?JSON.parse(raw):undefined;
          if(!name)return false;
          if(condition!==undefined&&(!condition||Array.isArray(condition)
            ||typeof condition!=='object'))return false;
          const from=this.links().find(l=>
            l.owner_entity_ref===selected.entity_ref
            &&l.property_ref===selected.property_ref)?.from;
          const role=flowVisualProfile(this.navigation.byRef.get(from?.entity_ref))?.role;
          if(role!=='decision')throw Error('Source must be explicitly declared Decision');
          const next=clone(this.cw);
          const target=next.entities.find(e=>e.id===selected.entity_ref)
            ?.properties.find(p=>p.id===selected.property_ref);
          if(!target||target.status==='locked')
            throw Error('Link is not available for authoring');
          target.value.properties={...target.value.properties,
            branch_name:name};
          if(condition===undefined)delete target.value.properties.condition;
          else target.value.properties.condition=condition;
          void this.commit(next,'Edited Decision branch '+selected.property_ref)
            .catch(error=>this.report(error,'cw_decision_branch_commit'));
          return true;
        }catch(error){this.report(error,'cw_decision_branch');return false;}
      },
    });
  }
  openBatchPropertyEdit(){
    if(!this.source||!this.cw)
      return this.showStatus('Open a canonical CW package first');
    if(this.isCommitting)return this.showStatus('Canonical transaction in progress');
    const refs=[...this.selected];
    if(refs.length<2||refs.some(ref=>!this.navigation?.byRef.has(ref)))
      return this.showStatus('Select at least two exact canonical Entities');
    let owners,choices;
    try{
      owners=refs.map(ref=>this.navigation.byRef.get(ref));
      choices=availableCanonicalPropertyBatchChoices(owners);
    }catch(error){this.report(error,'cw_batch_property_inventory');return;}
    if(!choices.length)
      return this.showStatus('Selection has no common editable owner-local Properties');
    this.menu.open({
      kind:'form',
      title:'Batch Property value · '+refs.length+' canonical Entities',
      fields:[
        {id:'property_ref',label:'Common owner-local Property id',
          type:'select',options:choices.map(item=>({
            value:item.property_ref,
            label:item.property_ref+' · '+item.property_type_ref+
              ' · '+item.ruleset_ref,
          })),value:choices[0].property_ref},
        {id:'value',label:'Explicit replacement value (JSON)',
          type:'textarea',rows:12,value:''},
      ],
      submitLabel:'Apply one atomic CW mutation batch',
      onSubmit:values=>{
        try{
          const raw=String(values.value??'').trim();
          if(!raw)throw Error('Enter the explicit replacement JSON value');
          const replacement=JSON.parse(raw);
          if(this.rulesetContext!==CW_RULESET_CONTEXT&&mentionsLogic(replacement))
            throw Error('#LOGIC Property updates require CW Ruleset context');
          const current=refs.map(ref=>this.navigation?.byRef.get(ref));
          const prepared=prepareCanonicalPropertyBatch({
            entities:current,property_ref:String(values.property_ref??''),
            value:replacement,
          });
          if(prepared.unchanged){
            this.showStatus('Every selected Property already has this value');
            return true;
          }
          const sourceId=this.source.id;
          const revision=this.acceptedSourceRevision();
          this.isCommitting=true;
          void (async()=>{
            await commitCwOperation('mutate',{
              source_id:sourceId,expected_revision:revision,
              mutations:prepared.mutations,
            });
            await this.refreshCanonicalAfterExternalAuthoring(sourceId);
            if(this.source?.id===sourceId){
              this.selected=new Set(refs.filter(ref=>
                this.navigation?.byRef.has(ref)));
              this.render();
              this.showStatus('Updated '+prepared.mutations.length+
                ' owner-local Properties in one canonical transaction');
            }
          })().catch(error=>this.report(error,'cw_batch_property_commit'))
            .finally(()=>{this.isCommitting=false;});
          return true;
        }catch(error){
          this.report(error,'cw_batch_property');
          return false;
        }
      },
    });
  }
  openLinkMetadataEdit(){
    const selected=this.selectedLink;
    if(!selected)return this.showStatus('Select a canonical Link first');
    const owner=this.navigation?.byRef.get(selected.entity_ref);
    if(!owner)throw Error('Link declaring Entity does not resolve');
    const original=canonicalLinkProperty(owner,selected.property_ref);
    const rules=(this.catalog?.link_rulesets??[]).filter(item=>
      item.id===original.ruleset_ref&&item.property_type_ref==='link');
    if(rules.length!==1)throw Error('Mounted Link Ruleset is ambiguous');
    const rule=rules[0];
    editableCanonicalLink(original,rule);
    if(owner.status==='locked')
      throw Error('Locked declaring Entity cannot modify a Link');
    this.menu.open({
      kind:'form',title:'Edit canonical Link metadata',
      fields:[{
        id:'metadata',label:'value.properties (JSON)',
        type:'text',value:JSON.stringify(original.value?.properties??{}),
      }],
      submitLabel:'Update Link metadata',
      onSubmit:values=>{
        try{
          const current=canonicalLinkProperty(
            this.navigation.byRef.get(selected.entity_ref),selected.property_ref);
          if(current.status==='locked')
            throw Error('Link became locked');
          let metadata;
          try{metadata=JSON.parse(values.metadata);}
          catch{throw Error('Link metadata must be valid JSON');}
          const plan=prepareCanonicalLinkMetadataEdit({
            property:current,rule,properties:metadata,
          });
          if(plan.unchanged){
            this.showStatus('Canonical Link metadata unchanged');
            return true;
          }
          const next=clone(this.cw);
          const entity=next.entities.find(item=>item.id===selected.entity_ref);
          const target=canonicalLinkProperty(entity,selected.property_ref);
          target.value=plan.value;
          void this.commit(next,'Updated Link metadata '+
            selected.entity_ref+'/'+selected.property_ref)
            .catch(error=>this.report(error,'cw_link_metadata_commit'));
          return true;
        }catch(error){
          this.report(error,'cw_link_metadata_edit');
          return false;
        }
      },
    });
  }
  openLinkRewire(){
    const selected=this.selectedLink;
    if(!selected)return this.showStatus('Select a canonical Link first');
    const link=this.links().find(item=>
      item.owner_entity_ref===selected.entity_ref
      &&item.property_ref===selected.property_ref);
    if(!link||link.status!=='resolved')
      return this.showStatus('Rewire requires resolved canonical endpoints');
    this.menu.open({
      kind:'choices',title:'Rewire exact canonical Link endpoint',
      choices:[
        {id:'source',label:'Source (parent_ref)',
          detail:link.from.entity_ref+
            (link.from.property_ref?'/'+link.from.property_ref:'')},
        {id:'target',label:'Target (child_ref)',
          detail:link.to.entity_ref+
            (link.to.property_ref?'/'+link.to.property_ref:'')},
      ],
      onChoose:choice=>{
        this.cancelLinkIntent();
        this.linkGesture.armRewire({
          owner_entity_ref:selected.entity_ref,
          property_ref:selected.property_ref,
          endpoint:choice.id,
        });
        this.showStatus('Rewire '+choice.id+
          ' · select an exact Entity or Property anchor on the canvas');
        return true;
      },
    });
  }
  confirmLinkDelete(){
    const selected=this.selectedLink;
    if(!selected)return this.showStatus('Select a canonical Link Property first');
    if(!window.confirm(`Delete canonical Link ${selected.entity_ref}/${selected.property_ref}?`))
      return;
    try{
      const {model}=deleteCanonicalLink(this.cw,{
        owner_entity_ref:selected.entity_ref,property_ref:selected.property_ref,
      });
      void this.commit(model,`Deleted Link ${selected.property_ref}`)
        .catch(error=>this.report(error,'cw_link_delete'));
    }catch(error){this.report(error,'cw_link_delete');}
  }
  openMouseSettings(){
    const p=this.mousePreferences;
    this.menu.open({
      kind:'form',title:'Settings · Mouse',
      fields:[
        {id:'panSensitivity',label:'Canvas drag speed',type:'number',
          min:0.1,max:2,step:0.05,value:p.panSensitivity},
        {id:'nodeDragSensitivity',label:'Node drag speed',type:'number',
          min:0.1,max:2,step:0.05,value:p.nodeDragSensitivity},
        {id:'wheelZoomSpeed',label:'Wheel zoom speed',type:'number',
          min:0.01,max:0.5,step:0.01,value:p.wheelZoomSpeed},
        {id:'reset',label:'Reset defaults',type:'checkbox',value:false},
      ],
      submitLabel:'Save settings',
      onSubmit:values=>{
        try{
          this.mousePreferences=saveMousePreferences(values.reset
            ?{...DEFAULT_MOUSE_PREFERENCES}:{
              panSensitivity:values.panSensitivity,
              nodeDragSensitivity:values.nodeDragSensitivity,
              wheelZoomSpeed:values.wheelZoomSpeed,
            });
          this.showStatus('Mouse settings saved');
          return true;
        }catch(error){this.showStatus(error.message);return false;}
      },
    });
  }
  svgCoordinates(event){
    const matrix=this.svg.getScreenCTM();
    if(!matrix)throw Error('SVG viewport transform unavailable');
    const p=new DOMPoint(event.clientX,event.clientY)
      .matrixTransform(matrix.inverse());
    return [p.x,p.y];
  }
  openDecisionPortSettings(entityRef,position=null){
    if(!this.navigation?.byRef.has(entityRef))return;
    const v=this.focusView();
    const previous=v.dynamicPortSettings?.[entityRef]??{};
    const mode=previous.orientation_mode==='fixed'?'fixed':'automatic';
    this.menu.open({
      kind:'form',title:'Decision ports · projection only',
      position,
      fields:[
        {id:'orientation',label:'Orientation',type:'select',
          value:mode,options:['automatic','fixed']},
        {id:'angle',label:'Fixed output angle (degrees)',type:'number',
          value:previous.angle_deg??0,step:1},
      ],
      onSubmit:values=>{
        const angle=Number(values.angle);
        if(!Number.isFinite(angle)
          ||!['automatic','fixed'].includes(values.orientation))return false;
        v.dynamicPortSettings??={};
        v.dynamicPortSettings[entityRef]={
          orientation_mode:values.orientation,
          angle_deg:((angle%360)+360)%360,
        };
        this.persistView();this.render();
        return true;
      },
    });
  }
  openLayoutSettings(position=null,group=null) {
    if(!this.focus)return;
    const v=this.focusView();
    if(group?.parentRef&&SIDES.includes(group.side)){
      const {parentRef,side}=group;
      const offset=v.childGroupPositions?.[parentRef]?.[side]??[0,0];
      this.menu.open({
        kind:'form',
        title:'Child group · '+parentRef+' / '+side,
        position,
        fields:[
          {id:'x',label:'X offset',type:'number',step:1,value:offset[0]},
          {id:'y',label:'Y offset',type:'number',step:1,value:offset[1]},
        ],
        submitLabel:'Apply child group position',
        onSubmit:values=>{
          const x=Number(values.x),y=Number(values.y);
          if(!Number.isFinite(x)||!Number.isFinite(y))return false;
          v.childGroupPositions??={};
          v.childGroupPositions[parentRef]??={};
          v.childGroupPositions[parentRef][side]=[x,y];
          this.persistView();this.render();
          return true;
        },
      });
      return;
    }
    const modes=['top_down_horizontal','left_right_vertical',
      'top_down_array','left_right_array'];
    this.menu.open({
      kind:'form',title:'Layout handle · projection only',
      position,
      fields:[
        {id:'side',label:'Direction',type:'select',value:v.side||'right',
          options:SIDES},
        {id:'mode',label:'Layout',type:'select',
          value:v.layoutMode||((v.side==='left'||v.side==='right')
            ?'top_down_horizontal':'left_right_vertical'),options:modes},
        {id:'width',label:'Array width',type:'number',
          min:1,max:128,step:1,value:v.arrayWidth??4},
        {id:'connector',label:'Connector',type:'select',
          value:v.connectorType??'curved',options:['curved','angular']},
      ],
      onSubmit:values=>{
        const width=Number(values.width);
        if(!Number.isSafeInteger(width)||width<1||width>128){
          this.showStatus('Layout width must be 1..128');
          return false;
        }
        if(!SIDES.includes(values.side)||!modes.includes(values.mode)
            ||!['curved','angular'].includes(values.connector))return false;
        Object.assign(v,{side:values.side,layoutMode:values.mode,
          arrayWidth:width,connectorType:values.connector});
        this.persistView();this.render();
        return true;
      },
    });
  }
  drawingCoordinates(event) {
    // Inverse SVG screen transform accounts for preserveAspectRatio, zoom,
    // viewport size and the presentation-only world transform.
    const matrix=this.world.getScreenCTM();
    if(!matrix)throw Error('CW projection screen transform unavailable');
    const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    return [p.x,p.y];
  }
  startGesture(kind,ref,event,other={}) {
    if(event.button!==0) return;
    event.stopPropagation();event.preventDefault();
    this.gesture={kind,ref,start:this.drawingCoordinates(event),
      startClient:[event.clientX,event.clientY],startView:{...this.view},
      originView:clone(this.focusView()), ...other };
    this.svg.setPointerCapture(event.pointerId);
  }
  pointerMove(event){
    if(!this.gesture)return;
    const g=this.gesture;
    if(g.kind==='pan'){
      const current=this.svgCoordinates(event);
      this.view={...g.startView,
        x:g.startView.x+(current[0]-g.startSvg[0])*this.mousePreferences.panSensitivity,
        y:g.startView.y+(current[1]-g.startSvg[1])*this.mousePreferences.panSensitivity};
      // Moving the camera does not change any Projection geometry. Avoid
      // rebuilding every simultaneous Projection on every pointer frame.
      this.render({updateOverview:false});
      return;
    }
    const [x,y]=this.drawingCoordinates(event);
    const dx=x-g.start[0],dy=y-g.start[1];
    if(g.kind==='link'){
      g.pointer=[x,y];this.render();
    }else if(g.kind==='node'){
      const v=this.focusView();
      const original=g.originView.positions[g.ref]||(()=> {
        const n=this.layout?.nodes.get(g.ref);
        return n?[n.x,n.y]:[0,0];
      })();
      v.positions[g.ref]=[
        original[0]+dx*this.mousePreferences.nodeDragSensitivity,
        original[1]+dy*this.mousePreferences.nodeDragSensitivity];
      v.nodeModes ??= {};
      v.nodeModes[g.ref]=false; // explicitly authored placement is a fixed anchor.
      this.render({updateOverview:false});
    }else if(g.kind==='handle'){
      const v=this.focusView();
      v.offset=[Number(g.originView.offset?.[0]||0)+dx,Number(g.originView.offset?.[1]||0)+dy];
      this.render({updateOverview:false});
    }
  }
  pointerUp(event){
    if(!this.gesture)return;
    const g=this.gesture;
    this.gesture=null;
    if(this.svg.hasPointerCapture(event.pointerId))this.svg.releasePointerCapture(event.pointerId);
    this.svg.classList.remove('cw2d-panning');
    if(g.kind==='node'||g.kind==='handle'){
      this.persistView();
      this.renderProjectionOverview();
    }
    if(g.kind==='pan')this.saveActiveSource();
    if(g.kind==='link'){
      const hit=document.elementFromPoint(event.clientX,event.clientY);
      const node=hit?.closest?.('[data-entity-ref]');
      const anchor=hit?.closest?.('[data-anchor-entity-ref]');
      const target=anchor?.dataset?.anchorEntityRef??node?.dataset?.entityRef;
      const source=g.endpoint??{type:'main',entity_ref:g.ref};
      const endpoint=target?{
        type:anchor?.dataset?.anchorType==='prop'?'prop':'main',
        entity_ref:target,
        ...(anchor?.dataset?.anchorType==='prop'
          ?{property_ref:anchor.dataset.anchorPropertyRef}:{}),
      }:null;
      if(endpoint&&!(
        source.type===endpoint.type &&source.entity_ref===endpoint.entity_ref
        &&(source.property_ref??null)===(endpoint.property_ref??null))){
        this.openLinkMenu(source,endpoint,event);
      }else if(!endpoint&&source.type==='main'
          &&this.projectionType==='flowchart'
          &&this.navigation?.byRef.get(source.entity_ref)
            ?.metadata?.structure?.node_flow_type_ref){
        this.openFlowChildCreate(source.entity_ref);
      }else if(!endpoint&&source.type==='main'
          &&this.navigation?.absRefs.includes(source.entity_ref)){
        this.openCreate(source.entity_ref);
      }else this.showStatus('No compatible canonical Link target or creation route');
      this.render();
    }
  }
  cancelGesture(){
    if(this.gesture?.originView){
      this.views.set(this.focusKey(),this.gesture.originView);
    }
    if(this.gesture?.kind==='pan'&&this.gesture.startView)
      this.view={...this.gesture.startView};
    this.svg.classList.remove('cw2d-panning');
    this.gesture=null;this.linkStart=null;this.menu.close();this.render();
  }
  drawLine(start,end,css='cw2d-edge',angular=false){
    const dx=end[0]-start[0],dy=end[1]-start[1];
    const d=angular
      ? `M ${start[0]} ${start[1]} L ${end[0]} ${end[1]}`
      : Math.abs(dx)>=Math.abs(dy)
      ? `M ${start[0]} ${start[1]} C ${start[0]+dx*.5} ${start[1]}, ${end[0]-dx*.5} ${end[1]}, ${end[0]} ${end[1]}`
      : `M ${start[0]} ${start[1]} C ${start[0]} ${start[1]+dy*.5}, ${end[0]} ${end[1]-dy*.5}, ${end[0]} ${end[1]}`;
    return svg('path',{d,class:css,fill:'none'});
  }
  renderNav(){
    this.nav.replaceChildren();
    if(!this.navigation){this.nav.textContent='Open a CW package';return;}
    const h=document.createElement('h3');
    h.textContent=this.workingTopology==='structure_tree'?'StructureTree'
      :this.workingTopology.startsWith('link:')?'Link hierarchy'
      :this.navigation.absRefs.length?'#ABS':'#MODEL';
    this.nav.append(h);
    // Canonical creation intents are not application-global commands.
    this.newButton.hidden=!this.navigation.absRefs.includes(this.focus);
    this.nav.append(this.addButton);
    const search=document.createElement('input');
    search.type='search';search.dataset.cwSearch='';
    search.placeholder='Search canonical Entities';
    search.className='cw2d-search';search.value=this.navSearch;
    search.addEventListener('input',event=>{
      this.navSearch=event.target.value;
      const caret=event.target.selectionStart;
      this.renderNav();
      const replacement=this.nav.querySelector('[data-cw-search]');
      replacement?.focus();
      if(typeof caret==='number'&&caret>=0)replacement?.setSelectionRange(caret,caret);
    });
    this.nav.append(search);
    const list=document.createElement('div');list.className='cw2d-tree';
    const walk=(ref,level,trail=new Set())=>{
      if(trail.has(ref))return;
      const entity=this.navigation.byRef.get(ref);
      const btn=control(entity?.name||ref,()=>this.navigate(ref),ref);
      btn.style.paddingLeft=`${12+level*16}px`;
      btn.className=ref===this.focus?'cw2d-nav-entry active':'cw2d-nav-entry';
      list.append(btn);
      if(level>10)return;
      const next=new Set(trail);next.add(ref);
      for(const child of this.navigation.children(ref))walk(child,level+1,next);
    };
    if(this.navSearch.trim()){
      const query=this.navSearch.trim().toLowerCase();
      const found=[...this.navigation.byRef.values()].filter(e=>
        e.id.toLowerCase().includes(query)
        ||(e.name||'').toLowerCase().includes(query));
      for(const entity of found.slice(0,150)){
        const btn=control(entity.name||entity.id,()=>{
          if(this.navigation.absRefs.includes(entity.id))this.navigate(entity.id);
          else this.locateEntity(entity.id);
        },entity.id);
        btn.className='cw2d-nav-entry cw2d-search-result';
        list.append(btn);
      }
      const count=document.createElement('p');
      count.textContent=`${found.length} canonical matches`;
      this.nav.append(count);
    }else if(this.workingTopology==='model'){
      for(const ref of this.navigation.byRef.keys()){
        const e=this.navigation.byRef.get(ref);
        const btn=control(e?.name??ref,()=>this.navigate(ref),ref);
        btn.className=ref===this.focus?'cw2d-nav-entry active':'cw2d-nav-entry';
        list.append(btn);
      }
    }else if(this.workingTopology==='structure_tree'||this.workingTopology.startsWith('link:')){
      const hierarchy=this.currentView();
      for(const ref of hierarchy.refs){
        const entity=this.navigation.byRef.get(ref)??this.virtualNodes.get(ref);
        const button=control(entity?.name??ref,()=>this.navigate(ref),ref);
        button.className=ref===this.focus?'cw2d-nav-entry active':'cw2d-nav-entry';
        button.style.paddingLeft=`${12+(hierarchy.depths[ref]??0)*16}px`;
        list.append(button);
      }
    }else if(this.workingTopology.startsWith('members:')){
      walk(this.workingTopology.slice('members:'.length),0);
    }else this.navigation.roots.forEach(root=>walk(root,0));
    this.nav.append(list);
    const view=this.currentView();
    if(view){
      const label=document.createElement('p');
      label.textContent=this.workingTopology==='members'
        ?`${view.total_members} direct · ${view.visible_total} visible · ${view.generations} generations · page ${view.page+1}/${view.pages}`
        :`${view.total_members} connected Entities · page ${view.page+1}/${view.pages}`;
      this.nav.append(label);
      if(view.pages>1){
        const prev=control('‹',()=>this.navigate(this.focus,view.page-1));prev.disabled=view.page===0;
        const next=control('›',()=>this.navigate(this.focus,view.page+1));next.disabled=view.page>=view.pages-1;
        this.nav.append(prev,next);
      }
    }
  }
  renderLinkInspector(){
    const links=this.links();
    const title=document.createElement('h4');
    title.textContent=`Canonical Links (${links.length})`;
    this.details.append(title);
    const select=document.createElement('select');
    select.className='cw2d-filter';
    const types=['*',...new Set(links.map(link=>link.link_type_ref).filter(Boolean))].sort();
    for(const type of types){
      const option=document.createElement('option');
      option.value=type;option.textContent=type==='*'?'All Link types':type;
      option.selected=this.linkTypeFilter===type;select.append(option);
    }
    select.addEventListener('change',()=>{
      this.linkTypeFilter=select.value;
      this.saveActiveSource();this.render();
    });
    this.details.append(select);
    // Canonical relation topologies are independent visibility layers. The
    // inspector filter above affects only this list, never the rendered layers.
    const visibility=document.createElement('div');
    visibility.className='cw2d-topology-visibility';
    const heading=document.createElement('h4');
    heading.textContent='Visible topologies';
    visibility.append(heading);
    const choices=[['structure_tree','StructureTree'],['events','Events'],
      ...types.filter(type=>type!=='*').map(type=>['link:'+type,type])];
    for(const [type,label] of choices){
      const row=document.createElement('label');
      const toggle=document.createElement('input');
      toggle.type='checkbox';
      toggle.checked=type==='structure_tree'?this.structureTreeVisible
        :type==='events'?this.eventsVisible
        :this.hiddenLinkTypes[type.slice(5)]!==true;
      toggle.addEventListener('change',()=>{
        if(type==='structure_tree')this.structureTreeVisible=toggle.checked;
        else if(type==='events')this.eventsVisible=toggle.checked;
        else{
          const key=type.slice(5);
          if(toggle.checked)delete this.hiddenLinkTypes[key];
          else this.hiddenLinkTypes[key]=true;
        }
        this.saveActiveSource();this.render();
      });
      row.append(toggle,document.createTextNode(label));
      visibility.append(row);
    }
    this.details.append(visibility);
    const matches=links.filter(l=>this.linkTypeFilter==='*'||l.link_type_ref===this.linkTypeFilter);
    const unresolved=matches.filter(l=>l.status!=='resolved').length;
    const summary=document.createElement('p');
    summary.textContent=`${matches.length} Links · ${unresolved} unresolved endpoints`;
    this.details.append(summary);
    const list=document.createElement('div');list.className='cw2d-link-list';
    for(const link of matches.slice(0,100)){
      const label=`${link.property_ref} · ${link.link_type_ref??'?'}${link.status!=='resolved'?' ⚠':''}`;
      const button=control(label,()=>this.chooseLink(link),link.owner_entity_ref);
      button.dataset.canonicalOwnerRef=link.owner_entity_ref;
      button.dataset.canonicalPropertyRef=link.property_ref;
      list.append(button);
    }
    if(matches.length>100){
      const notice=document.createElement('p');
      notice.textContent=`Showing 100 of ${matches.length} Links`;
      list.append(notice);
    }
    this.details.append(list);
  }
  openStateSourceSimulation(entityRef){
    const entity=this.navigation?.byRef.get(entityRef);
    if(!entity)return;
    this.menu.open({
      kind:'form',title:'Simulated StateBind · '+entityRef,
      fields:[{id:'value',label:'Explicit JSON VALUE',type:'text',value:''}],
      submitLabel:'Apply simulation VALUE',
      onSubmit:values=>{
        try{
          const sourceValue=JSON.parse(String(values.value??''));
          const result=applySimulatedStateSource(this.cw,this.links(),
            this.runtimeValues,this.source.id,entityRef,sourceValue);
          this.showStatus('Simulation StateBind · '+result.target_count+
            ' exact VALUE targets updated · no canonical mutation');
          this.render();
          return true;
        }catch(error){this.report(error,'cw_sim_statebind');return false;}
      },
    });
  }
  beginFlowSimulation(entityRef){
    try{
      this.flowSimulation=createFlowSimulation(this.cw,this.links(),entityRef,{
        runtimeValues:this.runtimeValues,sourceId:this.source.id,
      });
      this.showStatus('Simulation started · '+entityRef);
      this.render();
    }catch(error){this.report(error,'cw_flow_simulation_start');}
  }
  advanceFlowSimulation(options={}){
    if(!this.flowSimulation)return;
    try{
      const result=stepFlowSimulation(this.flowSimulation,options);
      this.showStatus('Simulation · '+(result?.status??this.flowSimulation.status));
      this.render();
    }catch(error){this.report(error,'cw_flow_simulation_step');}
  }
  renderFlowSimulationInspector(entity){
    if(this.projectionType!=='flowchart')return;
    const role=flowVisualProfile(entity)?.role;
    if(!role)return;
    const section=document.createElement('section');
    section.className='cw2d-flow-simulation';
    const heading=document.createElement('h4');
    heading.textContent='Flow simulation · no production effects';
    section.append(heading);
    if(role==='start'){
      section.append(control('Start from this Start node',()=>{
        this.beginFlowSimulation(entity.id);
      }));
    }
    if(['button','constant','toggle','slider'].includes(role)){
      section.append(control('Apply simulated StateBind VALUE',()=>{
        this.openStateSourceSimulation(entity.id);
      }));
    }
    const session=this.flowSimulation;
    if(!session){this.details.append(section);return;}
    const snapshot=simulationSnapshot(session);
    const status=document.createElement('p');
    status.textContent=snapshot.status+' · '+snapshot.step_count+
      ' steps · '+snapshot.active_tokens.length+' queued tokens';
    section.append(status);
    if(session.waiting?.kind==='decision'){
      const note=document.createElement('p');
      note.textContent='Choose an explicit canonical Decision branch';
      section.append(note);
      for(const choice of simulationChoices(session)){
        section.append(control(choice.label+' · '+choice.property_ref,()=>{
          this.advanceFlowSimulation({selected_link_ref:choice.id});
        }));
      }
    }else if(session.waiting?.kind==='delay'){
      section.append(control('Resume explicit Delay',()=>{
        this.advanceFlowSimulation({resume_delay:true});
      }));
    }else if(session.status==='running'){
      section.append(control('Step',()=>this.advanceFlowSimulation()));
    }
    section.append(control('Clear simulation',()=>{
      this.flowSimulation=null;this.render();
    }));
    const trace=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent='Derived trace ('+snapshot.trace.length+')';
    trace.append(summary);
    const pre=document.createElement('pre');
    pre.textContent=JSON.stringify(snapshot.trace.slice(-50),null,2);
    trace.append(pre);section.append(trace);
    this.details.append(section);
  }
  renderBehaviorInspector(entityRef){
    // This view never claims to execute a Function or Event: the model may
    // declare structure only, and runtime conditions are context-dependent.
    const graph=projectBehavior(this.cw,this.links(),entityRef);
    const title=document.createElement('h4');
    title.textContent=`Behavior boundaries (${graph.edges.length})`;
    this.details.append(title);
    const note=document.createElement('p');
    note.textContent='Explicit CW Property relations only; runtime state is not inferred.';
    this.details.append(note);
    const address=endpoint=>endpoint.property_ref==null?endpoint.entity_ref
      :`${endpoint.entity_ref}/${endpoint.property_ref}`;
    for(const edge of graph.edges.slice(0,80)){
      const row=document.createElement('details');
      row.className='cw2d-behavior-edge';
      const summary=document.createElement('summary');
      summary.textContent=`${edge.type} · ${edge.property_ref}`;
      row.append(summary);
      const from=control(`From: ${address(edge.from)}`,()=>{
        if(edge.from.property_ref)this.chooseProperty(edge.from.entity_ref,edge.from.property_ref);
        else this.locateEntity(edge.from.entity_ref);
      });
      const to=control(`To: ${address(edge.to)}`,()=>{
        if(edge.to.property_ref)this.chooseProperty(edge.to.entity_ref,edge.to.property_ref);
        else this.locateEntity(edge.to.entity_ref);
      });
      row.append(from,to);this.details.append(row);
    }
    if(graph.gaps.length){
      const gap=document.createElement('p');gap.className='cw2d-behavior-gap';
      gap.textContent=`${graph.gaps.length} unresolved behavior Link(s); not rendered as inferred edges`;
      this.details.append(gap);
    }
  }
  renderDetails(){
    this.details.replaceChildren();
    const title=document.createElement('h3');title.textContent='CW Inspector';this.details.append(title);
    const selectedEntity=this.selectedEntity();
    const selectedCount=this.selected.size;
    if(selectedCount===1 && selectedEntity?.entity_type_ref==='ABS'){
      this.details.append(this.renameButton,this.duplicateButton,this.deleteButton);
    }
    if(selectedCount>=1&&[...this.selected].every(ref=>this.navigation?.byRef.has(ref)))
      this.details.append(this.batchLinkButton);
    if(selectedCount>=2&&[...this.selected].every(ref=>this.navigation?.byRef.has(ref)))
      this.details.append(this.batchPropertyButton);
    if(selectedCount===2&&[...this.selected].every(ref=>this.navigation?.byRef.has(ref)))
      this.details.append(this.mergeCheckButton,this.mergeButton);
    const inspected=this.selectedLink??this.selectedProperty;
    if(inspected) {
      const entity=this.navigation?.byRef.get(inspected.entity_ref);
      const property=entity?.properties?.find(p=>p.id===inspected.property_ref);
      if(property){
        const kind=document.createElement('h4');
        kind.textContent=`${property.property_type_ref} · ${property.id}`;
        this.details.append(kind);
        const owner=control(entity.name||entity.id,()=>this.locateEntity(entity.id),entity.id);
        this.details.append(owner);
        const ruleset=document.createElement('code');
        ruleset.textContent=property.ruleset_ref||'No Ruleset';
        this.details.append(ruleset);
        const value=document.createElement('pre');
        value.textContent=JSON.stringify(property.value,null,2);
        this.details.append(value);
        if(property.property_type_ref!=='link'
          &&this.selectedProperty){
          this.details.append(control('Edit Property value',()=>
            this.editCanonicalProperty(inspected.entity_ref,
              inspected.property_ref)));
        }
        if(property.property_type_ref==='link'){
          if(this.selectedLink){
            const currentLink=this.links().find(l=>
              l.owner_entity_ref===entity.id&&l.property_ref===property.id);
            const role=flowVisualProfile(this.navigation.byRef.get(
              currentLink?.from?.entity_ref))?.role;
            if(property.value?.link_type_ref==='flow'&&role==='decision')
              this.details.append(control('Edit Decision branch',
                ()=>this.openDecisionBranchEditor()));
            this.details.append(control('Edit Link metadata',()=>
              this.openLinkMetadataEdit()));
            this.details.append(control('Rewire endpoint',()=>this.openLinkRewire()));
            this.details.append(control('Delete this Link',()=>this.confirmLinkDelete()));
          }
          const link=this.links().find(l=>l.owner_entity_ref===entity.id
            &&l.property_ref===property.id);
          if(link){
            const status=document.createElement('p');
            status.textContent=`Link status: ${link.status}`;
            this.details.append(status);
            for(const [role,endpoint] of [['Parent',link.from],['Child',link.to]]){
              const target=endpoint.status==='resolved'
                ? `${endpoint.entity_ref}${endpoint.type==='prop'?'/'+endpoint.property_ref:''}`
                : endpoint.reason;
              const button=control(`${role}: ${target}`,()=>{
                if(endpoint.status==='resolved')this.locateEntity(endpoint.entity_ref);
              });
              button.disabled=endpoint.status!=='resolved';
              this.details.append(button);
            }
          }
        }
      }
    }
    const entity=selectedEntity??this.navigation?.byRef.get(this.focus);
    if(!entity){
      const structural=this.virtualNodes.get(this.focus);
      if(structural){
        this.details.append('StructureTree · derived navigation node');
        this.details.append(document.createTextNode(structural.name));
      }else this.details.append('Select a canonical Entity');
      this.renderLinkInspector();
      return;
    }
    const context=document.createElement('p');
    context.className='cw2d-inspector-scope';
    context.textContent=selectedEntity?'Selected Entity':'Focused Entity · not selected';
    this.details.append(context);
    const name=document.createElement('strong');name.textContent=entity.name||entity.id;this.details.append(name);
    const id=document.createElement('code');id.textContent=entity.id;this.details.append(id);
    const type=document.createElement('p');type.textContent=`Type: ${entity.entity_type_ref}`;
    this.details.append(type);
    const properties=document.createElement('h4');properties.textContent='Properties';this.details.append(properties);
    if(this.catalog?.property_rulesets?.length)
      this.details.append(control('+ Canonical Property',
        ()=>this.openCanonicalPropertyCreate(entity.id),
        'Use an explicit package Ruleset and owner-local Property ID'));
    for(const p of entity.properties||[]){
      const item=document.createElement('details');
      const summary=document.createElement('summary');summary.textContent=`${p.id} · ${p.property_type_ref}`;
      item.append(summary);
      const value=document.createElement('pre');value.textContent=JSON.stringify(p.value,null,2);
      item.append(value);this.details.append(item);
      if(p.status==='unlocked'){
        if(p.property_type_ref!=='link')item.append(control('Edit Property value',
          ()=>this.editCanonicalProperty(entity.id,p.id),
          'Exact owner-local Property; revision-conditional server transaction'));
        item.append(control('Delete Property',
          ()=>this.deleteCanonicalProperty(entity.id,p.id),
          'Requires explicit confirmation and a successful server CW validation'));
      }
      if(!inspected){
        const inspect=control('Inspect',()=>p.property_type_ref==='link'
          ?this.chooseLink({owner_entity_ref:entity.id,property_ref:p.id})
          :this.chooseProperty(entity.id,p.id));
        item.append(inspect);
      }
    }
    this.renderLinkInspector();
    this.renderBehaviorInspector(entity.id);
    this.renderFlowSimulationInspector(entity);
    if(this.selectedEntity()&&
      (this.workingTopology==='members'||this.workingTopology.startsWith('members:'))){
      const selected=this.selectedEntity();
      const members=this.navigation.members(this.focus);
      if(members.includes(selected.id)){
        const move=document.createElement('div');move.className='cw2d-reorder';
        const earlier=control('Move earlier',()=>this.reorderSelectedMember(-1));
        earlier.disabled=members.indexOf(selected.id)<=0;
        const later=control('Move later',()=>this.reorderSelectedMember(1));
        later.disabled=members.indexOf(selected.id)>=members.length-1;
        move.append(earlier,later);this.details.append(move);
      }
    }
    if(this.projectionType==='timeline'){
      const current=this.focusView().timeBindings?.[entity.id];
      const temporal=document.createElement('h4');temporal.textContent='Temporal binding';
      this.details.append(temporal);
      const known=document.createElement('p');
      known.textContent=current?`Explicit date: ${current}`:'Unknown (no explicit binding)';
      this.details.append(known);
      if(entity.id!==this.focus){
        this.details.append(control('Set / clear date',()=>this.editTimelineBinding(entity.id)));
      }
    }
    if(entity.id!==this.focus){
      const settings=this.focusView();
      const holder=document.createElement('label');
      holder.className='cw2d-auto-align';
      const checkbox=document.createElement('input');
      checkbox.type='checkbox';checkbox.checked=settings.nodeModes?.[entity.id]!==false;
      checkbox.addEventListener('change',()=>{
        settings.nodeModes ??= {};
        settings.nodeModes[entity.id]=checkbox.checked;
        this.persistView();this.render();
      });
      holder.append(checkbox,document.createTextNode('Auto Align this node'));
      this.details.append(holder);
      const active=this.projections.active(this.source?.id);
      const scene=this.overviewScenes?.find(item=>item.id===active?.id);
      const parent=scene?.geometry?.parentByChild?.get(entity.id);
      if(parent){
        const side=settings.outputAnchors?.[entity.id]??settings.side??'right';
        const group=scene.geometry.sideGroups?.find(item=>
          item.parent===parent&&item.side===side);
        const controls=document.createElement('div');
        controls.className='cw2d-node-group-controls';
        const label=document.createElement('label');
        label.textContent='Output anchor · '+parent+' ';
        const select=document.createElement('select');
        select.setAttribute('aria-label','Node output anchor');
        for(const candidate of SIDES){
          const option=document.createElement('option');
          option.value=candidate;
          option.textContent=candidate;
          select.append(option);
        }
        select.value=side;
        select.addEventListener('change',()=>{
          settings.outputAnchors??={};
          settings.outputAnchors[entity.id]=select.value;
          this.persistView();this.render();
        });
        label.append(select);
        controls.append(label);
        if(group?.children?.includes(entity.id)){
          const order=group.children;
          const index=order.indexOf(entity.id);
          const reorder=delta=>{
            const next=[...order],destination=index+delta;
            if(destination<0||destination>=next.length)return;
            [next[index],next[destination]]=[next[destination],next[index]];
            settings.childOrders??={};
            settings.childOrders[parent]??={};
            settings.childOrders[parent][side]=next;
            this.persistView();this.render();
          };
          const earlier=control('Earlier',()=>reorder(-1));
          const later=control('Later',()=>reorder(1));
          earlier.disabled=index===0;later.disabled=index===order.length-1;
          controls.append(earlier,later);
        }
        this.details.append(controls);
      }
    }
    const help=document.createElement('p');help.textContent='Drag nodes to position them, drag the junction to move the child group. Double-click a node to focus its #ABS abstraction.';
    this.details.append(help);
  }
  renderVerticalSortSelect(){
    if(!this.verticalSortSelect)return;
    const sources=verticalSortSources(this.projectionModel,this.links());
    const selected=this.verticalSort??'structure_tree';
    this.verticalSortSelect.replaceChildren();
    // A saved source may refer to a topology that is not in the current
    // visible document. Preserve it rather than silently changing sort.
    if(!sources.some(source=>source.id===selected)){
      sources.unshift({id:selected,label:selected+' (no relations)'});
    }
    for(const source of sources){
      const option=document.createElement('option');
      option.value=source.id;
      option.textContent=source.label;
      this.verticalSortSelect.append(option);
    }
    this.verticalSortSelect.value=selected;
    this.verticalSortSelect.disabled=!this.source;
  }
  renderHierarchySelect(){
    if(!this.hierarchySelect)return;
    const existing=this.hierarchySelect.value;
    this.hierarchySelect.replaceChildren();
    const available=[
      ...(this.navigation?.absRefs?.length?['members']:[]),
      'model',
      ...new Set((this.links()||[]).map(l=>
        l.link_type_ref?`link:${l.link_type_ref}`:null).filter(Boolean))];
    for(const type of available){
      const opt=document.createElement('option');
      opt.value=type;
      opt.textContent=(
        type==='structure_tree'?'StructureTree'
        :type==='members'?'MEMBERS'
        :type==='model'?'Model closure (non-hierarchy)'
        :`Link: ${type.slice(5)}`);
      this.hierarchySelect.append(opt);
    }
    this.hierarchySelect.value=available.includes(this.workingTopology)
      ?this.workingTopology:(available.includes(existing)?existing:'model');
    this.hierarchySelect.disabled=!this.source;
  }
  render({updateOverview=true}={}){
    // Enforce the presentation boundary before any SVG traversal/layout.
    this.workingTopology=webSvgTopology(this.workingTopology,{
      hasMembers:!!this.navigation?.absRefs?.length,
    });
    this.publishSelection();
    if(this.viewLayoutLabel)this.viewLayoutLabel.textContent=
      'View: '+(WEB_SVG_PROJECTIONS.find(p=>p.id===this.projectionType)
        ?.label??this.projectionType);
    this.renderProjectionInstances();
    this.rulesetContextSelect.value=this.rulesetContext;
    this.rulesetContextSelect.disabled=!this.source
      ||!rulesetContextAvailable(this.catalog);
    this.rulesetContextLabel.title=this.rulesetContextSelect.disabled
      ?'Ruleset context requires an explicit, validated CW package'
      :'CW Ruleset allows scoped #LOGIC presentation in 2D and 3D';
    if(updateOverview)this.renderProjectionOverview();
    this.renderHierarchySelect();
    this.renderVerticalSortSelect();
    for(const [side,button] of this.layoutSideButtons||[])
      button.setAttribute('aria-pressed',String(this.focusView().side===side));
    if(this.generationSelect){
      const count=this.focus?this.focusView().generations??1:1;
      this.generationSelect.value=String(count);
      const depthApplicable=this.workingTopology!=='model'
        &&(this.projectionType==='hierarchy'||this.projectionType==='mindmap');
      this.generationSelect.disabled=!this.source||!depthApplicable;
      this.generationLabel.hidden=!depthApplicable;
      this.generationLabel.title=depthApplicable
        ?'Number of actual CW MEMBERS generations below the focused Entity'
        :'Generations apply to hierarchical presentation traversals';
    }
    this.renderNav();this.renderDetails();
    const view=this.currentView();
    this.world.replaceChildren();
    if(!view){this.layout=null;return;}
    this.page=view.page;
    const settings=this.focusView();
    const members=view.refs.slice(1);
    const visibleRefs=new Set(view.refs);
    const topology=projectWebSvgLayout({
      projection:this.projectionType,root:this.focus,members,
      positions:settings.positions||{},nodeModes:settings.nodeModes||{},
      offset:settings.offset||[0,0],side:settings.side||'right',
      layoutMode:settings.layoutMode??null,arrayWidth:settings.arrayWidth??4,
      membershipEdges:this.workingTopology!=='model'?view.membership_edges:undefined,
      depths:this.workingTopology!=='model'?view.depths:undefined,
      // Only explicit canonical flow Links determine Flowchart placement.
      // Other canonical relation types are rendered separately as overlays.
      links:this.links().filter(link=>link.status==='resolved'
        &&link.link_type_ref==='flow'
        &&visibleRefs.has(link.from.entity_ref)&&visibleRefs.has(link.to.entity_ref)),
      entities:Object.fromEntries(view.refs.map(ref=>[ref,
        this.navigation.byRef.get(ref)??this.virtualNodes.get(ref)])),
      // A timeline only consumes explicit user-bound dates in view state.
      // Canonical dates, if present, are not silently guessed from labels.
      timeBindings:settings.timeBindings??{},
    });
    this.layout=topology;
    this.world.setAttribute('transform',
      `translate(${this.view.x} ${this.view.y}) scale(${this.view.zoom})`);

    const edges=svg('g',{class:'cw2d-edges'});
    const canonicalHierarchy=this.workingTopology.startsWith('link:');
    const hierarchyLinkIds=new Set();
    if(canonicalHierarchy && topology.membershipEdges){
      const defs=svg('defs');
      const marker=svg('marker',{
        id:'cw2d-canonical-hierarchy-arrow',
        markerWidth:9,markerHeight:9,refX:8,refY:4.5,
        orient:'auto',markerUnits:'userSpaceOn',
      });
      marker.append(svg('path',{d:'M 0 0 L 8 4.5 L 0 9 Z',
        class:'cw2d-canonical-hierarchy-arrow'}));
      defs.append(marker);edges.append(defs);
      for(const member of view.membership_edges??[]){
        if(!member.owner_entity_ref||!member.property_ref)continue;
        const from=topology.nodes.get(member.source_ref);
        const to=topology.nodes.get(member.target_ref);
        if(!from||!to)continue;
        const pair=WebSvgAnchors.closestAnchorPair(
          {...from,anchors:SIDES},{...to,anchors:SIDES});
        const line=this.drawLine(
          point(from,pair.sourceSide),point(to,pair.targetSide),
          'cw2d-link cw2d-hierarchy-link'+(
            this.selectedLink?.entity_ref===member.owner_entity_ref
            &&this.selectedLink?.property_ref===member.property_ref
              ?' selected':''),
          settings.connectorType==='angular');
        line.setAttribute('marker-end','url(#cw2d-canonical-hierarchy-arrow)');
        line.dataset.canonicalOwnerRef=member.owner_entity_ref;
        line.dataset.canonicalPropertyRef=member.property_ref;
        const title=svg('title');
        title.textContent=member.owner_entity_ref+'/'+member.property_ref+
          ' · '+member.link_type_ref+' · '+member.ruleset_ref;
        line.append(title);
        line.addEventListener('click',event=>{
          event.preventDefault();event.stopPropagation();
          this.chooseLink(member);
        });
        edges.append(line);
        hierarchyLinkIds.add(encode([member.owner_entity_ref,member.property_ref]));
      }
    }else if(this.workingTopology!=='model'&&topology.membershipEdges){
      // MEMBERS and StructureTree connectors are derived, never canonical Links.
      if(this.projectionType==='hierarchy'&&!topology.multiGeneration){
        edges.append(this.drawLine(topology.origin,topology.junction,
          'cw2d-edge',settings.connectorType==='angular'));
      }
      for(const edge of topology.edges){
        edges.append(this.drawLine(edge.from,edge.to,
          'cw2d-edge',settings.connectorType==='angular'));
      }
    }
    // Visual relationships are derived from exact CW Link Properties,
    // including Link owners outside this focused MEMBERS view. Bare Property
    // refs resolve only within the declaring Entity, never model-globally.
    const visible=view.refs;
    const canonicalLinks=visibleCanonicalLinks(this.links(),visible,
      this.linkTypeFilter==='*'?null:[this.linkTypeFilter])
      .filter(link=>!hierarchyLinkIds.has(encode([
        link.owner_entity_ref,link.property_ref])));
    const flowDiagnostics=this.projectionType==='flowchart'
      ?flowProjectionDiagnostics([...this.navigation.byRef.values()],this.links()):[];
    const propertyMarkers=new Map();
    const mark=(ref,xy)=>{
      if(ref.type!=='prop')return;
      if(!propertyMarkers.has(ref.entity_ref))propertyMarkers.set(ref.entity_ref,new Map());
      const key=encode([ref.property_ref,xy[0],xy[1]]);
      propertyMarkers.get(ref.entity_ref).set(key,{
        property_ref:ref.property_ref, point:xy,
      });
    };
    if(this.showLinkLines){
      for(const link of canonicalLinks){
        const a=topology.nodes.get(link.from.entity_ref);
        const b=topology.nodes.get(link.to.entity_ref);
        if(!a||!b)continue;
        const direction=WebSvgAnchors.closestAnchorPair(
          {...a,anchors:SIDES},{...b,anchors:SIDES});
        const endpoint=(node,ref,side)=>{
          if(ref.type==='main')return point(node,side);
          const entity=this.navigation.byRef.get(ref.entity_ref);
          const index=(entity?.properties??[]).findIndex(p=>p.id===ref.property_ref);
          if(index<0)return null;
          const count=entity.properties.length;
          const along=(index+1)/(count+1)-.5;
          return WebSvgAnchors.placedAnchorPoint(node,{side,along,inset:11});
        };
        const source=endpoint(a,link.from,direction.sourceSide);
        const target=endpoint(b,link.to,direction.targetSide);
        if(!source||!target)continue;
        mark(link.from,source);mark(link.to,target);
        const selected=this.selectedLink?.entity_ref===link.owner_entity_ref
          &&this.selectedLink?.property_ref===link.property_ref;
        const detail=flowLinkVisual(link,this.navigation.byRef.get(link.owner_entity_ref)
          ?.properties?.find(p=>p.id===link.property_ref));
        const line=this.drawLine(source,target,
          [selected?'cw2d-link selected':'cw2d-link',
            this.projectionType==='flowchart'&&detail
              ? 'cw2d-flow-edge cw2d-flow-'+detail.type : ''].filter(Boolean).join(' '));
        line.dataset.canonicalOwnerRef=link.owner_entity_ref;
        line.dataset.canonicalPropertyRef=link.property_ref;
        const title=svg('title');
        title.textContent=`${link.owner_entity_ref}/${link.property_ref}: ${link.link_type_ref||'link'}`;
        line.append(title);
        if(this.projectionType==='flowchart'&&detail?.label){
          const midX=(source[0]+target[0])/2,midY=(source[1]+target[1])/2;
          const label=svg('text',{x:midX,y:midY-9,
            class:'cw2d-flow-link-label','data-flow-label-for':link.property_ref});
          label.textContent=detail.label;
          edges.append(label);
        }
        line.addEventListener('click',event=>{
          event.stopPropagation();this.chooseLink(link);
        });
        edges.append(line);
      }
    }
    this.world.append(edges);

    if(this.gesture?.kind==='link' && this.gesture.pointer){
      const root=this.layout?.nodes.get(this.gesture.ref);
      if(root){
        const start=point(root,this.gesture.source_side||'right');
        const preview=this.drawLine(start,this.gesture.pointer,'cw2d-link-preview');
        preview.setAttribute('pointer-events','none');
        this.world.append(preview);
      }
    }

    const handles=topology.handles?.length?topology.handles
      :[{x:topology.junction[0],y:topology.junction[1],side:topology.side}];
    // A layout handle is a generic WebSVG presentation control. It remains
    // available in every projection; it never creates a canonical Link.
    {
      for(const h of handles){
        const handle=svg('g',{
          class:'cw2d-layout-handle',
          transform:`translate(${h.x} ${h.y})`,
          'data-layout-parent':this.focus,'data-layout-side':h.side,
        });
        handle.append(svg('circle',{r:18,class:'cw2d-layout-hit'}),
          svg('circle',{r:9,class:'cw2d-layout-ring'}),
          svg('circle',{r:3,class:'cw2d-layout-dot'}));
        handle.addEventListener('pointerdown',event=>this.startGesture('handle',this.focus,event));
        handle.addEventListener('dblclick',event=>{
          event.preventDefault();event.stopPropagation();
          this.openLayoutSettings({x:event.clientX,y:event.clientY});
        });
        this.world.append(handle);
      }
    }

    const layer=svg('g',{class:'cw2d-nodes'});
    for(const [ref,node] of topology.nodes){
      const entity=this.navigation.byRef.get(ref)??this.virtualNodes.get(ref);
      if(!entity)continue;
      const group=svg('g',{
        transform:`translate(${node.x} ${node.y})`,
        class:`cw2d-node${this.selected.has(ref)?' selected':''}`,
        'data-entity-ref':ref,
      });
      const isRoot=ref===this.focus;
      const profile=this.projectionType==='flowchart'?flowVisualProfile(entity):null;
      if(profile){
        group.dataset.flowProfile=profile.role;
        group.dataset.flowKind=profile.kind;
      }
      const outline={x:-node.w/2,y:-node.h/2,width:node.w,height:node.h,
        rx:profile?.kind==='terminal'?node.h/2:8,
        class:isRoot?'cw2d-node-root':'cw2d-node-body'};
      if(profile?.kind==='decision'){
        const halfX=node.w/2,halfY=node.h/2;
        const diamond=svg('path',{
          d:`M 0 ${-halfY} L ${halfX} 0 L 0 ${halfY} L ${-halfX} 0 Z`,
          class:isRoot?'cw2d-node-root cw2d-flow-decision':'cw2d-node-body cw2d-flow-decision',
        });
        group.append(diamond);
      }else group.append(svg('rect',outline));
      const type=svg('text',{x:-node.w/2+12,y:-10,class:'cw2d-node-type'});
      type.textContent=profile?.role??entity.entity_type_ref??'Entity';
      const label=svg('text',{x:-node.w/2+12,y:14,class:'cw2d-node-label'});
      const name=entity.name||ref;
      label.textContent=name.length>24?name.slice(0,23)+'…':name;
      const title=svg('title');title.textContent=`${name}\n${ref}`;
      group.append(type,label,title);
      if(this.projectionType==='relational_schema'){
        const maxRows=Math.min(8,entity.properties?.length??0);
        for(let i=0;i<maxRows;i++){
          const p=entity.properties[i];
          const row=svg('text',{x:-node.w/2+12,y:36+i*17,
            class:'cw2d-schema-row'});
          const name=p.id.length>18?p.id.slice(0,17)+'…':p.id;
          row.textContent=`${name} · ${p.property_type_ref}`;
          const hint=svg('title');
          hint.textContent=`${entity.id}/${p.id} · ${p.ruleset_ref??'no Ruleset'}`;
          row.append(hint);
          group.append(row);
        }
      }
      if(this.projectionType==='timeline'&&ref!==this.focus){
        const date=settings.timeBindings?.[ref];
        const dateLabel=svg('text',{x:0,y:-node.h/2-14,
          class:'cw2d-timeline-date'});
        dateLabel.textContent=date??'Unbound';
        group.append(dateLabel);
      }
      group.addEventListener('pointerdown',event=>{
        if(event.button!==0)return;
        const selected=(event.ctrlKey||event.shiftKey)
          ?new Set(this.selected):new Set();
        if(selected.has(ref))selected.delete(ref);
        else selected.add(ref);
        this.selectCanonical({entity_refs:[...selected]});
        this.startGesture('node',ref,event);
      });
      group.addEventListener('dblclick',event=>{
        event.stopPropagation();
        if(this.navigation.absRefs.includes(ref)||this.virtualNodes.has(ref)
            ||this.workingTopology.startsWith('link:'))
          this.navigate(ref);
      });
      // main anchors represent Entity identities. Property anchors use the
      // owner-scoped canonical address; their positions are view geometry.
      const propertyRefs=new Set(
        [...(propertyMarkers.get(ref)?.values()??[])].map(x=>x.property_ref));
      for(const p of (entity.properties??[]).slice(0,6))propertyRefs.add(p.id);
      if(this.selectedProperty?.entity_ref===ref)
        propertyRefs.add(this.selectedProperty.property_ref);
      for(const propertyRef of propertyRefs){
        const index=(entity.properties??[]).findIndex(p=>p.id===propertyRef);
        if(index<0)continue;
        const count=entity.properties.length;
        const along=(index+1)/(count+1)-.5;
        const locations=[WebSvgAnchors.placedAnchorPoint(
          {x:0,y:0,w:node.w,h:node.h},{side:'right',along,inset:11})];
        for(const linked of propertyMarkers.get(ref)?.values()??[]){
          if(linked.property_ref===propertyRef)
            locations.push([linked.point[0]-node.x,linked.point[1]-node.y]);
        }
        for(const [x,y] of locations){
          const anchor=svg('circle',{
            cx:x,cy:y,r:4,class:'cw2d-anchor cw2d-prop-anchor',
            'data-anchor-type':'prop','data-anchor-entity-ref':ref,
            'data-anchor-property-ref':propertyRef,
          });
          const tip=svg('title');tip.textContent=`${ref}/${propertyRef}`;
          anchor.append(tip);
          anchor.addEventListener('pointerdown',event=>{
            this.startGesture('link',ref,event,{
              source_side:'right',
              endpoint:{type:'prop',entity_ref:ref,property_ref:propertyRef},
            });
            this.showStatus('Property anchor: drop on compatible canonical endpoint');
          });
          anchor.addEventListener('click',event=>{
            event.stopPropagation();this.chooseProperty(ref,propertyRef);
          });
          group.append(anchor);
        }
      }
      for(const side of entity.structural?[]:SIDES){
        const [ax,ay]=point({...node,x:0,y:0},side);
        const anchor=svg('circle',{
          cx:ax,cy:ay,r:5,class:'cw2d-anchor',
          'data-anchor-type':'main','data-anchor-entity-ref':ref,
          'data-anchor-side':side,
        });
        anchor.addEventListener('pointerdown',event=>{
          this.startGesture('link',ref,event,{
            source_side:side,endpoint:{type:'main',entity_ref:ref},
          });
          this.showStatus('Main anchor: drop on Entity/Property to choose canonical Link');
        });
        group.append(anchor);
      }
      layer.append(group);
    }
    this.world.append(layer);
    if(view.truncated){
      const warning=svg('text',{x:-1030,y:-705,class:'cw2d-projection-notice'});
      warning.textContent='Projection limited to 512 visible Entities; focus deeper to continue';
      this.world.append(warning);
    }
    if(this.projectionType==='flowchart'&&flowDiagnostics.length){
      const report=svg('text',{x:-1040,y:-698,class:'cw2d-projection-notice',
        'data-flow-diagnostics':String(flowDiagnostics.length)});
      report.textContent=`${flowDiagnostics.length} Flowchart Link(s) lack resolved endpoints or explicit node profiles`;
      this.world.append(report);
    }
    if(topology.notice){
      const notice=svg('text',{x:-1060,y:-698,class:'cw2d-projection-notice'});
      notice.textContent=topology.notice;
      this.world.append(notice);
    }
    if(this.projectionType==='timeline'&&topology.timeAxis?.bound?.length){
      const legend=svg('text',{x:-1040,y:-650,class:'cw2d-timeline-legend'});
      const bound=topology.timeAxis.bound;
      const begin=new Date(bound[0].time).toISOString().slice(0,10);
      const end=new Date(bound.at(-1).time).toISOString().slice(0,10);
      legend.textContent=`Explicit bindings: ${begin} → ${end}`;
      this.world.append(legend);
    }
  }
}
