import { SsvgModel } from '../core/model.js';

const EDGE = '#3f5068';

function ensureCanonicalWorkingSet(document) {
  if (!document.cw || typeof document.cw !== 'object') document.cw = { entities: [] };
  if (!Array.isArray(document.cw.entities)) document.cw.entities = [];
  return document.cw;
}

function addTimelineEntity(document, projection, name = 'Timeline') {
  const cw = ensureCanonicalWorkingSet(document);
  const entityRef = `${projection.id}:timeline`;
  let entity = cw.entities.find(candidate => candidate.id === entityRef) ?? null;
  if (!entity) {
    entity = {
      id: entityRef,
      name,
      entity_type_ref: 'component',
      status: 'unlocked',
      properties: [],
    };
    cw.entities.push(entity);
  }
  if (!Array.isArray(entity.properties)) entity.properties = [];
  return entity;
}

export const TimelineProjection = Object.freeze({
  id: 'timeline',
  label: 'Timeline',
  layout_class: 'box',
  item_types: {},
  box_types: {
    timeline: {
      defaults: {
        label: 'Timeline',
        layout: {
          direction: 'column',
          gap: 8,
          padding: 0,
          min_width: 560,
          min_height: 52,
          label_position: 'outside',
          movement: 'reorder_only',
        },
        stroke: {
          top: { enabled: true, color: EDGE },
          right: { enabled: true, color: EDGE },
          bottom: { enabled: true, color: EDGE },
          left: { enabled: true, color: EDGE },
        },
      },
      operations: {
        add_lane: {
          lane_type: 'lane',
          control: { position: 'bottom-right', label: '+L', title: 'Add timeline line' },
        },
      },
    },
    lane: {
      defaults: {
        label: 'LINE',
        layout: {
          direction: 'row',
          gap: 12,
          padding: 10,
          min_width: 540,
          min_height: 72,
          label_position: 'outside',
          movement: 'reorder_only',
        },
        stroke: {
          top: { enabled: false, color: EDGE },
          right: { enabled: true, color: EDGE },
          bottom: { enabled: true, color: EDGE },
          left: { enabled: true, color: EDGE },
        },
      },
      add_control: {
        position: 'bottom-right',
        add: ['event', 'milestone'],
        title: 'Add timeline item',
      },
    },
    event: {
      defaults: {
        label: 'Event',
        layout: { min_width: 120, min_height: 38 },
        stroke: {
          top: { enabled: true, color: '#51627a' },
          right: { enabled: true, color: '#51627a' },
          bottom: { enabled: true, color: '#51627a' },
          left: { enabled: true, color: '#51627a' },
        },
      },
    },
    milestone: {
      defaults: {
        label: 'Milestone',
        layout: { min_width: 120, min_height: 38 },
        stroke: {
          top: { enabled: true, color: '#51627a' },
          right: { enabled: true, color: '#51627a' },
          bottom: { enabled: true, color: '#51627a' },
          left: { enabled: true, color: '#51627a' },
        },
      },
    },
  },
  seed(document, projection) {
    const entity = addTimelineEntity(document, projection, 'Timeline');
    const timeline = SsvgModel.addBox(document, {
      id: `${projection.id}:timeline`,
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      role: 'timeline',
      entity_ref: entity.id,
      ...this.box_types.timeline.defaults,
    });
    SsvgModel.addBox(document, {
      id: `${timeline.id}:r0`,
      projection_ref: projection.id,
      parent_ref: timeline.id,
      role: 'lane',
      ...this.box_types.lane.defaults,
      label: 'LINE 1',
    });
    return timeline.id;
  },
});
