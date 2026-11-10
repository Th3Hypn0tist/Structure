// Cross-Projection render composition. This module never mutates canonical CW or source Projection layouts.

function canonicalNodeIdentity(node) {
  // Identity syntax is defined by the canonical CW source, not by a '#' prefix.
  // Structural render-only references are not canonical Entities.
  if (node?.structural_ref || node?.projection_only === true) return null;
  const ref = node?.canonical_ref ?? node?.canonical_binding_ref ?? node?.identity_ref;
  return typeof ref === 'string' && ref.length > 0 ? ref : null;
}

function centroid(nodes) {
  if (!nodes.length) return [0, 0, 0];
  return [0, 1, 2].map(axis => nodes.reduce((sum, node) => sum + Number(node.position?.[axis] || 0), 0) / nodes.length);
}

function mergeRenderId(identity, participantIds) {
  const ids = [...participantIds].sort().join('|');
  return `projection:merged:${encodeURIComponent(identity)}:${encodeURIComponent(ids)}`;
}

function composeExactIdentityScenes(scenes) {
  const sourceScenes = Array.isArray(scenes) ? scenes : [];
  if (sourceScenes.length < 2) return sourceScenes;

  const entriesByIdentity = new Map();
  for (const scene of sourceScenes) {
    const instance = scene?.projection_abstraction;
    if (!instance?.display?.collapse_equal) continue;
    for (const node of scene.nodes || []) {
      const identity = canonicalNodeIdentity(node);
      if (!identity) continue;
      if (!entriesByIdentity.has(identity)) entriesByIdentity.set(identity, []);
      entriesByIdentity.get(identity).push({ scene, instance, node });
    }
  }

  const mergeGroups = [...entriesByIdentity.entries()]
    .filter(([, entries]) => new Set(entries.map(entry => entry.instance.id)).size > 1)
    .map(([identity, entries]) => ({ identity, entries }));
  if (!mergeGroups.length) return sourceScenes;

  const redirect = new Map();
  const mergedNodes = [];
  const mergedOwnerScene = new Map();

  for (const group of mergeGroups) {
    const participantIds = [...new Set(group.entries.map(entry => entry.instance.id))].sort();
    const renderId = mergeRenderId(group.identity, participantIds);
    const position = centroid(group.entries.map(entry => entry.node));
    const first = group.entries[0].node;
    const ownerSceneId = group.entries[0].scene.projection_instance_id;
    const merged = {
      ...first,
      projection_id: renderId,
      render_id: renderId,
      position,
      canonical_ref: group.identity,
      source_projection_id: null,
      projection_instance_id: null,
      projection_instance_ids: participantIds,
      merged_projection_identity: true,
      merged_identity_ref: group.identity,
      latent_projection_positions: group.entries.map(entry => ({
        projection_instance_id: entry.instance.id,
        projection_id: entry.node.projection_id,
        position: [...entry.node.position],
      })),
      is_projection_root: group.entries.some(entry => entry.node.is_projection_root),
    };
    mergedNodes.push(merged);
    mergedOwnerScene.set(renderId, ownerSceneId);
    for (const entry of group.entries) redirect.set(entry.node.projection_id, renderId);
  }

  const mergedById = new Map(mergedNodes.map(node => [node.projection_id, node]));
  return sourceScenes.map(scene => {
    const nodes = (scene.nodes || []).filter(node => !redirect.has(node.projection_id));
    for (const merged of mergedNodes) {
      if (mergedOwnerScene.get(merged.projection_id) === scene.projection_instance_id) nodes.push(merged);
    }
    const links = (scene.links || []).map(link => ({
      ...link,
      source_projection_id: redirect.get(link.source_projection_id) || link.source_projection_id,
      target_projection_id: redirect.get(link.target_projection_id) || link.target_projection_id,
    }));

    const localIds = new Set(nodes.map(node => node.projection_id));
    const requiredMergedIds = new Set();
    for (const link of links) {
      if (mergedById.has(link.source_projection_id) && !localIds.has(link.source_projection_id)) requiredMergedIds.add(link.source_projection_id);
      if (mergedById.has(link.target_projection_id) && !localIds.has(link.target_projection_id)) requiredMergedIds.add(link.target_projection_id);
    }
    for (const id of requiredMergedIds) nodes.push({ ...mergedById.get(id), render_endpoint_proxy: true });

    return { ...scene, nodes, links, identity_redirects: redirect };
  });
}

export const ProjectionComposition = Object.freeze({
  canonicalNodeIdentity,
  centroid,
  composeExactIdentityScenes,
});
