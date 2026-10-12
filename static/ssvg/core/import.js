// SSVG package importer.
// Current dogfood model:
// - Parent semantic truth is encoded inside Semantic SVG as CW-shaped Entity/Property/Link metadata.
// - Frame JSON composes parent instances and cross-parent links.
// - SVG geometry is never interpreted as semantics.
//
// Legacy dual packages remain readable during migration.

import { readZipEntries } from './zip_reader.js';
import { SsvgModel } from './model.js';
import { SsvgPackageModel } from './package_model.js';
import { SsvgCwSvgCodec } from './cw_svg_codec.js';
import { CanonicalLinkAdapter } from './canonical_link_adapter.js';
import { RuntimeState } from './runtime_state.js';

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

function semanticRefOwners(parentUnits) {
  const owners = new Map();
  for (const [parentRef, unit] of parentUnits) {
    const index = SsvgModel.index(unit.document);
    for (const ref of index.keys()) {
      if (owners.has(ref)) throw new Error(`duplicate CW semantic ref across Parents: ${ref}`);
      owners.set(ref, parentRef);
    }
  }
  return owners;
}

function collectCanonicalLinks(parentUnits) { // compatibility name: sidecars are derived indexes
  const links = new Map();
  const owners = semanticRefOwners(parentUnits);

  for (const [parentRef, unit] of parentUnits) {
    for (const link of unit.links.links) {
      if (owners.get(link.source_ref) !== parentRef) {
        throw new Error(`derived Link index ${link.id} MUST be stored with its source Parent ${owners.get(link.source_ref) ?? 'unknown'}`);
      }
      if (!owners.has(link.target_ref)) {
        throw new Error(`derived Link index ${link.id} unresolved target_ref: ${link.target_ref}`);
      }
      if (links.has(link.id)) throw new Error(`duplicate derived Link index id across Parent sidecars: ${link.id}`);
      links.set(link.id, structuredClone(link));
    }
  }
  return { links, owners };
}

function linkVisibleInContext(link, visibleRefs, visibility = {}) {
  if (!visibleRefs.has(link.source_ref) || !visibleRefs.has(link.target_ref)) return false;
  if (Array.isArray(visibility.link_types) && !visibility.link_types.includes(link.link_type_ref)) return false;
  if (Array.isArray(visibility.hidden_link_refs) && visibility.hidden_link_refs.includes(link.id)) return false;
  return true;
}

function emptyDocument() {
  return SsvgModel.createDocument();
}

function sameJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function mergeCanonicalWorkingSet(target, source) {
  CanonicalLinkAdapter.ensureWorkingSet(target);
  CanonicalLinkAdapter.ensureWorkingSet(source);

  for (const incoming of source.cw.entities ?? []) {
    const existing = target.cw.entities.find(entity => entity.id === incoming.id);
    if (!existing) {
      target.cw.entities.push(structuredClone(incoming));
      continue;
    }

    // The same Entity may be represented in several projections. Its canonical
    // definition must remain one truth; equal repeats are representation reuse.
    if (!sameJson(existing, incoming)) {
      throw new Error(`conflicting canonical Entity definition across Parents: ${incoming.id}`);
    }
  }

  RuntimeState.merge(target, source);

  for (const [key, state] of Object.entries(source.link_projection_state ?? {})) {
    if (key in target.link_projection_state && !sameJson(target.link_projection_state[key], state)) {
      throw new Error(`conflicting Link projection state across Parents: ${key}`);
    }
    target.link_projection_state[key] = structuredClone(state);
  }
}

function mergeParentDocument(target, source, instance) {
  if (target.projections.some(existing => existing.id === instance.parent_ref)) {
    throw new Error(
      `frame ${instance.instance_ref} uses parent ${instance.parent_ref} more than once; duplicate-instance rendering is not implemented yet`,
    );
  }

  mergeCanonicalWorkingSet(target, source);

  for (const key of ['frames', 'groups', 'boxes', 'items']) {
    for (const record of source[key]) target[key].push(structuredClone(record));
  }

  const projection = structuredClone(source.projections[0]);
  if (!projection) throw new Error(`parent ${instance.parent_ref} has no projection`);
  if (projection.id !== instance.parent_ref) {
    throw new Error(`parent projection id mismatch: expected ${instance.parent_ref}, got ${projection.id}`);
  }

  projection.origin = [
    Number(instance.placement?.x ?? projection.origin?.[0] ?? 0),
    Number(instance.placement?.y ?? projection.origin?.[1] ?? 0),
  ];
  target.projections.push(projection);
}

function materializeInstances(packageData, instances, visibility = {}) {
  const document = emptyDocument();
  const visibleRefs = new Set();

  for (const instance of instances) {
    if (instance.visible === false) continue;
    const unit = packageData.parents.get(instance.parent_ref);
    if (!unit) throw new Error(`unresolved Parent: ${instance.parent_ref}`);
    mergeParentDocument(document, unit.document, instance);
    for (const ref of SsvgModel.index(unit.document).keys()) visibleRefs.add(ref);
  }

  // Internal projection Links are rebuilt from canonical CW + projection state.
  CanonicalLinkAdapter.rebuildDerivedLinks(document);

  // Cross-Parent sidecars are derived attachment indexes only. New packages
  // point each entry back to the canonical owner-local Link Property address.
  for (const link of packageData.canonicalLinks.values()) {
    if (!linkVisibleInContext(link, visibleRefs, visibility)) continue;

    if (link.canonical_owner_ref && link.canonical_property_ref) {
      const map = SsvgModel.index(document);
      const source = map.get(link.source_ref)?.record ?? null;
      const target = map.get(link.target_ref)?.record ?? null;
      if (!source || !target) continue;

      const already = document.links.find(candidate =>
        candidate.canonical_owner_ref === link.canonical_owner_ref
        && candidate.canonical_property_ref === link.canonical_property_ref
        && candidate.projection_ref == null
      );
      if (!already) {
        CanonicalLinkAdapter.attach(
          document,
          link.canonical_owner_ref,
          link.canonical_property_ref,
          {
            projection_ref: null,
            source_record: source,
            target_record: target,
          },
        );
      }
      continue;
    }

    // Legacy package fallback: preserve old derived edge until a canonical
    // mutation lazily adopts it. It is never treated as a second authority.
    if (!document.links.some(candidate => candidate.id === link.id)) {
      SsvgModel.addLink(document, {
        id: link.id,
        projection_ref: null,
        source_ref: link.source_ref,
        target_ref: link.target_ref,
        link_type: link.link_type_ref,
        label: link.label ?? '',
      });
    }
  }

  return document;
}

function materializeFrame(packageData, frameRef) {
  const frame = packageData.frames.get(frameRef);
  if (!frame) throw new Error(`frame does not resolve: ${frameRef}`);
  const document = materializeInstances(packageData, frame.instances, frame.visibility);
  validateSemantic(document, frame.id);
  return document;
}

function materializeAll(packageData) {
  const instances = packageData.manifest.parents.map((parent, index) => ({
    instance_ref: `all:${parent.id}`,
    parent_ref: parent.id,
    placement: packageData.allView.placements?.[parent.id] ?? {
      x: (index % 4) * 360,
      y: Math.floor(index / 4) * 260,
      scale: 1,
    },
    visible: true,
  }));
  const document = materializeInstances(packageData, instances, packageData.allView.visibility);
  validateSemantic(document, 'all');
  return document;
}

async function readParentFramePackage(entries, manifest) {
  SsvgPackageModel.validatePackageIndex(manifest);

  const parents = new Map();
  for (const descriptor of manifest.parents) {
    if (!entries.has(descriptor.svg)) throw new Error(`SSVG parent SVG member missing: ${descriptor.svg}`);
    if (!entries.has(descriptor.links)) throw new Error(`SSVG parent Link sidecar missing: ${descriptor.links}`);

    const svg = text(entries, descriptor.svg);
    const parsed = SsvgCwSvgCodec.parseParentSvg(svg);
    const links = parseJson(entries, descriptor.links);

    if (parsed.payload.parent_ref !== descriptor.id) {
      throw new Error(`parent id mismatch: descriptor ${descriptor.id}, SVG ${parsed.payload.parent_ref}`);
    }
    if (parsed.payload.projection_type !== descriptor.projection_type) {
      throw new Error(
        `parent ${descriptor.id} projection type mismatch: descriptor ${descriptor.projection_type}, SVG ${parsed.payload.projection_type}`,
      );
    }

    validateSemantic(parsed.document, descriptor.id);
    SsvgPackageModel.validateParentLinks(links, descriptor);
    parents.set(descriptor.id, {
      descriptor: structuredClone(descriptor),
      payload: structuredClone(parsed.payload),
      document: parsed.document,
      links,
      svg,
    });
  }

  const { links: canonicalLinks } = collectCanonicalLinks(parents);

  const frames = new Map();
  for (const descriptor of manifest.frames) {
    if (!entries.has(descriptor.file)) throw new Error(`SSVG frame member missing: ${descriptor.file}`);
    const frame = parseJson(entries, descriptor.file);
    if (frame.id !== descriptor.id) {
      throw new Error(`frame id mismatch: descriptor ${descriptor.id}, document ${frame.id}`);
    }
    SsvgPackageModel.validateFrameDocument(frame, manifest);
    frames.set(frame.id, frame);
  }

  if (!entries.has(manifest.all_view.file)) throw new Error(`SSVG All view member missing: ${manifest.all_view.file}`);
  const allView = parseJson(entries, manifest.all_view.file);
  SsvgPackageModel.validateAllView(allView, manifest);

  const packageData = {
    mode: 'cw_parent_frame',
    manifest: structuredClone(manifest),
    defaultFrameId: manifest.default_frame_ref ?? manifest.frames[0]?.id ?? null,
    activeFrameId: manifest.default_frame_ref ?? manifest.frames[0]?.id ?? 'all',
    parents,
    frames,
    allView,
    canonicalLinks,
  };

  packageData.resolveFrame = frameRef => SsvgPackageModel.resolveFrame(packageData.manifest, frames, frameRef);
  packageData.materializeFrame = frameRef => materializeFrame(packageData, frameRef);
  packageData.materializeAll = () => materializeAll(packageData);
  return packageData;
}

// Previous experimental package reader retained until the CW parent/frame format
// has completed roundtrip dogfooding.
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
  materializeFrame,
  materializeAll,
  collectCanonicalLinks,
});
