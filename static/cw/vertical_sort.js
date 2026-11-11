// Vertical Sort is a Projection-instance ordering policy, never CW authority.
// It consumes the selected topology independently of its visual visibility.
// This adapter reorders projection members; WebSVG remains the geometry owner.

export const EVENT_CAUSAL_LINK_TYPES = new Set([
  'event_cause', 'event_input', 'event_output', 'event_effect',
  'event_handler', 'effect_target', 'event_condition',
]);

export function verticalSortSources(projectionModel, links = []) {
  const sources = [];
  if (projectionModel?.hierarchies?.some(h => h.hierarchy_id === 'structure_tree')) {
    sources.push({id:'structure_tree',label:'StructureTree'});
  }
  if (links.some(link => EVENT_CAUSAL_LINK_TYPES.has(link.link_type_ref))) {
    sources.push({id:'events',label:'Events'});
  }
  const types = [...new Set(links.map(link => link.link_type_ref)
    .filter(type => typeof type === 'string' && type))].sort();
  for (const type of types) {
    // Canonical relation topology ids are namespaced to avoid collisions with
    // reserved derived selectors such as "events" and "structure_tree".
    sources.push({id:'cw:'+type,label:'Link: ' + type});
  }
  return sources;
}

function sortEdges(sortRef, projectionModel, links) {
  if (sortRef === 'structure_tree') {
    const tree = projectionModel?.hierarchies?.find(
      h => h.hierarchy_id === 'structure_tree');
    return (tree?.memberships ?? []).filter(m =>
      typeof m.parent_ref === 'string' && typeof m.member_ref === 'string')
      .map(m => [m.parent_ref, m.member_ref]);
  }
  return (links ?? []).filter(link => link.status === 'resolved'
    && (sortRef === 'events'
      ? EVENT_CAUSAL_LINK_TYPES.has(link.link_type_ref)
      : link.link_type_ref === (sortRef.startsWith('cw:')
        ?sortRef.slice(3):sortRef)))
    .map(link => [link.from?.entity_ref, link.to?.entity_ref])
    .filter(([from,to]) => typeof from === 'string' && typeof to === 'string');
}

/**
 * Stable, cycle-bounded topological ordering over ONLY the current visible
 * canonical/derived references. Does not synthesize canonical relationships.
 * Unconnected nodes retain their relative order, as do ties. When the chosen
 * source has a directed cycle, remaining cyclic members stay in input order.
 */
export function verticalSortMembers(refs, root, sortRef, projectionModel, links) {
  if (!Array.isArray(refs)) throw new Error('Vertical Sort needs visible refs');
  const nodes = [...new Set(refs)].filter(ref => ref !== root);
  if (!sortRef || nodes.length < 2) return nodes;
  const visible = new Set([root, ...nodes]);
  const indegree = new Map(visible.values().map(ref => [ref,0]));
  const outgoing = new Map([...visible].map(ref => [ref,[]]));
  const duplicates = new Set();
  let edgeCount = 0;
  for (const [from,to] of sortEdges(sortRef,projectionModel,links)) {
    if (!visible.has(from) || !visible.has(to) || from === to) continue;
    const pair = JSON.stringify([from,to]);
    if (duplicates.has(pair)) continue;
    duplicates.add(pair);edgeCount++;
    outgoing.get(from).push(to);
    indegree.set(to,indegree.get(to)+1);
  }
  if (!edgeCount) return nodes;
  const ordered = [root,...nodes];
  const order = new Map(ordered.map((ref,i) => [ref,i]));
  const available = ordered.filter(ref => indegree.get(ref)===0);
  const emitted = new Set();
  const result = [];
  while (available.length) {
    available.sort((a,b) => order.get(a)-order.get(b));
    const ref = available.shift();
    if (emitted.has(ref)) continue;
    emitted.add(ref); result.push(ref);
    for (const target of outgoing.get(ref)) {
      const next = indegree.get(target)-1;
      indegree.set(target,next);
      if (next===0) available.push(target);
    }
  }
  // Cyclic components are not discarded or fabricated into a tree.
  for (const ref of ordered) if (!emitted.has(ref)) result.push(ref);
  return result.filter(ref=>ref!==root);
}
