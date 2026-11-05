// Shared editor render controls.
//
// Owns generic operation/add/reorder affordances. Projection semantics only
// provide operation/control metadata and callbacks through the editor.

import { svg } from '../../websvg/svg.js';

export class EditorControls {
  constructor(editor) {
    this.editor = editor;
  }

  renderOperationControls(group, record, rect) {
    const editor = this.editor;
    for (const [operationId, operation] of Object.entries(editor.operationsFor(record))) {
      const control = operation?.control;
      if (!control) continue;

      let cx = rect.w / 2 - 15;
      let cy = rect.h / 2 - 12;
      if (control.position === 'top-right') cy = -rect.h / 2 + 12;
      if (control.position === 'bottom-left') cx = -rect.w / 2 + 15;
      if (control.position === 'top-left') {
        cx = -rect.w / 2 + 15;
        cy = -rect.h / 2 + 12;
      }

      const op = svg('g', {
        class: 'ssvg-operation-control',
        'data-operation': operationId,
        'data-record-ref': record.id,
        transform: `translate(${cx} ${cy})`,
      });
      op.append(svg('rect', {
        class: 'ssvg-operation-control-bg',
        x: -12,
        y: -9,
        width: 24,
        height: 18,
        rx: 7,
        ry: 7,
      }));
      const label = svg('text', {
        class: 'ssvg-operation-control-label',
        x: 0,
        y: 1,
      });
      label.textContent = control.label ?? operationId;
      op.append(label);

      op.addEventListener('pointerdown', event => {
        event.preventDefault();
        event.stopPropagation();
      });
      op.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        editor.executeOperation(record, operationId);
      });
      group.append(op);
    }
  }

  renderAddControl(group, record, rect) {
    const editor = this.editor;
    const control = editor.addControlFor(record);
    if (!control) return;

    const cx = rect.w / 2 - 10;
    const cy = rect.h / 2 - 10;
    const plus = svg('g', {
      class: 'ssvg-add-control',
      'data-record-ref': record.id,
      transform: `translate(${cx} ${cy})`,
    });
    plus.append(
      svg('circle', {
        class: 'ssvg-add-control-bg',
        cx: 0,
        cy: 0,
        r: 9,
      }),
      svg('path', {
        class: 'ssvg-add-control-mark',
        d: 'M -4 0 H 4 M 0 -4 V 4',
      }),
    );
    plus.addEventListener('pointerdown', event => {
      event.preventDefault();
      event.stopPropagation();
    });
    plus.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      editor.createFromAddControl(record, control, event.clientX, event.clientY);
    });
    group.append(plus);
  }

  renderAutoAlignControl(group, record, rect) {
    const editor = this.editor;
    const projection = editor.projectionFor(record);
    const grammar = projection ? editor.grammarFor(record) : null;
    if (record?.kind !== 'item' || !grammar?.auto_align) return;

    const enabled = record.auto_align_enabled === true;
    const cx = rect.w / 2 - 10;
    const cy = -rect.h / 2 + 10;
    const control = svg('g', {
      class: `ssvg-auto-align-control${enabled ? ' enabled' : ' disabled'}`,
      'data-record-ref': record.id,
      'data-auto-align': String(enabled),
      transform: `translate(${cx} ${cy})`,
      role: 'button',
      'aria-label': `Auto Align ${enabled ? 'on' : 'off'}`,
    });
    control.append(
      svg('circle', {
        class: 'ssvg-auto-align-control-hit',
        cx: 0,
        cy: 0,
        r: 10,
      }),
      svg('circle', {
        class: 'ssvg-auto-align-control-ring',
        cx: 0,
        cy: 0,
        r: 5,
      }),
      svg('circle', {
        class: 'ssvg-auto-align-control-dot',
        cx: 0,
        cy: 0,
        r: 2,
      }),
    );
    control.addEventListener('pointerdown', event => {
      event.preventDefault();
      event.stopPropagation();
    });
    control.addEventListener('dblclick', event => {
      event.preventDefault();
      event.stopPropagation();
    });
    control.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      editor.toggleNodeAutoAlign(record);
    });
    group.append(control);
  }

  renderReorderHandle(group, record, rect) {
    const editor = this.editor;
    if (!editor.reorderOnlyParent(record)) return;

    const handle = svg('g', {
      class: 'ssvg-reorder-handle',
      'data-record-ref': record.id,
    });
    const hitWidth = 16;
    const visualWidth = 10;
    const visualHeight = Math.max(16, Math.min(22, rect.h - 8));
    const left = -rect.w / 2;
    const centerX = left + hitWidth / 2;

    handle.append(svg('rect', {
      class: 'ssvg-reorder-handle-hit',
      x: left,
      y: -rect.h / 2,
      width: hitWidth,
      height: rect.h,
    }));
    handle.append(svg('rect', {
      class: 'ssvg-reorder-handle-bg',
      x: centerX - visualWidth / 2,
      y: -visualHeight / 2,
      width: visualWidth,
      height: visualHeight,
      rx: 4,
      ry: 4,
    }));
    for (const offset of [-3, 0, 3]) {
      handle.append(svg('circle', {
        class: 'ssvg-reorder-handle-dot',
        cx: centerX,
        cy: offset,
        r: 1,
      }));
    }

    handle.addEventListener('pointerdown', event => editor.beginReorderDrag(record, event));
    group.append(handle);
  }
}
