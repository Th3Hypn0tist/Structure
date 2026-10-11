// Navigable Semantic SVG FloatingGraph traversal.
//
// Traversal follows explicit LINK records and persisted endpoint anchor direction.
// Geometry/proximity is deliberately not consulted.

const DIRECTIONS = Object.freeze(['left', 'right', 'top', 'bottom']);

function topologyLinkType(grammar) {
  return grammar?.graph?.topology_link_type ?? grammar?.graph?.link_type ?? null;
}

function topologyLinks(document, projection, grammar) {
  const linkType = topologyLinkType(grammar);
  if (!linkType) return [];
  return document.links
    .filter(link => link.projection_ref === projection.id && link.link_type === linkType)
    .sort((a, b) =>
      Number(a.order ?? 0) - Number(b.order ?? 0)
      || String(a.id).localeCompare(String(b.id))
    );
}

function directionalNeighbors(document, projection, grammar, nodeRef, direction) {
  if (!DIRECTIONS.includes(direction)) return [];
  const result = [];

  for (const link of topologyLinks(document, projection, grammar)) {
    if (link.source_ref === nodeRef && link.source_anchor === direction) {
      result.push({
        node_ref: link.target_ref,
        link_ref: link.id,
        traversal: 'outgoing',
        direction,
      });
    } else if (link.target_ref === nodeRef && link.target_anchor === direction) {
      result.push({
        node_ref: link.source_ref,
        link_ref: link.id,
        traversal: 'incoming',
        direction,
      });
    }
  }

  return result;
}

export const FloatingGraph = Object.freeze({
  DIRECTIONS,
  topologyLinkType,
  topologyLinks,
  directionalNeighbors,
});
