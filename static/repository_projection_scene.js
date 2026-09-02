// Read-only renderer for repository projections mounted into a Workspace.
import { Drawing } from './drawing.js';
import { state } from './structure_runtime.js';

function slotPosition(slot, groupOffset = 0) {
  if (!slot || typeof slot !== 'object') throw new Error('repository projection node requires layout_slot');
  const group = Number(slot.group);
  const depth = Number(slot.depth);
  const order = Number(slot.order);
  if (![group, depth, order].every(Number.isInteger)) throw new Error('repository layout slot values must be integers');
  if (!Number.isInteger(groupOffset) || groupOffset < 0) throw new Error('repository group offset must be a non-negative integer');
  const row = Math.floor(order / 9);
  const lane = order % 9;
  return [(group + groupOffset) * 12 + depth * 2.6, 2.2 + lane * 1.35, -row * 2.1];
}

function nodeColor(node) {
  if (state.selectedProjectionIds?.has(node.projection_id)) return [.95, .82, .18];
  if (node.semantic_status === 'unresolved') return [.95, .45, .08];
  if (node.structural_kind === 'file') return [.28, .33, .42];
  if (node.semantic_status === 'canonical') return [.16, .42, .68];
  return [.34, .4, .5];
}

function textWidth(text, height) {
  return Math.max(.7, Math.min(5.5, String(text ?? '').length * height * .58));
}

function buildScene(model, groupOffset = 0) {
  if (!model || model.kind !== 'repository_projection_model') throw new Error('repository renderer requires repository_projection_model');
  const nodes = model.nodes.map(node => ({
    ...node,
    render_id: node.projection_id,
    position: slotPosition(node.layout_slot, groupOffset),
    half_size: node.structural_kind === 'file' ? [.95, .42, .18] : [.72, .34, .16],
  }));
  const byId = new Map(nodes.map(node => [node.projection_id, node]));
  const links = model.links.map(link => {
    const source = byId.get(link.source_projection_id);
    const target = byId.get(link.target_projection_id);
    if (!source || !target) throw new Error(`repository projection link endpoint unresolved: ${link.projection_id}`);
    return { ...link, source, target };
  });
  return { kind: 'repository_renderer_scene', source_id: model.source_id, nodes, links, summary: model.summary };
}

function drawScene(scene) {
  if (!scene || scene.kind !== 'repository_renderer_scene') throw new Error('repository renderer scene required');
  for (const link of scene.links) Drawing.line(link.source.position, link.target.position, [.3, .34, .4]);
  for (const node of scene.nodes) {
    Drawing.box(node.position, node.half_size, nodeColor(node));
    const label = node.preview ? `${node.label} · ${node.preview}` : node.label;
    const height = .16;
    Drawing.billboardText(label, [node.position[0], node.position[1] + node.half_size[1] + .16, node.position[2]], textWidth(label, height), height, [.92, .94, .98]);
  }
  return scene;
}

function drawProjectionModel(model, groupOffset = 0) {
  return drawScene(buildScene(model, groupOffset));
}

export const RepositoryProjectionScene = Object.freeze({ buildScene, drawScene, drawProjectionModel, slotPosition, textWidth });
