// Shared editor position policy.
//
// This is the single authority for how drag/layout mode changes update
// projection geometry state. Canonical CW semantics never derive from these
// coordinates.

import { SsvgModel } from '../core/model.js';
import { AutoAlignGraph } from '../core/auto_align_graph.js';
import { ProjectionRegistry } from '../projections/index.js';

export class EditorPosition {
  constructor(editor) {
    this.editor = editor;
  }

  snapshotAutoAlignedGeometry() {
    const editor = this.editor;
    for (const projection of editor.document.projections) {
      const grammar = ProjectionRegistry.get(projection.type);
      if (!grammar.auto_align) continue;

      for (const item of editor.document.items.filter(
        candidate => candidate.projection_ref === projection.id
      )) {
        const rect = editor.geometry.get(item.id);
        if (!rect) continue;
        item.x = Number(rect.x);
        item.y = Number(rect.y);
      }
    }
  }

  syncOriginsFromManualGeometry() {
    const editor = this.editor;
    for (const projection of editor.document.projections) {
      const grammar = ProjectionRegistry.get(projection.type);
      if (!grammar.auto_align || !projection.root_ref) continue;

      const root = editor.index().get(projection.root_ref)?.record;
      const rect = root ? editor.geometry.get(root.id) : null;
      if (!root || !rect) continue;
      projection.origin = [Number(rect.x), Number(rect.y)];
    }
  }

  toggleAutoAlign() {
    const editor = this.editor;
    const enabling = editor.autoAlignEnabled !== true;

    // Resolve the currently visible/manual geometry before changing which
    // position representation the renderer reads.
    editor.computeGeometry();
    if (enabling) this.syncOriginsFromManualGeometry();
    else this.snapshotAutoAlignedGeometry();

    editor.autoAlignEnabled = enabling;
    for (const projection of editor.document.projections) {
      const grammar = ProjectionRegistry.get(projection.type);
      if (grammar.auto_align) projection.auto_align_enabled = enabling;
    }

    editor.updateAutoAlignButton();
    editor.render();
    editor.setStatus(`auto align ${enabling ? 'enabled' : 'disabled'}`);
    return enabling;
  }

  masterDragMode(record, projection, grammar) {
    if (!projection || !this.editor.isMasterNode(record)) return null;

    // In manual graph mode render geometry comes from ITEM x/y. Moving only
    // projection.origin would be invisible until auto-align was enabled again.
    if (
      record?.kind === 'item'
      && grammar?.auto_align
      && !this.editor.projectionAutoAlignEnabled(projection)
    ) {
      return 'item';
    }
    return 'projection';
  }

  beginProjectionDrag(projection) {
    const editor = this.editor;
    const grammar = ProjectionRegistry.get(projection.type);
    const usesOrigin = editor.document.boxes.some(
      box => box.projection_ref === projection.id
    ) || (grammar.auto_align && editor.projectionAutoAlignEnabled(projection));

    return {
      start_origin_x: Number(projection.origin?.[0] ?? 0),
      start_origin_y: Number(projection.origin?.[1] ?? 0),
      manual_items: usesOrigin
        ? null
        : editor.document.items
            .filter(item => item.projection_ref === projection.id)
            .map(item => ({ ref: item.id, x: Number(item.x), y: Number(item.y) })),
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

    if (Array.isArray(drag.manual_items)) {
      const map = editor.index();
      for (const start of drag.manual_items) {
        const record = map.get(start.ref)?.record;
        if (record?.kind !== 'item') continue;
        record.x = start.x + move.delta.x;
        record.y = start.y + move.delta.y;
      }
    }
    return true;
  }

  beginChildGroupDrag(projection, groupState) {
    if (this.editor.projectionAutoAlignEnabled(projection)) {
      return { manual_items: null };
    }

    const map = this.editor.index();
    return {
      manual_items: (groupState.subtree_refs ?? [])
        .map(ref => map.get(ref)?.record)
        .filter(record => record?.kind === 'item')
        .map(record => ({
          ref: record.id,
          x: Number(record.x ?? 0),
          y: Number(record.y ?? 0),
        })),
    };
  }

  updateChildGroupDrag(drag, move) {
    if (!Array.isArray(drag?.manual_items)) return;
    const map = this.editor.index();
    for (const start of drag.manual_items) {
      const record = map.get(start.ref)?.record;
      if (record?.kind !== 'item') continue;
      record.x = start.x + move.delta.x;
      record.y = start.y + move.delta.y;
    }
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
