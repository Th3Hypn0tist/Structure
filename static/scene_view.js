// Camera, projection, drawing, picking, and base scene rendering.
import {
  Vec3 as V, Mat4, WorkspaceRead, state, $, assertWorkspace,
  viewSettings, cameraSettings, nodeMasterSize, nodeHalfSize, gridSize, maybeService,
} from './structure_runtime.js';
import { Drawing } from './drawing.js';
import { DirectSceneRenderer } from './scene_renderer.js';

const canvas = $('#scene');

function m4(a, b) { return Mat4.multiply(a, b); }
function perspective(fov, aspect, near, far) { return Mat4.perspective(fov, aspect, near, far); }
function lookAt(position, target) { return Mat4.lookAt(position, target); }
function model(position, scale) { return Mat4.model(position, scale); }
function project(point, matrix = viewProjection()) { return Mat4.project(point, matrix, canvas.width, canvas.height); }

function lookAtEntity() {
  return state.lookAtEntityId ? assertWorkspace().entities.find(entity => entity.id === state.lookAtEntityId) ?? null : null;
}
function cameraReference() {
  const entity = lookAtEntity();
  if (entity) {
    assertWorkspace().camera.reference = [...entity.position];
    return entity.position;
  }
  return assertWorkspace().camera.reference;
}
function detachLookAtReference() {
  assertWorkspace().camera.reference = [...cameraReference()];
  state.lookAtEntityId = null;
  return assertWorkspace().camera.reference;
}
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
      WorkspaceRead.requiredNumber(settings, 'near_clip', 'settings.camera_defaults'),
      WorkspaceRead.requiredNumber(settings, 'far_clip', 'settings.camera_defaults'),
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

function visibleEntityIds() {
  return maybeService('projection', 'visibleEntityIds') ?? new Set(assertWorkspace().entities.map(entity => entity.id));
}
function selectionCentroid() {
  const entities = assertWorkspace().entities.filter(entity => state.selected.has(entity.id));
  if (entities.length) {
    return [0, 1, 2].map(axis => entities.reduce((sum, entity) => sum + entity.position[axis], 0) / entities.length);
  }
  const positions = [...(state.selectedProjectionIds || [])]
    .map(id => state.selectedProjectionPositions?.get(id))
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
  return [
    center[0] - length * diagonal,
    center[1] - length * diagonal,
    center[2] - length * diagonal,
  ];
}
function drawRotationHandle(center) {
  if (!state.selectedProjectionIds?.size || state.selected?.size) return;
  const tip = rotationHandleTip(center);
  const color = [.95, .68, .18];
  drawLine(center, tip, color);
  const head = .11 * Math.max(.8, nodeMasterSize());
  drawBox(tip, [head, head, head], color);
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
  drawRotationHandle(center);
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
  const visible = visibleEntityIds();
  const half = nodeHalfSize();
  for (const entity of assertWorkspace().entities) {
    if (!visible.has(entity.id)) continue;
    let color = [.22,.27,.35];
    if (entity.id === state.hovered) color = [.31,.39,.5];
    if (state.selected.has(entity.id)) color = [.12,.46,.78];
    if (entity.id === state.linkSource) color = [.78,.42,.08];
    if (entity.id === state.linkTarget) color = [.58,.25,.78];
    drawBox(entity.position, [half, half, half], color);
    if (state.selected.has(entity.id) || entity.id === state.linkSource || entity.id === state.linkTarget) {
      const edge = half + .01 * nodeMasterSize();
      drawBox(entity.position, [edge, edge, edge], entity.id === state.activeEntityId ? [.95,.98,1] : [.7,.9,1], true);
    }
  }
  drawGizmo();
}

function fitWorkspaceToView() {
  const entities = assertWorkspace().entities;
  if (!entities.length) return;
  resize();
  if (canvas.width <= 0 || canvas.height <= 0) throw new Error('fit to view requires a non-zero viewport');
  const half = nodeHalfSize();
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const entity of entities) for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], entity.position[axis] - half);
    max[axis] = Math.max(max[axis], entity.position[axis] + half);
  }
  const center = [0, 1, 2].map(axis => (min[axis] + max[axis]) / 2);
  const camera = assertWorkspace().camera;
  const backward = V.norm(V.sub(camera.position, camera.reference));
  const forward = V.mul(backward, -1);
  let right = V.cross(forward, [0, 1, 0]);
  right = V.length(right) <= 1e-6 ? [1, 0, 0] : V.norm(right);
  const up = V.norm(V.cross(right, forward));
  const verticalHalfFov = camera.fov * Math.PI / 360;
  const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * (canvas.width / canvas.height));
  const tanVertical = Math.tan(verticalHalfFov);
  const tanHorizontal = Math.tan(horizontalHalfFov);
  if (tanVertical <= 0 || tanHorizontal <= 0) throw new Error('fit to view requires a valid camera FOV');
  let distance = 0;
  let nearestOffset = -Infinity;
  let farthestOffset = Infinity;
  for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) {
    const offset = V.sub([x, y, z], center);
    const lateral = Math.abs(V.dot(offset, right));
    const vertical = Math.abs(V.dot(offset, up));
    const towardCamera = V.dot(offset, backward);
    distance = Math.max(distance, towardCamera + lateral / tanHorizontal, towardCamera + vertical / tanVertical);
    nearestOffset = Math.max(nearestOffset, towardCamera);
    farthestOffset = Math.min(farthestOffset, towardCamera);
  }
  const nearClip = WorkspaceRead.requiredNumber(cameraSettings(), 'near_clip', 'settings.camera_defaults');
  const farClip = WorkspaceRead.requiredNumber(cameraSettings(), 'far_clip', 'settings.camera_defaults');
  distance = Math.max(distance * 1.18, nearestOffset + nearClip * 2);
  if (distance - farthestOffset >= farClip) throw new Error('fit to view exceeds camera far_clip');
  state.lookAtEntityId = null;
  camera.reference = center;
  camera.position = V.add(center, V.mul(backward, distance));
  syncCameraAnglesToActive();
}
function entityScreenBounds(entity, vp = viewProjection()) {
  const scale = nodeHalfSize();
  const points = [];
  for (const x of [-scale, scale]) for (const y of [-scale, scale]) for (const z of [-scale, scale]) {
    const point = project([entity.position[0] + x, entity.position[1] + y, entity.position[2] + z], vp);
    if (point) points.push(point);
  }
  if (!points.length) return null;
  return {
    minX: Math.min(...points.map(point => point[0])), maxX: Math.max(...points.map(point => point[0])),
    minY: Math.min(...points.map(point => point[1])), maxY: Math.max(...points.map(point => point[1])),
    depth: Math.min(...points.map(point => point[2])),
  };
}
function densePickEntity(clientX, clientY) {
  const density = devicePixelRatio || 1;
  const x = clientX * density;
  const y = clientY * density;
  const vp = viewProjection();
  const visible = visibleEntityIds();
  const workspace = assertWorkspace();
  const camera = workspace.camera;
  const forward = viewForward();
  const half = nodeHalfSize();
  const broadRadius = Math.sqrt(3) * half;
  const projectionScale = canvas.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  const candidates = [];
  for (const entity of workspace.entities) {
    if (!visible.has(entity.id)) continue;
    const offset = V.sub(entity.position, camera.position);
    const depth = V.dot(offset, forward);
    if (depth <= 1e-6) continue;
    const projected = project(entity.position, vp);
    if (!projected) continue;
    const radius = broadRadius * projectionScale / depth + 5 * density;
    if (Math.abs(projected[0] - x) <= radius && Math.abs(projected[1] - y) <= radius) candidates.push(entity);
  }
  let winner = null;
  let best = Infinity;
  for (const entity of candidates) {
    const bounds = entityScreenBounds(entity, vp);
    if (bounds && x >= bounds.minX - 4 * density && x <= bounds.maxX + 4 * density && y >= bounds.minY - 4 * density && y <= bounds.maxY + 4 * density && bounds.depth < best) {
      winner = entity;
      best = bounds.depth;
    }
  }
  return winner;
}
function pickEntity(clientX, clientY) {
  if (assertWorkspace().entities.length >= 500) return densePickEntity(clientX, clientY);
  const density = devicePixelRatio || 1;
  const x = clientX * density;
  const y = clientY * density;
  const vp = viewProjection();
  const visible = visibleEntityIds();
  let winner = null;
  let best = Infinity;
  for (const entity of assertWorkspace().entities) {
    if (!visible.has(entity.id)) continue;
    const bounds = entityScreenBounds(entity, vp);
    if (bounds && x >= bounds.minX - 4 * density && x <= bounds.maxX + 4 * density && y >= bounds.minY - 4 * density && y <= bounds.maxY + 4 * density && bounds.depth < best) {
      winner = entity;
      best = bounds.depth;
    }
  }
  return winner;
}
function segmentHit(clientX, clientY, start, end, thresholdPx = 22) {
  const density = devicePixelRatio || 1;
  const x = clientX * density;
  const y = clientY * density;
  const a = project(start);
  const b = project(end);
  if (!a || !b) return false;
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const wx = x - a[0];
  const wy = y - a[1];
  const denominator = vx * vx + vy * vy;
  if (denominator < 1e-8) return false;
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / denominator));
  return Math.hypot(x - (a[0] + vx * t), y - (a[1] + vy * t)) < thresholdPx * density;
}
function gizmoRotationHit(clientX, clientY) {
  if (!state.selectedProjectionIds?.size || state.selected?.size) return false;
  const center = selectionCentroid();
  return center ? segmentHit(clientX, clientY, center, rotationHandleTip(center), 18) : false;
}
function gizmoAxisHit(clientX, clientY) {
  const center = selectionCentroid();
  if (!center) return null;
  const density = devicePixelRatio || 1;
  const x = clientX * density;
  const y = clientY * density;
  const origin = project(center);
  if (!origin) return null;
  let winner = null;
  let best = 22 * density;
  for (const [axis, point] of Object.entries(gizmoTips(center))) {
    const screen = project(point);
    if (!screen) continue;
    const vx = screen[0] - origin[0];
    const vy = screen[1] - origin[1];
    const wx = x - origin[0];
    const wy = y - origin[1];
    const denominator = vx * vx + vy * vy;
    if (denominator < 1e-8) continue;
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
