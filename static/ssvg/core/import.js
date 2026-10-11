// SSVG package importer.
// ssvg.json is the package index. Semantic JSON is authoritative.
// SVG members are cached/generated render artifacts and are never parsed for structure.

import { readZipEntries } from './zip_reader.js';
import { SsvgModel } from './model.js';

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
  if (!document || typeof document !== 'object') throw new Error(`SSVG dual ${id} semantic document must be an object`);
  if (document.format !== 'SSVG') throw new Error(`SSVG dual ${id} has invalid semantic format`);

  for (const collection of ['frames', 'groups', 'boxes', 'items', 'links', 'projections']) {
    if (!Array.isArray(document[collection])) throw new Error(`SSVG dual ${id} missing array: ${collection}`);
  }

  // Duplicate identities and primitive collection integrity.
  SsvgModel.index(document);

  const map = SsvgModel.index(document);
  for (const kind of ['frame', 'group', 'box', 'item']) {
    const collection = document[SsvgModel.collectionName(kind)];
    for (const record of collection) {
      if (record.parent_ref && !map.has(record.parent_ref)) {
        throw new Error(`SSVG dual ${id} unresolved parent_ref: ${record.parent_ref}`);
      }
    }
  }

  for (const link of document.links) {
    if (!map.has(link.source_ref) || !map.has(link.target_ref)) {
      throw new Error(`SSVG dual ${id} unresolved LINK endpoint: ${link.id}`);
    }
  }

  return document;
}

function validateManifest(manifest) {
  if (!manifest || manifest.format !== 'SSVG') throw new Error('ssvg.json is not an SSVG manifest');
  if (!Array.isArray(manifest.duals) || manifest.duals.length === 0) throw new Error('SSVG manifest requires at least one dual');

  const ids = new Set();
  const paths = new Set(['ssvg.json']);
  for (const dual of manifest.duals) {
    if (!dual || typeof dual.id !== 'string' || !dual.id) throw new Error('every SSVG dual requires an id');
    if (ids.has(dual.id)) throw new Error(`duplicate SSVG dual id: ${dual.id}`);
    ids.add(dual.id);

    if (typeof dual.semantic !== 'string' || !dual.semantic) throw new Error(`SSVG dual ${dual.id} requires semantic path`);
    if (typeof dual.svg !== 'string' || !dual.svg) throw new Error(`SSVG dual ${dual.id} requires svg path`);

    for (const path of [dual.semantic, dual.svg]) {
      if (paths.has(path)) throw new Error(`duplicate SSVG package member path: ${path}`);
      paths.add(path);
    }
  }

  const defaultId = manifest.default_dual_ref ?? manifest.duals[0].id;
  if (!ids.has(defaultId)) throw new Error(`default_dual_ref does not resolve: ${defaultId}`);
  return defaultId;
}

export async function readSsvgPackage(input) {
  const entries = await readZipEntries(input);
  if (!entries.has('ssvg.json')) throw new Error('SSVG package is missing ssvg.json');

  const manifest = parseJson(entries, 'ssvg.json');
  const defaultDualId = validateManifest(manifest);
  const units = new Map();

  for (const dual of manifest.duals) {
    if (!entries.has(dual.semantic)) throw new Error(`SSVG semantic member missing: ${dual.semantic}`);
    if (!entries.has(dual.svg)) throw new Error(`SSVG SVG member missing: ${dual.svg}`);

    const semantic = validateSemantic(parseJson(entries, dual.semantic), dual.id);
    units.set(dual.id, {
      id: dual.id,
      descriptor: structuredClone(dual),
      semantic,
      // Preserve the imported generated artifact for untouched/inactive duals.
      // The editor regenerates it whenever that dual is activated and persisted.
      svg: text(entries, dual.svg),
    });
  }

  return {
    manifest: structuredClone(manifest),
    defaultDualId,
    activeDualId: defaultDualId,
    units,
  };
}

export const SsvgImport = Object.freeze({
  readSsvgPackage,
  validateManifest,
  validateSemantic,
});
