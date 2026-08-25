// Structure host application: workspace/camera/input orchestration only.
import {
  SDOM, Vec3 as V, Mat4, WorkspaceRead, state, $, status,
  assertWorkspace, viewSettings, cameraSettings, linkSettings, eventSettings,
  nodeMasterSize, nodeHalfSize, gridSize, rulesetMap, linkProperties,
  canonicalIndex, entityForCanonicalRef, nextId, fetchJson, maybeService,
  setSelection, clearSelection, toggleSelection as toggleSelectionState, setActiveEntity,
} from './structure_runtime.js';
import { Drawing } from './drawing.js';
import { DirectSceneRenderer } from './scene_renderer.js';
import { reportStructureError } from './ui_shell.js';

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

const directRenderer = new DirectSceneRenderer(canvas, viewProjection);
const directDrawingBackend = Object.freeze({
  clear: () => directRenderer.clear(),
  box: (...args) => directRenderer.box(...args),
  line: (...args) => directRenderer.line(...args),
  text: (...args) => directRenderer.text(...args),
  project: point => directRenderer.project(point),
  screenBounds: (...args) => directRenderer.screenBounds(...args),
  resize: () => directRenderer.resize(),
});
Drawing.setBackend(directDrawingBackend);

function drawLine(...args) { return Drawing.line(...args); }
function drawBox(...args) { return Drawing.box(...args); }
function drawSceneText3D(...args) { return Drawing.text(...args); }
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
  if (!entities.length) return null;
  return [0, 1, 2].map(axis => entities.reduce((sum, entity) => sum + entity.position[axis], 0) / entities.length);
}
function gizmoTips(center) {
  const length = 1.7 * Math.max(.75, nodeMasterSize());
  return {
    x: [center[0] + length, center[1], center[2]],
    y: [center[0], center[1] + length, center[2]],
    z: [center[0], center[1], center[2] + length],
  };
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

function inspect() {
  const root = $('#selection');
  const entities = assertWorkspace().entities.filter(entity => state.selected.has(entity.id));
  if (!entities.length) SDOM.replace(root, 'No selection');
  else {
    const nodes = [
      SDOM.h('div', { className: 'selection-count', text: `${entities.length} selected` }),
      SDOM.h('div', { className: 'selected-list' }, entities.map(entity => SDOM.h('code', { text: `${entity.id === state.activeEntityId ? '● ' : ''}${entity.id}` }))),
    ];
    if (entities.length === 1) {
      const entity = entities[0];
      for (const { property } of linkProperties().filter(({ property }) => entityForCanonicalRef(property.value.parent_ref)?.id === entity.id || entityForCanonicalRef(property.value.child_ref)?.id === entity.id)) {
        const ruleset = rulesetMap().get(property.ruleset_ref);
        if (!ruleset) throw new Error(`Ruleset unresolved: ${property.ruleset_ref}`);
        const remove = SDOM.button('×', { className: 'canonical-link-delete', title: `Delete ${property.id}`, on: { click: event => {
          event.preventDefault();
          event.stopPropagation();
          maybeService('deletion', 'deleteLink', property.id);
        } } });
        nodes.push(SDOM.h('div', { className: 'link-row canonical-delete-ready' }, [SDOM.h('span'), SDOM.h('span', {}, [`${ruleset.name}: `, SDOM.h('code', { text: `${property.value.parent_ref} → ${property.value.child_ref}` })]), remove]));
      }
    }
    SDOM.replace(root, nodes);
  }
  maybeService('entityEditor', 'render');
  maybeService('eventEditor', 'renderSection');
  maybeService('linkAuthoring', 'renderPanel');
}
function updateButtons() {
  $('#addLink').disabled = state.selected.size === 0;
  $('#addEvent').disabled = state.selected.size !== 1;
  $('#deleteEntity').disabled = state.selected.size === 0;
}
function toggleSelection(ids) {
  toggleSelectionState(ids);
  inspect();
  updateButtons();
}
function clearLink() {
  state.linkSource = null;
  state.linkTarget = null;
  maybeService('linkAuthoring', 'resetCreation');
  $('#linkTypePopup').hidden = true;
  status('ready');
}

function selectionBoxElement() { return $('#selectionBox'); }
function updateSelectionBoxOverlay(box) {
  const element = selectionBoxElement();
  const left = Math.min(box.startX, box.currentX);
  const top = Math.min(box.startY, box.currentY);
  element.hidden = false;
  element.style.display = 'block';
  element.style.left = `${left}px`;
  element.style.top = `${top}px`;
  element.style.width = `${Math.abs(box.currentX - box.startX)}px`;
  element.style.height = `${Math.abs(box.currentY - box.startY)}px`;
}
function clearSelectionBoxOverlay() {
  const element = selectionBoxElement();
  element.hidden = true;
  element.style.display = 'none';
}
function entitiesInSelectionBox(box) {
  const density = devicePixelRatio || 1;
  const left = Math.min(box.startX, box.currentX) * density;
  const right = Math.max(box.startX, box.currentX) * density;
  const top = Math.min(box.startY, box.currentY) * density;
  const bottom = Math.max(box.startY, box.currentY) * density;
  const vp = viewProjection();
  const visible = visibleEntityIds();
  return assertWorkspace().entities.filter(entity => {
    if (!visible.has(entity.id)) return false;
    const center = project(entity.position, vp);
    return center && center[0] >= left && center[0] <= right && center[1] >= top && center[1] <= bottom;
  });
}
function beginOrbit(clientX, clientY) {
  const target = cameraReference();
  const offset = V.sub(assertWorkspace().camera.position, target);
  const radius = V.length(offset);
  if (radius < .25) throw new Error('camera orbit radius is too small');
  state.orbit = { radius, azimuth: Math.atan2(offset[0], offset[2]), elevation: Math.asin(Math.max(-1, Math.min(1, offset[1] / radius))) };
  state.lastPointer = [clientX, clientY];
}
function updateOrbit(clientX, clientY) {
  const sensitivity = WorkspaceRead.requiredNumber(cameraSettings(), 'mouse_sensitivity', 'settings.camera_defaults');
  const dx = clientX - state.lastPointer[0];
  const dy = clientY - state.lastPointer[1];
  state.lastPointer = [clientX, clientY];
  const target = cameraReference();
  state.orbit.azimuth -= dx * sensitivity;
  state.orbit.elevation = Math.max(-1.52, Math.min(1.52, state.orbit.elevation + dy * sensitivity));
  const horizontal = Math.cos(state.orbit.elevation) * state.orbit.radius;
  assertWorkspace().camera.position = [target[0] + Math.sin(state.orbit.azimuth) * horizontal, target[1] + Math.sin(state.orbit.elevation) * state.orbit.radius, target[2] + Math.cos(state.orbit.azimuth) * horizontal];
  syncCameraAnglesToActive();
}
function beginAxisDrag(axis, clientX, clientY) {
  const center = selectionCentroid();
  if (!center) throw new Error('axis drag requires selection');
  const vector = axis === 'x' ? [1,0,0] : axis === 'y' ? [0,1,0] : [0,0,1];
  const origin = project(center);
  const tip = project(V.add(center, vector));
  if (!origin || !tip) throw new Error(`axis ${axis} cannot be projected`);
  const density = devicePixelRatio || 1;
  const dx = (tip[0] - origin[0]) / density;
  const dy = (tip[1] - origin[1]) / density;
  const pixels = Math.hypot(dx, dy);
  if (pixels < 2) { status(`axis ${axis.toUpperCase()} is nearly point-on; rotate camera to drag`); return; }
  state.dragAxis = {
    axisIndex: { x: 0, y: 1, z: 2 }[axis], total: 0,
    screenDirection: [dx / pixels, dy / pixels], worldPerPixel: 1 / pixels,
    startPositions: new Map(assertWorkspace().entities.filter(entity => state.selected.has(entity.id)).map(entity => [entity.id, [...entity.position]])),
  };
  state.lastPointer = [clientX, clientY];
}

canvas.addEventListener('contextmenu', event => event.preventDefault());
canvas.addEventListener('dblclick', event => {
  if (!state.workspace || event.button !== 0) return;
  const entity = pickEntity(event.clientX, event.clientY);
  if (!entity) return;
  state.lookAtEntityId = entity.id;
  assertWorkspace().camera.reference = [...entity.position];
  syncCameraAnglesToActive();
  status(`lookAt: ${entity.id}`);
});
canvas.addEventListener('wheel', event => {
  if (!state.workspace) return;
  event.preventDefault();
  const step = Math.sign(event.deltaY) * WorkspaceRead.requiredNumber(cameraSettings(), 'wheel_zoom_speed', 'settings.camera_defaults');
  const target = cameraReference();
  const offset = V.sub(assertWorkspace().camera.position, target);
  const distance = V.length(offset);
  if (distance <= 1e-6) throw new Error('camera cannot zoom from its reference point');
  assertWorkspace().camera.position = V.add(target, V.mul(V.norm(offset), Math.max(.25, distance + step)));
  syncCameraAnglesToActive();
}, { passive: false });
canvas.addEventListener('mousedown', event => {
  if (!state.workspace) return;
  if (event.button === 2) { beginOrbit(event.clientX, event.clientY); return; }
  if (event.button !== 0) return;
  const axis = gizmoAxisHit(event.clientX, event.clientY);
  if (axis && state.selected.size) {
    if (state.lookAtEntityId && state.selected.has(state.lookAtEntityId)) detachLookAtReference();
    beginAxisDrag(axis, event.clientX, event.clientY);
    return;
  }
  const entity = pickEntity(event.clientX, event.clientY);
  if (state.linkSource) {
    if (entity) { state.linkTarget = entity.id; maybeService('linkAuthoring', 'openTypePopup'); return; }
    state.pan = { x: event.clientX, y: event.clientY, moved: false };
    state.lastPointer = [event.clientX, event.clientY];
    return;
  }
  if (!entity) {
    if (event.ctrlKey) {
      event.preventDefault();
      state.boxSelection = { startX: event.clientX, startY: event.clientY, currentX: event.clientX, currentY: event.clientY };
      updateSelectionBoxOverlay(state.boxSelection);
      return;
    }
    state.pan = { x: event.clientX, y: event.clientY, moved: false };
    state.lastPointer = [event.clientX, event.clientY];
    return;
  }
  if (event.ctrlKey || event.shiftKey) toggleSelection(entity.id);
  else { setSelection([entity.id]); inspect(); updateButtons(); }
});
window.addEventListener('mouseup', event => {
  state.orbit = null;
  state.dragAxis = null;
  if (state.boxSelection) {
    const box = state.boxSelection;
    state.boxSelection = null;
    clearSelectionBoxOverlay();
    if (event.button === 0) {
      const ids = entitiesInSelectionBox(box).map(entity => entity.id);
      if (ids.length) toggleSelection(ids);
      status(`box toggled ${ids.length} nodes`);
    }
    return;
  }
  if (state.pan) {
    const click = !state.pan.moved;
    state.pan = null;
    if (click && event.button === 0 && !event.ctrlKey && !event.shiftKey && !state.linkSource) {
      clearSelection();
      inspect();
      updateButtons();
    }
  }
});
let pendingHover = null;
let hoverRaf = 0;
function flushHover() {
  hoverRaf = 0;
  const point = pendingHover;
  pendingHover = null;
  if (!point || !state.workspace) return;
  state.hovered = pickEntity(point.x, point.y)?.id ?? null;
}
window.addEventListener('mousemove', event => {
  if (!state.workspace) return;
  if (state.orbit) { updateOrbit(event.clientX, event.clientY); state.hovered = null; return; }
  if (state.boxSelection) {
    state.boxSelection.currentX = event.clientX;
    state.boxSelection.currentY = event.clientY;
    updateSelectionBoxOverlay(state.boxSelection);
    state.hovered = null;
    return;
  }
  if (state.pan) {
    const dx = event.clientX - state.lastPointer[0];
    const dy = event.clientY - state.lastPointer[1];
    const total = Math.abs(event.clientX - state.pan.x) + Math.abs(event.clientY - state.pan.y);
    if (!state.pan.moved && total > 2) { state.pan.moved = true; detachLookAtReference(); }
    if (state.pan.moved) {
      const speed = WorkspaceRead.requiredNumber(cameraSettings(), 'drag_pan_speed', 'settings.camera_defaults');
      const delta = V.add(V.mul(cameraRight(), -dx * speed), V.mul(cameraUp(), dy * speed));
      assertWorkspace().camera.reference = V.add(cameraReference(), delta);
      assertWorkspace().camera.position = V.add(assertWorkspace().camera.position, delta);
      syncCameraAnglesToActive();
    }
    state.lastPointer = [event.clientX, event.clientY];
    state.hovered = null;
    return;
  }
  if (state.dragAxis && state.selected.size) {
    const dx = event.clientX - state.lastPointer[0];
    const dy = event.clientY - state.lastPointer[1];
    const screenDelta = dx * state.dragAxis.screenDirection[0] + dy * state.dragAxis.screenDirection[1];
    state.dragAxis.total += screenDelta * state.dragAxis.worldPerPixel;
    const spacing = gridSize();
    for (const entity of assertWorkspace().entities) {
      const start = state.dragAxis.startPositions.get(entity.id);
      if (!start) continue;
      const raw = start[state.dragAxis.axisIndex] + state.dragAxis.total;
      entity.position[state.dragAxis.axisIndex] = viewSettings().snap_to_grid ? Math.round(raw / spacing) * spacing : raw;
    }
    state.lastPointer = [event.clientX, event.clientY];
    inspect();
    return;
  }
  if (event.target !== canvas) { state.hovered = null; return; }
  pendingHover = { x: event.clientX, y: event.clientY };
  if (!hoverRaf) hoverRaf = requestAnimationFrame(flushHover);
});
window.addEventListener('keydown', event => state.keys.add(event.key.toLowerCase()));
window.addEventListener('keyup', event => state.keys.delete(event.key.toLowerCase()));

let previousFrame = performance.now();
function tick(time) {
  const dt = Math.min(.05, (time - previousFrame) / 1000);
  previousFrame = time;
  if (state.workspace) {
    const speed = WorkspaceRead.requiredNumber(cameraSettings(), 'movement_speed', 'settings.camera_defaults') * dt;
    const forward = viewForward();
    const right = cameraRight();
    let moved = false;
    if (state.keys.has('w')) { assertWorkspace().camera.position = V.add(assertWorkspace().camera.position, V.mul(forward, speed)); moved = true; }
    if (state.keys.has('s')) { assertWorkspace().camera.position = V.sub(assertWorkspace().camera.position, V.mul(forward, speed)); moved = true; }
    if (state.keys.has('a')) { assertWorkspace().camera.position = V.sub(assertWorkspace().camera.position, V.mul(right, speed)); moved = true; }
    if (state.keys.has('d')) { assertWorkspace().camera.position = V.add(assertWorkspace().camera.position, V.mul(right, speed)); moved = true; }
    if (state.keys.has('q')) { assertWorkspace().camera.position[1] -= speed; moved = true; }
    if (state.keys.has('e')) { assertWorkspace().camera.position[1] += speed; moved = true; }
    if (moved) syncCameraAnglesToActive();
  }
  requestAnimationFrame(tick);
}

function openEntityCreatePopup() {
  $('#newEntityName').value = '';
  $('#newEntityType').value = '';
  $('#newEntityDescription').value = '';
  $('#entityCreatePopup').hidden = false;
  $('#newEntityName').focus();
}
function createEntityFromPopup() {
  const name = $('#newEntityName').value.trim();
  if (!name) { status('Entity name is required'); return; }
  const entityTypeRef = $('#newEntityType').value || null;
  const description = $('#newEntityDescription').value;
  let index = 1;
  let id;
  const used = new Set(assertWorkspace().entities.map(entity => entity.id));
  do id = `ENTITY_${String(index++).padStart(3, '0')}`;
  while (used.has(id));
  const position = V.add(assertWorkspace().camera.position, V.mul(viewForward(), 5));
  if (viewSettings().snap_to_grid) for (let axis = 0; axis < 3; axis++) position[axis] = Math.round(position[axis] / gridSize()) * gridSize();
  assertWorkspace().entities.push({ id, name, entity_type_ref: entityTypeRef, description, status: 'unlocked', position, properties: [] });
  $('#entityCreatePopup').hidden = true;
  setSelection([id]);
  inspect();
  updateButtons();
  status(`created ${name}`);
}
function syncCatalog() {
  const rulesets = assertWorkspace().rulesets.filter(ruleset => ruleset.property_type_ref === 'link');
  SDOM.replace($('#rulesetView'), [SDOM.option('ALL', 'All Link Rulesets'), ...rulesets.map(ruleset => SDOM.option(ruleset.id, ruleset.name))]);
  $('#rulesetView').value = viewSettings().ruleset_ref;
  const types = [SDOM.option('', 'None'), ...assertWorkspace().node_types.map(type => SDOM.option(type.id, type.name))];
  SDOM.replace($('#newEntityType'), types.map(option => option.cloneNode(true)));
  SDOM.replace($('#entityType'), types);
}
function syncSettings() {
  const camera = cameraSettings();
  const links = linkSettings();
  const events = eventSettings();
  const view = viewSettings();
  $('#fov').value = assertWorkspace().camera.fov;
  $('#fovValue').value = `${Math.round(assertWorkspace().camera.fov)}°`;
  $('#moveSpeed').value = camera.movement_speed;
  $('#mouseSensitivity').value = camera.mouse_sensitivity;
  $('#wheelZoomSpeed').value = camera.wheel_zoom_speed;
  $('#dragPanSpeed').value = camera.drag_pan_speed;
  $('#anchorSpacing').value = links.anchor_spacing;
  $('#anchorOffset').value = links.anchor_offset;
  $('#baseLinkSpeed').value = links.base_flow_speed;
  $('#activeLinkSpeed').value = events.active_link_speed;
  $('#effectTravel').value = events.effect_travel_duration;
  $('#nodeMasterSize').value = view.node_master_size;
  $('#nodeMasterSizeValue').textContent = `${Number(view.node_master_size).toFixed(2)}×`;
  $('#gridToggle').checked = view.grid_visible;
  $('#snapToggle').checked = view.snap_to_grid;
  for (const id of ['gridToggle', 'snapToggle']) $(`#${id}`).closest('.view-toggle').classList.toggle('active', $(`#${id}`).checked);
  maybeService('playback', 'syncControls');
}
function syncProjectionUi() {
  maybeService('projection', 'renderControls');
  maybeService('projection', 'syncEventRouteVisibility');
}
async function loadStartingScene() {
  state.workspace = (await fetchJson('/api/starting-scene')).workspace;
  assertWorkspace();
  clearSelection();
  state.lookAtEntityId = null;
  clearLink();
  fitWorkspaceToView();
  syncCatalog();
  syncSettings();
  syncProjectionUi();
  inspect();
  updateButtons();
  status('starter scene loaded · fit to view');
}
async function saveWorkspace() {
  state.workspace = (await fetchJson('/api/workspace', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(assertWorkspace()) })).workspace;
  assertWorkspace();
  syncCatalog();
  syncSettings();
  inspect();
  status('saved');
}
async function loadWorkspace() {
  state.workspace = (await fetchJson('/api/workspace')).workspace;
  assertWorkspace();
  state.lookAtEntityId = null;
  clearSelection();
  clearLink();
  syncCatalog();
  syncSettings();
  syncProjectionUi();
  inspect();
  updateButtons();
  status('loaded');
}
function reportUiError(error) {
  reportStructureError(error, { type: 'ui_action_error' });
  status(`error: ${error.message}`);
}
function bindUi() {
  $('#addEntity').onclick = openEntityCreatePopup;
  $('#createEntity').onclick = createEntityFromPopup;
  $('#cancelEntityCreate').onclick = () => { $('#entityCreatePopup').hidden = true; };
  $('#deleteEntity').onclick = () => maybeService('deletion', 'deleteSelectedEntities');
  $('#entityCreatePopup').addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target !== $('#newEntityDescription')) { event.preventDefault(); createEntityFromPopup(); }
  });
  $('#addEvent').onclick = () => { if (state.selected.size === 1) { $('#eventType').value = 'event'; $('#eventPopup').hidden = false; } };
  $('#cancelEvent').onclick = () => { $('#eventPopup').hidden = true; };
  $('#createEvent').onclick = () => {
    if (state.selected.size !== 1) return;
    const entity = assertWorkspace().entities.find(item => state.selected.has(item.id));
    const type = $('#eventType').value.trim();
    if (!entity || !type) { status('Event type is required'); return; }
    entity.properties.push({ id: nextId('EVENT'), property_type_ref: 'event', ruleset_ref: 'RULESET_EVENT', status: 'unlocked', value: { event_type_ref: type, properties: {} } });
    $('#eventPopup').hidden = true;
    status(`created Event on ${entity.id}`);
    inspect();
  };
  $('#rulesetView').onchange = event => {
    viewSettings().ruleset_ref = event.target.value;
    clearSelection();
    clearLink();
    inspect();
    updateButtons();
    maybeService('projection', 'renderControls');
  };
  $('#save').onclick = () => saveWorkspace().catch(reportUiError);
  $('#load').onclick = () => loadWorkspace().catch(reportUiError);
  $('#settingsButton').onclick = () => { $('#settings').hidden = !$('#settings').hidden; };
  $('#publishAbstraction').onclick = () => maybeService('abstraction', 'openPublish');
  $('#mountAbstraction').onclick = () => Promise.resolve(maybeService('abstraction', 'openMount')).catch(reportUiError);
  $('#fov').oninput = event => { assertWorkspace().camera.fov = Number(event.target.value); $('#fovValue').value = `${event.target.value}°`; };
  $('#moveSpeed').onchange = event => { cameraSettings().movement_speed = Number(event.target.value); };
  $('#mouseSensitivity').onchange = event => { cameraSettings().mouse_sensitivity = Number(event.target.value); };
  $('#wheelZoomSpeed').onchange = event => { cameraSettings().wheel_zoom_speed = Number(event.target.value); };
  $('#dragPanSpeed').onchange = event => { cameraSettings().drag_pan_speed = Number(event.target.value); };
  $('#anchorSpacing').onchange = event => { linkSettings().anchor_spacing = Number(event.target.value); };
  $('#anchorOffset').onchange = event => { linkSettings().anchor_offset = Number(event.target.value); };
  $('#baseLinkSpeed').onchange = event => { linkSettings().base_flow_speed = Number(event.target.value); };
  $('#activeLinkSpeed').onchange = event => { eventSettings().active_link_speed = Number(event.target.value); };
  $('#effectTravel').onchange = event => { eventSettings().effect_travel_duration = Number(event.target.value); };
  $('#nodeMasterSize').oninput = event => { viewSettings().node_master_size = Number(event.target.value); $('#nodeMasterSizeValue').textContent = `${Number(event.target.value).toFixed(2)}×`; };
  $('#gridToggle').onchange = event => { viewSettings().grid_visible = event.target.checked; syncSettings(); };
  $('#snapToggle').onchange = event => { viewSettings().snap_to_grid = event.target.checked; syncSettings(); };
  $('#setCameraDefault').onclick = () => {
    const camera = cameraSettings();
    camera.position = [...assertWorkspace().camera.position];
    camera.reference = [...cameraReference()];
    camera.yaw = assertWorkspace().camera.yaw;
    camera.pitch = assertWorkspace().camera.pitch;
    camera.fov = assertWorkspace().camera.fov;
    status('camera default set');
  };
  $('#resetCamera').onclick = () => {
    const camera = cameraSettings();
    state.lookAtEntityId = null;
    assertWorkspace().camera = { position: [...camera.position], reference: [...camera.reference], yaw: camera.yaw, pitch: camera.pitch, fov: camera.fov };
    syncCameraAnglesToActive();
    syncSettings();
    status('camera reset');
  };
}

window.addEventListener('load', async () => {
  try {
    bindUi();
    await loadStartingScene();
    requestAnimationFrame(tick);
  } catch (error) {
    reportUiError(error);
  }
}, { once: true });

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
  drawLine,
  drawBox,
  drawSceneText3D,
  sceneWorldBoxScreenBounds,
  resize,
  renderBase,
  fitWorkspaceToView,
  entityScreenBounds,
  densePickEntity,
  pickEntity,
  inspect,
  updateButtons,
  toggleSelection,
  clearLink,
  syncCatalog,
  syncSettings,
  syncProjectionUi,
  loadStartingScene,
  saveWorkspace,
  loadWorkspace,
  reportUiError,
};
