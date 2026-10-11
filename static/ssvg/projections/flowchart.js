import { SsvgModel } from '../core/model.js';

const flowRules = {
  top: {
    link: true,
    link_type: 'flow',
    drag_empty_create: ['process', 'decision', 'terminal'],
    drag_empty_title: 'Flowchart node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
  right: {
    link: true,
    link_type: 'flow',
    drag_empty_create: ['process', 'decision', 'terminal'],
    drag_empty_title: 'Flowchart node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
  bottom: {
    link: true,
    link_type: 'flow',
    drag_empty_create: ['process', 'decision', 'terminal'],
    drag_empty_title: 'Flowchart node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
  left: {
    link: true,
    link_type: 'flow',
    drag_empty_create: ['process', 'decision', 'terminal'],
    drag_empty_title: 'Flowchart node',
    targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 },
  },
};

export const FlowchartProjection = Object.freeze({
  id: 'flowchart',
  label: 'Flowchart',
  layout_class: 'float',
  auto_align: { default: true },
  graph: { topology_link_type: 'flow', create_types: ['process', 'decision', 'terminal'], create_policy: 'choose' },
  item_types: {
    terminal: { anchors: ['top', 'right', 'bottom', 'left'], anchor_rules: flowRules, allowed_children: ['process','decision','terminal'] },
    process: { anchors: ['top', 'right', 'bottom', 'left'], anchor_rules: flowRules, allowed_children: ['process','decision','terminal'] },
    decision: { anchors: ['top', 'right', 'bottom', 'left'], anchor_rules: flowRules, allowed_children: ['process','decision','terminal'] },
  },
  seed(document, projection) {
    return SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'terminal', label: 'Start', output_anchor: 'center', x: projection.origin[0], y: projection.origin[1], w: 140, h: 46,
    }).id;
  },
});
