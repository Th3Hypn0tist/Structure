// Canonical client-side Workspace read helpers.
// This module validates and indexes existing canonical data. It never mutates,
// enriches, infers, migrates or projects semantics.

function requiredObject(parent, field, context) {
  const value = parent[field];
  if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error(`${context}.${field} must be an object`);
  return value;
}

function requiredArray(parent, field, context) {
  const value = parent[field];
  if (!Array.isArray(value)) throw new Error(`${context}.${field} must be an array`);
  return value;
}

function requiredNumber(parent, field, context) {
  const value = parent[field];
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${context}.${field} must be numeric`);
  return value;
}

function assertWorkspace(workspace) {
  if (!workspace) throw new Error('workspace is not loaded');
  requiredArray(workspace, 'entities', 'workspace');
  requiredArray(workspace, 'node_types', 'workspace');
  requiredArray(workspace, 'rulesets', 'workspace');
  requiredArray(workspace, 'color_spaces', 'workspace');
  requiredObject(workspace, 'camera', 'workspace');
  requiredObject(workspace, 'settings', 'workspace');
  return workspace;
}

function viewSettings(workspace) { return requiredObject(assertWorkspace(workspace).settings, 'view_defaults', 'settings'); }
function cameraSettings(workspace) { return requiredObject(assertWorkspace(workspace).settings, 'camera_defaults', 'settings'); }
function linkSettings(workspace) { return requiredObject(assertWorkspace(workspace).settings, 'link_visualization', 'settings'); }
function eventSettings(workspace) { return requiredObject(assertWorkspace(workspace).settings, 'event_playback', 'settings'); }

function nodeTypeMap(workspace) { return new Map(assertWorkspace(workspace).node_types.map(nodeType => [nodeType.id, nodeType])); }
function rulesetMap(workspace) { return new Map(assertWorkspace(workspace).rulesets.map(ruleset => [ruleset.id, ruleset])); }
function colorSpaceMap(workspace) { return new Map(assertWorkspace(workspace).color_spaces.map(colorSpace => [colorSpace.id, colorSpace])); }

function linkProperties(workspace) {
  return assertWorkspace(workspace).entities.flatMap(owner => owner.properties
    .filter(property => property.property_type_ref === 'link')
    .map(property => ({ owner, property })));
}

function canonicalIndex(workspace) {
  const index = new Map();
  for (const entity of assertWorkspace(workspace).entities) {
    index.set(entity.id, { ref: entity.id, kind: 'entity', owner: entity, object: entity });
    for (const property of entity.properties) {
      index.set(property.id, { ref: property.id, kind: 'property', propertyType: property.property_type_ref, owner: entity, object: property });
    }
  }
  return index;
}

function entityForCanonicalRef(workspace, ref) { return canonicalIndex(workspace).get(ref)?.owner ?? null; }

export const WorkspaceRead = Object.freeze({
  requiredObject,
  requiredArray,
  requiredNumber,
  assertWorkspace,
  viewSettings,
  cameraSettings,
  linkSettings,
  eventSettings,
  nodeTypeMap,
  rulesetMap,
  colorSpaceMap,
  linkProperties,
  canonicalIndex,
  entityForCanonicalRef,
});
