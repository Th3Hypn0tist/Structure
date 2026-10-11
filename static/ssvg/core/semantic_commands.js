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

function addGraphChild(document, grammar, source, childType, linkType, outputAnchor = 'right', position = {}) {
  const definition = grammar?.item_types?.[childType];
  if (!definition) throw new Error(`item type not defined by grammar: ${childType}`);

  const projection = document.projections.find(candidate => candidate.id === source.projection_ref);
  if (!projection) throw new Error(`projection not found for graph source: ${source.id}`);

  const structuralParentRef = linkType === 'parent' ? source.id : projection.group_ref;
  const child = SsvgModel.addItem(document, {
    ...(definition.defaults ?? {}),
    projection_ref: source.projection_ref,
    parent_ref: structuralParentRef,
    item_type: childType,
    label: definition.defaults?.label ?? childType,
    anchors: definition.anchors,
    output_anchor: outputAnchor,
    x: Number(position.x ?? 0),
    y: Number(position.y ?? 0),
  });

  if (linkType !== 'parent') {
    SsvgModel.addLink(document, {
      projection_ref: source.projection_ref,
      source_ref: source.id,
      target_ref: child.id,
      link_type: linkType,
    });
  }

  return child;
}

function connectGraphNodes(document, source, target, linkType, outputAnchor = 'right') {
  if (source.id === target.id) return null;

  if (linkType === 'parent') {
    if (target.parent_ref === source.id) {
      target.output_anchor = outputAnchor;
      return target;
    }
    const moved = SsvgModel.reparentItem(document, target.id, source.id);
    moved.output_anchor = outputAnchor;
    return moved;
  }

  const duplicate = document.links.find(link =>
    link.projection_ref === source.projection_ref
    && link.source_ref === source.id
    && link.target_ref === target.id
    && link.link_type === linkType
  );
  target.output_anchor = outputAnchor;
  if (duplicate) return duplicate;

  return SsvgModel.addLink(document, {
    projection_ref: source.projection_ref,
    source_ref: source.id,
    target_ref: target.id,
    link_type: linkType,
  });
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
  addGraphChild,
  connectGraphNodes,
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
