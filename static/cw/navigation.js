// CW-derived navigation only. No separate semantic authority or copied hierarchy.
export function cwNavigation(document, pageSize = 48) {
  if (!document || !Array.isArray(document.entities)) {
    throw new Error('CW navigation requires canonical entities');
  }
  const byRef = new Map();
  for (const entity of document.entities) {
    if (!entity || typeof entity.id !== 'string' || byRef.has(entity.id)) {
      throw new Error('CW navigation requires unique Entity identities');
    }
    byRef.set(entity.id, entity);
  }

  const absRefs = [...byRef.keys()].filter(ref =>
    ref.startsWith('#ABS:') && byRef.get(ref).entity_type_ref === 'ABS'
  );
  const absSet = new Set(absRefs);
  const members = ref => {
    const entity = byRef.get(ref);
    const property = entity?.properties?.find(item =>
      item?.property_type_ref === 'members' && item.id === 'MEMBERS'
    );
    const refs = property?.value?.member_refs ?? [];
    if (!Array.isArray(refs)) throw new Error('CW MEMBERS must be an array');
    // Only global Entity refs are navigable headings. Property addresses remain canonical
    // members, but do not become a second type of menu item.
    return [...new Set(refs.filter(value =>
      typeof value === 'string' && byRef.has(value)
    ))];
  };
  const children = ref => members(ref).filter(child => absSet.has(child));
  const incoming = new Set(absRefs.flatMap(children));
  const roots = absRefs.filter(ref => !incoming.has(ref));
  if (absRefs.length && !roots.length) {
    throw new Error('CW #ABS MEMBERS hierarchy has no root');
  }

  const size = Math.max(1, Math.floor(pageSize));
  // Projection depth is presentation-only. The first generation uses the
  // existing 48-member pagination; deeper generations traverse actual
  // MEMBERS relations without inventing canonical Link Properties.
  // A bounded visible set prevents large/recursive models from freezing UI.
  function view(ref, requestedPage = 0, generations = 1) {
    if (!byRef.has(ref)) throw new Error(`CW navigation target not found: ${ref}`);
    if (!Number.isInteger(generations) || generations < 0 || generations > 8) {
      throw new Error('Projection generations must be an integer 0..8');
    }
    const direct = members(ref);
    const pages = generations === 0 ? 1 : Math.max(1, Math.ceil(direct.length / size));
    const page = Math.min(pages - 1, Math.max(0, Math.floor(requestedPage) || 0));
    const first = generations === 0 ? [] :
      direct.slice(page * size, (page + 1) * size);
    const MAX_VISIBLE = 512;
    const refs = [ref];
    const seen = new Set(refs);
    const depths = { [ref]: 0 };
    const membership_edges = [];
    const edgeSet = new Set();
    const queue = [{ ref, depth:0 }];
    let truncated = false;
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const parent = queue[cursor];
      if (parent.depth >= generations) continue;
      const targets = parent.depth === 0 ? first : members(parent.ref);
      for (const child of targets) {
        const known = seen.has(child);
        if (!known && refs.length >= MAX_VISIBLE) {
          truncated = true;
          continue;
        }
        if (!known) {
          seen.add(child);
          refs.push(child);
          depths[child] = parent.depth + 1;
          queue.push({ref:child,depth:parent.depth+1});
        }
        if (child === parent.ref) continue;
        const edgeKey = JSON.stringify([parent.ref,child]);
        if (!edgeSet.has(edgeKey)) {
          edgeSet.add(edgeKey);
          membership_edges.push({
            source_ref:parent.ref,target_ref:child,
          });
        }
      }
    }
    return {
      ref, page, pages, page_size:size,
      total_members:direct.length,
      refs, depths, membership_edges,
      generations, visible_total:refs.length,
      truncated,
      abs_children:children(ref),
      file_children:direct.filter(child=>child.startsWith('#FILE:')),
    };
  }

  return Object.freeze({ byRef, roots, absRefs, members, children, view });
}
