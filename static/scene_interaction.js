// Canvas interaction for Workspace 1.0 projections.
import {
  Vec3 as V, WorkspaceRead, state, $, status, assertWorkspace,
  viewSettings, cameraSettings, gridSize, maybeService,
  clearSelection,
} from './structure_runtime.js';
import {
  canvas, project, viewProjection, cameraReference,
  detachLookAtReference, syncCameraAnglesToActive, cameraRight, cameraUp,
  viewForward, selectionCentroid, gizmoAxisHit,
} from './scene_view.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { wheelZoomDistance } from './scene_camera_navigation.js';

// Renderer gestures communicate exact source/entity identities; the parent CW
// authoring surface decides whether an intent may create canonical data.
const SPATIAL_INTENT='structure:cw3d:entity-intent';
function spatialIntent(kind,node,event){
  window.dispatchEvent(new CustomEvent(SPATIAL_INTENT,{detail:{
    kind,source_id:node?.source_id??null,
    target_kind:node?.kind??'entity',
    entity_ref:node?.entity_ref??node?.canonical_ref??null,
    property_ref:node?.property_ref??null,
    link_candidates:node?.kind==='link'&&Array.isArray(node.link_candidates)
      ?node.link_candidates:null,
    projection_instance_id:node?.projection_instance_id??null,
    x:event.clientX,y:event.clientY,
  }}));
}
let rightPointer=null;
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
function entitiesInSelectionBox() { return []; }
function projectionNodesInSelectionBox(box) { return maybeService('workspaceSources', 'nodesInScreenBox', box) || []; }
function clearProjectionSelection() {
  if (!state.selectedProjectionIds.size && !state.activeProjectionId) return;
  state.selectedProjectionIds.clear();
  state.activeProjectionId = null;
  state.activeProjectionInstanceId = null;
  StructureRenderBatch.invalidate('projection_selection_cleared');
  maybeService('projection', 'renderControls');
}
function selectProjectionNode(node, toggle = false) {
  if (!node?.projection_id) throw new Error('projection selection requires projection_id');
  clearSelection();
  if (toggle) {
    if (state.selectedProjectionIds.has(node.projection_id)) state.selectedProjectionIds.delete(node.projection_id);
    else state.selectedProjectionIds.add(node.projection_id);
  } else {
    state.selectedProjectionIds.clear();
    state.selectedProjectionIds.add(node.projection_id);
  }
  state.activeProjectionId = state.selectedProjectionIds.has(node.projection_id)
    ? node.projection_id
    : (state.selectedProjectionIds.values().next().value ?? null);
  state.activeProjectionInstanceId = node.projection_instance_id || null;
  StructureRenderBatch.invalidate('projection_selection_changed');
  maybeService('projection', 'renderControls');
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
  state.activeProjectionId = state.selectedProjectionIds.has(last.projection_id)
    ? last.projection_id
    : (state.selectedProjectionIds.values().next().value ?? null);
  state.activeProjectionInstanceId = last.projection_instance_id || null;
  StructureRenderBatch.invalidate('projection_box_selection_changed');
  maybeService('projection', 'renderControls');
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
  const sensitivity = WorkspaceRead.requiredNumber(cameraSettings(), 'mouse_sensitivity', 'settings.camera');
  const dx = clientX - state.lastPointer[0]; const dy = clientY - state.lastPointer[1];
  state.lastPointer = [clientX, clientY];
  const target = cameraReference();
  state.orbit.azimuth -= dx * sensitivity;
  state.orbit.elevation = Math.max(-1.52, Math.min(1.52, state.orbit.elevation + dy * sensitivity));
  const horizontal = Math.cos(state.orbit.elevation) * state.orbit.radius;
  assertWorkspace().camera.position = [
    target[0] + Math.sin(state.orbit.azimuth) * horizontal,
    target[1] + Math.sin(state.orbit.elevation) * state.orbit.radius,
    target[2] + Math.cos(state.orbit.azimuth) * horizontal,
  ];
  syncCameraAnglesToActive();
}
function inverseRotateVector(point, rotationDeg) {
  const r = rotationDeg.map(value => -Number(value || 0) * Math.PI / 180);
  let [x, y, z] = point;
  let c = Math.cos(r[2]); let s = Math.sin(r[2]);
  [x, y] = [x * c - y * s, x * s + y * c];
  c = Math.cos(r[1]); s = Math.sin(r[1]);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(r[0]); s = Math.sin(r[0]);
  [y, z] = [y * c - z * s, y * s + z * c];
  return [x, y, z];
}
function worldDeltaToLocal(instance, worldDelta) {
  const rotation = instance?.transform?.rotation_deg || [0, 0, 0];
  const scale = instance?.transform?.scale || [1, 1, 1];
  const unrotated = inverseRotateVector(worldDelta, rotation);
  return unrotated.map((value, axis) => value / Number(scale[axis] || 1));
}
function beginAxisDrag(axis, clientX, clientY) {
  const center = selectionCentroid();
  if (!center || !state.selectedProjectionIds.size) throw new Error('axis drag requires projection selection');
  const vector = axis === 'x' ? [1,0,0] : axis === 'y' ? [0,1,0] : [0,0,1];
  const origin = project(center); const tip = project(V.add(center, vector));
  if (!origin || !tip) throw new Error(`axis ${axis} cannot be projected`);
  const density = devicePixelRatio || 1;
  const dx = (tip[0] - origin[0]) / density; const dy = (tip[1] - origin[1]) / density;
  const pixels = Math.hypot(dx, dy);
  if (pixels < 2) { status(`axis ${axis.toUpperCase()} is nearly point-on; rotate camera to drag`); return; }

  const projectionSubtreeStarts = new Map();
  for (const renderId of state.selectedProjectionIds) {
    const context = maybeService('workspaceSources', 'projectionContextForRenderId', renderId);
    if (!context?.instance || !context?.node?.source_projection_id) continue;
    if (!projectionSubtreeStarts.has(context.instance.id)) projectionSubtreeStarts.set(context.instance.id, { instance: context.instance, starts: new Map() });
    const group = projectionSubtreeStarts.get(context.instance.id);
    const subtree = maybeService('workspaceSources', 'hierarchySubtreeDragState', context.instance.id, context.node.source_projection_id) || [];
    for (const item of subtree) {
      if (!item?.source_projection_id || group.starts.has(item.source_projection_id)) continue;
      if (!Array.isArray(item.position) || item.position.length !== 3 || !item.position.every(Number.isFinite)) continue;
      group.starts.set(item.source_projection_id, [...item.position]);
    }
  }

  state.dragAxis = {
    axisIndex: { x: 0, y: 1, z: 2 }[axis],
    total: 0,
    screenDirection: [dx / pixels, dy / pixels],
    worldPerPixel: 1 / pixels,
    projectionSubtreeStarts,
  };
  state.lastPointer = [clientX, clientY];
}

canvas.addEventListener('contextmenu', event => event.preventDefault());
canvas.addEventListener('dblclick', event => {
  if (!state.workspace || event.button !== 0) return;
  const node = maybeService('workspaceSources', 'pickNodeAt', event.clientX, event.clientY);
  if (!node) return;
  assertWorkspace().camera.reference = [...node.position];
  syncCameraAnglesToActive();
  status(`lookAt: ${node.canonical_ref || node.label || node.projection_id}`);
});
canvas.addEventListener('wheel', event => {
  if (!state.workspace) return;
  event.preventDefault();
  const zoomSpeed = WorkspaceRead.requiredNumber(cameraSettings(), 'wheel_zoom_speed', 'settings.camera');
  const target = cameraReference(); const offset = V.sub(assertWorkspace().camera.position, target); const distance = V.length(offset);
  if (distance <= 1e-6) throw new Error('camera cannot zoom from its reference point');
  const nextDistance=wheelZoomDistance(distance,event.deltaY,event.deltaMode,
    zoomSpeed,canvas.clientHeight);
  assertWorkspace().camera.position = V.add(target, V.mul(V.norm(offset), nextDistance));
  syncCameraAnglesToActive();
}, { passive: false });
canvas.addEventListener('mousedown', event => {
  if (!state.workspace) return;
  if (event.button === 2) {
    rightPointer={x:event.clientX,y:event.clientY,moved:false};
    beginOrbit(event.clientX,event.clientY);return;
  }
  if (event.button !== 0) return;
  const embedded=window.parent!==window;
  // In the embedded authoring workspace an Event is an inspectable Property,
  // not an implicit request to activate a runtime playback side effect.
  if (!embedded&&!event.ctrlKey && !event.shiftKey) {
    const eventTarget = maybeService('causal', 'pickEventAt', event.clientX, event.clientY);
    if (eventTarget) {
      maybeService('causal', 'activateEvent', eventTarget);
      StructureRenderBatch.invalidate(`event_playback:${eventTarget.source_id}:${eventTarget.owner_entity_ref}:${eventTarget.property_id}`);
      return;
    }
  }
  const exact=embedded?maybeService('workspaceSources','pickCanonicalTargetAt',
    event.clientX,event.clientY):null;
  const sourceNode=exact?.kind==='entity'?{
    projection_id:exact.projection_id,
    projection_instance_id:exact.projection_instance_id,
    canonical_ref:exact.entity_ref,source_id:exact.source_id,
  }:(embedded?null:maybeService('workspaceSources','pickNodeAt',
    event.clientX,event.clientY));
  if (sourceNode && (event.ctrlKey || event.shiftKey)) {
    selectProjectionNode(sourceNode,true);return;
  }
  const axis = gizmoAxisHit(event.clientX, event.clientY);
  if (axis && state.selectedProjectionIds.size) { beginAxisDrag(axis, event.clientX, event.clientY); return; }
  if(embedded&&exact&&['property','link','state_value'].includes(exact.kind)){
    clearProjectionSelection();
    state.activeProjectionInstanceId=exact.projection_instance_id??null;
    spatialIntent('primary',exact,event);
    return;
  }
  if (sourceNode) {
    selectProjectionNode(sourceNode,false);
    if(sourceNode.canonical_ref)spatialIntent('primary',sourceNode,event);
    return;
  }
  if (event.ctrlKey) {
    event.preventDefault();
    state.boxSelection = { startX: event.clientX, startY: event.clientY, currentX: event.clientX, currentY: event.clientY };
    updateSelectionBoxOverlay(state.boxSelection);
    return;
  }
  state.pan = { x: event.clientX, y: event.clientY, moved: false };
  state.lastPointer = [event.clientX, event.clientY];
});
window.addEventListener('mouseup', event => {
  if(event.button===2&&rightPointer){
    const pointer=rightPointer;rightPointer=null;
    const distance=Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y);
    if(!pointer.moved&&distance<=5&&state.workspace){
      const exact=window.parent!==window
        ?maybeService('workspaceSources','pickCanonicalTargetAt',
          event.clientX,event.clientY):null;
      if(exact){
        if(exact.kind==='entity'&&exact.projection_id)
          selectProjectionNode({...exact,canonical_ref:exact.entity_ref},false);
        else{
          clearProjectionSelection();
          state.activeProjectionInstanceId=exact.projection_instance_id??null;
        }
        spatialIntent('context',exact,event);
      }else if(window.parent===window){
        const node=maybeService('workspaceSources','pickNodeAt',
          event.clientX,event.clientY);
        if(node?.canonical_ref){
          selectProjectionNode(node,false);
          spatialIntent('context',node,event);
        }else spatialIntent('background',null,event);
      }else spatialIntent('background',null,event);
    }
  }
  state.orbit = null;
  state.dragAxis = null;
  if (state.boxSelection) {
    const box = state.boxSelection; state.boxSelection = null; clearSelectionBoxOverlay();
    if (event.button === 0) {
      const nodes = projectionNodesInSelectionBox(box);
      const count = toggleProjectionBox(nodes);
      status(`box toggled ${count} projection nodes`);
    }
    return;
  }
  if (state.pan) {
    const click = !state.pan.moved; state.pan = null;
    if(click&&event.button===0&&!event.ctrlKey&&!event.shiftKey){
      clearProjectionSelection();
      if(window.parent!==window)spatialIntent('clear',null,event);
    }
  }
});
window.addEventListener('mousemove', event => {
  if (!state.workspace) return;
  if (state.orbit) {
    if(rightPointer&&Math.hypot(event.clientX-rightPointer.x,
      event.clientY-rightPointer.y)>5)rightPointer.moved=true;
    updateOrbit(event.clientX,event.clientY);return;
  }
  if (state.boxSelection) {
    state.boxSelection.currentX = event.clientX; state.boxSelection.currentY = event.clientY; updateSelectionBoxOverlay(state.boxSelection); return;
  }
  if (state.pan) {
    const dx = event.clientX - state.lastPointer[0]; const dy = event.clientY - state.lastPointer[1];
    const total = Math.abs(event.clientX - state.pan.x) + Math.abs(event.clientY - state.pan.y);
    if (!state.pan.moved && total > 2) { state.pan.moved = true; detachLookAtReference(); }
    if (state.pan.moved) {
      const speed = WorkspaceRead.requiredNumber(cameraSettings(), 'drag_pan_speed', 'settings.camera');
      const delta = V.add(V.mul(cameraRight(), -dx * speed), V.mul(cameraUp(), dy * speed));
      assertWorkspace().camera.reference = V.add(cameraReference(), delta);
      assertWorkspace().camera.position = V.add(assertWorkspace().camera.position, delta);
      syncCameraAnglesToActive();
    }
    state.lastPointer = [event.clientX, event.clientY];
    return;
  }
  if (state.dragAxis && state.selectedProjectionIds.size) {
    const dx = event.clientX - state.lastPointer[0]; const dy = event.clientY - state.lastPointer[1];
    const screenDelta = dx * state.dragAxis.screenDirection[0] + dy * state.dragAxis.screenDirection[1];
    state.dragAxis.total += screenDelta * state.dragAxis.worldPerPixel;
    const worldDelta = [0, 0, 0]; worldDelta[state.dragAxis.axisIndex] = state.dragAxis.total;
    const spacing = gridSize();
    for (const [instanceId, group] of state.dragAxis.projectionSubtreeStarts) {
      const localDelta = worldDeltaToLocal(group.instance, worldDelta);
      const updates = [];
      for (const [sourceProjectionId, startPosition] of group.starts) {
        const next = startPosition.map((value, axis) => value + localDelta[axis]);
        const position = viewSettings().snap_to_grid ? next.map(value => Math.round(value / spacing) * spacing) : next;
        updates.push({ source_projection_id: sourceProjectionId, position });
      }
      if (updates.length) maybeService('workspaceSources', 'setHierarchyNodePositions', instanceId, updates);
    }
    state.lastPointer = [event.clientX, event.clientY];
    StructureRenderBatch.invalidate('projection_node_drag');
    return;
  }
});
window.addEventListener('keydown',event=>{
  state.keys.add(event.key.toLowerCase());
  if(event.key==='Escape'&&window.parent!==window
    &&!event.defaultPrevented
    &&!event.target?.closest?.('input,textarea,select,[contenteditable]')){
    // The spatial canvas lives in an iframe: Escape must reach the one
    // host-owned authoring gesture, not mutate any CW state here.
    const rect=canvas.getBoundingClientRect();
    spatialIntent('cancel',null,{clientX:rect.left+rect.width/2,
      clientY:rect.top+rect.height/2});
  }
});
window.addEventListener('keyup', event => state.keys.delete(event.key.toLowerCase()));

let previousFrame = performance.now();
function tick(time) {
  const dt = Math.min(.05, (time - previousFrame) / 1000); previousFrame = time;
  if (state.workspace) {
    const speed = WorkspaceRead.requiredNumber(cameraSettings(), 'movement_speed', 'settings.camera') * dt;
    const forward = viewForward(); const right = cameraRight(); let moved = false;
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

export {
  entitiesInSelectionBox,
  projectionNodesInSelectionBox,
  beginOrbit,
  updateOrbit,
  beginAxisDrag,
  clearProjectionSelection,
  selectProjectionNode,
  tick,
  worldDeltaToLocal,
};
