// Read-only scene rendering for Structure's own CW projection.
// This consumes renderer scene data only. It does not know about canonical
// Workspace authoring state, selection mutation, gizmos or persistence.
import { Drawing } from './drawing.js';
import { SelfProjectionRendererAdapter } from './self_projection_renderer_adapter.js';

function midpoint(a, b) {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
}

function textWidth(text, height) {
  return Math.max(.7, Math.min(5.5, String(text ?? '').length * height * .58));
}

function drawRendererScene(scene) {
  if (!scene || scene.kind !== 'structure_self_renderer_scene') {
    throw new Error('self projection renderer requires structure_self_renderer_scene');
  }
  Drawing.clear();

  const nodesById = new Map(scene.nodes.map(node => [node.render_id, node]));
  for (const link of scene.links) {
    const source = nodesById.get(link.source_render_id);
    const target = nodesById.get(link.target_render_id);
    if (!source || !target) throw new Error(`render link endpoints unresolved: ${link.render_id}`);
    Drawing.line(source.position, target.position, [.34, .4, .5]);
    const center = midpoint(source.position, target.position);
    const label = link.link_type_ref || 'link';
    const height = .14;
    Drawing.billboardText(label, center, textWidth(label, height), height, [.65, .7, .8]);
  }

  for (const node of scene.nodes) {
    Drawing.box(node.position, node.half_size, [.22, .27, .35]);
    const height = .2;
    Drawing.billboardText(
      node.label,
      [node.position[0], node.position[1] + node.half_size[1] + .2, node.position[2]],
      textWidth(node.label, height),
      height,
      [.9, .93, .98],
    );
  }
  return scene;
}

function drawProjectionModel(model) {
  return drawRendererScene(SelfProjectionRendererAdapter.buildSelfProjectionScene(model));
}

export const SelfProjectionScene = Object.freeze({
  drawRendererScene,
  drawProjectionModel,
});
