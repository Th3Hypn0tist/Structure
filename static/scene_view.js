// Camera, grid, projection gizmo and drawing backend. Canonical nodes are rendered by CW projections.
import {
  Vec3 as V, Mat4, WorkspaceRead, state, $, assertWorkspace,
  viewSettings, cameraSettings, nodeMasterSize, gridSize, maybeService,
} from './structure_runtime.js';
import { Drawing } from './drawing.js';
import { DirectSceneRenderer } from './scene_renderer.js';

const canvas = $('#scene');

function m4(a, b) { return Mat4.multiply(a, b); }
function perspective(fov, aspect, near, far) { return Mat4.perspective(fov, aspect, near, far); }
function lookAt(position, target) { return Mat4.lookAt(position, target); }
function model(position, scale) { return Mat4.model(position, scale); }
function project(point, matrix = viewProjection()) { return Mat4.project(point, matrix, canvas.width, canvas.height); }
function cameraReference() { return assertWorkspace().camera.reference; }
function detachLookAtReference() { state.lookAtEntityId = null; return cameraReference(); }
function freeForward() {
  const camera = assertWorkspace().camera;
  const cosine = Math.cos(camera.pitch);
  return [Math.sin(camera.yaw) * cosine, Math.sin(camera.pitch), -Math.cos(camera.yaw) * cosine];
}
function viewForward() {
  const direction = V.sub(cameraReference(), assertWorkspace().camera.position);
  if (V.length(direction) <= 1e-6) throw new Error('camera position equals reference');
  return V.norm(direction);
}
function cameraRight() {
  const value = V.cross(viewForward(), [0, 1, 0]);
  return V.length(value) <= 1e-6 ? [1, 0, 0] : V.norm(value);
}
function cameraUp() { return V.norm(V.cross(cameraRight(), viewForward())); }
function syncCameraAnglesToActive() {
  const forward = viewForward();
  assertWorkspace().camera.yaw = Math.atan2(forward[0], -forward[2]);
  assertWorkspace().camera.pitch = Math.asin(Math.max(-1, Math.min(1, forward[1])));
}
function viewProjection() {
  const camera = assertWorkspace().camera;
  const settings = cameraSettings();
  return m4(
    perspective(
      camera.fov,
      canvas.width / Math.max(1, canvas.height),
      WorkspaceRead.requiredNumber(settings, 'near_clip', 'settings.camera'),
      WorkspaceRead.requiredNumber(settings, 'far_clip', 'settings.camera'),
    ),
    lookAt(camera.position, cameraReference()),
  );
}

const directRenderer = new DirectSceneRenderer(canvas, viewProjection, cameraRight, cameraUp);
const directDrawingBackend = Object.freeze({
  clear: () => directRenderer.clear(),
  box: (...args) => directRenderer.box(...args),
  line: (...args) => directRenderer.line(...args),
  text: (...args) => directRenderer.text(...args),
  billboardText: (...args) => directRenderer.billboardText(...args),
  project: point => directRenderer.project(point),
  screenBounds: (...args) => directRenderer.screenBounds(...args),
  resize: () => directRenderer.resize(),
});
Drawing.setBackend(directDrawingBackend);

function drawLine(...args) { return Drawing.line(...args); }
function drawBox(...args) { return Drawing.box(...args); }
function drawSceneText3D(...args) { return Drawing.text(...args); }
function drawBillboardText3D(...args) { return Drawing.billboardText(...args); }
function sceneWorldBoxScreenBounds(...args) { return Drawing.screenBounds(...args); }
function resize() { return Drawing.resize(); }
function worldPixelsAt(point) {
  const vp = viewProjection();
  const density = devicePixelRatio || 1;
  const origin = project(point, vp);
  const right = project(V.add(point, cameraRight()), vp);
  return origin && right ? Math.hypot(right[0] - origin[0], right[1] - origin[1]) / density : 0;
}
function visibleEntityIds() { return new Set(); }
function selectionCentroid() {
  const positions = [...state.selectedProjectionIds]
    .map(id => state.selectedProjectionPositions.get(id))
    .filter(position => Array.isArray(position) && position.length === 3 && position.every(Number.isFinite));
  if (!positions.length) return null;
  return [0, 1, 2].map(axis => positions.reduce((sum, position) => sum + position[axis], 0) / positions.length);
}
function gizmoTips(center) {
  const length = 1.7 * Math.max(.75, nodeMasterSize());
  return {
    x: [center[0] + length, center[1], center[2]],
    y: [center[0], center[1] + length, center[2]],
    z: [center[0], center[1], center[2] + length],
  };
}
function rotationHandleTip(center) {
  const length = 1.9 * Math.max(.75, nodeMasterSize());
  const diagonal = 1 / Math.sqrt(3);
  return [center[0] - length * diagonal, center[1] - length * diagonal, center[2] - length * diagonal];
}
function drawGizmo() {
  const center = selectionCentroid();
  for (const id of ['gizmoX', 'gizmoY', 'gizmoZ']) $(`#${id}`).style.display = 'none';
  if (!center) return;
  const length = 1.45 * Math.max(.75, nodeMasterSize());
  const thickness = .055 * Math.max(.8, nodeMasterSize());
  drawBox([center[0] + length / 2, center[1], center[2]], [length / 2, thickness, thickness], [1,.15,.15]);
  drawBox([center[0], center[1] + length / 2, center[2]], [thickness, length / 2, thickness], [.15,1,.15]);
  drawBox([center[0], center[1], center[2] + length / 2], [thickness, thickness, length / 2], [.15,.4,1]);
  for (const [axis, point] of Object.entries(gizmoTips(center))) {
    const screen = project(point);
    if (!screen) continue;
    const label = $(`#gizmo${axis.toUpperCase()}`);
    label.style.display = 'block';
    label.style.left = `${screen[0] / (devicePixelRatio || 1) - 14}px`;
    label.style.top = `${screen[1] / (devicePixelRatio || 1) - 7}px`;
  }
}
function drawGrid() {
  if (!viewSettings().grid_visible) return;
  const spacing = gridSize();
  const half = 30;
  for (let index = -Math.floor(half / spacing); index <= Math.floor(half / spacing); index++) {
    const value = index * spacing;
    const color = index % 5 === 0 ? [.16,.19,.24] : [.09,.11,.14];
    drawLine([-half, 0, value], [half, 0, value], color);
    drawLine([value, 0, -half], [value, 0, half], color);
  }
}
function renderBase() {
  Drawing.clear();
  if (!state.workspace) return;
  drawGrid();
  drawGizmo();
}
function fitWorkspaceToView() { return maybeService('workspaceSources', 'fitSourcesToView'); }
function entityScreenBounds() { return null; }
function densePickEntity() { return null; }
function pickEntity() { return null; }
function segmentHit(clientX, clientY, start, end, thresholdPx = 22) {
  const density = devicePixelRatio || 1;
  const x = clientX * density;
  const y = clientY * density;
  const a = project(start);
  const b = project(end);
  if (!a || !b) return false;
  const vx = b[0] - a[0]; const vy = b[1] - a[1];
  const wx = x - a[0]; const wy = y - a[1];
  const denominator = vx * vx + vy * vy;
  if (denominator < 1e-8) return false;
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / denominator));
  return Math.hypot(x - (a[0] + vx * t), y - (a[1] + vy * t)) < thresholdPx * density;
}
function gizmoRotationHit(clientX, clientY) {
  const center = selectionCentroid();
  return center ? segmentHit(clientX, clientY, center, rotationHandleTip(center), 18) : false;
}
function gizmoAxisHit(clientX, clientY) {
  const center = selectionCentroid();
  if (!center) return null;
  const density = devicePixelRatio || 1;
  const x = clientX * density; const y = clientY * density;
  const origin = project(center); if (!origin) return null;
  let winner = null; let best = 22 * density;
  for (const [axis, point] of Object.entries(gizmoTips(center))) {
    const screen = project(point); if (!screen) continue;
    const vx = screen[0] - origin[0]; const vy = screen[1] - origin[1];
    const wx = x - origin[0]; const wy = y - origin[1];
    const denominator = vx * vx + vy * vy; if (denominator < 1e-8) continue;
    const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / denominator));
    const distance = Math.hypot(x - (origin[0] + vx * t), y - (origin[1] + vy * t));
    if (distance < best) { best = distance; winner = axis; }
  }
  return winner;
}

export {
  canvas,
  directRenderer,
  directDrawingBackend,
  m4,
  perspective,
  lookAt,
  model,
  project,
  freeForward,
  cameraReference,
  detachLookAtReference,
  viewForward,
  cameraRight,
  cameraUp,
  syncCameraAnglesToActive,
  viewProjection,
  worldPixelsAt,
  visibleEntityIds,
  selectionCentroid,
  rotationHandleTip,
  drawLine,
  drawBox,
  drawSceneText3D,
  drawBillboardText3D,
  sceneWorldBoxScreenBounds,
  resize,
  renderBase,
  fitWorkspaceToView,
  entityScreenBounds,
  densePickEntity,
  pickEntity,
  gizmoAxisHit,
  gizmoRotationHit,
};
