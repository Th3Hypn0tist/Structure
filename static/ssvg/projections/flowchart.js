import { SsvgModel } from '../core/model.js';

const flowRules = {
  top: { add: ['process', 'decision', 'terminal'], link: true, link_type: 'flow', placement: 'top' },
  right: { add: ['process', 'decision', 'terminal'], link: true, link_type: 'flow', placement: 'right' },
  bottom: { add: ['process', 'decision', 'terminal'], link: true, link_type: 'flow', placement: 'bottom' },
  left: { add: ['process', 'decision', 'terminal'], link: true, link_type: 'flow', placement: 'left' },
};

export const FlowchartProjection = Object.freeze({
  id: 'flowchart',
  label: 'Flowchart',
  item_types: {
    terminal: { anchors: ['top', 'right', 'bottom', 'left'], anchor_rules: flowRules, allowed_children: ['process','decision','terminal'] },
    process: { anchors: ['top', 'right', 'bottom', 'left'], anchor_rules: flowRules, allowed_children: ['process','decision','terminal'] },
    decision: { anchors: ['top', 'right', 'bottom', 'left'], anchor_rules: flowRules, allowed_children: ['process','decision','terminal'] },
  },
  seed(document, projection) {
    return SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'terminal', label: 'Start', x: projection.origin[0], y: projection.origin[1], w: 140, h: 46,
    }).id;
  },
});
