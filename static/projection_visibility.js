// Generic projection visibility policy shared by authored and imported projections.
import {
  SDOM, state, $, status, assertWorkspace, viewSettings, rulesetMap, colorSpaceMap,
  linkProperties, entityForCanonicalRef, registerService, maybeService,
} from './structure_runtime.js';

const GENERIC_EXCLUDED_LINK_TYPES = new Set([
  'event_read', 'event_input', 'event_output', 'event_effect',
  'event_cause', 'event_condition', 'effect_target',
]);

function projectionVisibilitySettings() { return viewSettings(); }
function isLinkTypeVisible(linkType) { return !projectionVisibilitySettings().hidden_link_types[linkType]; }
function setLinkTypeVisible(linkType, visible) {
  const hidden = projectionVisibilitySettings().hidden_link_types;
  if (visible) delete hidden[linkType];
  else hidden[linkType] = true;
}
function isProjectedLinkVisible(linkType, rulesetRef = null) {
  const settings = projectionVisibilitySettings();
  // StructureTree hierarchy edges are topology, not Workspace Ruleset content.
  // They must remain visible whenever the hierarchy projection emits them.
  if (linkType === 'hierarchy') return true;
  if (GENERIC_EXCLUDED_LINK_TYPES.has(linkType)) return Boolean(settings.event_routes_visible);

  // Imported/projected canonical Links already carry their own Ruleset identity.
  // They are topology/evidence supplied by the Projection and must not disappear
  // because the authored Workspace editor has another Ruleset selected or an
  // overlay link type hidden. Authored Workspace Link Properties still apply
  // the exact editor Ruleset filter in activeLinkProperties().
  if (rulesetRef) return true;

  if (!isLinkTypeVisible(linkType)) return false;
  if (settings.ruleset_ref === 'ALL') return true;
  const selected = rulesetMap().get(settings.ruleset_ref);
  return Boolean(selected && selected.link_type_ref === linkType);
}
function activeLinkProperties() {
  const grouped = new Map();
  const selectedRuleset = projectionVisibilitySettings().ruleset_ref;
  for (const item of linkProperties()) {
    const property = item.property;
    const linkType = property.value.link_type_ref;
    if (GENERIC_EXCLUDED_LINK_TYPES.has(linkType) || !isProjectedLinkVisible(linkType, property.ruleset_ref)) continue;
    if (selectedRuleset !== 'ALL' && property.ruleset_ref !== selectedRuleset) continue;
    if (!isLinkTypeVisible(linkType)) continue;
    const parentEntity = entityForCanonicalRef(property.value.parent_ref);
    const childEntity = entityForCanonicalRef(property.value.child_ref);
    if (!parentEntity || !childEntity) throw new Error(`Link ${property.id} has unresolved visual endpoint`);
    const key = `${parentEntity.id}\u0000${childEntity.id}\u0000${linkType}`;
    if (!grouped.has(key)) grouped.set(key, item);
  }
  return [...grouped.values()];
}
function visibleEntityIds() {
  const selectedRuleset = projectionVisibilitySettings().ruleset_ref;
  if (selectedRuleset === 'ALL') return new Set(assertWorkspace().entities.map(entity => entity.id));
  const ruleset = rulesetMap().get(selectedRuleset);
  if (!ruleset) throw new Error(`selected Ruleset does not resolve: ${selectedRuleset}`);
  if (GENERIC_EXCLUDED_LINK_TYPES.has(ruleset.link_type_ref)) return new Set(assertWorkspace().entities.map(entity => entity.id));
  const ids = new Set();
  for (const { property } of activeLinkProperties()) {
    ids.add(entityForCanonicalRef(property.value.parent_ref).id);
    ids.add(entityForCanonicalRef(property.value.child_ref).id);
  }
  return ids;
}
function resetEventProjection() {
  maybeService('causal', 'clear');
  document.querySelectorAll('.event-button.pulse').forEach(button => button.classList.remove('pulse'));
  status('events reset');
}
function genericLinkTypes() {
  const types = new Map();
  for (const ruleset of assertWorkspace().rulesets) {
    if (ruleset.property_type_ref !== 'link') continue;
    const linkType = ruleset.link_type_ref;
    if (GENERIC_EXCLUDED_LINK_TYPES.has(linkType) || types.has(linkType)) continue;
    types.set(linkType, ruleset);
  }
  return [...types.entries()];
}
function cssColor(rgb) {
  if (!Array.isArray(rgb) || rgb.length !== 3) throw new Error('color must be [r,g,b]');
  return `rgb(${rgb.map(value => Math.round(value * 255)).join(',')})`;
}
function projectionToggle(label, checked, swatch, onChange) {
  const checkbox = SDOM.input({ type: 'checkbox', checked, on: { change: () => onChange(checkbox.checked) } });
  const marker = SDOM.vars(SDOM.h('span', { className: 'projection-toggle-marker' }), { 'projection-color': swatch });
  return SDOM.h('label', { className: 'projection-toggle' }, [checkbox, marker, SDOM.h('span', { text: label })]);
}
function renderProjectionControls() {
  if (!state.workspace) return;
  const root = $('#projectionControls');
  const settings = projectionVisibilitySettings();
  const rulesets = rulesetMap();
  const colorSpaces = colorSpaceMap();
  const controls = [];
  for (const [linkType, ruleset] of genericLinkTypes()) {
    const colorSpace = colorSpaces.get(ruleset.color_space_ref);
    if (!colorSpace) throw new Error(`ColorSpace unresolved: ${ruleset.color_space_ref}`);
    controls.push(projectionToggle(ruleset.name, isLinkTypeVisible(linkType), cssColor(colorSpace.colors.flow), visible => setLinkTypeVisible(linkType, visible)));
  }
  const causalRuleset = rulesets.get('RULESET_LINK_EVENT_EFFECT');
  if (!causalRuleset) throw new Error('RULESET_LINK_EVENT_EFFECT missing');
  const causalSpace = colorSpaces.get(causalRuleset.color_space_ref);
  if (!causalSpace) throw new Error(`ColorSpace unresolved: ${causalRuleset.color_space_ref}`);
  controls.push(projectionToggle('Event routes', settings.event_routes_visible, cssColor(causalSpace.colors.flow), visible => {
    settings.event_routes_visible = visible;
    syncEventRouteVisibility();
  }));
  SDOM.replace(root, controls);
}
function syncEventRouteVisibility() {
  if (!state.workspace) return;
  maybeService('causal', 'setRoutesVisible', projectionVisibilitySettings().event_routes_visible);
}

const ProjectionVisibility = Object.freeze({
  activeLinkProperties,
  visibleEntityIds,
  isLinkTypeVisible,
  setLinkTypeVisible,
  isProjectedLinkVisible,
  renderControls: renderProjectionControls,
  syncEventRouteVisibility,
  resetEventProjection,
  excludedLinkTypes: GENERIC_EXCLUDED_LINK_TYPES,
});
registerService('projection', ProjectionVisibility);
window.addEventListener('load', () => $('#resetEvents').addEventListener('click', resetEventProjection), { once: true });

export {
  ProjectionVisibility, activeLinkProperties, visibleEntityIds,
  isLinkTypeVisible, setLinkTypeVisible, isProjectedLinkVisible,
  renderProjectionControls, syncEventRouteVisibility,
};
