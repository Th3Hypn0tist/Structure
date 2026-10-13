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

test('Timeline root and lanes are projection primitives, not a canonical Timeline Entity', () => {
  const { document, timeline, lane } = setupTimeline();

  assert.equal(document.cw.entities.length, 0);
  assert.equal(timeline.entity_ref, null);
  assert.equal(lane.entity_ref, null);
  assert.equal(timeline.data.timeline_model, 'entity_placement');
});

test('Timeline items represent real canonical Entities with projection-only placement', () => {
  const { document, lane } = setupTimeline();
  const event = SemanticCommands.addTimelineItem(document, TimelineProjection, lane, 'event');
  const milestone = SemanticCommands.addTimelineItem(document, TimelineProjection, lane, 'milestone');

  assert.equal(document.cw.entities.length, 2);
  assert.ok(SemanticCommands.timelineEntity(document, event.entity_ref));
  assert.ok(SemanticCommands.timelineEntity(document, milestone.entity_ref));
  assert.equal(event.property_ref, null);
  assert.equal(milestone.property_ref, null);

  assert.deepEqual(SemanticCommands.timelinePlacement(event), {
    entity_ref: event.entity_ref,
    line_ref: lane.id,
    position: 0,
    length: 1,
  });
  assert.deepEqual(SemanticCommands.timelinePlacement(milestone), {
    entity_ref: milestone.entity_ref,
    line_ref: lane.id,
    position: 1,
    length: 0,
  });
});

test('Timeline position and length remain projection state while Entity name is canonical', () => {
  const { document, lane } = setupTimeline();
  const event = SemanticCommands.addTimelineItem(document, TimelineProjection, lane, 'event');
  event.x = 9999;

  SemanticCommands.renameTimelineRecord(document, event, {
    label: 'Deploy',
    position: 42.5,
    length: 3,
  });

  const entity = SemanticCommands.timelineEntity(document, event.entity_ref);
  assert.equal(entity.name, 'Deploy');
  assert.deepEqual(SemanticCommands.timelinePlacement(event), {
    entity_ref: event.entity_ref,
    line_ref: lane.id,
    position: 42.5,
    length: 3,
  });
  assert.equal(event.x, 9999);
  assert.equal(entity.properties.some(property => property.id === 'position'), false);
});

test('Existing canonical Entity can be placed on Timeline without duplicate semantic identity', () => {
  const { document, lane } = setupTimeline();
  document.cw.entities.push({
    id: 'RELEASE',
    name: 'Release',
    entity_type_ref: 'generic',
    status: 'unlocked',
    properties: [],
  });

  const placement = SemanticCommands.placeTimelineEntity(
    document,
    TimelineProjection,
    lane,
    'RELEASE',
    'milestone',
    { position: 10, length: 0 },
  );

  assert.equal(placement.entity_ref, 'RELEASE');
  assert.equal(document.cw.entities.filter(entity => entity.id === 'RELEASE').length, 1);
  assert.equal(SemanticCommands.timelinePlacement(placement).line_ref, lane.id);
});

test('Timeline Entity representation participates in canonical Links as the Entity itself', () => {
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

  assert.equal(canonical.property.value.parent_ref, event.entity_ref);
  assert.equal(canonical.property.value.child_ref, 'EXTERNAL_ENTITY');
  assert.equal(typeof canonical.property.value.parent_ref, 'string');
});

test('Deleting Timeline placement leaves canonical Entity and its Links intact', () => {
  const { document, lane } = setupTimeline();
  const event = SemanticCommands.addTimelineItem(document, TimelineProjection, lane, 'event');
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

  const entityRef = event.entity_ref;
  SemanticCommands.removeTimelineItem(document, event.id);

  assert.ok(document.cw.entities.some(entity => entity.id === entityRef));
  assert.equal(document.links.length, 0);
  const canonicalLinks = document.cw.entities.flatMap(entity =>
    (entity.properties ?? []).filter(property =>
      property.property_type_ref === 'link'
      && property.value?.parent_ref === entityRef
      && property.value?.child_ref === 'EXTERNAL_ENTITY'
    )
  );
  assert.equal(canonicalLinks.length, 1);
  assert.equal(SsvgModel.index(document).has(event.id), false);
});
