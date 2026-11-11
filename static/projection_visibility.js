// Projection visibility is Workspace projection state. It never owns CW semantics.
import { SDOM, state, status, service, registerService } from './structure_runtime.js';
import { StructureRenderBatch } from './structure_render_batch.js';

const EVENT_LINK_TYPES = new Set([
  'event_read', 'event_input', 'event_output', 'event_effect',
  'event_cause', 'event_condition', 'effect_target', 'event_handler',
]);
const excludedLinkTypes = EVENT_LINK_TYPES;

function workspaceSources() { return service('workspaceSources', false); }
function activeProjectionContext() {
  if (!state.workspace) return null;
  return workspaceSources()?.activeProjectionContext() || null;
}
function activeProjectionInstance() { return activeProjectionContext()?.instance || null; }
function ensureDisplay(instance) {
  if (!instance) return null;
  if (!instance.display || typeof instance.display !== 'object') {
    instance.display = {
      hidden_link_types: {},
      events_visible: true,
      structure_tree_visible: true,
      vertical_sort: 'structure_tree',
      collapse_equal: false,
    };
  }
  if (!instance.display.hidden_link_types || typeof instance.display.hidden_link_types !== 'object') instance.display.hidden_link_types = {};
  if (typeof instance.display.events_visible !== 'boolean') instance.display.events_visible = true;
  if (typeof instance.display.structure_tree_visible !== 'boolean') instance.display.structure_tree_visible = true;
  if (typeof instance.display.vertical_sort !== 'string' || !instance.display.vertical_sort) instance.display.vertical_sort = 'structure_tree';
  if (typeof instance.display.collapse_equal !== 'boolean') instance.display.collapse_equal = false;
  return instance.display;
}
function resolvedInstance(instance = null) { return instance || activeProjectionInstance(); }
function isLinkTypeVisible(linkType, instance = null) {
  const current = resolvedInstance(instance);
  if (!current) return true;
  return !ensureDisplay(current).hidden_link_types[linkType];
}
function setLinkTypeVisible(linkType, visible, instance = null) {
  const current = resolvedInstance(instance); if (!current) return;
  const hidden = ensureDisplay(current).hidden_link_types;
  if (visible) delete hidden[linkType]; else hidden[linkType] = true;
  StructureRenderBatch.invalidate(`projection_visibility:${current.id}:${linkType}`);
}
function isEventVisible(instance = null) {
  const current = resolvedInstance(instance);
  return current ? ensureDisplay(current).events_visible : true;
}
function setEventVisible(visible, instance = null) {
  const current = resolvedInstance(instance); if (!current) return;
  ensureDisplay(current).events_visible = Boolean(visible);
  StructureRenderBatch.invalidate(`projection_events:${current.id}`);
}
function isProjectedLinkVisible(linkType, rulesetRef = null, instance = null) {
  void rulesetRef;
  const current=resolvedInstance(instance);
  if (linkType==='structure_tree' || linkType==='hierarchy')
    return current ? ensureDisplay(current).structure_tree_visible!==false : true;
  // The Events group is an additional gate, not a replacement for an
  // independently controllable canonical Link type.
  if (EVENT_LINK_TYPES.has(linkType) && !isEventVisible(instance)) return false;
  return isLinkTypeVisible(linkType,instance);
}
function activeModel() { return activeProjectionContext()?.model || null; }
function existingLinkTypes() {
  const types = new Set();
  const model = activeModel();
  for (const record of model?.canonical_relation_records || []) {
    if (typeof record?.link_type_ref === 'string' && record.link_type_ref) types.add(record.link_type_ref);
  }
  for (const link of model?.links || []) {
    if (typeof link?.link_kind === 'string' && link.link_kind && !['structure_tree', 'hierarchy'].includes(link.link_kind)) types.add(link.link_kind);
  }
  return [...types].sort((a, b) => a.localeCompare(b));
}
function hasEvents() {
  return (activeModel()?.nodes || []).some(node => Array.isArray(node?.event_surfaces) && node.event_surfaces.length);
}
function displayLinkType(linkType) { return linkType.replaceAll('_', ' ').replace(/\b\w/g, match => match.toUpperCase()); }
function renderControls() {
  const root = document.querySelector('#projectionControls');
  if (!root) return;
  if (!state.workspace) {
    SDOM.replace(root, SDOM.h('div', { className: 'muted', text: 'Workspace initializing' }));
    return;
  }
  const instance = activeProjectionInstance();
  if (!instance) {
    SDOM.replace(root, SDOM.h('div', { className: 'muted', text: 'No active Projection' }));
    return;
  }
  ensureDisplay(instance);
  const controls = [];
  // A Link topology is a view of exact CW Link Property records, not a
  // synthetic MEMBERS hierarchy. The same selector works with 2D/3D modes.
  const topology=SDOM.h('select',{
    attrs:{'aria-label':'Canonical CW topology'},
  });
  const topologyOptions=[
    {id:'structure_tree',label:'StructureTree'},
    ...existingLinkTypes().map(id=>({id:'link:'+id,label:'Link: '+id})),
  ];
  for(const item of topologyOptions){
    const option=SDOM.h('option',{attrs:{value:item.id},text:item.label});
    if((instance.topology_ref??'structure_tree')===item.id)
      option.selected=true;
    topology.append(option);
  }
  topology.onchange=()=>{
    try{
      workspaceSources()?.setProjectionTopology(instance.id,topology.value);
      renderControls();
    }catch(error){status('CW topology rejected: '+error.message);}
  };
  controls.push(SDOM.h('label',{className:'projection-toggle'},[
    SDOM.h('span',{text:'Topology'}),topology,
  ]));
  const dimensionality=SDOM.h('select',{
    attrs:{'aria-label':'Projection dimensionality'},
  });
  for(const id of ['2d','3d']){
    const option=SDOM.h('option',{attrs:{value:id},text:id.toUpperCase()});
    if((instance.dimensionality??'3d')===id)option.selected=true;
    dimensionality.append(option);
  }
  dimensionality.onchange=()=>{
    try{
      workspaceSources()?.setProjectionDimensionality(
        instance.id,dimensionality.value);
      renderControls();
    }catch(error){status('Dimensionality rejected: '+error.message);}
  };
  controls.push(SDOM.h('label',{className:'projection-toggle'},[
    SDOM.h('span',{text:'Display'}),dimensionality,
  ]));
  const mode=SDOM.h('select',{attrs:{'aria-label':'Projection ViewMode'}});
  for(const item of workspaceSources()?.viewModes??[]){
    const option=SDOM.h('option',{attrs:{value:item.id},text:item.label});
    if(instance.view_mode===item.id)option.selected=true;
    mode.append(option);
  }
  mode.onchange=()=>{
    try{
      workspaceSources()?.setProjectionViewMode(instance.id,mode.value);
      renderControls();
    }catch(error){status('ViewMode rejected: '+error.message);}
  };
  controls.push(SDOM.h('label',{className:'projection-toggle'},[
    SDOM.h('span',{text:'View'}),mode,
  ]));
  // Vertical Sort never toggles Link visibility or changes canonical truth.
  const verticalSort=SDOM.h('select',{
    attrs:{'aria-label':'Independent Vertical Sort topology'},
  });
  const options=[
    {id:'structure_tree',label:'Sort: StructureTree'},
    ...(hasEvents()?[{id:'events',label:'Sort: Events'}]:[]),
    ...existingLinkTypes().map(id=>({id:'cw:'+id,label:'Sort: Link '+id})),
  ];
  const currentSort=instance.display.vertical_sort??'structure_tree';
  if(!options.some(item=>item.id===currentSort))
    options.push({id:currentSort,label:currentSort+' (unavailable)'});
  for(const item of options){
    const option=SDOM.h('option',{
      attrs:{value:item.id},text:item.label,
    });
    if(currentSort===item.id)option.selected=true;
    verticalSort.append(option);
  }
  verticalSort.onchange=()=>{
    instance.display.vertical_sort=verticalSort.value;
    StructureRenderBatch.invalidate('projection_vertical_sort:'+instance.id);
    renderControls();
  };
  controls.push(SDOM.h('label',{className:'projection-toggle'},[
    SDOM.h('span',{text:'Vertical Sort'}),verticalSort,
  ]));
  if(instance.topology_ref?.startsWith('link:')){
    const active=activeProjectionContext();
    const explicitlySelected=Boolean(state.activeProjectionId
      &&state.selectedProjectionIds?.has(state.activeProjectionId)
      &&active?.instance?.id===instance.id);
    const selected=explicitlySelected?active?.node?.canonical_ref:null;
    const root=SDOM.button('Root = selected',{
      type:'button',title:'Use selected canonical Entity as Link topology root',
    });
    root.disabled=!(typeof selected==='string'&&selected);
    root.onclick=()=>{
      try{
        workspaceSources()?.setProjectionTopology(
          instance.id,instance.topology_ref,{rootRef:selected});
        renderControls();
      }catch(error){status('Link topology root rejected: '+error.message);}
    };
    controls.push(root);
    const depth=SDOM.h('select',{
      attrs:{'aria-label':'Link topology depth'},
    });
    const configured=instance.topology_states?.[instance.topology_ref]?.depth??null;
    for(const n of [null,0,1,2,3,4,5,6,8,12,16,24,32]){
      const option=SDOM.h('option',{attrs:{value:n===null?'all':String(n)},
        text:n===null?'All generations':String(n)+' generations'});
      if(configured===n)option.selected=true;
      depth.append(option);
    }
    depth.onchange=()=>{
      const next=depth.value==='all'?null:Number(depth.value);
      try{
        workspaceSources()?.setProjectionTopology(
          instance.id,instance.topology_ref,{depth:next});
        renderControls();
      }catch(error){status('Link topology depth rejected: '+error.message);}
    };
    controls.push(SDOM.h('label',{className:'projection-toggle'},[
      SDOM.h('span',{text:'Depth'}),depth,
    ]));
  }
  const hierarchyToggle=SDOM.input({
    type:'checkbox',checked:instance.display.structure_tree_visible!==false,
  });
  hierarchyToggle.onchange=()=>{
    instance.display.structure_tree_visible=hierarchyToggle.checked;
    StructureRenderBatch.invalidate('projection_structure_tree:'+instance.id);
    renderControls();
  };
  controls.push(SDOM.h('label',{className:'projection-toggle'},[
    hierarchyToggle,SDOM.h('span',{text:'StructureTree'}),
  ]));
  if (hasEvents()) {
    const input = SDOM.input({ type: 'checkbox', checked: isEventVisible(instance) });
    input.onchange = () => { setEventVisible(input.checked, instance); renderControls(); };
    controls.push(SDOM.h('label', { className: 'projection-toggle' }, [input, SDOM.h('span', { text: 'Events' })]));
  }
  for (const linkType of existingLinkTypes()) {
    const input = SDOM.input({ type: 'checkbox', checked: isLinkTypeVisible(linkType, instance) });
    input.onchange = () => { setLinkTypeVisible(linkType, input.checked, instance); renderControls(); };
    controls.push(SDOM.h('label', { className: 'projection-toggle' }, [input, SDOM.h('span', { text: displayLinkType(linkType) })]));
  }
  const collapse = SDOM.input({ type: 'checkbox', checked: instance.display.collapse_equal });
  collapse.onchange = () => { instance.display.collapse_equal = collapse.checked; StructureRenderBatch.invalidate(`projection_equal:${instance.id}`); };
  controls.push(SDOM.h('label', { className: 'projection-toggle' }, [collapse, SDOM.h('span', { text: 'Collapse equal' })]));
  SDOM.replace(root, controls.length ? controls : SDOM.h('div', { className: 'muted', text: 'No visibility controls' }));
}
function syncEventRouteVisibility() { return isEventVisible(); }
function activeLinkProperties() { return []; }
function visibleEntityIds() { return new Set(); }
function resetEventProjection() { status('events reset'); }

window.addEventListener('load', renderControls, { once: true });

export const ProjectionVisibility = Object.freeze({
  excludedLinkTypes,
  isLinkTypeVisible,
  setLinkTypeVisible,
  isEventVisible,
  setEventVisible,
  isProjectedLinkVisible,
  existingLinkTypes,
  hasEvents,
  renderControls,
  syncEventRouteVisibility,
  activeProjectionContext,
  activeProjectionInstance,
  activeLinkProperties,
  visibleEntityIds,
  resetEventProjection,
});

registerService('projection', ProjectionVisibility);
