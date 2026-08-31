// Renderer adapter for Structure's read-only self projection.
// Input is a renderer-neutral projection model; output is renderer scene data.
// No canonical Workspace object is read or mutated here.

function refKey(ref) {
  if (!ref || typeof ref !== 'object') throw new Error('canonical projection ref must be an object');
  if (!ref.contract_ref || !ref.local_ref) throw new Error('canonical projection ref requires contract_ref and local_ref');
  return `${ref.contract_ref}::${ref.local_ref}`;
}

function positionForSlot(slot) {
  if (!slot || typeof slot !== 'object') throw new Error('projection node requires layout_slot');
  const group = Number(slot.group);
  const order = Number(slot.order);
  if (!Number.isInteger(group) || group < 0 || !Number.isInteger(order) || order < 0) {
    throw new Error('layout_slot group/order must be non-negative integers');
  }
  const columns = 4;
  const column = order % columns;
  const row = Math.floor(order / columns);
  return [group * 9 + column * 2.25, 1.5 + row * 2.0, 0];
}

function buildSelfProjectionScene(model) {
  if (!model || model.kind !== 'structure_self_projection_model') {
    throw new Error('renderer adapter requires structure_self_projection_model');
  }
  if (!Array.isArray(model.nodes) || !Array.isArray(model.links)) {
    throw new Error('projection model requires nodes and links arrays');
  }

  const nodes = [];
  const byCanonicalRef = new Map();
  for (const node of model.nodes) {
    const key = refKey(node.canonical_ref);
    if (byCanonicalRef.has(key)) throw new Error(`duplicate projected canonical node: ${key}`);
    const sceneNode = {
      render_id: node.projection_id,
      projection_id: node.projection_id,
      canonical_ref: node.canonical_ref,
      scope: node.scope,
      label: node.name || node.canonical_ref.local_ref,
      position: positionForSlot(node.layout_slot),
      half_size: [0.72, 0.42, 0.18],
    };
    nodes.push(sceneNode);
    byCanonicalRef.set(key, sceneNode);
  }

  const links = model.links.map(link => {
    const source = byCanonicalRef.get(refKey(link.source_canonical_ref));
    const target = byCanonicalRef.get(refKey(link.target_canonical_ref));
    if (!source || !target) throw new Error(`projection link endpoints do not resolve: ${link.projection_id}`);
    return {
      render_id: link.projection_id,
      projection_id: link.projection_id,
      canonical_ref: link.canonical_ref,
      link_type_ref: link.link_type_ref,
      source_render_id: source.render_id,
      target_render_id: target.render_id,
      source_position: [...source.position],
      target_position: [...target.position],
    };
  });

  return {
    kind: 'structure_self_renderer_scene',
    nodes,
    links,
  };
}

export const SelfProjectionRendererAdapter = Object.freeze({
  refKey,
  positionForSlot,
  buildSelfProjectionScene,
});
