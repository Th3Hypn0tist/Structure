// Canvas and keyboard interaction for the Structure scene.
import {
  Vec3 as V, WorkspaceRead, state, $, status, assertWorkspace,
  viewSettings, cameraSettings, gridSize, maybeService,
  setSelection, clearSelection,
} from './structure_runtime.js';
import {
  canvas, project, visibleEntityIds, viewProjection, cameraReference,
  detachLookAtReference, syncCameraAnglesToActive, cameraRight, cameraUp,
  viewForward, selectionCentroid, gizmoAxisHit, pickEntity,
} from './scene_view.js';
import { inspect, updateButtons, toggleSelection } from './ui_controller.js';
import { StructureRenderBatch } from './structure_render_batch.js';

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
function projectionNodesInSelectionBox(box) {
  return maybeService('workspaceSources', 'nodesInScreenBox', box) || [];
}
function clearProjectionSelection() {
  if (!state.selectedProjectionIds?.size && !state.activeProjectionId) return;
  state.selectedProjectionIds.clear();
  state.activeProjectionId = null;
  StructureRenderBatch.invalidate('projection_selection_cleared');
}
function selectProjectionNode(node, toggle = false) {
  if (!node?.projection_id) throw new Error('projection selection requires projection_id');
  clearSelection();
  inspect();
  updateButtons();
  if (toggle) {
    if (state.selectedProjectionIds.has(node.projection_id)) state.selectedProjectionIds.delete(node.projection_id);
    else state.selectedProjectionIds.add(node.projection_id);
  } else {
    state.selectedProjectionIds.clear();
    state.selectedProjectionIds.add(node.projection_id);
  }
  state.activeProjectionId = state.selectedProjectionIds.has(node.projection_id) ? node.projection_id : (state.selectedProjectionIds.values().next().value ?? null);
  if (node.projection_instance_id) state.activeProjectionInstanceId = node.projection_instance_id;
  StructureRenderBatch.invalidate('projection_selection_changed');
  status(`${state.selectedProjectionIds.size} projection node${state.selectedProjectionIds.size === 1 ? '' : 's'} selected · ${node.canonical_ref || node.label || node.source_projection_id || node.projection_id}`);
}
function toggleProjectionBox(nodes) {
  if (!nodes.length) return 0;
  clearSelection();
  for (const node of nodes) {
    if (state.selectedProjectionIds.has(node.projection_id)) state.selectedProjectionIds.delete(node.projection_id);
    else state.selectedProjectionIds.add(node.projection_id);
  }
  const last = nodes[nodes.length - 1];
  state.activeProjectionId = state.selectedProjectionIds.has(last.projection_id) ? last.projection_id : (state.selectedProjectionIds.values().next().value ?? null);
  if (last.projection_instance_id) state.activeProjectionInstanceId = last.projection_instance_id;
  StructureRenderBatch.invalidate('projection_box_selection_changed');
  return nodes.length;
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

  // Projection node drag is hierarchy-local. Each selected Node contributes its
  // active-hierarchy subtree (the Node plus every child/deeper Node reachable
  // through that topology). Parents, siblings and unrelated branches do not move.
  const projectionSubtreeStarts = new Map();
  for (const renderId of state.selectedProjectionIds || []) {
    const context = maybeService('workspaceSources', 'projectionContextForRenderId', renderId);
    if (!context?.instance || !context?.node?.source_projection_id) continue;
    if (!projectionSubtreeStarts.has(context.instance.id)) projectionSubtreeStarts.set(context.instance.id, new Map());
    const starts = projectionSubtreeStarts.get(context.instance.id);
    const subtree = maybeService('workspaceSources', 'hierarchySubtreeDragState', context.instance.id, context.node.source_projection_id) || [];
    for (const item of subtree) {
      if (!item?.source_projection_id || starts.has(item.source_projection_id)) continue;
      if (!Array.isArray(item.offset) || item.offset.length !== 3 || !item.offset.every(Number.isFinite)) continue;
      starts.set(item.source_projection_id, [...item.offset]);
    }
  }

  state.dragAxis = {
    axisIndex: { x: 0, y: 1, z: 2 }[axis], total: 0,
    screenDirection: [dx / pixels, dy / pixels], worldPerPixel: 1 / pixels,
    startPositions: new Map(assertWorkspace().entities.filter(entity => state.selected.has(entity.id)).map(entity => [entity.id, [...entity.position]])),
    projectionAnchor: [...center],
    projectionSubtreeStarts,
  };
  state.lastPointer = [clientX, clientY];
}

canvas.addEventListener('contextmenu', event => event.preventDefault());
canvas.addEventListener('dblclick', event => {
  if (!state.workspace || event.button !== 0) return;
  const entity = pickEntity(event.clientX, event.clientY);
  if (entity) {
    state.lookAtEntityId = entity.id;
    assertWorkspace().camera.reference = [...entity.position];
    syncCameraAnglesToActive();
    status(`lookAt: ${entity.id}`);
    return;
  }
  const sourceNode = maybeService('workspaceSources', 'pickNodeAt', event.clientX, event.clientY);
  if (!sourceNode) return;
  state.lookAtEntityId = null;
  assertWorkspace().camera.reference = [...sourceNode.position];
  syncCameraAnglesToActive();
  status(`lookAt: ${sourceNode.canonical_ref || sourceNode.label || sourceNode.projection_id}`);
});
canvas.addEventListener('wheel', event => {
  if (!state.workspace) return;
  event.preventDefault();
  const zoomSpeed = WorkspaceRead.requiredNumber(cameraSettings(), 'wheel_zoom_speed', 'settings.camera_defaults');
  const target = cameraReference();
  const offset = V.sub(assertWorkspace().camera.position, target);
  const distance = V.length(offset);
  if (distance <= 1e-6) throw new Error('camera cannot zoom from its reference point');
  const direction = Math.sign(event.deltaY);
  const nextDistance = Math.max(.25, distance * Math.exp(direction * zoomSpeed));
  assertWorkspace().camera.position = V.add(target, V.mul(V.norm(offset), nextDistance));
  syncCameraAnglesToActive();
}, { passive: false });
canvas.addEventListener('mousedown', event => {
  if (!state.workspace) return;
  if (event.button === 2) { beginOrbit(event.clientX, event.clientY); return; }
  if (event.button !== 0) return;
  const entity = pickEntity(event.clientX, event.clientY);
  const sourceNode = entity ? null : maybeService('workspaceSources', 'pickNodeAt', event.clientX, event.clientY);
  // Modifier clicks are selection gestures and must win over a gizmo hit.
  if (!state.linkSource && entity && (event.ctrlKey || event.shiftKey)) {
    clearProjectionSelection();
    toggleSelection(entity.id);
    return;
  }
  if (!state.linkSource && sourceNode && (event.ctrlKey || event.shiftKey)) {
    selectProjectionNode(sourceNode, true);
    return;
  }
  const axis = gizmoAxisHit(event.clientX, event.clientY);
  if (axis && (state.selected.size || state.selectedProjectionIds?.size)) {
    if (state.lookAtEntityId && state.selected.has(state.lookAtEntityId)) detachLookAtReference();
    beginAxisDrag(axis, event.clientX, event.clientY);
    return;
  }
  if (!state.linkSource && sourceNode) {
    selectProjectionNode(sourceNode, false);
    return;
  }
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
  clearProjectionSelection();
  setSelection([entity.id]);
  inspect();
  updateButtons();
});
window.addEventListener('mouseup', event => {
  state.orbit = null;
  state.dragAxis = null;
  if (state.boxSelection) {
    const box = state.boxSelection;
    state.boxSelection = null;
    clearSelectionBoxOverlay();
    if (event.button === 0) {
      const projectionNodes = projectionNodesInSelectionBox(box);
      if (projectionNodes.length) {
        const count = toggleProjectionBox(projectionNodes);
        status(`box toggled ${count} projection nodes`);
      } else {
        const ids = entitiesInSelectionBox(box).map(entity => entity.id);
        if (ids.length) {
          clearProjectionSelection();
          toggleSelection(ids);
        }
        status(`box toggled ${ids.length} nodes`);
      }
    }
    return;
  }
  if (state.pan) {
    const click = !state.pan.moved;
    state.pan = null;
    if (click && event.button === 0 && !event.ctrlKey && !event.shiftKey && !state.linkSource) {
      clearSelection();
      clearProjectionSelection();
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
  if (state.dragAxis && (state.selected.size || state.selectedProjectionIds?.size)) {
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
    const anchor = state.dragAxis.projectionAnchor;
    if (anchor && state.dragAxis.projectionSubtreeStarts?.size) {
      const raw = anchor[state.dragAxis.axisIndex] + state.dragAxis.total;
      const desired = viewSettings().snap_to_grid ? Math.round(raw / spacing) * spacing : raw;
      const delta = desired - anchor[state.dragAxis.axisIndex];
      for (const [instanceId, starts] of state.dragAxis.projectionSubtreeStarts) {
        const updates = [];
        for (const [sourceProjectionId, startOffset] of starts) {
          const nextOffset = [...startOffset];
          nextOffset[state.dragAxis.axisIndex] = startOffset[state.dragAxis.axisIndex] + delta;
          updates.push({ source_projection_id: sourceProjectionId, offset: nextOffset });
        }
        if (updates.length) maybeService('workspaceSources', 'setHierarchyNodeOffsets', instanceId, updates);
      }
    }
    state.lastPointer = [event.clientX, event.clientY];
    StructureRenderBatch.invalidate('selection_axis_drag');
    if (state.selected.size) inspect();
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

export { entitiesInSelectionBox, projectionNodesInSelectionBox, beginOrbit, updateOrbit, beginAxisDrag, clearProjectionSelection, selectProjectionNode, tick };
