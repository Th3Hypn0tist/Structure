// Generic projection visibility policy shared by authored and mounted CW projections.
import {
  SDOM, state, $, status, assertWorkspace, viewSettings, rulesetMap, colorSpaceMap,
  linkProperties, entityForCanonicalRef, registerService, maybeService, service,
} from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';

const EVENT_LINK_TYPES = new Set([
  'event_read', 'event_input', 'event_output', 'event_effect',
  'event_cause', 'event_condition', 'effect_target', 'event_handler',
]);
let observedVisibilitySignature = '';

function projectionVisibilitySettings() { return viewSettings(); }
function isLinkTypeVisible(linkType) { return !projectionVisibilitySettings().hidden_link_types[linkType]; }
function setLinkTypeVisible(linkType, visible) {
  const hidden = projectionVisibilitySettings().hidden_link_types;
  if (visible) delete hidden[linkType];
  else hidden[linkType] = true;
}
function isEventVisible() { return Boolean(projectionVisibilitySettings().event_routes_visible); }
function setEventVisible(visible) {
  projectionVisibilitySettings().event_routes_visible = Boolean(visible);
  syncEventRouteVisibility();
}
function isProjectedLinkVisible(linkType) {
  if (linkType === 'hierarchy') return true;
  if (EVENT_LINK_TYPES.has(linkType)) return isEventVisible();
  return isLinkTypeVisible(linkType);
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
function visibleEntityIds() {
  return new Set(assertWorkspace().entities.map(entity => entity.id));
}
function resetEventProjection() {
  maybeService('causal', 'clear');
  document.querySelectorAll('.event-button.pulse').forEach(button => button.classList.remove('pulse'));
  status('events reset');
}
function mountedModels() {
  const host = service('workspaceSources', false);
  return host?.projections instanceof Map ? [...host.projections.values()] : [];
}
function existingLinkTypes() {
  const types = new Set();
  for (const { property } of linkProperties()) {
    const linkType = property?.value?.link_type_ref;
    if (typeof linkType === 'string' && linkType && !EVENT_LINK_TYPES.has(linkType)) types.add(linkType);
  }
  for (const model of mountedModels()) {
    for (const record of model?.canonical_relation_records || []) {
      const linkType = record?.link_type_ref;
      if (typeof linkType === 'string' && linkType && !EVENT_LINK_TYPES.has(linkType)) types.add(linkType);
    }
    for (const link of model?.links || []) {
      const linkType = link?.link_kind;
      if (typeof linkType === 'string' && linkType && linkType !== 'hierarchy' && !EVENT_LINK_TYPES.has(linkType)) types.add(linkType);
    }
  }
  return [...types].sort((left, right) => left.localeCompare(right));
}
function hasEvents() {
  if (assertWorkspace().entities.some(entity => entity.properties.some(property => property.property_type_ref === 'event'))) return true;
  return mountedModels().some(model => (model?.nodes || []).some(node => Array.isArray(node?.event_surfaces) && node.event_surfaces.length));
}
function rulesetForLinkType(linkType) {
  return [...rulesetMap().values()].find(ruleset => ruleset.property_type_ref === 'link' && ruleset.link_type_ref === linkType) || null;
}
function cssColor(rgb) {
  if (!Array.isArray(rgb) || rgb.length !== 3) return 'rgb(128,128,128)';
  return `rgb(${rgb.map(value => Math.round(value * 255)).join(',')})`;
}
function swatchForLinkType(linkType) {
  const ruleset = rulesetForLinkType(linkType);
  const colorSpace = ruleset ? colorSpaceMap().get(ruleset.color_space_ref) : null;
  return cssColor(colorSpace?.colors?.flow);
}
function displayLinkType(linkType) {
  const ruleset = rulesetForLinkType(linkType);
  return ruleset?.name || linkType.replaceAll('_', ' ').replace(/\b\w/g, match => match.toUpperCase());
}
function projectionToggle(label, checked, swatch, onChange) {
  const checkbox = SDOM.input({ type: 'checkbox', checked, on: { change: () => onChange(checkbox.checked) } });
  const marker = SDOM.vars(SDOM.h('span', { className: 'projection-toggle-marker' }), { 'projection-color': swatch });
  return SDOM.h('label', { className: 'projection-toggle' }, [checkbox, marker, SDOM.h('span', { text: label })]);
}
function setAllVisibility(linkTypes, eventsPresent, visible) {
  for (const linkType of linkTypes) setLinkTypeVisible(linkType, visible);
  if (eventsPresent) setEventVisible(visible);
}
function masterVisibilityToggle(linkTypes, eventsPresent) {
  const states = linkTypes.map(isLinkTypeVisible);
  if (eventsPresent) states.push(isEventVisible());
  const allVisible = states.length > 0 && states.every(Boolean);
  const anyVisible = states.some(Boolean);
  const checkbox = SDOM.input({
    type: 'checkbox',
    checked: allVisible,
    on: {
      change: () => {
        setAllVisibility(linkTypes, eventsPresent, checkbox.checked);
        renderProjectionControls(true);
      },
    },
  });
  checkbox.indeterminate = anyVisible && !allVisible;
  return SDOM.h('label', { className: 'projection-toggle projection-toggle-master' }, [
    checkbox,
    SDOM.h('span', { className: 'projection-toggle-marker' }),
    SDOM.h('span', { text: 'All' }),
  ]);
}
function visibilitySignature() {
  if (!state.workspace) return '';
  return `${existingLinkTypes().join('|')}::events=${hasEvents() ? 1 : 0}`;
}
function renderProjectionControls(force = false) {
  if (!state.workspace) return;
  const signature = visibilitySignature();
  if (!force && signature === observedVisibilitySignature) return;
  observedVisibilitySignature = signature;
  const root = $('#projectionControls');
  const linkTypes = existingLinkTypes();
  const eventsPresent = hasEvents();
  const controls = linkTypes.map(linkType => projectionToggle(
    displayLinkType(linkType),
    isLinkTypeVisible(linkType),
    swatchForLinkType(linkType),
    visible => {
      setLinkTypeVisible(linkType, visible);
      renderProjectionControls(true);
    },
  ));
  if (eventsPresent) {
    const eventRuleset = [...rulesetMap().values()].find(ruleset => ruleset.property_type_ref === 'link' && EVENT_LINK_TYPES.has(ruleset.link_type_ref));
    const eventSpace = eventRuleset ? colorSpaceMap().get(eventRuleset.color_space_ref) : null;
    controls.push(projectionToggle('Events', isEventVisible(), cssColor(eventSpace?.colors?.flow), visible => {
      setEventVisible(visible);
      renderProjectionControls(true);
    }));
  }
  if (controls.length) controls.unshift(masterVisibilityToggle(linkTypes, eventsPresent));
  SDOM.replace(root, controls.length ? controls : SDOM.h('span', { className: 'muted', text: 'No Links or Events' }));
}
function syncEventRouteVisibility() {
  if (!state.workspace) return;
  maybeService('causal', 'setRoutesVisible', isEventVisible());
}

const ProjectionVisibility = Object.freeze({
  activeLinkProperties,
  visibleEntityIds,
  isLinkTypeVisible,
  setLinkTypeVisible,
  isProjectedLinkVisible,
  isEventVisible,
  setEventVisible,
  existingLinkTypes,
  hasEvents,
  renderControls: () => renderProjectionControls(true),
  syncEventRouteVisibility,
  resetEventProjection,
  excludedLinkTypes: EVENT_LINK_TYPES,
});
registerService('projection', ProjectionVisibility);
StructureRenderPipeline.addBeforeFrame('projection-visibility-refresh', () => renderProjectionControls(false), -70);
window.addEventListener('load', () => $('#resetEvents').addEventListener('click', resetEventProjection), { once: true });

export {
  ProjectionVisibility, activeLinkProperties, visibleEntityIds,
  isLinkTypeVisible, setLinkTypeVisible, isProjectedLinkVisible,
  isEventVisible, setEventVisible, renderProjectionControls, syncEventRouteVisibility,
};
