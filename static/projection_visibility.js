// Projection panel and visibility policy. Mounted CW Projection state is instance-local.
import {
  SDOM, state, $, status, assertWorkspace, viewSettings, rulesetMap, colorSpaceMap,
  linkProperties, entityForCanonicalRef, registerService, maybeService, service,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';

const EVENT_LINK_TYPES = new Set([
  'event_read', 'event_input', 'event_output', 'event_effect',
  'event_cause', 'event_condition', 'effect_target', 'event_handler',
]);
const STRUCTURE_TREE_COLOR = 'rgb(14,31,61)';
const WORKSPACE_PRIMARY_PROJECTION_ID = 'projection:workspace:primary';
const COLLAPSIBLE_LINK_FAMILIES = Object.freeze(['#ABS', '#CTRCT', '#DOC']);
let observedVisibilitySignature = '';
let workspacePrimaryProjection = null;
let workspacePrimaryWorkspace = null;

function workspaceSources() { return service('workspaceSources', false); }
function fallbackSettings() { return viewSettings(); }
function isWorkspaceProjection(instance) { return Boolean(instance?.workspace_primary); }
function ensureWorkspaceProjection() {
  if (!state.workspace) return null;
  if (!workspacePrimaryProjection || workspacePrimaryWorkspace !== state.workspace) {
    workspacePrimaryWorkspace = state.workspace;
    const settings = fallbackSettings();
    workspacePrimaryProjection = {
      id: WORKSPACE_PRIMARY_PROJECTION_ID,
      abstraction_kind: 'projection',
      source_id: null,
      hierarchy_id: null,
      root_projection_id: null,
      depth: null,
      dimensionality: '3d',
      view_mode: 'workspace',
      translation: [0, 0, 0],
      rotation_deg: [0, 0, 0],
      scale: [1, 1, 1],
      primary: true,
      detached: false,
      order: 0,
      workspace_primary: true,
      vertical_sort: 'structure_tree',
      collapse_equal: false,
      visibility: {
        hidden_link_types: settings.hidden_link_types,
        events_visible: Boolean(settings.event_routes_visible),
      },
      panel_collapsed_groups: { '#ABS': true, '#CTRCT': true, '#DOC': true },
    };
  }
  return workspacePrimaryProjection;
}
function activeProjectionContext() {
  if (!state.workspace) return null;
  const mounted = workspaceSources()?.activeProjectionContext() || null;
  if (mounted?.instance) {
    state.activeProjectionInstanceId = mounted.instance.id;
    if (mounted.node?.projection_id) state.activeProjectionId = mounted.node.projection_id;
    return mounted;
  }
  const instance = ensureWorkspaceProjection();
  state.activeProjectionInstanceId = instance.id;
  state.activeProjectionId = null;
  return { scene: null, node: null, instance, model: null, workspace: true };
}
function activeProjectionInstance() { return activeProjectionContext()?.instance || null; }
function ensureProjectionState(instance) {
  if (!instance) return null;
  if (isWorkspaceProjection(instance)) {
    const settings = fallbackSettings();
    instance.visibility = {
      hidden_link_types: settings.hidden_link_types,
      events_visible: Boolean(settings.event_routes_visible),
    };
  } else {
    if (!instance.visibility || typeof instance.visibility !== 'object') instance.visibility = {};
    if (!instance.visibility.hidden_link_types || typeof instance.visibility.hidden_link_types !== 'object') instance.visibility.hidden_link_types = {};
    if (typeof instance.visibility.events_visible !== 'boolean') instance.visibility.events_visible = true;
  }
  if (!instance.vertical_sort) instance.vertical_sort = 'structure_tree';
  if (typeof instance.collapse_equal !== 'boolean') instance.collapse_equal = false;
  if (!instance.panel_collapsed_groups || typeof instance.panel_collapsed_groups !== 'object') {
    instance.panel_collapsed_groups = { '#ABS': true, '#CTRCT': true, '#DOC': true };
  }
  if (typeof instance.panel_collapsed_groups['#DOC'] !== 'boolean') instance.panel_collapsed_groups['#DOC'] = true;
  return instance;
}
function resolvedInstance(instance = null) { return ensureProjectionState(instance || activeProjectionInstance()); }
function isLinkTypeVisible(linkType, instance = null) {
  const current = resolvedInstance(instance);
  if (current) return !current.visibility.hidden_link_types[linkType];
  return !fallbackSettings().hidden_link_types[linkType];
}
function setLinkTypeVisible(linkType, visible, instance = null) {
  const current = resolvedInstance(instance);
  if (current) {
    const hidden = isWorkspaceProjection(current) ? fallbackSettings().hidden_link_types : current.visibility.hidden_link_types;
    if (visible) delete hidden[linkType];
    else hidden[linkType] = true;
    current.visibility.hidden_link_types = hidden;
    StructureRenderBatch.invalidate(`projection_visibility:${current.id}:${linkType}`);
    return;
  }
  const hidden = fallbackSettings().hidden_link_types;
  if (visible) delete hidden[linkType]; else hidden[linkType] = true;
}
function isEventVisible(instance = null) {
  const current = resolvedInstance(instance);
  return current ? current.visibility.events_visible : Boolean(fallbackSettings().event_routes_visible);
}
function setEventVisible(visible, instance = null) {
  const current = resolvedInstance(instance);
  if (current) {
    current.visibility.events_visible = Boolean(visible);
    if (isWorkspaceProjection(current)) fallbackSettings().event_routes_visible = Boolean(visible);
    StructureRenderBatch.invalidate(`projection_events:${current.id}`);
  } else fallbackSettings().event_routes_visible = Boolean(visible);
  syncEventRouteVisibility();
}
function isProjectedLinkVisible(linkType, rulesetRef = null, instance = null) {
  void rulesetRef;
  // Mounted source scenes are built before a concrete Projection instance reaches the renderer.
  // Keep their links here; the renderer applies the owning instance's visibility state.
  if (!instance) return true;
  if (linkType === 'hierarchy') return true;
  if (EVENT_LINK_TYPES.has(linkType)) return isEventVisible(instance);
  return isLinkTypeVisible(linkType, instance);
}
function activeLinkProperties() {
  const grouped = new Map();
  for (const item of linkProperties()) {
    const property = item.property;
    const linkType = property.value.link_type_ref;
    if (EVENT_LINK_TYPES.has(linkType)) {
      if (!isEventVisible()) continue;
    } else if (!isLinkTypeVisible(linkType)) continue;
    const parentEntity = entityForCanonicalRef(property.value.parent_ref);
    const childEntity = entityForCanonicalRef(property.value.child_ref);
    if (!parentEntity || !childEntity) throw new Error(`Link ${property.id} has unresolved visual endpoint`);
    const key = `${parentEntity.id}\u0000${childEntity.id}\u0000${linkType}`;
    if (!grouped.has(key)) grouped.set(key, item);
  }
  return [...grouped.values()];
}
function visibleEntityIds() { return new Set(assertWorkspace().entities.map(entity => entity.id)); }
function resetEventProjection() {
  maybeService('causal', 'clear');
  document.querySelectorAll('.event-button.pulse').forEach(button => button.classList.remove('pulse'));
  status('events reset');
}
function activeMountedModel() {
  const context = activeProjectionContext();
  return context && !isWorkspaceProjection(context.instance) ? context.model || null : null;
}
function mountedModels() {
  const host = workspaceSources();
  return host?.projections instanceof Map ? [...host.projections.values()] : [];
}
function linkTypesFromModel(model) {
  const types = new Set();
  for (const record of model?.canonical_relation_records || []) {
    const linkType = record?.link_type_ref;
    if (typeof linkType === 'string' && linkType && !EVENT_LINK_TYPES.has(linkType)) types.add(linkType);
  }
  for (const link of model?.links || []) {
    const linkType = link?.link_kind;
    if (typeof linkType === 'string' && linkType && linkType !== 'hierarchy' && !EVENT_LINK_TYPES.has(linkType)) types.add(linkType);
  }
  return types;
}
function authoredLinkTypes() {
  const types = new Set();
  for (const { property } of linkProperties()) {
    const linkType = property?.value?.link_type_ref;
    if (typeof linkType === 'string' && linkType && !EVENT_LINK_TYPES.has(linkType)) types.add(linkType);
  }
  return types;
}
function existingLinkTypes(instance = null) {
  const current = resolvedInstance(instance);
  if (current && !isWorkspaceProjection(current)) return [...linkTypesFromModel(activeMountedModel())].sort((a, b) => a.localeCompare(b));
  const types = authoredLinkTypes();
  if (!current) for (const model of mountedModels()) for (const linkType of linkTypesFromModel(model)) types.add(linkType);
  return [...types].sort((a, b) => a.localeCompare(b));
}
function familyFromCanonicalRef(ref) {
  if (typeof ref !== 'string') return null;
  return COLLAPSIBLE_LINK_FAMILIES.find(family => ref === family || ref.startsWith(`${family}:`)) || null;
}
function linkTypeGroup(linkType, instance = null) {
  const direct = familyFromCanonicalRef(linkType);
  if (direct) return direct;
  const current = resolvedInstance(instance);
  const families = new Set();
  if (current && !isWorkspaceProjection(current)) {
    const records = (activeMountedModel()?.canonical_relation_records || []).filter(record => record?.link_type_ref === linkType);
    for (const record of records) {
      const ownerFamily = familyFromCanonicalRef(record?.property_owner_entity_ref);
      if (ownerFamily) {
        families.add(ownerFamily);
        continue;
      }
      const endpointFamilies = new Set([
        familyFromCanonicalRef(record?.parent_ref),
        familyFromCanonicalRef(record?.child_ref),
      ].filter(Boolean));
      if (endpointFamilies.size === 1) families.add([...endpointFamilies][0]);
    }
  } else {
    for (const { owner, property } of linkProperties()) {
      if (property?.value?.link_type_ref !== linkType) continue;
      const family = familyFromCanonicalRef(owner?.id);
      if (family) families.add(family);
    }
  }
  return families.size === 1 ? [...families][0] : null;
}
function groupedLinkTypes(linkTypes, instance) {
  const groups = new Map(COLLAPSIBLE_LINK_FAMILIES.map(family => [family, []]));
  const ungrouped = [];
  for (const linkType of linkTypes) {
    const group = linkTypeGroup(linkType, instance);
    if (group && groups.has(group)) groups.get(group).push(linkType);
    else ungrouped.push(linkType);
  }
  return { groups, ungrouped };
}
function hasEvents(instance = null) {
  const current = resolvedInstance(instance);
  if (current && !isWorkspaceProjection(current)) return (activeMountedModel()?.nodes || []).some(node => Array.isArray(node?.event_surfaces) && node.event_surfaces.length);
  if (assertWorkspace().entities.some(entity => entity.properties.some(property => property.property_type_ref === 'event'))) return true;
  return !current && mountedModels().some(model => (model?.nodes || []).some(node => Array.isArray(node?.event_surfaces) && node.event_surfaces.length));
}
function rulesetForLinkType(linkType) {
  return [...rulesetMap().values()].find(ruleset => ruleset.property_type_ref === 'link' && ruleset.link_type_ref === linkType) || null;
}
function cssColor(rgb) {
  if (!Array.isArray(rgb) || rgb.length !== 3) return 'rgb(128,128,128)';
  return `rgb(${rgb.map(value => Math.round(value * 255)).join(',')})`;
}
function swatchForLinkType(linkType) {
  if (linkType === 'structure_tree') return STRUCTURE_TREE_COLOR;
  const ruleset = rulesetForLinkType(linkType);
  const colorSpace = ruleset ? colorSpaceMap().get(ruleset.color_space_ref) : null;
  return cssColor(colorSpace?.colors?.flow);
}
function displayLinkType(linkType) {
  if (linkType === 'structure_tree') return 'StructureTree';
  const ruleset = rulesetForLinkType(linkType);
  return ruleset?.name || linkType.replaceAll('_', ' ').replace(/\b\w/g, match => match.toUpperCase());
}
function setVerticalSort(value, instance = null) {
  const current = resolvedInstance(instance);
  if (!current) return;
  current.vertical_sort = value;
  StructureRenderBatch.invalidate(`projection_vertical_sort:${current.id}:${value}`);
}
function setCollapseEqual(enabled, instance = null) {
  const current = resolvedInstance(instance);
  if (!current) return;
  current.collapse_equal = Boolean(enabled);
  StructureRenderBatch.invalidate(`projection_equal:${current.id}:${current.collapse_equal ? 'on' : 'off'}`);
}
function projectionRow(label, linkType, checked, swatch, instance, sortValue = linkType) {
  const checkbox = SDOM.input({ type: 'checkbox', checked, on: { change: () => {
    if (linkType === 'events') setEventVisible(checkbox.checked, instance);
    else setLinkTypeVisible(linkType, checkbox.checked, instance);
    renderProjectionControls(true);
  } } });
  const marker = SDOM.vars(SDOM.h('span', { className: 'projection-toggle-marker' }), { 'projection-color': swatch });
  const radio = SDOM.input({ type: 'radio', name: `verticalSort:${instance.id}`, checked: instance.vertical_sort === sortValue, on: { change: () => {
    if (radio.checked) { setVerticalSort(sortValue, instance); renderProjectionControls(true); }
  } } });
  radio.title = 'Use this topology for Vertical Sort';
  return SDOM.h('label', { className: 'projection-toggle projection-topology-row' }, [checkbox, marker, SDOM.h('span', { text: label }), radio]);
}
function projectionLinkGroup(family, linkTypes, instance) {
  const summary = SDOM.h('summary', { className: 'projection-link-group-summary' }, [
    SDOM.h('strong', { text: family }),
    SDOM.h('small', { text: ` ${linkTypes.length}` }),
  ]);
  const rows = SDOM.h('div', { className: 'projection-link-group-body' }, linkTypes.map(linkType =>
    projectionRow(displayLinkType(linkType), linkType, isLinkTypeVisible(linkType, instance), swatchForLinkType(linkType), instance)
  ));
  const details = SDOM.h('details', { className: 'projection-link-group' }, [summary, rows]);
  details.open = !Boolean(instance.panel_collapsed_groups[family]);
  details.ontoggle = () => { instance.panel_collapsed_groups[family] = !details.open; };
  return details;
}
function groupedLinkControls(linkTypes, instance) {
  const { groups, ungrouped } = groupedLinkTypes(linkTypes, instance);
  const controls = [];
  for (const family of COLLAPSIBLE_LINK_FAMILIES) {
    const familyTypes = groups.get(family) || [];
    if (familyTypes.length) controls.push(projectionLinkGroup(family, familyTypes, instance));
  }
  for (const linkType of ungrouped) {
    controls.push(projectionRow(displayLinkType(linkType), linkType, isLinkTypeVisible(linkType, instance), swatchForLinkType(linkType), instance));
  }
  return controls;
}
function setAllVisibility(linkTypes, eventsPresent, visible, instance) {
  for (const linkType of linkTypes) setLinkTypeVisible(linkType, visible, instance);
  if (eventsPresent) setEventVisible(visible, instance);
}
function masterVisibilityToggle(linkTypes, eventsPresent, instance) {
  const states = linkTypes.map(type => isLinkTypeVisible(type, instance));
  if (eventsPresent) states.push(isEventVisible(instance));
  const allVisible = states.length > 0 && states.every(Boolean);
  const anyVisible = states.some(Boolean);
  const checkbox = SDOM.input({ type: 'checkbox', checked: allVisible, on: { change: () => {
    setAllVisibility(linkTypes, eventsPresent, checkbox.checked, instance);
    renderProjectionControls(true);
  } } });
  checkbox.indeterminate = anyVisible && !allVisible;
  return SDOM.h('label', { className: 'projection-toggle projection-toggle-master' }, [checkbox, SDOM.h('span', { className: 'projection-toggle-marker' }), SDOM.h('span', { text: 'All' })]);
}
function depthControl(context) {
  const instance = context.instance;
  const select = SDOM.select({ title: 'Projection depth from current root' });
  for (const value of [1, 2, 3, 4, 5, 6, 8]) select.appendChild(SDOM.option(String(value), String(value)));
  select.appendChild(SDOM.option('all', 'All'));
  if (isWorkspaceProjection(instance)) {
    select.value = 'all';
    select.disabled = true;
    select.title = 'Workspace primary Projection has no detached StructureTree depth';
    return SDOM.h('label', { className: 'projection-panel-control' }, ['Depth ', select]);
  }
  const depth = instance.depth === null ? 'all' : String(instance.depth);
  if (![...select.options].some(option => option.value === depth)) select.appendChild(SDOM.option(depth, depth));
  select.value = depth;
  select.onchange = () => {
    workspaceSources()?.setProjectionDepth(instance.id, select.value === 'all' ? null : Number(select.value));
    observedVisibilitySignature = '';
  };
  return SDOM.h('label', { className: 'projection-panel-control' }, ['Depth ', select]);
}
function detachControl(context) {
  const button = SDOM.button('Detach Projection', { title: 'Create a depth-1 Projection rooted at the selected Node' });
  button.disabled = !context?.node || isWorkspaceProjection(context?.instance);
  button.onclick = () => {
    const parent = ensureProjectionState(context.instance);
    const created = workspaceSources()?.detachProjectionFromNode(context.node);
    if (created && parent) {
      created.vertical_sort = parent.vertical_sort;
      created.collapse_equal = parent.collapse_equal;
      created.visibility = {
        hidden_link_types: { ...parent.visibility.hidden_link_types },
        events_visible: parent.visibility.events_visible,
      };
      created.panel_collapsed_groups = { ...parent.panel_collapsed_groups };
    }
    observedVisibilitySignature = '';
  };
  return button;
}
function equalControl(instance) {
  const checkbox = SDOM.input({ type: 'checkbox', checked: Boolean(instance.collapse_equal), on: { change: () => {
    setCollapseEqual(checkbox.checked, instance);
    renderProjectionControls(true);
  } } });
  checkbox.disabled = isWorkspaceProjection(instance);
  return SDOM.h('label', { className: 'projection-toggle projection-equal-toggle', title: 'Collapse only completely identical canonical Node identities across participating Projections' }, [checkbox, SDOM.h('span', { className: 'projection-toggle-marker' }), SDOM.h('strong', { text: '==' })]);
}
function visibilitySignature() {
  if (!state.workspace) return '';
  const context = activeProjectionContext();
  const instance = ensureProjectionState(context?.instance || null);
  if (!instance) throw new Error('Projection invariant violated: active Projection is required');
  return [instance.id, instance.depth ?? 'all', instance.vertical_sort, instance.collapse_equal ? 'eq1' : 'eq0', JSON.stringify(instance.visibility), existingLinkTypes(instance).join('|'), hasEvents(instance) ? 'events1' : 'events0', state.activeProjectionId || ''].join('::');
}
function renderProjectionControls(force = false) {
  if (!state.workspace) return;
  const signature = visibilitySignature();
  if (!force && signature === observedVisibilitySignature) return;
  observedVisibilitySignature = signature;
  const root = $('#projectionControls');
  const group = root?.closest('details');
  const heading = group?.querySelector('summary');
  if (heading) heading.textContent = 'PROJECTION';
  root?.setAttribute('aria-label', 'Projection controls');
  const context = activeProjectionContext();
  const instance = ensureProjectionState(context?.instance || null);
  if (!instance) throw new Error('Projection invariant violated: active Projection is required');
  const linkTypes = existingLinkTypes(instance);
  const eventsPresent = hasEvents(instance);
  const controls = [SDOM.h('div', { className: 'projection-panel-header' }, [depthControl(context), detachControl(context)]), equalControl(instance)];
  if (linkTypes.length || eventsPresent) controls.push(masterVisibilityToggle(linkTypes, eventsPresent, instance));
  controls.push(...groupedLinkControls(linkTypes, instance));
  if (eventsPresent) {
    const eventRuleset = [...rulesetMap().values()].find(ruleset => ruleset.property_type_ref === 'link' && EVENT_LINK_TYPES.has(ruleset.link_type_ref));
    const eventSpace = eventRuleset ? colorSpaceMap().get(eventRuleset.color_space_ref) : null;
    controls.push(projectionRow('Events', 'events', isEventVisible(instance), cssColor(eventSpace?.colors?.flow), instance, 'events'));
  }
  SDOM.replace(root, controls);
}
function syncEventRouteVisibility() {
  if (!state.workspace) return;
  maybeService('causal', 'setRoutesVisible', isEventVisible());
}

const ProjectionVisibility = Object.freeze({
  activeLinkProperties, visibleEntityIds, isLinkTypeVisible, setLinkTypeVisible, isProjectedLinkVisible,
  isEventVisible, setEventVisible, existingLinkTypes, hasEvents, ensureProjectionState, setVerticalSort, setCollapseEqual,
  linkTypeGroup, groupedLinkTypes,
  renderControls: () => renderProjectionControls(true), syncEventRouteVisibility, resetEventProjection, excludedLinkTypes: EVENT_LINK_TYPES,
});
registerService('projection', ProjectionVisibility);
StructureRenderPipeline.addBeforeFrame('projection-visibility-refresh', () => renderProjectionControls(false), -70);
window.addEventListener('load', () => $('#resetEvents').addEventListener('click', resetEventProjection), { once: true });

export {
  ProjectionVisibility, activeLinkProperties, visibleEntityIds,
  isLinkTypeVisible, setLinkTypeVisible, isProjectedLinkVisible,
  isEventVisible, setEventVisible, renderProjectionControls, syncEventRouteVisibility,
};
