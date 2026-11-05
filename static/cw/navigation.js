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
  function view(ref, requestedPage = 0) {
    if (!byRef.has(ref)) throw new Error(`CW navigation target not found: ${ref}`);
    const direct = members(ref);
    const pages = Math.max(1, Math.ceil(direct.length / size));
    const page = Math.min(pages - 1, Math.max(0, Math.floor(requestedPage) || 0));
    const visible = direct.slice(page * size, (page + 1) * size);
    return {
      ref, page, pages, page_size: size,
      total_members: direct.length,
      refs: [ref, ...visible.filter(child => child !== ref)],
      abs_children: children(ref),
      file_children: direct.filter(child => child.startsWith('#FILE:')),
    };
  }

  return Object.freeze({ byRef, roots, absRefs, members, children, view });
}
