// Shared editor canvas/window interaction lifecycle.
//
// Owns generic event binding and dispatch for the editor surface. Projection
// semantics remain in editor/projection capabilities; this service only routes
// browser gestures into shared editor operations.

import { DragGesture } from '../core/drag.js';
import { SsvgModel } from '../core/model.js';
import { ProjectionRegistry } from '../projections/index.js';

export class EditorInteraction {
  constructor(editor) {
    this.editor = editor;
    this.bound = false;
  }

  bind() {
    if (this.bound) return;
    this.bound = true;

    const editor = this.editor;
    const canvas = editor.canvas;

    canvas.addEventListener('dblclick', event => {
      if (event.target !== canvas) return;
      event.preventDefault();
      if (editor.activeViewRef !== 'all') {
        editor.setStatus('New Parents are created in All');
        return;
      }
      const origin = editor.clientToWorld(event.clientX, event.clientY);
      editor.showPalette(
        event.clientX,
        event.clientY,
        'New Parent',
        ProjectionRegistry.list().map(projection => ({
          id: projection.id,
          label: projection.label,
        })),
        choice => editor.addProjection(choice.id, origin),
      );
    });

    canvas.addEventListener('wheel', event => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const before = editor.clientToWorld(event.clientX, event.clientY);
      const factor = Math.exp(-event.deltaY * 0.0012);
      editor.view.zoom = Math.max(0.2, Math.min(4, editor.view.zoom * factor));
      const afterScreenX = before.x * editor.view.zoom + editor.view.x;
      const afterScreenY = before.y * editor.view.zoom + editor.view.y;
      editor.view.x += event.clientX - rect.left - afterScreenX;
      editor.view.y += event.clientY - rect.top - afterScreenY;
      editor.render();
    }, { passive: false });

    canvas.addEventListener('pointerdown', event => {
      if (
        event.target.closest?.('.ssvg-item')
        || event.target.closest?.('.ssvg-box')
        || event.target.closest?.('.ssvg-anchor')
        || event.target.closest?.('.ssvg-link-hit')
        || event.target.closest?.('.ssvg-link-endpoint')
        || event.target.closest?.('.ssvg-child-group-handle')
        || event.target.closest?.('.ssvg-projection-label')
      ) return;

      editor.closePalette();
      const point = editor.clientToWorld(event.clientX, event.clientY);
      editor.panDrag = {
        startX: editor.view.x,
        startY: editor.view.y,
        gesture: DragGesture.beginPointer({
          ref: 'viewport',
          kind: 'pan',
          event,
          world: point,
          captureTarget: canvas,
        }),
      };

      if (!event.ctrlKey && !event.shiftKey) {
        editor.selection.clearRecords();
        editor.selection.clearLink();
      }
      editor.hoverAnchorId = null;
      editor.render();
    });

    canvas.addEventListener('pointermove', event => {
      if (editor.childGroupDrag || editor.drag?.mode === 'auto_align_child') {
        return;
      }
      if (editor.linkEndpointDrag) {
        editor.updateLinkEndpointDrag(event);
        return;
      }
      if (editor.anchorDrag) {
        editor.updateAnchorDrag(event);
        return;
      }
      if (editor.reorderDrag) {
        editor.updateReorderDrag(event);
        return;
      }
      if (editor.drag) {
        this.updateRecordOrProjectionDrag(event);
        return;
      }
      if (editor.panDrag) {
        this.updatePan(event);
        return;
      }
      editor.updatePassiveAnchorHover(event);
    });

    const end = () => {
      if (editor.linkEndpointDrag) editor.finishLinkEndpointDrag();
      if (editor.anchorDrag) editor.finishAnchorDrag();
      if (editor.drag?.mode === 'projection') editor.persistActiveViewPlacements();
      editor.drag = null;
      editor.reorderDrag = null;
      editor.panDrag = null;
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    window.addEventListener('pointermove', event => {
      if (editor.childGroupDrag) editor.updateChildGroupDrag(event);
      else if (editor.drag?.mode === 'auto_align_child') editor.updateAutoAlignChildDrag(event);
    });
    const finishWindowReplaceableDrag = () => {
      if (editor.childGroupDrag) editor.finishChildGroupDrag();
      if (editor.drag?.mode === 'auto_align_child') editor.finishAutoAlignChildDrag();
    };
    window.addEventListener('pointerup', finishWindowReplaceableDrag);
    window.addEventListener('pointercancel', finishWindowReplaceableDrag);

    canvas.addEventListener('pointerleave', () => {
      if (!editor.anchorDrag && !editor.linkEndpointDrag && !editor.childGroupDrag) {
        editor.hoverAnchorId = null;
        editor.render();
      }
    });

    canvas.addEventListener('keydown', event => {
      editor.commands.handleKeydown(event);
    });
    window.addEventListener('keyup', event => {
      editor.commands.handleKeyup(event);
    });
  }

  updateRecordOrProjectionDrag(event) {
    const editor = this.editor;
    const point = editor.clientToWorld(event.clientX, event.clientY);
    const wasStarted = editor.drag.started;
    const move = DragGesture.movementPointer(editor.drag.gesture, event, { world: point });
    if (!move) return;

    editor.drag.started = editor.drag.gesture.started;
    if (!wasStarted && editor.drag.started) {
      editor.closePalette();
      editor.selection.replaceRecords([editor.drag.ref]);
    }

    if (editor.drag.mode === 'projection') {
      const projection = editor.document.projections.find(
        candidate => candidate.id === editor.drag.projection_ref,
      );
      if (projection) {
        projection.origin = [
          editor.drag.start_origin_x + move.delta.x,
          editor.drag.start_origin_y + move.delta.y,
        ];
      }
    } else {
      const target = DragGesture.targetPoint(move);
      SsvgModel.moveItem(editor.document, editor.drag.ref, target.x, target.y);
    }
    editor.render();
  }

  updatePan(event) {
    const editor = this.editor;
    const point = editor.clientToWorld(event.clientX, event.clientY);
    const move = DragGesture.movementPointer(editor.panDrag.gesture, event, {
      world: point,
      threshold: 0,
    });
    if (!move) return;
    editor.view.x = editor.panDrag.startX + move.client_delta.x;
    editor.view.y = editor.panDrag.startY + move.client_delta.y;
    editor.render();
  }
}
