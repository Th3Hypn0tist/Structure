// CW-first authoring for the #ABS MEMBERS view.
// Deliberately narrow: unsupported edits fail without touching canonical input.
// This module has no DOM, geometry, or SSVG dependencies.
import {prepareCanonicalEntity,canonicalEntityName}
  from './entity_property.js';

function clone(value) { return structuredClone(value); }

function requireModel(model) {
  if (!model || !Array.isArray(model.entities)) {
    throw new Error('CW authoring requires canonical entities');
  }
}

function absEntity(model, ref) {
  const entity = model.entities.find(candidate => candidate?.id === ref);
  if (!entity || entity.entity_type_ref !== 'ABS') {
    throw new Error(`CW #ABS Entity does not resolve: ${ref}`);
  }
  return entity;
}

function membershipOf(entity) {
  const property = entity.properties?.find(value =>
    value?.id === 'MEMBERS' && value.property_type_ref === 'members'
  );
  if (!property || !Array.isArray(property.value?.member_refs)) {
    throw new Error(`#ABS is missing canonical MEMBERS: ${entity.id}`);
  }
  return property;
}

function newAbsRef(model, parentRef, name) {
  const segment = name.normalize('NFKD')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'General';
  // Entity ids are model-global; Property ids are owner-local.
  // Never turn an unrelated Property.id into a global Entity namespace entry.
  const ids = new Set(model.entities.map(entity => entity.id));
  let ref = `${parentRef}:${segment}`;
  let next = 2;
  while (ids.has(ref)) ref = `${parentRef}:${segment}_${next++}`;
  return ref;
}

export function createGeneral(model, parentRef, rawName) {
  requireModel(model);
  const name=canonicalEntityName(rawName);
  const result = clone(model);
  const parent = absEntity(result, parentRef);
  const membership = membershipOf(parent);
  if (parent.status === 'locked' || membership.status === 'locked') {
    throw new Error('Locked parent MEMBERS cannot be changed in-place');
  }
  const ref = newAbsRef(result, parentRef, name);
  result.entities.push(prepareCanonicalEntity({
    id:ref,name,entity_type_ref:'ABS',
    // The #ABS MEMBERS Property is specified by this existing projection
    // authoring contract, never inferred from drawing or Link geometry.
    properties:[{
      id:'MEMBERS',property_type_ref:'members',
      ruleset_ref:'RULESET_MEMBERS',status:'unlocked',
      value:{member_refs:[],properties:{}},
    }],
  }));
  membership.value.member_refs.push(ref);
  return { model: result, entity_ref: ref };
}

export function renameGeneral(model, ref, rawName) {
  requireModel(model);
  const name=canonicalEntityName(rawName);
  const result = clone(model);
  const entity = absEntity(result, ref);
  if (entity.status === 'locked') {
    throw new Error('Locked canonical Entity cannot be renamed in-place');
  }
  entity.name = name;
  return { model: result, entity_ref: ref };
}

export function deleteLeafGeneral(model, ref) {
  requireModel(model);
  const result = clone(model);
  const entity = absEntity(result, ref);
  if (entity.status === 'locked') throw new Error('Locked canonical Entity cannot be deleted');
  if (membershipOf(entity).value.member_refs.length) {
    throw new Error('Deleting a nonempty #ABS requires an explicit cascade preflight');
  }
  const parents = [];
  for (const candidate of result.entities) {
    if (candidate.id === ref) continue;
    for (const property of candidate.properties ?? []) {
      // Only the unique direct membership is safe to remove. Any other
      // semantic reference, even inside an unknown Ruleset, blocks deletion.
      if (property.id === 'MEMBERS' && property.property_type_ref === 'members'
          && Array.isArray(property.value?.member_refs)
          && property.value.member_refs.includes(ref)) {
        parents.push({ candidate, property });
        const others = clone(property.value);
        others.member_refs = others.member_refs.filter(value => value !== ref);
        if (JSON.stringify(others).includes(JSON.stringify(ref))) {
          throw new Error('Additional reference in MEMBERS requires explicit review');
        }
      } else if (JSON.stringify(property).includes(JSON.stringify(ref))) {
        throw new Error(`Entity is referenced by ${candidate.id}/${property.id}`);
      }
    }
  }
  if (parents.length !== 1) {
    throw new Error('Deleting #ABS requires exactly one canonical parent membership');
  }

  // References may also live outside entities[] (architecture, explicit
  // references, format demands, constraints, metadata). Refuse an incomplete
  // cascade rather than silently leaving a dangling canonical reference.
  const { entities: _entities, ...outsideEntities } = result;
  if (JSON.stringify(outsideEntities).includes(JSON.stringify(ref))) {
    throw new Error('External canonical contract reference blocks implicit deletion');
  }

  if (parents[0].candidate.status === 'locked' || parents[0].property.status === 'locked') {
    throw new Error('Locked parent MEMBERS cannot be changed in-place');
  }
  parents[0].property.value.member_refs =
    parents[0].property.value.member_refs.filter(value => value !== ref);
  result.entities = result.entities.filter(candidate => candidate.id !== ref);
  return { model: result, parent_ref: parents[0].candidate.id };
}

export function duplicateLeafGeneral(model, ref) {
  requireModel(model);
  const entity = absEntity(model, ref);
  if (entity.status === 'locked') throw new Error('Locked canonical Entity cannot be duplicated implicitly');
  if (membershipOf(entity).value.member_refs.length) {
    throw new Error('Duplicating a nonempty #ABS requires explicit subtree reference mapping');
  }
  if (entity.properties.length !== 1) {
    throw new Error('Duplicating a Property-bearing #ABS requires explicit reference remapping');
  }
  const parents = model.entities.filter(candidate =>
    candidate.id !== ref
    && candidate.properties?.some(property =>
      property.id === 'MEMBERS' && property.property_type_ref === 'members'
      && Array.isArray(property.value?.member_refs)
      && property.value.member_refs.includes(ref))
  );
  if (parents.length !== 1) {
    throw new Error('Duplicating #ABS requires exactly one parent membership');
  }
  // The duplicate is deliberately a new empty General Entity, never an
  // identity-clone of the original canonical object.
  return createGeneral(model, parents[0].id, `${entity.name} copy`);
}


// Reorder one explicit MEMBERS collection without changing ownership,
// parentage, or creating any Link Property. The target Entity may legitimately
// be a member of several unrelated abstractions: only parentRef is modified.
export function reorderMember(model,parentRef,entityRef,direction){
  requireModel(model);
  if(direction!==-1&&direction!==1)throw new Error('MEMBERS reorder direction must be -1 or +1');
  const result=clone(model);
  const parent=absEntity(result,parentRef);
  const members=membershipOf(parent);
  if(parent.status==='locked'||members.status==='locked'){
    throw new Error('Locked MEMBERS cannot be reordered in-place');
  }
  const refs=members.value.member_refs;
  const index=refs.indexOf(entityRef);
  if(index<0)throw new Error('Entity is not a direct MEMBER of the selected #ABS');
  if(!result.entities.some(entity=>entity.id===entityRef)){
    throw new Error('Canonical MEMBER target does not resolve');
  }
  const next=index+direction;
  if(next<0||next>=refs.length)return {model:result,changed:false,parent_ref:parentRef};
  [refs[index],refs[next]]=[refs[next],refs[index]];
  return {model:result,changed:true,parent_ref:parentRef};
}
