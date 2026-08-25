// Canonical deletion service. Destructive edits are preflighted against
// surviving canonical references before any mutation is applied.
import {
  state, status, assertWorkspace, canonicalIndex, registerService, maybeService, clearSelection,
} from './structure_runtime.js';
import { detachLookAtReference } from './scene_view.js';
import { inspect, updateButtons } from './ui_controller.js';

function deletionLinkRecords() {
  return assertWorkspace().entities.flatMap(owner => owner.properties
    .filter(property => property.property_type_ref === 'link')
    .map(property => ({ owner, property })));
}
function deletionPropertyRecord(ref, expectedType = null) {
  const item = canonicalIndex().get(ref);
  if (!item || item.kind !== 'property') return null;
  if (expectedType && item.propertyType !== expectedType) return null;
  return { owner: item.owner, property: item.object };
}
function deletionLinkClosure(seedRefs) {
  const deletedRefs = new Set(seedRefs);
  const linkIds = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const { property } of deletionLinkRecords()) {
      if (linkIds.has(property.id) || deletedRefs.has(property.id)) continue;
      const value = property.value;
      if (deletedRefs.has(value.parent_ref) || deletedRefs.has(value.child_ref)) {
        linkIds.add(property.id);
        deletedRefs.add(property.id);
        changed = true;
      }
    }
  }
  return { deletedRefs, linkIds };
}
function deletionBlockers(deletedRefs, removedEntityIds = new Set(), removedPropertyIds = new Set(), removedLinkIds = new Set()) {
  const blockers = [];
  for (const entity of assertWorkspace().entities) {
    if (removedEntityIds.has(entity.id)) continue;
    if (entity.coordinate_space_ref && deletedRefs.has(entity.coordinate_space_ref)) blockers.push(`${entity.id}.coordinate_space_ref -> ${entity.coordinate_space_ref}`);
    for (const property of entity.properties) {
      if (removedPropertyIds.has(property.id) || removedLinkIds.has(property.id)) continue;
      if (property.property_type_ref === 'function') for (const field of ['input_refs', 'output_refs']) {
        const refs = property.value[field];
        if (Array.isArray(refs)) for (const ref of refs) if (deletedRefs.has(ref)) blockers.push(`${property.id}.${field} -> ${ref}`);
      }
      if (property.property_type_ref === 'link') for (const field of ['parent_ref', 'child_ref']) {
        const ref = property.value[field];
        if (deletedRefs.has(ref)) blockers.push(`${property.id}.${field} -> ${ref}`);
      }
    }
  }
  return [...new Set(blockers)].sort();
}
function deletionBlocked(label, blockers) {
  if (!blockers.length) return false;
  status(`cannot delete ${label}; referenced by ${blockers.join(', ')}`);
  return true;
}
function removeCanonicalLinks(linkIds) {
  if (!linkIds.size) return 0;
  let removed = 0;
  for (const entity of assertWorkspace().entities) {
    const before = entity.properties.length;
    entity.properties = entity.properties.filter(property => !linkIds.has(property.id));
    removed += before - entity.properties.length;
  }
  return removed;
}
function resetDeletionRuntimeProjection() { maybeService('causal', 'clear'); }
function deleteCanonicalLink(linkRef) {
  const record = deletionPropertyRecord(linkRef, 'link');
  if (!record) throw new Error(`Link unresolved: ${linkRef}`);
  const deletedRefs = new Set([linkRef]);
  const removedPropertyIds = new Set([linkRef]);
  const blockers = deletionBlockers(deletedRefs, new Set(), removedPropertyIds, new Set());
  if (deletionBlocked(linkRef, blockers)) return false;
  record.owner.properties = record.owner.properties.filter(property => property.id !== linkRef);
  resetDeletionRuntimeProjection();
  inspect();
  status(`deleted Link ${linkRef}`);
  return true;
}
function deleteCanonicalEvent(eventRef) {
  const record = deletionPropertyRecord(eventRef, 'event');
  if (!record) throw new Error(`Event unresolved: ${eventRef}`);
  const removedPropertyIds = new Set([eventRef]);
  const { deletedRefs, linkIds } = deletionLinkClosure(removedPropertyIds);
  const blockers = deletionBlockers(deletedRefs, new Set(), removedPropertyIds, linkIds);
  if (deletionBlocked(eventRef, blockers)) return false;
  record.owner.properties = record.owner.properties.filter(property => property.id !== eventRef);
  const removedLinks = removeCanonicalLinks(linkIds);
  const editor = maybeService('eventEditor', 'state');
  if (editor?.eventRef === eventRef) maybeService('eventEditor', 'close');
  resetDeletionRuntimeProjection();
  inspect();
  status(`deleted Event ${eventRef}${removedLinks ? ` + ${removedLinks} incident Links` : ''}`);
  return true;
}
function deleteSelectedEntitiesCanonical() {
  const removedEntityIds = new Set(state.selected);
  if (!removedEntityIds.size) return false;
  const removedPropertyIds = new Set();
  const rootRefs = new Set(removedEntityIds);
  for (const entity of assertWorkspace().entities) {
    if (!removedEntityIds.has(entity.id)) continue;
    for (const property of entity.properties) {
      removedPropertyIds.add(property.id);
      rootRefs.add(property.id);
    }
  }
  const { deletedRefs, linkIds } = deletionLinkClosure(rootRefs);
  const blockers = deletionBlockers(deletedRefs, removedEntityIds, removedPropertyIds, linkIds);
  if (deletionBlocked(`${removedEntityIds.size} selected Entities`, blockers)) return false;
  if (state.lookAtEntityId && removedEntityIds.has(state.lookAtEntityId)) detachLookAtReference();
  assertWorkspace().entities = assertWorkspace().entities.filter(entity => !removedEntityIds.has(entity.id));
  const removedLinks = removeCanonicalLinks(linkIds);
  clearSelection();
  resetDeletionRuntimeProjection();
  inspect();
  updateButtons();
  status(`deleted ${removedEntityIds.size} Entities${removedLinks ? ` + ${removedLinks} incident Links` : ''}`);
  return true;
}

export const StructureCanonicalDeletion = Object.freeze({
  linkClosure: deletionLinkClosure,
  blockers: deletionBlockers,
  blocked: deletionBlocked,
  removeLinks: removeCanonicalLinks,
  resetProjection: resetDeletionRuntimeProjection,
  deleteLink: deleteCanonicalLink,
  deleteEvent: deleteCanonicalEvent,
  deleteSelectedEntities: deleteSelectedEntitiesCanonical,
});
registerService('deletion', StructureCanonicalDeletion);
