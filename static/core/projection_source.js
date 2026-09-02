// Renderer-neutral projection source boundary.
// Projection models are transient derived state. They are never canonical
// Workspace authority and must never be passed to Workspace save operations.

function assertStructureSelfProjection(model) {
  for (const field of ['documents', 'nodes', 'properties', 'links']) {
    if (!Array.isArray(model[field])) throw new Error(`projection model.${field} must be an array`);
  }
  if (!model.runtime_state || Array.isArray(model.runtime_state) || typeof model.runtime_state !== 'object') {
    throw new Error('projection model.runtime_state must be an object');
  }
}

function assertRepositoryProjection(model) {
  for (const field of ['files', 'nodes', 'links', 'skipped']) {
    if (!Array.isArray(model[field])) throw new Error(`projection model.${field} must be an array`);
  }
  if (model.read_only !== true) throw new Error('repository projection must be read-only');
  if (!model.summary || Array.isArray(model.summary) || typeof model.summary !== 'object') {
    throw new Error('repository projection.summary must be an object');
  }
}

function assertProjectionModel(model) {
  if (!model || Array.isArray(model) || typeof model !== 'object') {
    throw new Error('projection model must be an object');
  }
  if (model.kind === 'structure_self_projection_model') assertStructureSelfProjection(model);
  else if (model.kind === 'repository_projection_model') assertRepositoryProjection(model);
  else throw new Error(`unsupported projection model kind: ${model.kind}`);
  return model;
}

function install(state, model) {
  if (!state || typeof state !== 'object') throw new Error('application state is required');
  const validated = assertProjectionModel(model);
  state.projectionModel = validated;
  return validated;
}

function clear(state) {
  if (!state || typeof state !== 'object') throw new Error('application state is required');
  state.projectionModel = null;
}

function current(state) {
  if (!state?.projectionModel) return null;
  return assertProjectionModel(state.projectionModel);
}

function assertNotWorkspace(model, workspace) {
  if (model === workspace) {
    throw new Error('projection model must not alias canonical workspace');
  }
  return model;
}

export const ProjectionSource = Object.freeze({
  assertProjectionModel,
  install,
  clear,
  current,
  assertNotWorkspace,
});
