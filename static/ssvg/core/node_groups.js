// Shared projection node-group composition.
//
// A projection may define any number of local node groups. This helper provides
// one composition/validation path so palettes, editors and runtimes can consume
// group metadata without concrete node-type switches.

function validateGroup(group) {
  if (!group || typeof group !== 'object') throw new Error('node group must be an object');
  if (typeof group.id !== 'string' || !group.id) throw new Error('node group requires id');
  if (!Array.isArray(group.types) || group.types.length === 0) {
    throw new Error(`node group ${group.id} requires types`);
  }
  if (!group.item_types || typeof group.item_types !== 'object') {
    throw new Error(`node group ${group.id} requires item_types`);
  }

  const declared = new Set(group.types);
  const implemented = new Set(Object.keys(group.item_types));
  for (const type of declared) {
    if (!implemented.has(type)) {
      throw new Error(`node group ${group.id} missing item type: ${type}`);
    }
  }
  for (const type of implemented) {
    if (!declared.has(type)) {
      throw new Error(`node group ${group.id} has undeclared item type: ${type}`);
    }
  }

  return Object.freeze({
    ...group,
    types: Object.freeze([...group.types]),
    item_types: Object.freeze({ ...group.item_types }),
  });
}

function compose(...inputGroups) {
  const groups = inputGroups.flat().map(validateGroup);
  const groupIds = new Set();
  const typeOwners = new Map();
  const itemTypes = {};
  const types = [];

  for (const group of groups) {
    if (groupIds.has(group.id)) throw new Error(`duplicate node group: ${group.id}`);
    groupIds.add(group.id);

    for (const type of group.types) {
      const owner = typeOwners.get(type);
      if (owner) {
        throw new Error(`node type ${type} belongs to both ${owner} and ${group.id}`);
      }
      typeOwners.set(type, group.id);
      types.push(type);
      itemTypes[type] = group.item_types[type];
    }
  }

  return Object.freeze({
    groups: Object.freeze(groups),
    types: Object.freeze(types),
    item_types: Object.freeze(itemTypes),
    groupFor(type) {
      const groupId = typeOwners.get(type) ?? null;
      return groupId ? groups.find(group => group.id === groupId) ?? null : null;
    },
  });
}

export const NodeGroups = Object.freeze({ compose });
