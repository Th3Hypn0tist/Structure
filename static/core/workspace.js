// Structure Workspace 1.0 read helpers.
// Workspace contains projection/session state only. Canonical semantics live in CW.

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
  if (workspace.version !== '1.0.0') throw new Error(`workspace.version must be exactly 1.0.0; got ${workspace.version}`);
  requiredArray(workspace, 'sources', 'workspace');
  requiredArray(workspace, 'projections', 'workspace');
  requiredObject(workspace, 'camera', 'workspace');
  requiredObject(workspace, 'settings', 'workspace');
  return workspace;
}

function viewSettings(workspace) { return requiredObject(assertWorkspace(workspace).settings, 'view', 'settings'); }
function cameraSettings(workspace) { return requiredObject(assertWorkspace(workspace).settings, 'camera', 'settings'); }
function linkSettings(workspace) { return requiredObject(assertWorkspace(workspace).settings, 'link_visualization', 'settings'); }
function eventSettings(workspace) { return requiredObject(assertWorkspace(workspace).settings, 'event_playback', 'settings'); }
function sourceMap(workspace) { return new Map(assertWorkspace(workspace).sources.map(source => [source.id, source])); }
function projectionMap(workspace) { return new Map(assertWorkspace(workspace).projections.map(projection => [projection.id, projection])); }
function hierarchyState(projection, hierarchyRef = projection?.hierarchy_ref) {
  if (!projection || !hierarchyRef) return null;
  return projection.hierarchy_states?.[hierarchyRef] ?? null;
}

export const WorkspaceRead = Object.freeze({
  requiredObject,
  requiredArray,
  requiredNumber,
  assertWorkspace,
  viewSettings,
  cameraSettings,
  linkSettings,
  eventSettings,
  sourceMap,
  projectionMap,
  hierarchyState,
});
