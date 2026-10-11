import { SsvgModel } from './model.js';

function tempRef(prefix) {
  return `${prefix}:tmp:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
}

function boxDefaults(grammar, role) {
  const definition = grammar?.box_types?.[role];
  if (!definition) throw new Error(`box role not defined by grammar: ${role}`);
  return definition.defaults ?? {};
}

function addHierarchyChild(document, grammar, parent, childType = 'node', outputAnchor = 'right') {
  const definition = grammar?.item_types?.[childType];
  if (!definition) throw new Error(`item type not defined by grammar: ${childType}`);
  return SsvgModel.addItem(document, {
    ...(definition.defaults ?? {}),
    projection_ref: parent.projection_ref,
    parent_ref: parent.id,
    item_type: childType,
    label: definition.defaults?.label ?? childType,
    anchors: definition.anchors,
    output_anchor: outputAnchor,
  });
}

function setHierarchyLinkType(document, childRef, linkType) {
  SsvgModel.assertLinkType(linkType);
  const found = SsvgModel.index(document).get(childRef);
  if (found?.kind !== 'item') throw new Error('hierarchy link type target must be ITEM');
  found.record.parent_link_type = linkType;
  return found.record;
}

function reparentHierarchyTarget(document, source, target) {
  if (source.id === target.id) return source;
  if (source.parent_ref === target.id) return source;
  return SsvgModel.reparentItem(document, source.id, target.id);
}

function graphLinkType(grammar) {
  const linkType = grammar?.graph?.topology_link_type ?? grammar?.graph?.link_type ?? null;
  if (!linkType) throw new Error('FloatingGraph grammar requires graph.topology_link_type');
  return linkType;
}

function graphLinks(document, projectionRef, linkType) {
  return document.links.filter(link =>
    link.projection_ref === projectionRef
    && link.link_type === linkType
  );
}

function graphHasPath(document, projectionRef, linkType, sourceRef, targetRef) {
  if (sourceRef === targetRef) return true;
  const outgoing = new Map();
  for (const link of graphLinks(document, projectionRef, linkType)) {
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

function canConnectGraphNodes(document, grammar, source, target) {
  if (!source || !target || source.id === target.id) return false;
  if (source.projection_ref !== target.projection_ref) return false;
  const linkType = graphLinkType(grammar);
  if (grammar?.graph?.acyclic === true && graphHasPath(document, source.projection_ref, linkType, target.id, source.id)) {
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

function topologyIncidentLinks(document, grammar, record, direction) {
  const linkType = graphLinkType(grammar);
  return graphLinks(document, record.projection_ref, linkType).filter(link =>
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
  { source_anchor = null, target_anchor = null } = {},
) {
  const sourceLinks = topologyIncidentLinks(document, grammar, source, 'output');
  const targetLinks = topologyIncidentLinks(document, grammar, target, 'input');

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
    if (source_anchor != null) duplicate.source_anchor = source_anchor;
    if (target_anchor != null) duplicate.target_anchor = target_anchor;
    return duplicate;
  }

  return SsvgModel.addLink(document, {
    projection_ref: source.projection_ref,
    source_ref: source.id,
    target_ref: target.id,
    link_type: linkType,
    source_anchor,
    target_anchor,
  });
}

function addGraphChild(document, grammar, source, childType, outputAnchor = 'right', position = {}) {
  const definition = grammar?.item_types?.[childType];
  if (!definition) throw new Error(`item type not defined by grammar: ${childType}`);

  const projection = document.projections.find(candidate => candidate.id === source.projection_ref);
  if (!projection) throw new Error(`projection not found for graph source: ${source.id}`);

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
    x: Number(position.x ?? 0),
    y: Number(position.y ?? 0),
  });

  connectGraphNodes(
    document,
    grammar,
    source,
    child,
    outputAnchor,
    oppositeSide(outputAnchor),
  );
  return child;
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
    duplicate.source_anchor = sourceAnchor;
    duplicate.target_anchor = resolvedTargetAnchor;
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
    plan.link.source_ref = source.id;
    plan.link.target_ref = target.id;
    plan.link.source_anchor = sourceAnchor;
    plan.link.target_anchor = resolvedTargetAnchor;
    return plan.link;
  }

  return addGraphLink(document, grammar, source, target, {
    source_anchor: sourceAnchor,
    target_anchor: resolvedTargetAnchor,
  });
}

function rewireGraphLink(document, grammar, linkRef, {
  source_ref = null,
  target_ref = null,
  source_anchor = null,
  target_anchor = null,
  output_anchor = null,
} = {}) {
  const link = document.links.find(candidate => candidate.id === linkRef);
  if (!link) throw new Error(`FloatingGraph LINK not found: ${linkRef}`);

  const linkType = graphLinkType(grammar);
  if (link.link_type !== linkType) throw new Error('rewire target is not the active FloatingGraph topology LINK');

  const map = SsvgModel.index(document);
  const source = map.get(source_ref ?? link.source_ref)?.record ?? null;
  const target = map.get(target_ref ?? link.target_ref)?.record ?? null;
  if (!canConnectGraphNodes(document, grammar, source, target)) {
    throw new Error('invalid FloatingGraph rewire');
  }

  const duplicate = exactGraphLink(
    document,
    link.projection_ref,
    source.id,
    target.id,
    linkType,
    link.id,
  );
  if (duplicate) return duplicate;

  link.source_ref = source.id;
  link.target_ref = target.id;
  if (source_anchor != null) link.source_anchor = source_anchor;
  if (target_anchor != null) link.target_anchor = target_anchor;
  if (output_anchor != null) target.output_anchor = output_anchor;
  return link;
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
    data: { value: false },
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

function toggleMatrixCell(document, cellRef) {
  const found = SsvgModel.index(document).get(cellRef);
  if (found?.kind !== 'box' || found.record.role !== 'cell') {
    throw new Error('TOGGLE_MATRIX_CELL target must be matrix CELL BOX');
  }
  found.record.data = { value: found.record.data?.value !== true };
  return found.record;
}

function addTableField(document, grammar, table) {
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
  });
  const refMap = SsvgModel.reindexSingleColumnTable(document, table.id);
  return {
    refMap,
    row: SsvgModel.index(document).get(refMap.get(row.id) ?? row.id)?.record ?? null,
    field: SsvgModel.index(document).get(refMap.get(field.id) ?? field.id)?.record ?? null,
  };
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
  const item = SsvgModel.addBox(document, {
    ...boxDefaults(grammar, role),
    id: tempRef(`${lane.id}:${role}`),
    projection_ref: lane.projection_ref,
    parent_ref: lane.id,
    role,
  });
  return item;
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
  addHierarchyChild,
  reparentHierarchyTarget,
  graphLinkType,
  graphLinks,
  graphHasPath,
  canConnectGraphNodes,
  graphProfile,
  graphCapacityPlan,
  addGraphChild,
  connectGraphNodes,
  rewireGraphLink,
  setHierarchyLinkType,
  addMatrixRow,
  addMatrixColumn,
  toggleMatrixCell,
  addTableField,
  addTimelineLane,
  addTimelineItem,
  setBoxStroke,
  setBoxStrokeAll,
});
