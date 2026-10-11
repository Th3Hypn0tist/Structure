import { SsvgModel } from '../core/model.js';

const sequenceRules = {
  left: { add: ['event', 'milestone'], link: true, link_type: 'sequence', placement: 'left' },
  right: { add: ['event', 'milestone'], link: true, link_type: 'sequence', placement: 'right' },
};

export const TimelineProjection = Object.freeze({
  id: 'timeline',
  label: 'Timeline',
  item_types: {
    lane: {
      label_position: 'header',
      add_control: { position: 'bottom-right', add: ['event', 'milestone'], title: 'Add timeline item' },
      anchors: ['left', 'right'],
      anchor_rules: sequenceRules,
      allowed_children: ['event','milestone'],
    },
    event: { anchors: ['left', 'right'], anchor_rules: sequenceRules, allowed_children: ['event','milestone'] },
    milestone: { anchors: ['left', 'right'], anchor_rules: sequenceRules, allowed_children: ['event','milestone'] },
  },
  seed(document, projection) {
    return SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'lane', label: 'Timeline', anchors: ['left', 'right'], x: projection.origin[0], y: projection.origin[1], w: 560, h: 140,
    }).id;
  },
});
