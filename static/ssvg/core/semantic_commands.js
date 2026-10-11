import { SsvgModel } from './model.js';

function tempRef(prefix) {
  return `${prefix}:tmp:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
}

function boxDefaults(grammar, role) {
  const definition = grammar?.box_types?.[role];
  if (!definition) throw new Error(`box role not defined by grammar: ${role}`);
  return definition.defaults ?? {};
}

function addHierarchyChild(document, grammar, parent, childType = 'node') {
  const definition = grammar?.item_types?.[childType];
  if (!definition) throw new Error(`item type not defined by grammar: ${childType}`);
  return SsvgModel.addItem(document, {
    ...(definition.defaults ?? {}),
    projection_ref: parent.projection_ref,
    parent_ref: parent.id,
    item_type: childType,
    label: definition.defaults?.label ?? childType,
    anchors: definition.anchors,
  });
}

function reparentHierarchyTarget(document, source, target) {
  if (source.id === target.id) return source;
  if (source.parent_ref === target.id) return source;
  return SsvgModel.reparentItem(document, source.id, target.id);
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

  for (const column of columns) {
    SsvgModel.addBox(document, {
      ...boxDefaults(grammar, 'cell'),
      id: tempRef(`${matrix.id}:cell`),
      projection_ref: matrix.projection_ref,
      parent_ref: row.id,
      role: 'cell',
      row_ref: row.id,
      col_ref: column.id,
      label: '',
    });
  }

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
  for (const row of rows) {
    SsvgModel.addBox(document, {
      ...boxDefaults(grammar, 'cell'),
      id: tempRef(`${matrix.id}:cell`),
      projection_ref: matrix.projection_ref,
      parent_ref: row.id,
      role: 'cell',
      row_ref: row.id,
      col_ref: column.id,
      label: '',
    });
  }

  const refMap = SsvgModel.reindexMatrix(document, matrix.id);
  return {
    refMap,
    column: SsvgModel.index(document).get(refMap.get(column.id) ?? column.id)?.record ?? null,
  };
}

function addTableField(document, grammar, table) {
  const field = SsvgModel.addBox(document, {
    ...boxDefaults(grammar, 'field'),
    id: tempRef(`${table.id}:field`),
    projection_ref: table.projection_ref,
    parent_ref: table.id,
    role: 'field',
  });
  const refMap = SsvgModel.reindexLinearBoxes(document, table.id, { role: 'field', prefix: 'r' });
  return {
    refMap,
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

export const SemanticCommands = Object.freeze({
  addHierarchyChild,
  reparentHierarchyTarget,
  addMatrixRow,
  addMatrixColumn,
  addTableField,
  addTimelineLane,
  addTimelineItem,
});
