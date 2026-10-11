// SSVG package importer.
// Supports the experimental parent/frame package model plus the previous dual package
// during prototyping. JSON is authoritative; SVG is never parsed for semantics.

import { readZipEntries } from './zip_reader.js';
import { SsvgModel } from './model.js';
import { SsvgPackageModel } from './package_model.js';

const decoder = new TextDecoder('utf-8');

function text(entries, path) {
  const bytes = entries.get(path);
  if (!bytes) throw new Error(`SSVG package member missing: ${path}`);
  return decoder.decode(bytes);
}

function parseJson(entries, path) {
  try {
    return JSON.parse(text(entries, path));
  } catch (error) {
    throw new Error(`invalid JSON in ${path}: ${error.message}`);
  }
}

function validateSemantic(document, id) {
  if (!document || typeof document !== 'object') throw new Error(`SSVG parent ${id} semantic document must be an object`);
  if (document.format !== 'SSVG') throw new Error(`SSVG parent ${id} has invalid semantic format`);

  for (const collection of ['frames', 'groups', 'boxes', 'items', 'links', 'projections']) {
    if (!Array.isArray(document[collection])) throw new Error(`SSVG parent ${id} missing array: ${collection}`);
  }

  const map = SsvgModel.index(document);
  for (const kind of ['frame', 'group', 'box', 'item']) {
    const collection = document[SsvgModel.collectionName(kind)];
    for (const record of collection) {
      if (record.parent_ref && !map.has(record.parent_ref)) {
        throw new Error(`SSVG parent ${id} unresolved parent_ref: ${record.parent_ref}`);
      }
    }
  }

  for (const link of document.links) {
    if (!map.has(link.source_ref) || !map.has(link.target_ref)) {
      throw new Error(`SSVG parent ${id} unresolved LINK endpoint: ${link.id}`);
    }
  }
  return document;
}

function validateFrameEndpointRefs(frame, parentUnits) {
  const instances = new Map(frame.instances.map(instance => [instance.instance_ref, instance]));
  for (const link of frame.links) {
    for (const endpointName of ['source', 'target']) {
      const endpoint = link[endpointName];
      const instance = instances.get(endpoint.instance_ref);
      const parentUnit = parentUnits.get(instance.parent_ref);
      const semanticIndex = SsvgModel.index(parentUnit.semantic);
      if (!semanticIndex.has(endpoint.ref)) {
        throw new Error(
          `frame ${frame.id} link ${link.id} unresolved ${endpointName} ref ${endpoint.ref} in parent ${instance.parent_ref}`,
        );
      }
    }
  }
}

async function readParentFramePackage(entries, manifest) {
  SsvgPackageModel.validatePackageIndex(manifest);

  const parents = new Map();
  for (const descriptor of manifest.parents) {
    if (!entries.has(descriptor.semantic)) throw new Error(`SSVG parent semantic member missing: ${descriptor.semantic}`);
    if (!entries.has(descriptor.svg)) throw new Error(`SSVG parent SVG member missing: ${descriptor.svg}`);
    parents.set(descriptor.id, {
      descriptor: structuredClone(descriptor),
      semantic: validateSemantic(parseJson(entries, descriptor.semantic), descriptor.id),
      // Generated/cached render artifact only. Never semantic input.
      svg: text(entries, descriptor.svg),
    });
  }

  const frames = new Map();
  for (const descriptor of manifest.frames) {
    if (!entries.has(descriptor.file)) throw new Error(`SSVG frame member missing: ${descriptor.file}`);
    const frame = parseJson(entries, descriptor.file);
    if (frame.id !== descriptor.id) {
      throw new Error(`frame id mismatch: descriptor ${descriptor.id}, document ${frame.id}`);
    }
    SsvgPackageModel.validateFrameDocument(frame, manifest);
    validateFrameEndpointRefs(frame, parents);
    frames.set(frame.id, frame);
  }

  return {
    mode: 'parent_frame',
    manifest: structuredClone(manifest),
    defaultFrameId: manifest.default_frame_ref ?? manifest.frames[0]?.id ?? null,
    activeFrameId: manifest.default_frame_ref ?? manifest.frames[0]?.id ?? null,
    parents,
    frames,
    resolveFrame(frameRef) {
      return SsvgPackageModel.resolveFrame(manifest, frames, frameRef);
    },
  };
}

// Previous experimental package reader retained until parent/frame roundtrip has
// been exercised enough to remove compatibility deliberately.
function validateLegacyManifest(manifest) {
  if (!Array.isArray(manifest.duals) || manifest.duals.length === 0) throw new Error('SSVG manifest requires parents/frames or legacy duals');
  const ids = new Set();
  const paths = new Set(['ssvg.json']);
  for (const dual of manifest.duals) {
    if (!dual?.id || ids.has(dual.id)) throw new Error(`invalid or duplicate legacy dual id: ${dual?.id}`);
    ids.add(dual.id);
    for (const path of [dual.semantic, dual.svg]) {
      if (!path || paths.has(path)) throw new Error(`invalid or duplicate legacy dual path: ${path}`);
      paths.add(path);
    }
  }
  const defaultId = manifest.default_dual_ref ?? manifest.duals[0].id;
  if (!ids.has(defaultId)) throw new Error(`default_dual_ref does not resolve: ${defaultId}`);
  return defaultId;
}

function readLegacyPackage(entries, manifest) {
  const defaultDualId = validateLegacyManifest(manifest);
  const units = new Map();
  for (const dual of manifest.duals) {
    if (!entries.has(dual.semantic)) throw new Error(`SSVG semantic member missing: ${dual.semantic}`);
    if (!entries.has(dual.svg)) throw new Error(`SSVG SVG member missing: ${dual.svg}`);
    units.set(dual.id, {
      id: dual.id,
      descriptor: structuredClone(dual),
      semantic: validateSemantic(parseJson(entries, dual.semantic), dual.id),
      svg: text(entries, dual.svg),
    });
  }
  return {
    mode: 'legacy_dual',
    manifest: structuredClone(manifest),
    defaultDualId,
    activeDualId: defaultDualId,
    units,
  };
}

export async function readSsvgPackage(input) {
  const entries = await readZipEntries(input);
  if (!entries.has('ssvg.json')) throw new Error('SSVG package is missing ssvg.json');

  const manifest = parseJson(entries, 'ssvg.json');
  if (!manifest || manifest.format !== 'SSVG') throw new Error('ssvg.json is not an SSVG manifest');

  if (Array.isArray(manifest.parents) && Array.isArray(manifest.frames)) {
    return readParentFramePackage(entries, manifest);
  }
  return readLegacyPackage(entries, manifest);
}

export const SsvgImport = Object.freeze({
  readSsvgPackage,
  validateSemantic,
});
