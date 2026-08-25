// Production Structure -> S3D batched rendering backend.
// Drawing is composed through the explicit Drawing API; no function replacement.
import { WebGLBatchRenderer } from './webgui/s3d.js';
import { Drawing } from './drawing.js';
import { state, viewSettings, linkSettings, service, registerService } from './structure_runtime.js';
import { directRenderer, directDrawingBackend, viewProjection, cameraRight, cameraUp } from './scene_view.js';
import { StructureRenderPipeline } from './render_pipeline.js';

const gl = directRenderer.gl;
const renderer = new WebGLBatchRenderer(gl);
let residentValid = false;
let residentWorkspace = null;
let previousDynamic = true;
let previousSettingsSignature = '';
let residentCompiles = 0;
let residentFrames = 0;
let residentReason = null;
let latestStats = { ...renderer.stats };

function settingsSignature() {
  if (!state.workspace) return '';
  const view = viewSettings();
  const links = linkSettings();
  return JSON.stringify({
    ruleset_ref: view.ruleset_ref,
    hidden_link_types: view.hidden_link_types,
    event_routes_visible: view.event_routes_visible,
    show_all_props: view.show_all_props,
    property_panel_collapsed: view.property_panel_collapsed,
    node_master_size: view.node_master_size,
    property_panel_size: view.property_panel_size,
    grid_visible: view.grid_visible,
    anchor_spacing: links.anchor_spacing,
    anchor_offset: links.anchor_offset,
    flow_width: links.flow_width,
    base_flow_speed: links.base_flow_speed,
  });
}
function residentFastPathEnabled() {
  const benchmark = service('benchmark', false);
  return Boolean(benchmark?.state?.active);
}
function dynamicProjectionActive() {
  if (!state.workspace) return true;
  const causal = service('causal', false);
  return Boolean(state.linkSource || state.linkTarget || state.dragAxis || state.boxSelection || causal?.state?.currentEvents?.length);
}
function invalidateResident(reason = 'unspecified') {
  residentValid = false;
  renderer.invalidatePersistent();
  residentReason = reason;
}
function clearGl() {
  directRenderer.resize();
  gl.viewport(0, 0, directRenderer.canvas.width, directRenderer.canvas.height);
  gl.clearColor(.035, .045, .065, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
}

const batchDrawingBackend = Object.freeze({
  clear: () => {},
  box: (...args) => renderer.box(...args),
  line: (...args) => renderer.line(...args),
  text: (...args) => renderer.text(...args),
  billboardText: (...args) => renderer.billboardText(...args),
  project: (...args) => directDrawingBackend.project(...args),
  screenBounds: (...args) => directDrawingBackend.screenBounds(...args),
  resize: (...args) => directDrawingBackend.resize(...args),
});
Drawing.setBackend(batchDrawingBackend);

function residentFrame() {
  clearGl();
  const stats = renderer.drawPersistent(viewProjection(), cameraRight(), cameraUp(), performance.now() / 1000);
  residentFrames += 1;
  latestStats = { ...stats, resident: true, residentCompiles, residentFrames };
  return latestStats;
}
function renderBackend(context) {
  const allowResident = residentFastPathEnabled();
  const dynamic = !allowResident || dynamicProjectionActive();
  const signature = settingsSignature();
  if (!allowResident && residentValid) invalidateResident('resident_disabled_outside_benchmark');
  if (residentWorkspace !== state.workspace) {
    residentWorkspace = state.workspace;
    invalidateResident('workspace_changed');
  }
  if (signature !== previousSettingsSignature) {
    previousSettingsSignature = signature;
    invalidateResident('projection_settings_changed');
  }
  if (previousDynamic && !dynamic) invalidateResident('dynamic_to_static');
  previousDynamic = dynamic;
  if (!dynamic && residentValid) return residentFrame();

  clearGl();
  renderer.begin(viewProjection());
  const result = context.renderContent(context);
  let stats;
  if (!dynamic) {
    stats = renderer.flushPersistent(cameraRight(), cameraUp(), performance.now() / 1000);
    residentValid = true;
    residentCompiles += 1;
    latestStats = { ...stats, resident: false, compiledResident: true, residentCompiles, residentFrames };
  } else {
    invalidateResident(allowResident ? 'dynamic_projection' : 'authoring_dynamic_projection');
    stats = renderer.flush(cameraRight(), cameraUp(), performance.now() / 1000);
    latestStats = { ...stats, resident: false, residentCompiles, residentFrames };
  }
  return result;
}

StructureRenderPipeline.setBackend('s3d-batch', renderBackend);

export const StructureRenderBatch = Object.freeze({
  renderer,
  drawing: batchDrawingBackend,
  invalidate: invalidateResident,
  backend: renderBackend,
  stats: () => ({ ...latestStats }),
  residency: () => ({ residentValid, residentCompiles, residentFrames, reason: residentReason }),
});
registerService('renderBatch', StructureRenderBatch);
