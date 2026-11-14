// Read-only StructureTree renderer using the shared Structure projection language.
import { Drawing } from './drawing.js';
import { Vec3 as V, linkSettings, nodeMasterSize, state, service } from './structure_runtime.js';
import { ProjectionLanguage } from './projection_language.js';
import { ProjectionVisibility } from './projection_visibility.js';
import { ProjectionComposition } from './projection_composition.js';
import { FunctionTouchRuntime } from './function_touch_runtime.js';
import { propertyRuntimeKey, relationRuntimeKey } from './cw_runtime_keys.js';

const phases = new Map();
const STRUCTURE_TREE_COLOR = [0.055, 0.12, 0.24];
const EVENT_BASE_COLOR = [0.30, 0.12, 0.10];
const EVENT_FLOW_COLOR = [0.66, 0.24, 0.18];

function textWidth(text, height) { return Math.max(.7, Math.min(5.5, String(text ?? '').length * height * .58)); }
function projectedLinkDirection(link) {
  if (link.link_kind === 'dependency') {
    return { sourceId: link.target_projection_id, targetId: link.source_projection_id, linkType: link.link_kind };
  }
  return { sourceId: link.source_projection_id, targetId: link.target_projection_id, linkType: link.link_kind };
}
function resolvableSharedLink(link) {
  if (link.link_kind === 'structure_tree' || link.link_kind === 'hierarchy' || link.implementation_evidence) return false;
  if (link.canonical_relation) return true;
  try { ProjectionLanguage.uniqueLinkRuleset(link.link_kind, link.ruleset_ref || null); return true; } catch { return false; }
}
function visualLinkRgb(link, variant) {
  try { return ProjectionLanguage.linkTypeRgb(link.link_kind, variant, link.ruleset_ref || null); }
  catch {
    if (ProjectionVisibility.excludedLinkTypes.has(link.link_kind)) return variant === 'flow' ? EVENT_FLOW_COLOR : EVENT_BASE_COLOR;
    return ProjectionLanguage.colors.structural;
  }
}
function flowPhase(link, time) {
  let phase = phases.get(link.projection_id);
  if (!phase) { phase = { phase: 0, time }; phases.set(link.projection_id, phase); }
  const dt = Math.max(0, (time - phase.time) / 1000); const speed = Number(linkSettings().base_flow_speed);
  if (!Number.isFinite(speed) || speed < 0) throw new Error('Link flow speed must be a non-negative number');
  phase.phase = (phase.phase + dt * speed) % 1; phase.time = time; return phase.phase;
}
function particleCount(start, end) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]); const spacing = Math.max(.18, .42 * nodeMasterSize());
  return Math.max(8, Math.min(26, Math.ceil(length / spacing)));
}
function drawFlow(start, end, link, time, radius) {
  const phase = flowPhase(link, time); const count = particleCount(start, end); const color = visualLinkRgb(link, 'flow'); const delta = V.sub(end, start);
  for (let index = 0; index < count; index++) { const progress = (phase + index / count) % 1; const point = V.add(start, V.mul(delta, progress)); Drawing.box(point, [radius, radius, radius], color); }
}
function composedSceneFor(scene) {
  const host = service('workspaceSources', false);
  if (!host?.sourceScenes || !scene?.projection_instance_id) return scene;
  const composed = ProjectionComposition.composeExactIdentityScenes(host.sourceScenes());
  return composed.find(item => item.projection_instance_id === scene.projection_instance_id) || scene;
}
function canonicalRelationIndex(scene) {
  const host = service('workspaceSources', false);
  const model = host?.projections instanceof Map ? host.projections.get(scene?.source_id) : null;
  return new Map((model?.canonical_relation_records || []).map(record => [relationRuntimeKey(record), record]));
}
function canonicalSurfacePositions(nodes, functionFolds, projectionAbstraction = null) {
  const positions = new Map();
  for (const node of nodes) {
    const ownerRef = node.canonical_ref;
    if (typeof ownerRef !== 'string' || !ownerRef) continue;
    const events = ProjectionVisibility.isEventVisible(projectionAbstraction) && Array.isArray(node.event_surfaces) ? node.event_surfaces : [];
    for (const row of ProjectionLanguage.eventSideItemLayout(node, events)) {
      const propertyId = row.surface?.event_property_id;
      if (typeof propertyId === 'string' && propertyId) positions.set(propertyRuntimeKey(ownerRef, propertyId), row.center);
    }
    const properties = Array.isArray(node.property_surfaces) ? node.property_surfaces : [];
    for (const row of ProjectionLanguage.propertySideItemLayout(node, properties)) {
      const propertyId = row.surface?.property_id || row.surface?.id;
      if (typeof propertyId === 'string' && propertyId) positions.set(propertyRuntimeKey(ownerRef, propertyId), row.center);
    }
    const fold = functionFolds.get(node.projection_id);
    for (const row of fold?.rows || []) {
      if (row.variable) continue;
      const propertyId = row.surface?.function_property_id;
      if (typeof propertyId === 'string' && propertyId) {
        const key = propertyRuntimeKey(ownerRef, propertyId);
        if (!positions.has(key)) positions.set(key, row.center);
      }
    }
  }
  return positions;
}
function endpointSurfaceKey(endpoint) {
  if (endpoint?.kind !== 'property') return null;
  return propertyRuntimeKey(endpoint.entity_ref, endpoint.property_id);
}
function canonicalVisualKeys(record) {
  if (!record) return { sourceKey: null, targetKey: null };
  if (record.link_type_ref === 'dependency') {
    return {
      sourceKey: endpointSurfaceKey(record.child_endpoint),
      targetKey: endpointSurfaceKey(record.parent_endpoint),
    };
  }
  return {
    sourceKey: endpointSurfaceKey(record.parent_endpoint),
    targetKey: endpointSurfaceKey(record.child_endpoint),
  };
}
function buildRenderState(scene) {
  if (!scene || scene.kind !== 'repository_renderer_scene') throw new Error('repository renderer scene required');
  const instance = scene.projection_abstraction || null;
  const visibleLinks = scene.links.filter(link => ProjectionVisibility.isProjectedLinkVisible(link.link_kind, link.ruleset_ref || null, instance));
  const nodes = scene.nodes.map(node => ({ ...node, half_size: ProjectionLanguage.nodeHalfScale() }));
  const byId = new Map(nodes.map(node => [node.projection_id, node]));
  const functionFolds = new Map(nodes.map(node => [node.projection_id, ProjectionLanguage.functionFoldLayout(node, node.function_surfaces || [], state.functionTouchRefs)]));
  const surfacePositions = canonicalSurfacePositions(nodes, functionFolds, instance);
  const relationIndex = canonicalRelationIndex(scene);
  const sharedLinks = visibleLinks.filter(resolvableSharedLink);
  const ports = ProjectionLanguage.typedSocketRows(nodes, sharedLinks, projectedLinkDirection);
  const links = visibleLinks.map(link => {
    if (link.link_kind === 'structure_tree') return { ...link, source: byId.get(link.source_projection_id), target: byId.get(link.target_projection_id), structure_tree_visual: true };
    if (link.link_kind === 'hierarchy') return { ...link, source: byId.get(link.source_projection_id), target: byId.get(link.target_projection_id), structural: true };
    if (link.implementation_evidence) return { ...link, source: byId.get(link.source_projection_id), target: byId.get(link.target_projection_id), evidence_visual: true };
    if (!resolvableSharedLink(link)) return { ...link, source: byId.get(link.source_projection_id), target: byId.get(link.target_projection_id), unresolved_visual: true };
    const direction = projectedLinkDirection(link);
    const source = byId.get(direction.sourceId);
    const target = byId.get(direction.targetId);
    const record = link.canonical_relation ? relationIndex.get(link.relation_runtime_key) || null : null;
    const keys = canonicalVisualKeys(record);
    const sourceSurface = keys.sourceKey ? surfacePositions.get(keys.sourceKey) || null : null;
    const targetSurface = keys.targetKey ? surfacePositions.get(keys.targetKey) || null : null;
    const start = sourceSurface || ports.get(`${direction.sourceId}\u0000out\u0000${direction.linkType}`);
    const end = targetSurface || ports.get(`${direction.targetId}\u0000in\u0000${direction.linkType}`);
    return {
      ...link,
      source,
      target,
      start,
      end,
      canonical_parent_endpoint: record?.parent_endpoint || null,
      canonical_child_endpoint: record?.child_endpoint || null,
      start_is_surface: Boolean(sourceSurface),
      end_is_surface: Boolean(targetSurface),
      structural: false,
    };
  }).filter(link => link.source && link.target);
  return { ...scene, nodes, links, ports, functionFolds, surfacePositions };
}
function drawProjectionSphere(node) {
  const radius = Math.max(...node.half_size) * 1.42; const segments = 32; const color = ProjectionLanguage.colors.structural;
  const ringPoint = (plane, angle) => {
    const c = Math.cos(angle) * radius; const s = Math.sin(angle) * radius;
    if (plane === 'xy') return [node.position[0] + c, node.position[1] + s, node.position[2]];
    if (plane === 'xz') return [node.position[0] + c, node.position[1], node.position[2] + s];
    return [node.position[0], node.position[1] + c, node.position[2] + s];
  };
  for (const plane of ['xy', 'xz', 'yz']) {
    let previous = ringPoint(plane, 0);
    for (let index = 1; index <= segments; index++) { const current = ringPoint(plane, index / segments * Math.PI * 2); Drawing.line(previous, current, color); previous = current; }
  }
}
function drawFunctionFold(node, fold) {
  if (!fold) return;
  const touched = fold.expanded;
  Drawing.box(fold.center, fold.frameScale, touched ? ProjectionLanguage.colors.function.touched : ProjectionLanguage.colors.function.frame, true);
  if (!fold.expanded) {
    const label = `ƒ ${fold.function_count}`;
    Drawing.text(label, [fold.center[0], fold.center[1], fold.center[2] + fold.frameScale[2] + .012], fold.width * .70, fold.height * .68, ProjectionLanguage.colors.function.text);
    return;
  }
  for (const row of fold.rows) {
    const color = row.touched ? ProjectionLanguage.colors.function.touched : ProjectionLanguage.colors.function.frame;
    Drawing.box(row.center, row.halfScale, color); Drawing.box(row.center, row.halfScale.map(value => value + .008), ProjectionLanguage.colors.function.outline, true);
    Drawing.text(row.surface.label || 'function()', [row.center[0], row.center[1], row.center[2] + row.halfScale[2] + .012], row.width * .90, row.height * .68, ProjectionLanguage.colors.function.text);
  }
}
function drawNode(node, functionFold, isProjectionRoot = false, projectionAbstraction = null) {
  if (node.render_endpoint_proxy) return;
  const selected = ProjectionLanguage.selectionStateForProjection(node.projection_id); const unresolved = node.semantic_status === 'unresolved';
  if (isProjectionRoot) drawProjectionSphere(node);
  const color = ProjectionLanguage.nodeColor({ selected, unresolved }); Drawing.box(node.position, node.half_size, color);
  if (selected) { const edge = node.half_size.map(value => value + .01 * nodeMasterSize()); Drawing.box(node.position, edge, ProjectionLanguage.colors.node.activeOutline, true); }
  const label = node.preview ? `${node.label} · ${node.preview}` : node.label; const height = .16 * nodeMasterSize();
  Drawing.billboardText(label, [node.position[0], node.position[1] + node.half_size[1] + .28 * nodeMasterSize(), node.position[2] + .012], textWidth(label, height), height, ProjectionLanguage.nodeLabelColor(selected));
  drawFunctionFold(node, functionFold);
  const events = ProjectionVisibility.isEventVisible(projectionAbstraction) && Array.isArray(node.event_surfaces) ? node.event_surfaces : [];
  const causal = service('causal', false);
  for (const row of ProjectionLanguage.eventSideItemLayout(node, events)) {
    const eventColor = ProjectionLanguage.eventColor(row.surface); Drawing.box(row.center, row.halfScale, eventColor); Drawing.box(row.center, row.halfScale.map(value => value + .008), ProjectionLanguage.colors.event.outline, true);
    Drawing.text(row.surface.label || 'Event', [row.center[0], row.center[1], row.center[2] + row.halfScale[2] + .012], row.width * .88, row.height * .68, ProjectionLanguage.colors.event.text);
    const propertyId = row.surface?.event_property_id;
    if (typeof node.canonical_ref === 'string' && typeof propertyId === 'string' && propertyId && Array.isArray(causal?.state?.eventHitTargets)) {
      causal.state.eventHitTargets.push({
        owner_entity_ref: node.canonical_ref,
        property_id: propertyId,
        runtime_key: propertyRuntimeKey(node.canonical_ref, propertyId),
        source_id: node.source_id || null,
        projection_instance_id: node.projection_instance_id || null,
        center: row.center,
        halfWidth: row.halfScale[0],
        halfHeight: row.halfScale[1],
        depthHalf: row.halfScale[2],
      });
    }
  }
  const properties = Array.isArray(node.property_surfaces) ? node.property_surfaces : [];
  for (const row of ProjectionLanguage.propertySideItemLayout(node, properties)) {
    const propertyType = row.surface.property_type_ref || row.surface.property_type || 'generic'; Drawing.box(row.center, row.halfScale, ProjectionLanguage.propertyColor(propertyType)); Drawing.box(row.center, row.halfScale.map(value => value + .008), ProjectionLanguage.colors.property.outline, true);
    Drawing.text(row.surface.label || String(propertyType).toUpperCase(), [row.center[0], row.center[1], row.center[2] + row.halfScale[2] + .012], row.width * .90, row.height * .68, ProjectionLanguage.colors.property.text);
  }
  // Noncanonical VALUE affordances are deliberately separate from Schema
  // Property surfaces. They are editable only through simulation controls.
  for(const row of ProjectionLanguage.valueRowLayout(node,properties)){
    Drawing.box(row.center,row.halfScale,ProjectionLanguage.colors.property.data);
    Drawing.box(row.center,row.halfScale.map(v=>v+.008),
      ProjectionLanguage.colors.property.outline,true);
    Drawing.text('VALUE',[row.center[0],row.center[1],
      row.center[2]+row.halfScale[2]+.012],row.width*.86,row.height*.74,
      ProjectionLanguage.colors.property.text);
  }
}
function drawStructureTreeLink(start, end) {
  const width = .018 * nodeMasterSize();
  Drawing.line(start, end, STRUCTURE_TREE_COLOR);
  Drawing.line([start[0] - width, start[1], start[2]], [end[0] - width, end[1], end[2]], STRUCTURE_TREE_COLOR);
  Drawing.line([start[0] + width, start[1], start[2]], [end[0] + width, end[1], end[2]], STRUCTURE_TREE_COLOR);
}
function drawLink(link, time, portRadius, flowRadius) {
  if (link.structure_tree_visual) { drawStructureTreeLink(link.source.position, link.target.position); return; }
  if (link.structural) { Drawing.line(link.source.position, link.target.position, ProjectionLanguage.colors.structural); return; }
  if (link.evidence_visual) { Drawing.line(link.source.position, link.target.position, ProjectionLanguage.colors.structural); return; }
  if (link.unresolved_visual || !link.start || !link.end) { Drawing.line(link.source.position, link.target.position, ProjectionLanguage.colors.node.unresolved); return; }
  Drawing.line(link.start, link.end, visualLinkRgb(link, 'base')); drawFlow(link.start, link.end, link, time, flowRadius);
  if (!link.start_is_surface) Drawing.box(link.start, [portRadius, portRadius, portRadius], visualLinkRgb(link, 'flow'));
  if (!link.end_is_surface) Drawing.box(link.end, [portRadius, portRadius, portRadius], visualLinkRgb(link, 'flow'), true);
}
function activeHierarchyRoot(instance) {
  if (!instance?.hierarchy_ref) return null;
  return instance.hierarchy_states?.[instance.hierarchy_ref]?.root_ref || null;
}
function drawScene(scene, time = performance.now()) {
  const render = buildRenderState(composedSceneFor(scene)); const portRadius = .055 * nodeMasterSize(); const flowRadius = ProjectionLanguage.structuralFlowRadius();
  const rootSourceId = activeHierarchyRoot(render.projection_abstraction);
  for (const link of render.links) drawLink(link, time, portRadius, flowRadius);
  for (const node of render.nodes) drawNode(node, render.functionFolds.get(node.projection_id), Boolean(node.is_projection_root) || node.source_projection_id === rootSourceId, render.projection_abstraction);
  return render;
}

export const RepositoryProjectionRenderer = Object.freeze({ buildRenderState, drawScene, projectedLinkDirection, canonicalSurfacePositions, drawProjectionSphere, activeHierarchyRoot, phases, functionTouchRuntime: FunctionTouchRuntime });
