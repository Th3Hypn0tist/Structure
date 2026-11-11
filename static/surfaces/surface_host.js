// Generic Structure surface registry and lifecycle host.
// SurfaceHost knows only lifecycle. It must not know whether a surface is 2D, 3D,
// CW, SSVG, text, media, or something added later.

const registry = new Map();
const runtime = new Map();
let activeSurfaceId = null;

function assertDescriptor(descriptor) {
  if (!descriptor || typeof descriptor !== 'object' || Array.isArray(descriptor)) {
    throw new Error('surface descriptor must be an object');
  }
  if (typeof descriptor.id !== 'string' || !descriptor.id.trim()) {
    throw new Error('surface descriptor requires non-empty id');
  }
  for (const method of ['mount', 'activate', 'deactivate', 'unmount']) {
    if (descriptor[method] != null && typeof descriptor[method] !== 'function') {
      throw new Error(`surface ${descriptor.id}.${method} must be a function`);
    }
  }
  return descriptor;
}

function registerSurface(descriptor) {
  const surface = assertDescriptor(descriptor);
  if (registry.has(surface.id)) throw new Error(`surface already registered: ${surface.id}`);
  registry.set(surface.id, Object.freeze({ hidden: false, ...surface }));
  runtime.set(surface.id, { mounted: false, context: null });
  return surface.id;
}

function descriptor(surfaceId) {
  const surface = registry.get(surfaceId);
  if (!surface) throw new Error(`surface not registered: ${surfaceId}`);
  return surface;
}

async function ensureMounted(surfaceId, context) {
  const surface = descriptor(surfaceId);
  const state = runtime.get(surfaceId);
  if (!state.mounted) {
    if (surface.mount) await surface.mount(context);
    state.mounted = true;
  }
  state.context = context ?? state.context;
  return surface;
}

async function activateSurface(surfaceId, context = null) {
  const next = descriptor(surfaceId);
  if (activeSurfaceId === surfaceId) {
    await ensureMounted(surfaceId, context);
    if (next.activate) await next.activate(context);
    return next;
  }

  const previousId = activeSurfaceId;
  if (previousId) {
    const previous = descriptor(previousId);
    if (previous.deactivate) await previous.deactivate(runtime.get(previousId).context);
  }

  try {
    await ensureMounted(surfaceId, context);
    if (next.activate) await next.activate(context);
  } catch (error) {
    // Activation failure must not strand the user on a hidden CW surface.
    try { if (next.deactivate) await next.deactivate(context); } catch {}
    if (previousId) {
      const previous = descriptor(previousId);
      try { if (previous.activate) await previous.activate(
        runtime.get(previousId).context ?? null); }
      catch (restoreError) {
        activeSurfaceId=null;
        delete document.documentElement.dataset.structureSurface;
        throw new AggregateError([error,restoreError],
          'Surface activation and recovery both failed');
      }
    }
    throw error;
  }
  activeSurfaceId=surfaceId;
  document.documentElement.dataset.structureSurface=surfaceId;
  return next;
}

async function unmountSurface(surfaceId) {
  const surface = descriptor(surfaceId);
  const state = runtime.get(surfaceId);
  if (!state.mounted) return false;
  if (activeSurfaceId === surfaceId) {
    if (surface.deactivate) await surface.deactivate(state.context);
    activeSurfaceId = null;
  }
  if (surface.unmount) await surface.unmount(state.context);
  state.mounted = false;
  state.context = null;
  return true;
}

function listSurfaces({ includeHidden = false } = {}) {
  return [...registry.values()]
    .filter(surface => includeHidden || !surface.hidden)
    .map(surface => ({
      id: surface.id,
      label: surface.label ?? surface.id,
      hidden: Boolean(surface.hidden),
      mounted: runtime.get(surface.id)?.mounted === true,
      active: activeSurfaceId === surface.id,
    }));
}

export const SurfaceHost = Object.freeze({
  register: registerSurface,
  activate: activateSurface,
  unmount: unmountSurface,
  list: listSurfaces,
  get: descriptor,
  active: () => activeSurfaceId,
});
