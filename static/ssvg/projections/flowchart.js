import { SsvgModel } from '../core/model.js';

export const FlowchartProjection = Object.freeze({
  id: 'flowchart',
  label: 'Flowchart',
  item_types: {
    terminal: { anchors: ['top', 'right', 'bottom', 'left'], allowed_children: [] },
    process: { anchors: ['top', 'right', 'bottom', 'left'], allowed_children: [] },
    decision: { anchors: ['top', 'right', 'bottom', 'left'], allowed_children: [] },
  },
  seed(document, projection) {
    const [ox, oy] = projection.origin;
    const start = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'terminal', label: 'Start', x: ox, y: oy - 130, w: 140, h: 46,
    });
    const process = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'process', label: 'Process', x: ox, y: oy, w: 170, h: 54,
    });
    const decision = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'decision', label: 'Decision?', x: ox, y: oy + 135, w: 150, h: 82,
    });
    const yes = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'terminal', label: 'Done', x: ox + 210, y: oy + 135, w: 130, h: 46,
    });
    for (const [a, b, label] of [[start, process, ''], [process, decision, ''], [decision, yes, 'yes']]) {
      SsvgModel.addLink(document, { projection_ref: projection.id, source_ref: a.id, target_ref: b.id, link_type: 'flow', label });
    }
    return start.id;
  },
  defaultChildType() { return 'process'; },
});
