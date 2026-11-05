// Shared editor reorder service.
//
// Owns reorder eligibility, pointer-driven target-index calculation and the
// reorder-specific projection-state reindex pass.

import { SsvgModel } from '../core/model.js';
import { DragGesture } from '../../websvg/editor/drag.js';

export class EditorReorder {
  constructor(editor) {
    this.editor = editor;
  }

  parentFor(record) {
    if (!record?.parent_ref) return null;
    if (record.layout?.reference === true) return null;

    const parent = this.editor.index().get(record.parent_ref)?.record;
    if (parent?.kind !== 'box') return null;
    return parent.layout?.movement === 'reorder_only' ? parent : null;
  }

  begin(record, event) {
    const editor = this.editor;
    const parent = this.parentFor(record);
    if (!parent) return null;

    event.preventDefault();
    event.stopPropagation();
    editor.closePalette();
    editor.selection.replaceRecords([record.id]);

    const point = editor.clientToWorld(event.clientX, event.clientY);
    editor.reorderDrag = {
      ref: record.id,
      parent_ref: parent.id,
      gesture: DragGesture.beginPointer({
        ref: record.id,
        kind: 'reorder',
        event,
        world: point,
        context: { parent_ref: parent.id },
        captureTarget: editor.canvas,
      }),
    };
    editor.render();
    return editor.reorderDrag;
  }

  targetIndex(parent, record, point) {
    const editor = this.editor;
    const map = editor.index();
    const axis = parent.layout?.direction === 'row' ? 'x' : 'y';
    const siblings = SsvgModel.childrenOf(editor.document, parent.id)
      .map(ref => map.get(ref)?.record)
      .filter(candidate => candidate?.kind === record.kind && candidate.id !== record.id)
      .filter(candidate => !candidate.layout?.reference);

    let targetIndex = siblings.length;
    for (let i = 0; i < siblings.length; i += 1) {
      const rect = editor.geometry.get(siblings[i].id);
      if (!rect) continue;
      const midpoint = axis === 'x' ? rect.x : rect.y;
      const value = axis === 'x' ? point.x : point.y;
      if (value < midpoint) {
        targetIndex = i;
        break;
      }
    }
    return targetIndex;
  }

  reindex(parent, record) {
    const editor = this.editor;
    if (parent.role === 'matrix' && record.role === 'row') {
      return SsvgModel.reindexMatrix(editor.document, parent.id);
    }
    if (parent.role === 'table' && record.role === 'row') {
      return SsvgModel.reindexSingleColumnTable(editor.document, parent.id);
    }
    if (parent.role === 'timeline' && record.role === 'lane') {
      return SsvgModel.reindexLinearBoxes(
        editor.document,
        parent.id,
        { role: 'lane', prefix: 'r' },
      );
    }
    return new Map();
  }

  update(event) {
    const editor = this.editor;
    const drag = editor.reorderDrag;
    if (!drag) return false;

    const map = editor.index();
    const parent = map.get(drag.parent_ref)?.record;
    const record = map.get(drag.ref)?.record;
    if (!parent || !record) return false;

    const point = editor.clientToWorld(event.clientX, event.clientY);
    DragGesture.movementPointer(drag.gesture, event, { world: point, threshold: 0 });

    const targetIndex = this.targetIndex(parent, record, point);
    if (record.kind === 'box') SsvgModel.reorderBox(editor.document, record.id, targetIndex);
    else SsvgModel.reorderItem(editor.document, record.id, targetIndex);

    editor.applyRefMap(this.reindex(parent, record));
    editor.render();
    return true;
  }
}
