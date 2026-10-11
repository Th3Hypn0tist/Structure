import { SsvgModel } from '../core/model.js';

export const TimelineProjection = Object.freeze({
  id: 'timeline',
  label: 'Timeline',
  item_types: {
    lane: { anchors: ['left', 'right'], allowed_children: ['event', 'milestone'] },
    event: { anchors: ['top', 'right', 'bottom', 'left'], allowed_children: [] },
    milestone: { anchors: ['top', 'right', 'bottom', 'left'], allowed_children: [] },
  },
  seed(document, projection) {
    const [ox, oy] = projection.origin;
    const lane = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'lane', label: 'Timeline', anchors: ['left', 'right'], x: ox, y: oy, w: 560, h: 140,
    });
    const events = [
      SsvgModel.addItem(document, { projection_ref: projection.id, parent_ref: lane.id, item_type: 'event', label: 'Start', x: ox - 190, y: oy, w: 120, h: 42 }),
      SsvgModel.addItem(document, { projection_ref: projection.id, parent_ref: lane.id, item_type: 'milestone', label: 'Milestone', x: ox, y: oy, w: 130, h: 54 }),
      SsvgModel.addItem(document, { projection_ref: projection.id, parent_ref: lane.id, item_type: 'event', label: 'Finish', x: ox + 190, y: oy, w: 120, h: 42 }),
    ];
    SsvgModel.addLink(document, { projection_ref: projection.id, source_ref: events[0].id, target_ref: events[1].id, link_type: 'sequence' });
    SsvgModel.addLink(document, { projection_ref: projection.id, source_ref: events[1].id, target_ref: events[2].id, link_type: 'sequence' });
    return lane.id;
  },
  defaultChildType(parentType) { return parentType === 'lane' ? 'event' : null; },
});
