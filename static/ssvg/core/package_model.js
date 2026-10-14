// Experimental SSVG package model for CW-backed Semantic SVG dogfooding.
// NOT canonical yet.
//
// Parent = reusable CW-backed projection encoded in one SVG + derived outgoing-Link index.
// Frame  = clarity/projection context over selected existing Parents. It owns no semantic Links.
// Link sidecars are derived view indexes only; canonical Link truth lives in CW Properties.
// All    = built-in full compilation over every Parent and every matching canonical Link.
//          Parents are created/removed here. It is always available and stores only
//          its own Parent placement state.
//
// Parent layout class is derived from its projection grammar. Frame/All never override it.

import { ProjectionRegistry } from '../projections/index.js';

function clone(value) {
  return structuredClone(value);
}

function layoutClassForProjection(projectionType) {
  const descriptor = ProjectionRegistry.get(projectionType);
  const value = descriptor.layout_class;
  if (value !== 'float' && value !== 'box') {
    throw new Error(`projection ${projectionType} must declare layout_class float|box`);
  }
  return value;
}

function createPackage(values = {}) {
  return {
    format: 'SSVG',
    version: 'experimental-cw-frame-0.4',
    status: 'experimental',
    semantic_model: 'CW',
    default_frame_ref: values.default_frame_ref ?? null,
    parents: [],
    frames: [],
    all_view: {
      id: 'all',
      label: 'All',
      file: 'views/all.json',
    },
  };
}

function addParent(pkg, values = {}) {
  if (!values.id) throw new Error('parent requires id');
  if (!values.projection_type) throw new Error('parent requires projection_type');
  if (pkg.parents.some(parent => parent.id === values.id)) throw new Error(`duplicate parent id: ${values.id}`);

  const parent = {
    id: values.id,
    label: values.label ?? values.id,
    projection_type: values.projection_type,
    layout_class: layoutClassForProjection(values.projection_type),
    svg: values.svg ?? `parents/${values.id}.svg`,
    links: values.links ?? `parents/${values.id}.json`,
  };
  pkg.parents.push(parent);
  return parent;
}

function addFrame(pkg, values = {}) {
  if (!values.id) throw new Error('frame requires id');
  if (pkg.frames.some(frame => frame.id === values.id)) throw new Error(`duplicate frame id: ${values.id}`);

  const frame = {
    id: values.id,
    label: values.label ?? values.id,
    file: values.file ?? `frames/${values.id}.json`,
  };
  pkg.frames.push(frame);
  if (!pkg.default_frame_ref) pkg.default_frame_ref = frame.id;
  return frame;
}

function createFrameDocument(values = {}) {
  if (!values.id) throw new Error('frame document requires id');
  return {
    format: 'SSVG_FRAME',
    version: '0.4',
    id: values.id,
    label: values.label ?? values.id,
    instances: [],
    visibility: {
      link_types: values.visibility?.link_types ? [...values.visibility.link_types] : null,
      hidden_link_refs: values.visibility?.hidden_link_refs ? [...values.visibility.hidden_link_refs] : [],
    },
    interactions: values.interactions && typeof values.interactions === 'object'
      ? clone(values.interactions)
      : {},
  };
}

function createAllView(values = {}) {
  return {
    format: 'SSVG_ALL_VIEW',
    version: '0.2',
    id: 'all',
    label: 'All',
    placements: clone(values.placements ?? {}),
    visibility: {
      link_types: values.visibility?.link_types ? [...values.visibility.link_types] : null,
      hidden_link_refs: values.visibility?.hidden_link_refs ? [...values.visibility.hidden_link_refs] : [],
    },
  };
}

function addParentInstance(frame, values = {}) {
  if (!values.instance_ref) throw new Error('frame parent instance requires instance_ref');
  if (!values.parent_ref) throw new Error('frame parent instance requires parent_ref');
  if (frame.instances.some(instance => instance.instance_ref === values.instance_ref)) {
    throw new Error(`duplicate frame instance_ref: ${values.instance_ref}`);
  }
  const instance = {
    instance_ref: values.instance_ref,
    parent_ref: values.parent_ref,
    placement: {
      x: Number(values.placement?.x ?? 0),
      y: Number(values.placement?.y ?? 0),
      scale: Number(values.placement?.scale ?? 1),
    },
    visible: values.visible !== false,
  };
  frame.instances.push(instance);
  return instance;
}

function setAllPlacement(allView, parentRef, placement = {}) {
  if (!parentRef) throw new Error('All placement requires parent_ref');
  allView.placements[parentRef] = {
    x: Number(placement.x ?? 0),
    y: Number(placement.y ?? 0),
    scale: Number(placement.scale ?? 1),
  };
  return allView.placements[parentRef];
}

function createParentLinks(values = {}) {
  if (!values.parent_ref) throw new Error('parent link sidecar requires parent_ref');
  return {
    format: 'STRUCTURE_DERIVED_LINK_INDEX',
    version: '0.2',
    parent_ref: values.parent_ref,
    links: [],
  };
}

function addOutgoingLink(sidecar, values = {}) {
  if (!values.id) throw new Error('derived Link index entry requires id');
  if (!values.source_ref || !values.target_ref) throw new Error('derived Link index entry requires source_ref and target_ref');
  if (!values.link_type_ref) throw new Error('derived Link index entry requires link_type_ref');
  if (!values.canonical_owner_ref || !values.canonical_property_ref) {
    throw new Error('derived Link index entry requires canonical Link Property authority');
  }
  if (sidecar.links.some(link => link.id === values.id)) throw new Error(`duplicate derived Link index id: ${values.id}`);

  const link = {
    id: values.id,
    source_ref: values.source_ref,
    target_ref: values.target_ref,
    link_type_ref: values.link_type_ref,
    label: values.label ?? '',
    canonical_owner_ref: values.canonical_owner_ref,
    canonical_property_ref: values.canonical_property_ref,
  };
  sidecar.links.push(link);
  return link;
}

function normalizedParentSet(parentRefs) {
  return [...new Set(parentRefs)].sort();
}

function frameParentSet(frame) {
  return normalizedParentSet(frame.instances.map(instance => instance.parent_ref));
}

function sameParentSet(frame, parentRefs) {
  const left = frameParentSet(frame);
  const right = normalizedParentSet(parentRefs);
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function findFrameByParentSet(pkg, frameDocuments, parentRefs) {
  const wanted = normalizedParentSet(parentRefs);
  if (wanted.length < 2) throw new Error('frame lookup requires at least two Parents');

  for (const descriptor of pkg.frames) {
    const frame = frameDocuments.get(descriptor.id);
    if (frame && sameParentSet(frame, wanted)) return frame;
  }
  return null;
}

function createFrameForParentSet(pkg, frameDocuments, parentRefs, values = {}) {
  const refs = normalizedParentSet(parentRefs);
  if (refs.length < 2) throw new Error('frame creation requires at least two Parents');

  const existing = findFrameByParentSet(pkg, frameDocuments, refs);
  if (existing) return { frame: existing, created: false };

  const knownParents = parentMap(pkg);
  for (const parentRef of refs) {
    if (!knownParents.has(parentRef)) throw new Error(`frame parent_ref does not resolve: ${parentRef}`);
  }

  const sequence = pkg.frames.length + 1;
  const id = values.id ?? `frame:${String(sequence).padStart(3, '0')}`;
  const label = values.label ?? refs.map(ref => knownParents.get(ref).label ?? ref).join(' + ');
  const descriptor = addFrame(pkg, { id, label });
  const frame = createFrameDocument({ id: descriptor.id, label });

  refs.forEach((parentRef, index) => {
    addParentInstance(frame, {
      instance_ref: `${frame.id}:${parentRef}`,
      parent_ref: parentRef,
      placement: {
        x: index * 360,
        y: 0,
        scale: 1,
      },
    });
  });

  frameDocuments.set(frame.id, frame);
  return { frame, created: true };
}

function parentMap(pkg) {
  return new Map(pkg.parents.map(parent => [parent.id, parent]));
}

function frameMap(pkg) {
  return new Map(pkg.frames.map(frame => [frame.id, frame]));
}

function validatePackageIndex(pkg) {
  if (!pkg || pkg.format !== 'SSVG') throw new Error('invalid SSVG package index');
  if (pkg.version !== 'experimental-cw-frame-0.4') throw new Error(`unsupported SSVG package version: ${pkg.version}`);
  if (pkg.semantic_model !== 'CW') throw new Error('SSVG package semantic_model must be CW');
  if (!Array.isArray(pkg.parents)) throw new Error('SSVG package parents must be an array');
  if (!Array.isArray(pkg.frames)) throw new Error('SSVG package frames must be an array');
  if (!pkg.all_view?.file) throw new Error('SSVG package requires built-in All view');

  const parentIds = new Set();
  const paths = new Set(['ssvg.json', pkg.all_view.file]);
  for (const parent of pkg.parents) {
    if (!parent.id || parentIds.has(parent.id)) throw new Error(`invalid or duplicate parent id: ${parent.id}`);
    parentIds.add(parent.id);
    const derived = layoutClassForProjection(parent.projection_type);
    if (parent.layout_class !== derived) {
      throw new Error(`parent ${parent.id} layout_class mismatch: expected ${derived}`);
    }
    for (const path of [parent.svg, parent.links]) {
      if (!path || paths.has(path)) throw new Error(`invalid or duplicate parent package path: ${path}`);
      paths.add(path);
    }
  }

  const frameIds = new Set();
  for (const frame of pkg.frames) {
    if (!frame.id || frameIds.has(frame.id)) throw new Error(`invalid or duplicate frame id: ${frame.id}`);
    frameIds.add(frame.id);
    if (!frame.file || paths.has(frame.file)) throw new Error(`invalid or duplicate frame file path: ${frame.file}`);
    paths.add(frame.file);
  }

  if (pkg.default_frame_ref && !frameIds.has(pkg.default_frame_ref)) {
    throw new Error(`default_frame_ref does not resolve: ${pkg.default_frame_ref}`);
  }
  return pkg;
}

function validateFrameDocument(frame, pkg) {
  if (!frame || frame.format !== 'SSVG_FRAME') throw new Error('invalid SSVG frame document');
  if (frame.version !== '0.4') throw new Error(`unsupported SSVG frame version: ${frame.version}`);
  if (!Array.isArray(frame.instances)) throw new Error(`frame ${frame.id} instances must be an array`);
  if ('links' in frame) throw new Error(`frame ${frame.id} MUST NOT own semantic links`);

  const parents = parentMap(pkg);
  const instances = new Map();
  for (const instance of frame.instances) {
    if (!instance.instance_ref || instances.has(instance.instance_ref)) {
      throw new Error(`frame ${frame.id} invalid or duplicate instance_ref: ${instance.instance_ref}`);
    }
    if (!parents.has(instance.parent_ref)) {
      throw new Error(`frame ${frame.id} unresolved parent_ref: ${instance.parent_ref}`);
    }
    instances.set(instance.instance_ref, instance);
  }
  return frame;
}

function validateAllView(allView, pkg) {
  if (!allView || allView.format !== 'SSVG_ALL_VIEW' || allView.id !== 'all') {
    throw new Error('invalid built-in All view');
  }
  if (allView.version !== '0.2') throw new Error(`unsupported All view version: ${allView.version}`);
  const parents = parentMap(pkg);
  for (const parentRef of Object.keys(allView.placements ?? {})) {
    if (!parents.has(parentRef)) throw new Error(`All view unresolved parent_ref: ${parentRef}`);
  }
  return allView;
}

function validateParentLinks(sidecar, descriptor) {
  if (!sidecar || sidecar.format !== 'STRUCTURE_DERIVED_LINK_INDEX') throw new Error(`invalid Link sidecar for ${descriptor.id}`);
  if (sidecar.version !== '0.2') throw new Error(`unsupported Link sidecar version: ${sidecar.version}`);
  if (sidecar.parent_ref !== descriptor.id) throw new Error(`Link sidecar parent_ref mismatch for ${descriptor.id}`);
  if (!Array.isArray(sidecar.links)) throw new Error(`Link sidecar ${descriptor.id} links must be an array`);
  const ids = new Set();
  for (const link of sidecar.links) {
    if (!link.id || ids.has(link.id)) throw new Error(`invalid or duplicate derived Link index id: ${link.id}`);
    if (!link.source_ref || !link.target_ref || !link.link_type_ref) throw new Error(`invalid derived Link index entry ${link.id}`);
    if (!link.canonical_owner_ref || !link.canonical_property_ref) {
      throw new Error(`derived Link index lacks canonical Property authority: ${link.id}`);
    }
    ids.add(link.id);
  }
  return sidecar;
}

function resolveFrame(pkg, frameDocuments, frameRef) {
  validatePackageIndex(pkg);
  const descriptor = frameMap(pkg).get(frameRef);
  if (!descriptor) throw new Error(`frame does not resolve: ${frameRef}`);
  const frame = frameDocuments.get(frameRef);
  if (!frame) throw new Error(`frame document not loaded: ${frameRef}`);
  validateFrameDocument(frame, pkg);

  const parents = parentMap(pkg);
  return {
    frame: clone(frame),
    parents: frame.instances.map(instance => ({
      instance: clone(instance),
      parent: clone(parents.get(instance.parent_ref)),
    })),
  };
}

export const SsvgPackageModel = Object.freeze({
  layoutClassForProjection,
  createPackage,
  addParent,
  addFrame,
  createFrameDocument,
  createAllView,
  addParentInstance,
  setAllPlacement,
  normalizedParentSet,
  frameParentSet,
  sameParentSet,
  findFrameByParentSet,
  createFrameForParentSet,
  createParentLinks,
  addOutgoingLink,
  validatePackageIndex,
  validateFrameDocument,
  validateAllView,
  validateParentLinks,
  resolveFrame,
});
