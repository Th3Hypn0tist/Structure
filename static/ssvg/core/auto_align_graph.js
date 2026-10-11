// Shared side-aware auto-align topology helpers.
//
// Mindmap and Flowchart intentionally use the same projection mechanics.
// output_anchor is projection-only state: it selects the auto-align side group.
// It MUST NOT change CW semantics, containment, or Link topology.

const SIDES = Object.freeze(['left', 'right', 'top', 'bottom']);

function normalizeOutputAnchor(value) {
  return SIDES.includes(value) ? value : 'right';
}

function projectionItems(document, projection) {
  return document.items.filter(item => item.projection_ref === projection.id);
}

function parentMap(document, projection, grammar, items = projectionItems(document, projection)) {
  const byId = new Map(items.map(item => [item.id, item]));
  const result = new Map();

  if (grammar.auto_align?.parent_source === 'parent_ref') {
    for (const item of items) {
      if (byId.has(item.parent_ref)) result.set(item.id, item.parent_ref);
    }
    return result;
  }

  if (grammar.auto_align?.parent_source === 'flow_link') {
    const links = document.links
      .filter(link => link.projection_ref === projection.id && link.link_type === 'flow')
      .sort((a, b) => String(a.id).localeCompare(String(b.id)));

    for (const link of links) {
      if (!byId.has(link.source_ref) || !byId.has(link.target_ref)) continue;
      if (!result.has(link.target_ref)) result.set(link.target_ref, link.source_ref);
    }
  }

  return result;
}

function childrenByParent(items, parentByChild) {
  const result = new Map();
  for (const item of items) {
    const parentRef = parentByChild.get(item.id);
    if (!parentRef) continue;
    if (!result.has(parentRef)) result.set(parentRef, []);
    result.get(parentRef).push(item);
  }
  for (const list of result.values()) {
    list.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.id).localeCompare(String(b.id)));
  }
  return result;
}

export const AutoAlignGraph = Object.freeze({
  SIDES,
  normalizeOutputAnchor,
  projectionItems,
  parentMap,
  childrenByParent,
});
