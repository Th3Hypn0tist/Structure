import test from 'node:test';
import assert from 'node:assert/strict';

import { SsvgModel } from '../../static/ssvg/core/model.js';
import { SemanticCommands } from '../../static/ssvg/core/semantic_commands.js';
import { CanonicalLinkAdapter } from '../../static/ssvg/core/canonical_link_adapter.js';
import { TimelineProjection } from '../../static/ssvg/projections/timeline.js';

function setupTimeline() {
  const document = SsvgModel.createDocument();
  const frame = SsvgModel.addFrame(document, { id: 'timeline-frame' });
  const group = SsvgModel.addGroup(document, { id: 'timeline-group', parent_ref: frame.id });
  const projection = {
    id: 'timeline-1',
    type: 'timeline',
    frame_ref: frame.id,
    group_ref: group.id,
    origin: [0, 0],
    child_group_positions: {},
    child_group_settings: {},
  };
  document.projections.push(projection);
  projection.root_ref = TimelineProjection.seed(document, projection);
  const timeline = SsvgModel.index(document).get(projection.root_ref).record;
  const lane = SsvgModel.directBoxes(document, timeline.id, 'lane')[0];
  return { document, projection, timeline, lane };
}

test('Timeline is one canonical Entity and timeline items are owner-local Properties', () => {
  const { document, timeline, lane } = setupTimeline();
  const event = SemanticCommands.addTimelineItem(document, TimelineProjection, lane, 'event');
  const milestone = SemanticCommands.addTimelineItem(document, TimelineProjection, lane, 'milestone');

  assert.equal(document.cw.entities.length, 1);
  assert.equal(timeline.entity_ref, document.cw.entities[0].id);
  assert.equal(event.entity_ref, timeline.entity_ref);
  assert.equal(milestone.entity_ref, timeline.entity_ref);
  assert.equal(event.property_ref, 'event_0001');
  assert.equal(milestone.property_ref, 'milestone_0001');

  const owner = document.cw.entities[0];
  const eventProperty = owner.properties.find(property => property.id === event.property_ref);
  const milestoneProperty = owner.properties.find(property => property.id === milestone.property_ref);
  assert.equal(eventProperty.property_type_ref, 'event');
  assert.equal(eventProperty.ruleset_ref, 'RULESET_EVENT');
  assert.equal(eventProperty.value.event_type_ref, 'timeline_event');
  assert.equal(milestoneProperty.property_type_ref, 'data');
  assert.equal(milestoneProperty.value.data_type_ref, 'timeline_milestone');
});

test('Timeline semantic time and label live in canonical Property, not x geometry', () => {
  const { document, lane } = setupTimeline();
  const event = SemanticCommands.addTimelineItem(document, TimelineProjection, lane, 'event');
  event.x = 9999;

  SemanticCommands.renameTimelineRecord(document, event, {
    label: 'Deploy',
    time: 42.5,
  });

  const property = SemanticCommands.timelineProperty(document, event.entity_ref, event.property_ref);
  assert.equal(SemanticCommands.timelinePropertyLabel(property), 'Deploy');
  assert.equal(SemanticCommands.timelinePropertyTime(property), 42.5);
  assert.equal(event.data.semantic_time, 42.5);
  assert.equal(event.x, 9999);
});

test('Timeline Property endpoint can participate in canonical Links without surrogate Entity', () => {
  const { document, lane } = setupTimeline();
  const event = SemanticCommands.addTimelineItem(document, TimelineProjection, lane, 'event');
  const external = SsvgModel.addItem(document, {
    id: 'external-record',
    entity_ref: 'EXTERNAL_ENTITY',
    item_type: 'node',
    label: 'External',
  });

  const link = CanonicalLinkAdapter.create(document, {
    source_record: event,
    target_record: external,
    link_type: 'relation',
  });
  const canonical = CanonicalLinkAdapter.canonicalLink(document, link.id);

  assert.deepEqual(canonical.property.value.parent_ref, {
    entity_ref: event.entity_ref,
    property_ref: event.property_ref,
  });
  assert.equal(canonical.property.value.child_ref, 'EXTERNAL_ENTITY');
  assert.equal(document.cw.entities.some(entity => entity.id === event.id), false);
});

test('Timeline item delete removes canonical Property and incident canonical Links only', () => {
  const { document, timeline, lane } = setupTimeline();
  const event = SemanticCommands.addTimelineItem(document, TimelineProjection, lane, 'event');
  const milestone = SemanticCommands.addTimelineItem(document, TimelineProjection, lane, 'milestone');
  const external = SsvgModel.addItem(document, {
    id: 'external-record',
    entity_ref: 'EXTERNAL_ENTITY',
    item_type: 'node',
    label: 'External',
  });

  CanonicalLinkAdapter.create(document, {
    source_record: event,
    target_record: external,
    link_type: 'relation',
  });
  assert.equal(document.links.length, 1);

  SemanticCommands.removeTimelineItem(document, event.id);

  const owner = document.cw.entities.find(entity => entity.id === timeline.entity_ref);
  assert.equal(owner.properties.some(property => property.id === event.property_ref), false);
  assert.equal(owner.properties.some(property => property.id === milestone.property_ref), true);
  assert.equal(document.links.length, 0);
  assert.equal(SsvgModel.index(document).has(event.id), false);
  assert.equal(SsvgModel.index(document).has(milestone.id), true);
});
