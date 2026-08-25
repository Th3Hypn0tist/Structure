// Selection is transient browser state. This module knows only Entity ids and
// does not inspect canonical semantics or scene projection.

function normalizeActive(selection, activeEntityId) {
  if (activeEntityId && selection.has(activeEntityId)) return activeEntityId;
  const remaining = [...selection];
  return remaining.length ? remaining.at(-1) : null;
}

function toggle(selection, activeEntityId, ids) {
  const next = new Set(selection);
  let active = activeEntityId;
  for (const id of Array.isArray(ids) ? ids : [ids]) {
    if (next.has(id)) next.delete(id);
    else {
      next.add(id);
      active = id;
    }
  }
  return { selected: next, activeEntityId: normalizeActive(next, active) };
}

function replace(ids) {
  const selected = new Set(ids);
  return { selected, activeEntityId: selected.size ? [...selected].at(-1) : null };
}

function clear() { return { selected: new Set(), activeEntityId: null }; }

export const Selection = Object.freeze({ normalizeActive, toggle, replace, clear });
