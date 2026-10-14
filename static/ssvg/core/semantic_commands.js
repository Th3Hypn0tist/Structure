import { SsvgModel } from './model.js';
import { CanonicalLinkAdapter } from './canonical_link_adapter.js';
import { RuntimeState } from './runtime_state.js';

function tempRef(prefix) {
  return `${prefix}:tmp:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
}

function boxDefaults(grammar, role) {
  const definition = grammar?.box_types?.[role];
  if (!definition) throw new Error(`box role not defined by grammar: ${role}`);
  return definition.defaults ?? {};
}

function graphLinkType(grammar) {
  const linkType = grammar?.graph?.topology_link_type ?? grammar?.graph?.link_type ?? null;
  if (!linkType) throw new Error('FloatingGraph grammar requires graph.topology_link_type');
  return linkType;
}

function stateLinkType(grammar) {
  return grammar?.graph?.state_link_type ?? 'state_bind';
}

function graphNodeClass(grammar, record) {
  return grammar?.item_types?.[record?.item_type]?.node_class ?? 'flow';
}

function isStateNode(grammar, record) {
  return graphNodeClass(grammar, record) === 'state';
}

function graphLinks(document, projectionRef, linkType, excludeLinkRef = null) {
  return document.links.filter(link =>
    link.id !== excludeLinkRef
    && link.projection_ref === projectionRef
    && link.link_type === linkType
  );
}

function graphHasPath(document, projectionRef, linkType, sourceRef, targetRef, excludeLinkRef = null) {
  if (sourceRef === targetRef) return true;
  const outgoing = new Map();
  for (const link of graphLinks(document, projectionRef, linkType, excludeLinkRef)) {
    if (!outgoing.has(link.source_ref)) outgoing.set(link.source_ref, []);
    outgoing.get(link.source_ref).push(link.target_ref);
  }

  const seen = new Set([sourceRef]);
  const queue = [...(outgoing.get(sourceRef) ?? [])];
  while (queue.length) {
    const ref = queue.shift();
    if (ref === targetRef) return true;
    if (seen.has(ref)) continue;
    seen.add(ref);
    queue.push(...(outgoing.get(ref) ?? []));
  }
  return false;
}

function canConnectGraphNodes(document, grammar, source, target, { excludeLinkRef = null } = {}) {
  if (!source || !target || source.id === target.id) return false;
  if (source.projection_ref !== target.projection_ref) return false;
  if (isStateNode(grammar, source) || isStateNode(grammar, target)) return false;
  const linkType = graphLinkType(grammar);

  // An already connected direct child is not a valid snap target for a new
  // anchor-drag. Rewiring has its own endpoint handle and projection anchors
  // adapt automatically to geometry, so snapping to an exact duplicate only
  // steals the intended "drag to empty = create child" gesture.
  if (exactGraphLink(
    document,
    source.projection_ref,
    source.id,
    target.id,
    linkType,
    excludeLinkRef,
  )) {
    return false;
  }

  if (
    grammar?.graph?.acyclic === true
    && graphHasPath(
      document,
      source.projection_ref,
      linkType,
      target.id,
      source.id,
      excludeLinkRef,
    )
  ) {
    return false;
  }
  return true;
}

function oppositeSide(side) {
  if (side === 'left') return 'right';
  if (side === 'right') return 'left';
  if (side === 'top') return 'bottom';
  if (side === 'bottom') return 'top';
  return null;
}

function exactGraphLink(document, projectionRef, sourceRef, targetRef, linkType, excludeRef = null) {
  return document.links.find(link =>
    link.id !== excludeRef
    && link.projection_ref === projectionRef
    && link.source_ref === sourceRef
    && link.target_ref === targetRef
    && link.link_type === linkType
  ) ?? null;
}


function incomingParentLinks(document, child, excludeLinkRef = null) {
  return document.links
    .filter(link =>
      link.id !== excludeLinkRef
      && link.projection_ref === child.projection_ref
      && link.link_type === 'parent'
      && link.target_ref === child.id
    )
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
}

function canAttachGraphChild(document, grammar, child, parent, { excludeLinkRef = null } = {}) {
  if (!child || !parent || child.id === parent.id) return false;
  if (child.projection_ref !== parent.projection_ref) return false;
  if (isStateNode(grammar, child) || isStateNode(grammar, parent)) return false;

  // Canonical parent direction is parent -> child, while the authoring gesture
  // is deliberately child -> parent. Reject only a true ancestry cycle.
  if (
    graphHasPath(
      document,
      child.projection_ref,
      'parent',
      child.id,
      parent.id,
      excludeLinkRef,
    )
  ) {
    return false;
  }
  return true;
}

function attachGraphChild(
  document,
  grammar,
  child,
  parent,
  childAnchor = null,
  parentAnchor = null,
) {
  if (!canAttachGraphChild(document, grammar, child, parent)) {
    throw new Error('invalid FloatingGraph parent attachment');
  }

  const sourceAnchor = parentAnchor;
  const targetAnchor = childAnchor ?? oppositeSide(parentAnchor);

  const exact = exactGraphLink(
    document,
    child.projection_ref,
    parent.id,
    child.id,
    'parent',
  );
  if (exact) {
    CanonicalLinkAdapter.updateProjectionState(document, exact.id, {
      source_anchor: sourceAnchor,
      target_anchor: targetAnchor,
    });
    child.output_anchor = parentAnchor;
    return exact;
  }

  const incoming = incomingParentLinks(document, child);
  if (incoming.length > 1) {
    throw new Error('FloatingGraph child has multiple primary parent candidates');
  }

  child.output_anchor = parentAnchor;

  if (incoming.length === 1) {
    const link = incoming[0];
    CanonicalLinkAdapter.rewire(document, link.id, {
      source_record: parent,
      target_record: child,
    });
    CanonicalLinkAdapter.updateProjectionState(document, link.id, {
      source_anchor: sourceAnchor,
      target_anchor: targetAnchor,
    });
    return link;
  }

  return CanonicalLinkAdapter.create(document, {
    projection_ref: child.projection_ref,
    source_record: parent,
    target_record: child,
    link_type: 'parent',
    source_anchor: sourceAnchor,
    target_anchor: targetAnchor,
  });
}

function graphProfile(grammar, record) {
  const definition = grammar?.item_types?.[record?.item_type] ?? {};
  const dataFlow = record?.data?.flow && typeof record.data.flow === 'object'
    ? record.data.flow
    : {};
  return {
    behavior: record?.data?.behavior ?? definition.behavior ?? 'general',
    flow: {
      ...(definition.flow ?? {}),
      ...dataFlow,
    },
  };
}

function maxCardinality(value) {
  if (value == null || value === 'many') return Infinity;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : Infinity;
}

function topologyIncidentLinks(document, grammar, record, direction, excludeLinkRef = null) {
  const linkType = graphLinkType(grammar);
  return graphLinks(document, record.projection_ref, linkType, excludeLinkRef).filter(link =>
    direction === 'input'
      ? link.target_ref === record.id
      : link.source_ref === record.id
  );
}

function saturatedReplacementCandidate(links, anchor, endpointKey) {
  if (!links.length) return null;
  if (anchor != null) {
    const exact = links.filter(link => link[endpointKey] === anchor);
    if (exact.length === 1) return exact[0];
    if (exact.length > 1) return null;
  }
  return links.length === 1 ? links[0] : null;
}

function graphCapacityPlan(
  document,
  grammar,
  source,
  target,
  {
    source_anchor = null,
    target_anchor = null,
    exclude_link_ref = null,
  } = {},
) {
  // Flowchart drawing is intentionally permissive. Execution/cardinality
  // requirements are evaluated later as semantic readiness; authoring itself
  // must not be blocked by incomplete or not-yet-enriched semantics.
  if (grammar?.graph?.authoring_cardinality === 'readiness_only') {
    return { mode: 'add', link: null };
  }

  const sourceLinks = topologyIncidentLinks(document, grammar, source, 'output', exclude_link_ref);
  const targetLinks = topologyIncidentLinks(document, grammar, target, 'input', exclude_link_ref);

  const sourceMax = maxCardinality(graphProfile(grammar, source).flow.max_outputs);
  const targetMax = maxCardinality(graphProfile(grammar, target).flow.max_inputs);

  const sourceFull = sourceLinks.length >= sourceMax;
  const targetFull = targetLinks.length >= targetMax;

  if (!sourceFull && !targetFull) return { mode: 'add', link: null };

  const sourceCandidate = sourceFull
    ? saturatedReplacementCandidate(sourceLinks, source_anchor, 'source_anchor')
    : null;
  const targetCandidate = targetFull
    ? saturatedReplacementCandidate(targetLinks, target_anchor, 'target_anchor')
    : null;

  if (sourceFull && targetFull) {
    if (sourceCandidate && targetCandidate && sourceCandidate.id === targetCandidate.id) {
      return { mode: 'replace', link: sourceCandidate };
    }
    throw new Error('FloatingGraph cardinality conflict requires explicit replacement selection');
  }

  const candidate = sourceFull ? sourceCandidate : targetCandidate;
  if (!candidate) {
    throw new Error('FloatingGraph cardinality conflict requires explicit replacement selection');
  }
  return { mode: 'replace', link: candidate };
}

function decisionBranchName(document, link) {
  const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);
  return canonical?.property?.value?.properties?.branch_name ?? null;
}

function nextDecisionBranchName(document, decisionRef) {
  const used = new Set(
    document.links
      .filter(link => link.link_type === 'flow' && link.source_ref === decisionRef)
      .map(link => decisionBranchName(document, link))
      .filter(Boolean),
  );
  let sequence = 1;
  while (used.has(`branch_${sequence}`)) sequence += 1;
  return `branch_${sequence}`;
}

function normalizeDecisionOperand(document, operand) {
  if (!operand || typeof operand !== 'object' || Array.isArray(operand)) {
    throw new Error('Decision predicate operand must be an object');
  }
  if (Object.prototype.hasOwnProperty.call(operand, 'literal')) {
    return { literal: structuredClone(operand.literal) };
  }
  if (Object.prototype.hasOwnProperty.call(operand, 'state_ref')) {
    const ref = operand.state_ref;
    if (
      !ref
      || typeof ref !== 'object'
      || Array.isArray(ref)
      || typeof ref.entity_ref !== 'string'
      || !ref.entity_ref
      || typeof ref.property_ref !== 'string'
      || !ref.property_ref
      || !schemaProperty(document, ref.entity_ref, ref.property_ref)
    ) {
      throw new Error('Decision state_ref must resolve an exact Schema Property address');
    }
    return {
      state_ref: {
        entity_ref: ref.entity_ref,
        property_ref: ref.property_ref,
      },
    };
  }
  if (typeof operand.op === 'string') return normalizeDecisionPredicate(document, operand);
  throw new Error('Decision predicate operand requires literal, state_ref or nested expression');
}

function normalizeDecisionPredicate(document, predicate) {
  if (!predicate || typeof predicate !== 'object' || Array.isArray(predicate)) {
    throw new Error('Decision predicate must be an expression object');
  }
  const op = String(predicate.op ?? '');
  const comparisons = new Set(['eq', 'neq', 'lt', 'lte', 'gt', 'gte']);
  if (comparisons.has(op)) {
    return {
      op,
      left: normalizeDecisionOperand(document, predicate.left),
      right: normalizeDecisionOperand(document, predicate.right),
    };
  }
  if (op === 'and' || op === 'or') {
    if (!Array.isArray(predicate.args) || predicate.args.length < 2) {
      throw new Error(`Decision ${op} requires at least two args`);
    }
    return {
      op,
      args: predicate.args.map(arg => normalizeDecisionPredicate(document, arg)),
    };
  }
  if (op === 'not') {
    return {
      op,
      arg: normalizeDecisionPredicate(document, predicate.arg),
    };
  }
  throw new Error(`unsupported Decision predicate op: ${op || '(missing)'}`);
}

function setDecisionBranch(document, decision, linkRef, { name, condition = null, is_default = false } = {}) {
  if (decision?.item_type !== 'decision') throw new Error('Decision branch owner must be a Decision node');
  const link = document.links.find(candidate =>
    candidate.id === linkRef
    && candidate.link_type === 'flow'
    && candidate.source_ref === decision.id
  );
  if (!link) throw new Error('Decision branch must be an outgoing Flow Link');

  const branchName = String(name ?? '').trim();
  if (!branchName) throw new Error('Decision branch name must not be empty');

  const siblings = document.links.filter(candidate =>
    candidate.id !== link.id
    && candidate.link_type === 'flow'
    && candidate.source_ref === decision.id
  );
  if (siblings.some(candidate => decisionBranchName(document, candidate) === branchName)) {
    throw new Error(`Decision branch name already exists: ${branchName}`);
  }

  const normalizedCondition = is_default === true
    ? { default: true }
    : normalizeDecisionPredicate(document, condition);

  CanonicalLinkAdapter.updateCanonicalProperties(document, link.id, {
    branch_name: branchName,
    condition: normalizedCondition,
  });
  return link;
}

function addGraphLink(document, grammar, source, target, {
  source_anchor = null,
  target_anchor = null,
} = {}) {
  if (!canConnectGraphNodes(document, grammar, source, target)) {
    throw new Error('invalid FloatingGraph connection');
  }
  const linkType = graphLinkType(grammar);
  const duplicate = exactGraphLink(
    document,
    source.projection_ref,
    source.id,
    target.id,
    linkType,
  );
  if (duplicate) {
    CanonicalLinkAdapter.updateProjectionState(document, duplicate.id, {
      source_anchor: source_anchor ?? duplicate.source_anchor ?? null,
      target_anchor: target_anchor ?? duplicate.target_anchor ?? null,
    });
    return duplicate;
  }

  const link = CanonicalLinkAdapter.create(document, {
    projection_ref: source.projection_ref,
    source_record: source,
    target_record: target,
    link_type: linkType,
    source_anchor,
    target_anchor,
  });
  if (source.item_type === 'decision' && linkType === 'flow') {
    CanonicalLinkAdapter.updateCanonicalProperties(document, link.id, {
      branch_name: nextDecisionBranchName(document, source.id),
    });
  }
  return link;
}

function canConnectStateNode(document, grammar, source, target, { excludeLinkRef = null } = {}) {
  if (!source || !target || source.id === target.id) return false;
  if (!isStateNode(grammar, source)) return false;
  if (
    target.kind !== 'box'
    || target.role !== 'field'
    || !target.entity_ref
    || !target.property_ref
    || target.data?.semantic_targets?.value?.target_kind !== 'state_value'
  ) {
    return false;
  }
  if (!schemaProperty(document, target.entity_ref, target.property_ref)) return false;

  const linkType = stateLinkType(grammar);
  return !document.links.some(link =>
    link.id !== excludeLinkRef
    && link.source_ref === source.id
    && link.target_ref === target.id
    && link.link_type === linkType
  );
}

function connectStateNode(
  document,
  grammar,
  source,
  target,
  sourceAnchor = 'right',
  targetAnchor = null,
) {
  if (!canConnectStateNode(document, grammar, source, target)) return null;
  const resolvedTargetAnchor = targetAnchor ?? oppositeSide(sourceAnchor);
  return CanonicalLinkAdapter.create(document, {
    projection_ref: source.projection_ref === target.projection_ref ? source.projection_ref : null,
    source_record: source,
    target_record: target,
    link_type: stateLinkType(grammar),
    source_anchor: sourceAnchor,
    target_anchor: resolvedTargetAnchor,
  });
}

function addGraphSource(document, grammar, projection, sourceType, position = {}) {
  const definition = grammar?.item_types?.[sourceType];
  if (!definition || definition.node_class !== 'state') {
    throw new Error(`item type is not a Flowchart state node: ${sourceType}`);
  }
  if (!projection?.id || projection.type !== grammar.id) {
    throw new Error('Flowchart source requires its projection');
  }
  return SsvgModel.addItem(document, {
    ...(definition.defaults ?? {}),
    projection_ref: projection.id,
    parent_ref: projection.group_ref,
    item_type: sourceType,
    label: definition.defaults?.label ?? sourceType,
    anchors: definition.anchors,
    output_anchor: 'right',
    auto_align_enabled: true,
    x: Number(position.x ?? projection.origin?.[0] ?? 0),
    y: Number(position.y ?? projection.origin?.[1] ?? 0),
  });
}

function addGraphChild(document, grammar, source, childType, outputAnchor = 'right', position = {}) {
  const definition = grammar?.item_types?.[childType];
  if (!definition) throw new Error(`item type not defined by grammar: ${childType}`);

  const projection = document.projections.find(candidate => candidate.id === source.projection_ref);
  if (!projection) throw new Error(`projection not found for graph source: ${source.id}`);

  if (definition.node_class === 'state') {
    // Progressive authoring: source creation does not imply or require a
    // StateBind. Binding happens later against an explicit Schema VALUE target.
    return addGraphSource(document, grammar, projection, childType, position);
  }

  // FloatingGraph semantic topology is always an explicit LINK. parent_ref is
  // only SSVG primitive containment, so every graph node remains under GROUP.
  const child = SsvgModel.addItem(document, {
    ...(definition.defaults ?? {}),
    projection_ref: source.projection_ref,
    parent_ref: projection.group_ref,
    item_type: childType,
    label: definition.defaults?.label ?? childType,
    anchors: definition.anchors,
    output_anchor: outputAnchor,
    auto_align_enabled: true,
    x: Number(position.x ?? 0),
    y: Number(position.y ?? 0),
  });

  // Child creation is transactional. A rejected topology connection must
  // never leave a visible-but-unlinked editor ITEM behind; such an orphan is
  // outside the FloatingGraph child-group topology and destabilizes layout.
  const canonicalBefore = structuredClone(document.cw);
  const projectionStateBefore = structuredClone(document.link_projection_state ?? {});
  try {
    const link = connectGraphNodes(
      document,
      grammar,
      source,
      child,
      outputAnchor,
      oppositeSide(outputAnchor),
    );
    if (!link) throw new Error('FloatingGraph child creation requires a topology Link');
    return child;
  } catch (error) {
    SsvgModel.remove(document, child.id);
    document.cw = canonicalBefore;
    document.link_projection_state = projectionStateBefore;
    throw error;
  }
}

function connectGraphNodes(
  document,
  grammar,
  source,
  target,
  outputAnchor = 'right',
  targetAnchor = null,
) {
  if (!canConnectGraphNodes(document, grammar, source, target)) return null;

  const sourceAnchor = outputAnchor;
  const resolvedTargetAnchor = targetAnchor ?? oppositeSide(outputAnchor);
  const linkType = graphLinkType(grammar);

  const duplicate = exactGraphLink(
    document,
    source.projection_ref,
    source.id,
    target.id,
    linkType,
  );
  if (duplicate) {
    CanonicalLinkAdapter.updateProjectionState(document, duplicate.id, {
      source_anchor: sourceAnchor,
      target_anchor: resolvedTargetAnchor,
    });
    target.output_anchor = outputAnchor;
    return duplicate;
  }

  const plan = graphCapacityPlan(
    document,
    grammar,
    source,
    target,
    { source_anchor: sourceAnchor, target_anchor: resolvedTargetAnchor },
  );

  target.output_anchor = outputAnchor;

  if (plan.mode === 'replace' && plan.link) {
    CanonicalLinkAdapter.rewire(document, plan.link.id, {
      source_record: source,
      target_record: target,
    });
    CanonicalLinkAdapter.updateProjectionState(document, plan.link.id, {
      source_anchor: sourceAnchor,
      target_anchor: resolvedTargetAnchor,
    });
    return plan.link;
  }

  return addGraphLink(document, grammar, source, target, {
    source_anchor: sourceAnchor,
    target_anchor: resolvedTargetAnchor,
  });
}

function graphRewirePlan(document, grammar, linkRef, {
  source_ref = null,
  target_ref = null,
  source_anchor = null,
  target_anchor = null,
  output_anchor = null,
} = {}) {
  const link = document.links.find(candidate => candidate.id === linkRef);
  if (!link) throw new Error(`FloatingGraph LINK not found: ${linkRef}`);

  const linkType = graphLinkType(grammar);
  if (link.link_type !== linkType) {
    throw new Error('rewire target is not the active FloatingGraph topology LINK');
  }

  const map = SsvgModel.index(document);
  const source = map.get(source_ref ?? link.source_ref)?.record ?? null;
  const target = map.get(target_ref ?? link.target_ref)?.record ?? null;
  if (!canConnectGraphNodes(document, grammar, source, target, { excludeLinkRef: link.id })) {
    throw new Error('invalid FloatingGraph rewire');
  }

  const nextSourceAnchor = source_anchor ?? link.source_anchor ?? null;
  const nextTargetAnchor = target_anchor ?? link.target_anchor ?? null;
  const duplicate = exactGraphLink(
    document,
    link.projection_ref,
    source.id,
    target.id,
    linkType,
    link.id,
  );
  if (duplicate) {
    throw new Error('FloatingGraph rewire would create an exact duplicate LINK');
  }

  const capacity = graphCapacityPlan(
    document,
    grammar,
    source,
    target,
    {
      source_anchor: nextSourceAnchor,
      target_anchor: nextTargetAnchor,
      exclude_link_ref: link.id,
    },
  );

  return {
    link,
    source,
    target,
    source_anchor: nextSourceAnchor,
    target_anchor: nextTargetAnchor,
    output_anchor,
    replace_link_ref: capacity.mode === 'replace' ? capacity.link?.id ?? null : null,
  };
}

function canRewireGraphLink(document, grammar, linkRef, patch = {}) {
  try {
    return graphRewirePlan(document, grammar, linkRef, patch);
  } catch {
    return null;
  }
}

function rewireGraphLink(document, grammar, linkRef, patch = {}) {
  const plan = graphRewirePlan(document, grammar, linkRef, patch);

  if (plan.replace_link_ref && plan.replace_link_ref !== plan.link.id) {
    CanonicalLinkAdapter.remove(document, plan.replace_link_ref);
  }

  CanonicalLinkAdapter.rewire(document, plan.link.id, {
    source_record: plan.source,
    target_record: plan.target,
  });
  CanonicalLinkAdapter.updateProjectionState(document, plan.link.id, {
    source_anchor: plan.source_anchor,
    target_anchor: plan.target_anchor,
  });
  if (plan.output_anchor != null) plan.target.output_anchor = plan.output_anchor;
  return plan.link;
}

function addMatrixCell(document, grammar, matrix, row, column) {
  return SsvgModel.addBox(document, {
    ...boxDefaults(grammar, 'cell'),
    id: tempRef(`${matrix.id}:cell`),
    projection_ref: matrix.projection_ref,
    parent_ref: row.id,
    role: 'cell',
    row_ref: row.id,
    col_ref: column.id,
    label: '',
    anchors: [],
    data: {},
  });
}

function addMatrixRow(document, grammar, matrix) {
  const columns = SsvgModel.directBoxes(document, matrix.id, 'column');
  const row = SsvgModel.addBox(document, {
    ...boxDefaults(grammar, 'row'),
    id: tempRef(`${matrix.id}:row`),
    projection_ref: matrix.projection_ref,
    parent_ref: matrix.id,
    role: 'row',
  });

  for (const column of columns) addMatrixCell(document, grammar, matrix, row, column);

  const refMap = SsvgModel.reindexMatrix(document, matrix.id);
  return {
    refMap,
    row: SsvgModel.index(document).get(refMap.get(row.id) ?? row.id)?.record ?? null,
  };
}

function addMatrixColumn(document, grammar, matrix) {
  const column = SsvgModel.addBox(document, {
    ...boxDefaults(grammar, 'column'),
    id: tempRef(`${matrix.id}:column`),
    projection_ref: matrix.projection_ref,
    parent_ref: matrix.id,
    role: 'column',
  });

  const rows = SsvgModel.directBoxes(document, matrix.id, 'row');
  for (const row of rows) addMatrixCell(document, grammar, matrix, row, column);

  const refMap = SsvgModel.reindexMatrix(document, matrix.id);
  return {
    refMap,
    column: SsvgModel.index(document).get(refMap.get(column.id) ?? column.id)?.record ?? null,
  };
}

function matrixAxisEndpoint(record) {
  return CanonicalLinkAdapter.recordEndpointRef(record);
}

function bindMatrixAxis(document, axis, endpointRecord) {
  if (
    axis?.kind !== 'box'
    || !['row', 'column'].includes(axis.role)
    || !endpointRecord
    || endpointRecord.id === axis.id
  ) {
    throw new Error('Matrix axis binding requires ROW/COLUMN and an external endpoint representation');
  }

  const endpoint = CanonicalLinkAdapter.endpointForRecord(document, endpointRecord);
  axis.entity_ref = endpoint.owner.id;
  axis.property_ref = endpoint.kind === 'Property' ? endpoint.property.id : null;
  axis.label = endpointRecord.label ?? endpoint.owner.name ?? endpoint.owner.id;
  axis.data = {
    ...(axis.data ?? {}),
    matrix_endpoint_binding: {
      kind: endpoint.kind,
      entity_ref: endpoint.owner.id,
      property_ref: endpoint.kind === 'Property' ? endpoint.property.id : null,
      source_record_ref: endpointRecord.id,
      source_projection_ref: endpointRecord.projection_ref ?? null,
    },
  };
  return axis;
}

function matrixCellContext(document, cellRef, linkTypeRef = 'relation') {
  const map = SsvgModel.index(document);
  const found = map.get(cellRef);
  if (found?.kind !== 'box' || found.record.role !== 'cell') {
    throw new Error('Matrix cell context requires CELL BOX');
  }

  const cell = found.record;
  const row = map.get(cell.row_ref)?.record ?? null;
  const column = map.get(cell.col_ref)?.record ?? null;
  const sourceEndpoint = matrixAxisEndpoint(row);
  const targetEndpoint = matrixAxisEndpoint(column);
  const ready = Boolean(sourceEndpoint && targetEndpoint);
  const links = ready
    ? CanonicalLinkAdapter.canonicalLinksBetween(document, sourceEndpoint, targetEndpoint, linkTypeRef)
    : [];

  return {
    cell,
    row,
    column,
    source_endpoint: sourceEndpoint,
    target_endpoint: targetEndpoint,
    link_type_ref: linkTypeRef,
    ready,
    value: links.length > 0,
    links,
  };
}

function toggleMatrixCell(document, cellRef, linkTypeRef = 'relation') {
  SsvgModel.assertLinkType(linkTypeRef);
  const context = matrixCellContext(document, cellRef, linkTypeRef);
  if (!context.ready) {
    throw new Error('Matrix cell requires both row and column to be bound to canonical endpoints');
  }

  if (context.value) {
    for (const match of context.links) {
      CanonicalLinkAdapter.removeCanonical(document, match.owner.id, match.property.id);
    }
    return { ...matrixCellContext(document, cellRef, linkTypeRef), changed: 'removed' };
  }

  const canonical = CanonicalLinkAdapter.createCanonical(document, {
    source_record: context.row,
    target_record: context.column,
    link_type: linkTypeRef,
  });
  return {
    ...matrixCellContext(document, cellRef, linkTypeRef),
    changed: 'created',
    canonical_address: canonical.address,
  };
}

function nextSchemaFieldName(document, entityRef) {
  const entity = document.cw?.entities?.find(candidate => candidate.id === entityRef) ?? null;
  if (!entity) throw new Error(`Schema table canonical Entity does not resolve: ${entityRef}`);
  if (!Array.isArray(entity.properties)) entity.properties = [];
  const used = new Set(entity.properties.map(property => property.id));
  if (!used.has('field')) return 'field';
  let sequence = 2;
  while (used.has(`field_${sequence}`)) sequence += 1;
  return `field_${sequence}`;
}

function schemaEntity(document, entityRef) {
  return document.cw?.entities?.find(candidate => candidate.id === entityRef) ?? null;
}

function schemaProperty(document, entityRef, propertyRef) {
  return schemaEntity(document, entityRef)?.properties?.find(property => property.id === propertyRef) ?? null;
}

function schemaPropertyType(property) {
  return String(property?.value?.data_type_ref ?? '').trim();
}

function schemaRuntimeValue(document, record) {
  if (record?.role !== 'field' || !record.entity_ref || !record.property_ref) return undefined;
  return RuntimeState.get(document, record.entity_ref, record.property_ref);
}

function setSchemaRuntimeValue(document, record, value) {
  if (record?.role !== 'field' || !record.entity_ref || !record.property_ref) {
    throw new Error('Schema VALUE edit requires an exact canonical Property representation');
  }
  RuntimeState.set(document, record.entity_ref, record.property_ref, value);
  return value;
}

function clearSchemaRuntimeValue(document, record) {
  if (record?.role !== 'field' || !record.entity_ref || !record.property_ref) return false;
  return RuntimeState.remove(document, record.entity_ref, record.property_ref);
}

function setSchemaPropertyType(document, record, typeRef) {
  if (record?.role !== 'field' || !record.entity_ref || !record.property_ref) {
    throw new Error('Schema TYPE edit requires an exact canonical Property representation');
  }
  const nextType = String(typeRef ?? '').trim();
  if (!nextType) throw new Error('Schema TYPE must not be empty');
  const property = schemaProperty(document, record.entity_ref, record.property_ref);
  if (!property) throw new Error(`Schema Property does not resolve: ${record.entity_ref}/${record.property_ref}`);
  const value = property.value && typeof property.value === 'object' ? property.value : {};
  property.value = {
    ...value,
    data_type_ref: nextType,
    value: Object.prototype.hasOwnProperty.call(value, 'value') ? value.value : null,
    properties: value.properties && typeof value.properties === 'object' ? value.properties : {},
  };
  return property;
}

function rewriteExactSchemaPropertyAddress(value, entityRef, oldPropertyRef, newPropertyRef, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);

  if (
    !Array.isArray(value)
    && value.entity_ref === entityRef
    && value.property_ref === oldPropertyRef
  ) {
    value.property_ref = newPropertyRef;
  }

  const children = Array.isArray(value) ? value : Object.values(value);
  for (const child of children) {
    rewriteExactSchemaPropertyAddress(child, entityRef, oldPropertyRef, newPropertyRef, seen);
  }
}

function migrateSchemaPropertyIdentity(document, entityRef, oldPropertyRef, newPropertyRef) {
  const entity = schemaEntity(document, entityRef);
  if (!entity) throw new Error(`Schema Entity does not resolve: ${entityRef}`);
  const property = schemaProperty(document, entityRef, oldPropertyRef);
  if (!property) throw new Error(`Schema Property does not resolve: ${entityRef}/${oldPropertyRef}`);
  if (oldPropertyRef === newPropertyRef) return property;

  if (entity.properties.some(candidate => candidate !== property && candidate.id === newPropertyRef)) {
    throw new Error(`Schema Property id already exists: ${entityRef}/${newPropertyRef}`);
  }
  if (
    RuntimeState.has(document, entityRef, oldPropertyRef)
    && RuntimeState.has(document, entityRef, newPropertyRef)
  ) {
    throw new Error(`runtime VALUE target already exists: ${entityRef}/${newPropertyRef}`);
  }

  // Preflight above is the only failure point. From here the identity migration
  // is one transaction over canonical exact-address references and projection
  // records. Step 3 extends this same transaction with runtime VALUE-key moves.
  property.id = newPropertyRef;
  RuntimeState.migrate(document, entityRef, oldPropertyRef, newPropertyRef);

  for (const candidateEntity of document.cw?.entities ?? []) {
    for (const candidateProperty of candidateEntity.properties ?? []) {
      rewriteExactSchemaPropertyAddress(
        candidateProperty.value,
        entityRef,
        oldPropertyRef,
        newPropertyRef,
      );
    }
  }

  for (const collectionName of ['frames', 'groups', 'boxes', 'items', 'projections']) {
    for (const record of document[collectionName] ?? []) {
      rewriteExactSchemaPropertyAddress(
        record,
        entityRef,
        oldPropertyRef,
        newPropertyRef,
      );
    }
  }

  return property;
}

function renameSchemaRecord(document, record, label) {
  const nextLabel = String(label ?? '').trim();
  if (!nextLabel) throw new Error('Schema label must not be empty');

  if (record?.role === 'table' && record.entity_ref) {
    const entity = schemaEntity(document, record.entity_ref);
    if (!entity) throw new Error(`Schema Entity does not resolve: ${record.entity_ref}`);
    entity.name = nextLabel;
    record.label = nextLabel;
    return record;
  }

  if (record?.role === 'field' && record.entity_ref && record.property_ref) {
    const oldPropertyRef = record.property_ref;
    const property = migrateSchemaPropertyIdentity(
      document,
      record.entity_ref,
      oldPropertyRef,
      nextLabel,
    );
    record.property_ref = nextLabel;
    record.label = nextLabel;
    return record;
  }

  throw new Error('Schema rename target must be table Entity or field Property');
}

function removeSchemaField(document, fieldRef) {
  const map = SsvgModel.index(document);
  const found = map.get(fieldRef);
  const field = found?.record ?? null;
  if (found?.kind !== 'box' || field.role !== 'field' || !field.entity_ref || !field.property_ref) {
    throw new Error('Schema field delete requires an exact canonical Property representation');
  }

  const owner = schemaEntity(document, field.entity_ref);
  if (!owner) throw new Error(`Schema Entity does not resolve: ${field.entity_ref}`);
  const property = schemaProperty(document, field.entity_ref, field.property_ref);
  if (!property) throw new Error(`Schema Property does not resolve: ${field.entity_ref}/${field.property_ref}`);

  const endpoint = CanonicalLinkAdapter.propertyAddress(field.entity_ref, field.property_ref);
  CanonicalLinkAdapter.removeLinksForEndpoint(document, endpoint);
  owner.properties = owner.properties.filter(candidate => candidate.id !== field.property_ref);

  const row = map.get(field.parent_ref)?.record ?? null;
  const table = row?.parent_ref ? map.get(row.parent_ref)?.record ?? null : null;
  if (row?.role === 'row' && table?.role === 'table') {
    SsvgModel.remove(document, row.id);
    const refMap = SsvgModel.reindexSingleColumnTable(document, table.id);
    return { field, property, refMap };
  }

  SsvgModel.remove(document, field.id);
  return { field, property, refMap: new Map() };
}

function addSchemaField(document, grammar, table) {
  if (!table?.entity_ref) throw new Error('Schema table requires canonical entity_ref');
  const entity = document.cw?.entities?.find(candidate => candidate.id === table.entity_ref) ?? null;
  if (!entity) throw new Error(`Schema table canonical Entity does not resolve: ${table.entity_ref}`);
  if (!Array.isArray(entity.properties)) entity.properties = [];

  const propertyName = nextSchemaFieldName(document, table.entity_ref);
  const propertyRef = propertyName;
  entity.properties.push({
    id: propertyRef,
    property_type_ref: 'data',
    ruleset_ref: 'RULESET_DATA',
    status: 'unlocked',
    value: {
      data_type_ref: 'string',
      value: null,
      properties: {},
    },
  });

  const column = SsvgModel.directBoxes(document, table.id, 'column')[0] ?? null;
  const row = SsvgModel.addBox(document, {
    ...boxDefaults(grammar, 'row'),
    id: tempRef(`${table.id}:row`),
    projection_ref: table.projection_ref,
    parent_ref: table.id,
    role: 'row',
  });
  const field = SsvgModel.addBox(document, {
    ...boxDefaults(grammar, 'field'),
    id: tempRef(`${table.id}:field`),
    projection_ref: table.projection_ref,
    parent_ref: row.id,
    role: 'field',
    row_ref: row.id,
    col_ref: column?.id ?? SsvgModel.colRef(table.id, 0),
    entity_ref: table.entity_ref,
    property_ref: propertyRef,
    label: propertyName,
    data: {
      semantic_targets: {
        row: {
          target_kind: 'schema_property',
          semantic_class: 'relation',
        },
        value: {
          target_kind: 'state_value',
          semantic_class: 'state_bind',
        },
      },
    },
  });
  const refMap = SsvgModel.reindexSingleColumnTable(document, table.id);
  return {
    refMap,
    row: SsvgModel.index(document).get(refMap.get(row.id) ?? row.id)?.record ?? null,
    field: SsvgModel.index(document).get(refMap.get(field.id) ?? field.id)?.record ?? null,
  };
}

function timelineEntity(document, entityRef) {
  return document.cw?.entities?.find(candidate => candidate.id === entityRef) ?? null;
}

function nextTimelineEntityRef(document) {
  const used = new Set((document.cw?.entities ?? []).map(entity => entity.id));
  let sequence = 1;
  while (used.has(`timeline_entity_${String(sequence).padStart(4, '0')}`)) sequence += 1;
  return `timeline_entity_${String(sequence).padStart(4, '0')}`;
}

function createTimelineEntity(document, role = 'event') {
  if (!document.cw || typeof document.cw !== 'object') document.cw = { entities: [] };
  if (!Array.isArray(document.cw.entities)) document.cw.entities = [];
  const entity = {
    id: nextTimelineEntityRef(document),
    name: role === 'milestone' ? 'Milestone' : 'Event',
    entity_type_ref: 'generic',
    status: 'unlocked',
    properties: [],
  };
  document.cw.entities.push(entity);
  return entity;
}

function timelinePlacement(record) {
  const placement = record?.data?.timeline_placement ?? null;
  if (
    !placement
    || typeof placement !== 'object'
    || placement.entity_ref !== record.entity_ref
    || typeof placement.line_ref !== 'string'
  ) {
    return null;
  }
  return {
    entity_ref: placement.entity_ref,
    line_ref: placement.line_ref,
    position: Number(placement.position ?? 0),
    length: Number(placement.length ?? 0),
  };
}

function placeTimelineEntity(
  document,
  grammar,
  lane,
  entityRef,
  role = 'event',
  { position = null, length = null } = {},
) {
  if (!['event', 'milestone'].includes(role)) {
    throw new Error(`unsupported Timeline representation role: ${role}`);
  }
  if (lane?.role !== 'lane') throw new Error('Timeline placement requires a lane');
  const entity = timelineEntity(document, entityRef);
  if (!entity) throw new Error(`Timeline Entity does not resolve: ${entityRef}`);

  const siblings = SsvgModel.directBoxes(document, lane.id)
    .filter(record => ['event', 'milestone'].includes(record.role));
  const resolvedPosition = position == null ? siblings.length : Number(position);
  const resolvedLength = length == null ? (role === 'milestone' ? 0 : 1) : Number(length);
  if (!Number.isFinite(resolvedPosition)) throw new Error('Timeline position must be numeric');
  if (!Number.isFinite(resolvedLength) || resolvedLength < 0) throw new Error('Timeline length must be a non-negative number');

  return SsvgModel.addBox(document, {
    ...boxDefaults(grammar, role),
    id: tempRef(`${lane.id}:${role}`),
    projection_ref: lane.projection_ref,
    parent_ref: lane.id,
    role,
    entity_ref: entity.id,
    label: entity.name,
    data: {
      timeline_placement: {
        entity_ref: entity.id,
        line_ref: lane.id,
        position: resolvedPosition,
        length: resolvedLength,
      },
    },
  });
}

function renameTimelineRecord(document, record, {
  label,
  position = null,
  length = null,
} = {}) {
  if (record?.role === 'timeline') {
    const nextLabel = String(label ?? '').trim();
    if (!nextLabel) throw new Error('Timeline label must not be empty');
    record.label = nextLabel;
    return record;
  }

  if (!['event', 'milestone'].includes(record?.role) || !record.entity_ref) {
    throw new Error('Timeline edit target must be an Entity placement');
  }
  const entity = timelineEntity(document, record.entity_ref);
  if (!entity) throw new Error(`Timeline Entity does not resolve: ${record.entity_ref}`);
  const placement = timelinePlacement(record);
  if (!placement) throw new Error('Timeline placement state does not resolve');

  const nextLabel = String(label ?? '').trim();
  if (!nextLabel) throw new Error('Timeline Entity name must not be empty');
  const nextPosition = position === '' || position == null ? placement.position : Number(position);
  const nextLength = length === '' || length == null ? placement.length : Number(length);
  if (!Number.isFinite(nextPosition)) throw new Error('Timeline position must be numeric');
  if (!Number.isFinite(nextLength) || nextLength < 0) throw new Error('Timeline length must be a non-negative number');

  entity.name = nextLabel;
  record.label = nextLabel;
  record.data.timeline_placement = {
    entity_ref: entity.id,
    line_ref: placement.line_ref,
    position: nextPosition,
    length: nextLength,
  };
  return record;
}

function removeTimelineItem(document, recordRef) {
  const found = SsvgModel.index(document).get(recordRef);
  const record = found?.record ?? null;
  if (
    found?.kind !== 'box'
    || !['event', 'milestone'].includes(record?.role)
    || !record.entity_ref
  ) {
    throw new Error('Timeline item delete requires an Entity placement');
  }
  const entity = timelineEntity(document, record.entity_ref);
  if (!entity) throw new Error(`Timeline Entity does not resolve: ${record.entity_ref}`);

  // Deleting a projection placement must never delete the represented Entity
  // or its canonical Links. Other projections may still represent the same Entity.
  SsvgModel.remove(document, record.id);
  return { record, entity };
}

function addTimelineLane(document, grammar, timeline) {
  const nextLineNumber = SsvgModel.directBoxes(document, timeline.id, 'lane').length + 1;
  const lane = SsvgModel.addBox(document, {
    ...boxDefaults(grammar, 'lane'),
    id: tempRef(`${timeline.id}:lane`),
    projection_ref: timeline.projection_ref,
    parent_ref: timeline.id,
    role: 'lane',
    label: `LINE ${nextLineNumber}`,
  });
  const refMap = SsvgModel.reindexLinearBoxes(document, timeline.id, { role: 'lane', prefix: 'r' });
  return {
    refMap,
    lane: SsvgModel.index(document).get(refMap.get(lane.id) ?? lane.id)?.record ?? null,
  };
}

function addTimelineItem(document, grammar, lane, role) {
  const entity = createTimelineEntity(document, role);
  return placeTimelineEntity(document, grammar, lane, entity.id, role);
}


function setBoxStroke(document, boxRef, side, value) {
  const found = SsvgModel.index(document).get(boxRef);
  if (found?.kind !== 'box') throw new Error('SET_STROKE target must be BOX');
  if (!['top', 'right', 'bottom', 'left'].includes(side)) throw new Error(`unknown BOX stroke side: ${side}`);
  const normalized = SsvgModel.normalizeStroke({ [side]: value });
  found.record.stroke[side] = normalized[side];
  return found.record;
}

function setBoxStrokeAll(document, boxRef, value) {
  for (const side of ['top', 'right', 'bottom', 'left']) setBoxStroke(document, boxRef, side, value);
  return SsvgModel.index(document).get(boxRef).record;
}

export const SemanticCommands = Object.freeze({
  graphLinkType,
  stateLinkType,
  graphNodeClass,
  isStateNode,
  graphLinks,
  graphHasPath,
  canConnectGraphNodes,
  canAttachGraphChild,
  attachGraphChild,
  graphProfile,
  graphCapacityPlan,
  decisionBranchName,
  normalizeDecisionPredicate,
  setDecisionBranch,
  graphRewirePlan,
  canRewireGraphLink,
  canConnectStateNode,
  connectStateNode,
  addGraphSource,
  addGraphChild,
  connectGraphNodes,
  rewireGraphLink,
  addMatrixRow,
  addMatrixColumn,
  bindMatrixAxis,
  matrixCellContext,
  toggleMatrixCell,
  addSchemaField,
  addTableField: addSchemaField,
  schemaProperty,
  schemaPropertyType,
  schemaRuntimeValue,
  setSchemaRuntimeValue,
  clearSchemaRuntimeValue,
  setSchemaPropertyType,
  renameSchemaRecord,
  removeSchemaField,
  addTimelineLane,
  addTimelineItem,
  timelineEntity,
  timelinePlacement,
  placeTimelineEntity,
  renameTimelineRecord,
  removeTimelineItem,
  setBoxStroke,
  setBoxStrokeAll,
});
