// Shared editor position policy.
//
// This is the single authority for how drag/layout mode changes update
// projection geometry state. Canonical CW semantics never derive from these
// coordinates.

import { AutoAlignGraph } from '../core/auto_align_graph.js';
import { ProjectionRegistry } from '../projections/index.js';

export class EditorPosition {
  constructor(editor) {
    this.editor = editor;
  }

  masterDragMode(record, projection) {
    if (!projection || !this.editor.isMasterNode(record)) return null;
    return 'projection';
  }

  beginProjectionDrag(projection) {
    return {
      start_origin_x: Number(projection.origin?.[0] ?? 0),
      start_origin_y: Number(projection.origin?.[1] ?? 0),
    };
  }

  updateProjectionDrag(drag, move) {
    const editor = this.editor;
    const projection = editor.document.projections.find(
      candidate => candidate.id === drag.projection_ref
    );
    if (!projection) return false;

    projection.origin = [
      Number(drag.start_origin_x ?? 0) + move.delta.x,
      Number(drag.start_origin_y ?? 0) + move.delta.y,
    ];

    return true;
  }

  beginChildGroupDrag() {
    // Layout-handle movement has one authority: child_group_position.
    return {};
  }

  updateChildGroupDrag() {
    // AutoAlignDrag.updateChildGroup already applies the complete transform.
  }

  beginItemDrag(record, projection, grammar) {
    const editor = this.editor;
    const map = editor.index();
    const refs = [record.id];

    if (projection && grammar?.graph) {
      const items = AutoAlignGraph.projectionItems(editor.document, projection);
      const parentByChild = AutoAlignGraph.parentMap(
        editor.document,
        projection,
        grammar,
        items,
      );
      const childrenByParent = AutoAlignGraph.childrenByParent(items, parentByChild);
      const queue = [record.id];
      const seen = new Set();

      while (queue.length) {
        const ref = queue.shift();
        if (seen.has(ref)) continue;
        seen.add(ref);
        for (const child of childrenByParent.get(ref) ?? []) queue.push(child.id);
      }

      refs.splice(0, refs.length, ...seen);
    }

    const manualItems = refs
      .map(ref => map.get(ref)?.record)
      .filter(candidate => candidate?.kind === 'item')
      .map(candidate => ({
        ref: candidate.id,
        x: Number(candidate.x ?? 0),
        y: Number(candidate.y ?? 0),
      }));

    const rootStart = manualItems.find(candidate => candidate.ref === record.id);
    return {
      manual_items: manualItems,
      start_x: Number(rootStart?.x ?? record.x ?? 0),
      start_y: Number(rootStart?.y ?? record.y ?? 0),
    };
  }

  updateItemDrag(drag, move) {
    const target = move
      ? {
          x: move.to.x - Number(move.offset?.x ?? 0),
          y: move.to.y - Number(move.offset?.y ?? 0),
        }
      : null;
    if (!target) return false;

    if (Array.isArray(drag?.manual_items) && drag.manual_items.length) {
      const dx = target.x - Number(drag.start_x ?? 0);
      const dy = target.y - Number(drag.start_y ?? 0);
      const map = this.editor.index();
      for (const start of drag.manual_items) {
        const record = map.get(start.ref)?.record;
        if (record?.kind !== 'item') continue;
        record.x = start.x + dx;
        record.y = start.y + dy;
      }
      return true;
    }

    SsvgModel.moveItem(this.editor.document, drag.ref, target.x, target.y);
    return true;
  }
}
