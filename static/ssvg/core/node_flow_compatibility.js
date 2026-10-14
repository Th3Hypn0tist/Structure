// Shared Flowchart node-flow compatibility.
//
// node_flow_type belongs to the registered item profile. It declares which
// managed Link contexts the node accepts. primary_link_type_ref/master link is
// intentionally absent here: hierarchy selection is orthogonal to node typing.

function managedLinkTypes(grammar) {
  return new Set(grammar?.graph?.managed_node_flow_link_types ?? []);
}

function definition(grammar, recordOrType) {
  const type = typeof recordOrType === 'string'
    ? recordOrType
    : recordOrType?.item_type;
  return type ? grammar?.item_types?.[type] ?? null : null;
}

function contract(grammar, recordOrType) {
  return definition(grammar, recordOrType)?.node_flow_type ?? null;
}

function accepts(grammar, recordOrType, linkType, direction) {
  if (!managedLinkTypes(grammar).has(linkType)) return true;

  // Non-item endpoint projections (for example Schema VALUE) are validated by
  // their own explicit target-kind contract, not by Flowchart node_flow_type.
  if (typeof recordOrType !== 'string' && !recordOrType?.item_type) return true;

  const nodeContract = contract(grammar, recordOrType);
  if (!nodeContract || !Array.isArray(nodeContract.accepts)) return false;

  return nodeContract.accepts.some(rule =>
    rule?.link_type_ref === linkType
    && (rule.direction === direction || rule.direction === 'both')
  );
}

function mismatch(grammar, recordOrType, linkType, direction) {
  if (accepts(grammar, recordOrType, linkType, direction)) return null;
  const nodeContract = contract(grammar, recordOrType);
  const type = nodeContract?.type_ref
    ?? (typeof recordOrType === 'string' ? recordOrType : recordOrType?.item_type)
    ?? 'unknown';
  return `NODE_FLOW_TYPE_MISMATCH: ${type} does not accept ${direction} ${linkType}`;
}

function pairMismatch(grammar, source, target, linkType) {
  return mismatch(grammar, source, linkType, 'outgoing')
    ?? mismatch(grammar, target, linkType, 'incoming');
}

function assertPair(grammar, source, target, linkType) {
  const error = pairMismatch(grammar, source, target, linkType);
  if (error) throw new Error(error);
  return true;
}

export const NodeFlowCompatibility = Object.freeze({
  managedLinkTypes,
  definition,
  contract,
  accepts,
  mismatch,
  pairMismatch,
  assertPair,
});
