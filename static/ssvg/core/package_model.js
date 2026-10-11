// Experimental SSVG package model.
// NOT canonical yet. This exists to test parent/frame composition before contract lock.
//
// Parent = reusable semantic structure + generated SVG dual.
// Frame  = composition/view context containing parent instances and frame-local links.
// Viewer = resolves one frame plus only the parents referenced by that frame.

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
    version: 'experimental-parent-frame-0.1',
    status: 'experimental',
    default_frame_ref: values.default_frame_ref ?? null,
    parents: [],
    frames: [],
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
    semantic: values.semantic ?? `parents/${values.id}.json`,
    svg: values.svg ?? `parents/${values.id}.svg`,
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
    version: '0.1',
    id: values.id,
    label: values.label ?? values.id,
    instances: [],
    links: [],
    interactions: values.interactions && typeof values.interactions === 'object'
      ? clone(values.interactions)
      : {},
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
    placement: values.placement && typeof values.placement === 'object'
      ? clone(values.placement)
      : {},
    visible: values.visible !== false,
  };
  frame.instances.push(instance);
  return instance;
}

function endpoint(values, key) {
  const value = values?.[key];
  if (!value || typeof value !== 'object') throw new Error(`frame link requires ${key}`);
  if (!value.instance_ref) throw new Error(`frame link ${key} requires instance_ref`);
  if (!value.ref) throw new Error(`frame link ${key} requires ref`);
  return {
    instance_ref: value.instance_ref,
    ref: value.ref,
  };
}

function addFrameLink(frame, values = {}) {
  const link = {
    id: values.id ?? `link_${String(frame.links.length + 1).padStart(4, '0')}`,
    source: endpoint(values, 'source'),
    target: endpoint(values, 'target'),
    link_type: values.link_type ?? 'relation',
    label: values.label ?? '',
  };
  if (frame.links.some(existing => existing.id === link.id)) throw new Error(`duplicate frame link id: ${link.id}`);
  frame.links.push(link);
  return link;
}

function parentMap(pkg) {
  return new Map(pkg.parents.map(parent => [parent.id, parent]));
}

function frameMap(pkg) {
  return new Map(pkg.frames.map(frame => [frame.id, frame]));
}

function validatePackageIndex(pkg) {
  if (!pkg || pkg.format !== 'SSVG') throw new Error('invalid SSVG package index');
  if (!Array.isArray(pkg.parents)) throw new Error('SSVG package parents must be an array');
  if (!Array.isArray(pkg.frames)) throw new Error('SSVG package frames must be an array');

  const parentIds = new Set();
  const paths = new Set(['ssvg.json']);
  for (const parent of pkg.parents) {
    if (!parent.id || parentIds.has(parent.id)) throw new Error(`invalid or duplicate parent id: ${parent.id}`);
    parentIds.add(parent.id);
    const derived = layoutClassForProjection(parent.projection_type);
    if (parent.layout_class !== derived) {
      throw new Error(`parent ${parent.id} layout_class mismatch: expected ${derived}`);
    }
    for (const path of [parent.semantic, parent.svg]) {
      if (!path || paths.has(path)) throw new Error(`invalid or duplicate package member path: ${path}`);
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
  if (!Array.isArray(frame.instances)) throw new Error(`frame ${frame.id} instances must be an array`);
  if (!Array.isArray(frame.links)) throw new Error(`frame ${frame.id} links must be an array`);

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

  const linkIds = new Set();
  for (const link of frame.links) {
    if (!link.id || linkIds.has(link.id)) throw new Error(`frame ${frame.id} duplicate link id: ${link.id}`);
    linkIds.add(link.id);
    for (const endpointName of ['source', 'target']) {
      const ep = link[endpointName];
      if (!ep?.instance_ref || !ep?.ref) throw new Error(`frame ${frame.id} link ${link.id} invalid ${endpointName}`);
      if (!instances.has(ep.instance_ref)) {
        throw new Error(`frame ${frame.id} link ${link.id} unresolved instance_ref: ${ep.instance_ref}`);
      }
    }
  }
  return frame;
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
  addParentInstance,
  addFrameLink,
  validatePackageIndex,
  validateFrameDocument,
  resolveFrame,
});
