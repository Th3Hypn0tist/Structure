import { createStoreZip } from './zip_store.js';
import { SsvgPackageModel } from './package_model.js';
import { SsvgCwSvgCodec } from './cw_svg_codec.js';
export { TargetAdapterRegistry, TargetExport } from './target_export.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const EXPORT_STYLE = `
  .ssvg-frame{fill:none;stroke:#243044;stroke-width:1;stroke-dasharray:6 6;vector-effect:non-scaling-stroke}
  .ssvg-link{fill:none;stroke:#6f86a5;stroke-width:2;vector-effect:non-scaling-stroke}
  .ssvg-hierarchy-edge{stroke:#536b8b}
  .ssvg-item rect,.ssvg-item polygon,.ssvg-item ellipse{fill:#111722;stroke:#51627a;stroke-width:1.5;vector-effect:non-scaling-stroke}
  .ssvg-box-fill{fill:#0d1420;stroke:none}
  .ssvg-box[data-role="row"]>.ssvg-box-fill{fill:#121b28}
  .ssvg-box[data-role="cell"]>.ssvg-box-fill,.ssvg-box[data-role="field"]>.ssvg-box-fill{fill:#172233}
  .ssvg-box[data-role="lane"]>.ssvg-box-fill{fill:#101925}
  .ssvg-reference-box>.ssvg-box-fill{fill:none}
  .ssvg-box-stroke{stroke-width:1.5;vector-effect:non-scaling-stroke}
  .ssvg-label,.ssvg-box-label{fill:#eaf0f7;font:13px system-ui,sans-serif;text-anchor:middle;dominant-baseline:middle}
  .ssvg-box-label-outside{fill:#8190a4;font:800 10px system-ui,sans-serif;letter-spacing:.08em;text-anchor:start}
  .ssvg-item[data-projection-type="flowchart"][data-type="general"]>rect{fill:#2b323d;stroke:#75808e}
  .ssvg-item[data-projection-type="flowchart"][data-type="process"]>rect{fill:#294d42;stroke:#73aa96}
  .ssvg-item[data-projection-type="flowchart"][data-type="decision"]>polygon{fill:#6b5423;stroke:#d7b45a}
  .ssvg-item[data-projection-type="flowchart"][data-type="fork"]>rect{fill:#5c3f78;stroke:#b695d7}
  .ssvg-item[data-projection-type="flowchart"][data-type="merge"]>rect{fill:#4d4775;stroke:#9e99d1}
  .ssvg-item[data-projection-type="flowchart"][data-type="join"]>rect{fill:#66506f;stroke:#ba9bc5}
  .ssvg-item[data-projection-type="flowchart"][data-type="start"]>rect{fill:#255b42;stroke:#7bc49e}
  .ssvg-item[data-projection-type="flowchart"][data-type="end"]>rect,.ssvg-item[data-projection-type="flowchart"][data-type="terminal"]>rect{fill:#6b3940;stroke:#d88b96}
  .ssvg-item[data-projection-type="flowchart"][data-type="delay"]>rect{fill:#66512e;stroke:#d0ad68}
  .ssvg-item[data-projection-type="flowchart"][data-type="input"]>rect{fill:#245460;stroke:#72b8c7}
  .ssvg-item[data-projection-type="flowchart"][data-type="output"]>rect{fill:#2e556f;stroke:#7baed0}
  .ssvg-item[data-projection-type="flowchart"][data-type="subprocess"]>rect{fill:#4c416b;stroke:#9f91cf}
  .ssvg-item[data-projection-type="flowchart"][data-type="button"]>rect{fill:#225482;stroke:#7fc0f2}
  .ssvg-item[data-projection-type="flowchart"][data-type="constant"]>rect{fill:#294b72;stroke:#82aedb}
  .ssvg-item[data-projection-type="flowchart"][data-type="toggle"]>rect{fill:#315980;stroke:#8ebfe8}
  .ssvg-item[data-projection-type="flowchart"][data-type="slider"]>rect{fill:#28506c;stroke:#82b7d4}
`;

function documentNode(tag) {
  return globalThis.document.createElementNS(SVG_NS, tag);
}

function contentBoundsForRefs(document, geometry = {}, refs = null, padding = 48) {
  const candidates = refs
    ? [...refs]
    : [
        ...document.items.map(record => record.id),
        ...document.boxes.map(record => record.id),
      ];
  const rects = candidates.map(ref => geometry?.[ref]).filter(Boolean);
  if (!rects.length) return { x: -320, y: -180, w: 640, h: 360 };
  const left = Math.min(...rects.map(rect => rect.x - rect.w / 2)) - padding;
  const right = Math.max(...rects.map(rect => rect.x + rect.w / 2)) + padding;
  const top = Math.min(...rects.map(rect => rect.y - rect.h / 2)) - padding;
  const bottom = Math.max(...rects.map(rect => rect.y + rect.h / 2)) + padding;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

function cleanWorldClone(world) {
  const clone = world.cloneNode(true);
  for (const node of clone.querySelectorAll('.ssvg-anchor,.ssvg-reorder-handle,.ssvg-add-control,.ssvg-operation-control,.ssvg-auto-align-control,.ssvg-link-preview,.ssvg-selection-outline,.ssvg-child-group-handles,.ssvg-link-endpoint,.ssvg-link-hit')) node.remove();
  for (const node of clone.querySelectorAll('.selected,.hovered')) {
    node.classList.remove('selected');
    node.classList.remove('hovered');
  }
  clone.removeAttribute('transform');
  return clone;
}

function filterCloneToProjection(clone, refs, internalLinkRefs) {
  for (const node of [...clone.children]) {
    if (node.classList?.contains('ssvg-frame')) {
      node.remove();
      continue;
    }

    const itemRef = node.getAttribute?.('data-item-ref');
    const boxRef = node.getAttribute?.('data-box-ref');
    const linkRef = node.getAttribute?.('data-link-ref');
    const childRef = node.getAttribute?.('data-child-ref');

    if (itemRef && !refs.has(itemRef)) node.remove();
    else if (boxRef && !refs.has(boxRef)) node.remove();
    else if (linkRef && !internalLinkRefs.has(linkRef)) node.remove();
    else if (childRef && !refs.has(childRef)) node.remove();
  }
  return clone;
}

export function serializeDualSvg(world, document, geometry = {}) {
  const bounds = contentBoundsForRefs(document, geometry);
  const root = documentNode('svg');
  root.setAttribute('xmlns', SVG_NS);
  root.setAttribute('viewBox', `${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`);
  root.setAttribute('width', String(bounds.w));
  root.setAttribute('height', String(bounds.h));
  root.setAttribute('data-ssvg-format', 'SSVG');
  root.setAttribute('data-ssvg-version', '1.0');

  const style = documentNode('style');
  style.textContent = EXPORT_STYLE;
  root.append(style);
  root.append(cleanWorldClone(world));

  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(root)}\n`;
}

export function serializeParentSvg(world, document, geometry, projection) {
  const refs = SsvgCwSvgCodec.projectionRecordRefs(document, projection);
  const internalLinkRefs = new Set(
    (document.links ?? [])
      .filter(link => link.projection_ref === projection.id)
      .map(link => link.id),
  );

  const bounds = contentBoundsForRefs(document, geometry, refs);
  const root = documentNode('svg');
  root.setAttribute('xmlns', SVG_NS);
  root.setAttribute('viewBox', `${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`);
  root.setAttribute('width', String(bounds.w));
  root.setAttribute('height', String(bounds.h));
  root.setAttribute('data-ssvg-format', 'SSVG');
  root.setAttribute('data-ssvg-version', `cw-parent-${SsvgCwSvgCodec.VERSION}`);

  const style = documentNode('style');
  style.textContent = EXPORT_STYLE;
  root.append(style);

  const clone = filterCloneToProjection(cleanWorldClone(world), refs, internalLinkRefs);
  root.append(clone);

  const payload = SsvgCwSvgCodec.encodeParent(document, projection);
  SsvgCwSvgCodec.appendParentMetadata(root, payload);

  return {
    payload,
    svg: `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(root)}\n`,
  };
}

function owningProjectionRef(document, ref) {
  const record = [
    ...(document.items ?? []),
    ...(document.boxes ?? []),
    ...(document.groups ?? []),
    ...(document.frames ?? []),
  ].find(candidate => candidate.id === ref);
  if (record?.projection_ref) return record.projection_ref;

  for (const projection of document.projections ?? []) {
    const refs = SsvgCwSvgCodec.projectionRecordRefs(document, projection);
    if (refs.has(ref)) return projection.id;
  }
  return null;
}

function defaultFrameFromDocument(document, frameId = 'frame:main') {
  const frame = SsvgPackageModel.createFrameDocument({ id: frameId, label: 'Main' });

  for (const projection of document.projections ?? []) {
    SsvgPackageModel.addParentInstance(frame, {
      instance_ref: `${frameId}:${projection.id}`,
      parent_ref: projection.id,
      placement: {
        x: Number(projection.origin?.[0] ?? 0),
        y: Number(projection.origin?.[1] ?? 0),
        scale: 1,
      },
    });
  }
  return frame;
}

function defaultAllViewFromDocument(document) {
  const allView = SsvgPackageModel.createAllView();
  for (const projection of document.projections ?? []) {
    SsvgPackageModel.setAllPlacement(allView, projection.id, {
      x: Number(projection.origin?.[0] ?? 0),
      y: Number(projection.origin?.[1] ?? 0),
      scale: 1,
    });
  }
  return allView;
}

function buildOutgoingLinkSidecars(document) {
  const sidecars = new Map();
  for (const projection of document.projections ?? []) {
    sidecars.set(projection.id, SsvgPackageModel.createParentLinks({ parent_ref: projection.id }));
  }

  for (const link of document.links ?? []) {
    if (link.projection_ref != null) continue; // internal Parent links live in Semantic SVG
    const sourceParent = owningProjectionRef(document, link.source_ref);
    const targetParent = owningProjectionRef(document, link.target_ref);
    if (!sourceParent || !targetParent || sourceParent === targetParent) continue;

    if (!link.link_type) throw new Error(`cross-Parent Link lacks explicit link_type: ${link.id}`);
    if (!link.canonical_owner_ref || !link.canonical_property_ref) {
      throw new Error(`cross-Parent Link lacks canonical Property authority: ${link.id}`);
    }
    const sidecar = sidecars.get(sourceParent);
    SsvgPackageModel.addOutgoingLink(sidecar, {
      id: link.id,
      source_ref: link.source_ref,
      target_ref: link.target_ref,
      link_type_ref: link.link_type,
      label: link.label ?? '',
      canonical_owner_ref: link.canonical_owner_ref,
      canonical_property_ref: link.canonical_property_ref,
    });
  }
  return sidecars;
}

export function buildCwSsvgPackage({
  world,
  semantic,
  geometry = {},
  frameId = 'frame:main',
  frameLabel = 'Main',
}) {
  const document = structuredClone(semantic);
  const pkg = SsvgPackageModel.createPackage({ default_frame_ref: frameId });
  const entries = [];
  const parents = new Map();
  const linkSidecars = buildOutgoingLinkSidecars(document);

  for (const projection of document.projections ?? []) {
    const descriptor = SsvgPackageModel.addParent(pkg, {
      id: projection.id,
      label: projection.label ?? projection.id,
      projection_type: projection.type,
    });
    const built = serializeParentSvg(world, document, geometry, projection);
    const sidecar = linkSidecars.get(projection.id);

    entries.push({ name: descriptor.svg, data: built.svg });
    entries.push({ name: descriptor.links, data: JSON.stringify(sidecar, null, 2) + '\n' });
    parents.set(projection.id, { ...built, links: sidecar });
  }

  const frameDescriptor = SsvgPackageModel.addFrame(pkg, { id: frameId, label: frameLabel });
  const frame = defaultFrameFromDocument(document, frameId);
  frame.label = frameLabel;

  const allView = defaultAllViewFromDocument(document);

  entries.push({ name: frameDescriptor.file, data: JSON.stringify(frame, null, 2) + '\n' });
  entries.push({ name: pkg.all_view.file, data: JSON.stringify(allView, null, 2) + '\n' });
  entries.unshift({ name: 'ssvg.json', data: JSON.stringify(pkg, null, 2) + '\n' });

  return {
    manifest: pkg,
    frame,
    allView,
    parents,
    bytes: createStoreZip(entries),
  };
}

export function buildCurrentWorkspacePackage({
  world,
  semantic,
  geometry = {},
  manifest,
  frames,
  allView,
}) {
  const document = structuredClone(semantic);
  const workspaceManifest = structuredClone(manifest);
  const parents = new Map();
  const linkSidecars = buildOutgoingLinkSidecars(document);

  // Keep descriptor list aligned to the actual canonical Parents in the document.
  const projectionById = new Map((document.projections ?? []).map(projection => [projection.id, projection]));
  workspaceManifest.parents = workspaceManifest.parents
    .filter(parent => projectionById.has(parent.id))
    .map(parent => structuredClone(parent));

  for (const projection of document.projections ?? []) {
    let descriptor = workspaceManifest.parents.find(parent => parent.id === projection.id);
    if (!descriptor) {
      descriptor = SsvgPackageModel.addParent(workspaceManifest, {
        id: projection.id,
        label: projection.label ?? projection.id,
        projection_type: projection.type,
      });
    }

    const built = serializeParentSvg(world, document, geometry, projection);
    const links = linkSidecars.get(projection.id) ?? SsvgPackageModel.createParentLinks({ parent_ref: projection.id });
    parents.set(projection.id, { ...built, links });
  }

  const frameCopies = new Map();
  for (const descriptor of workspaceManifest.frames) {
    const frame = frames.get(descriptor.id);
    if (!frame) throw new Error(`workspace frame missing: ${descriptor.id}`);
    frameCopies.set(descriptor.id, structuredClone(frame));
  }

  return buildWorkspacePackage({
    manifest: workspaceManifest,
    parents,
    frames: frameCopies,
    allView: structuredClone(allView),
  });
}

export function buildWorkspacePackage({ manifest, parents, frames, allView }) {
  SsvgPackageModel.validatePackageIndex(manifest);
  SsvgPackageModel.validateAllView(allView, manifest);
  const entries = [{ name: 'ssvg.json', data: JSON.stringify(manifest, null, 2) + '\n' }];

  for (const descriptor of manifest.parents) {
    const unit = parents.get(descriptor.id);
    if (!unit?.svg) throw new Error(`parent ${descriptor.id} has no serialized SVG`);
    if (!unit?.links) throw new Error(`parent ${descriptor.id} has no outgoing Link sidecar`);
    SsvgPackageModel.validateParentLinks(unit.links, descriptor);
    entries.push({ name: descriptor.svg, data: unit.svg });
    entries.push({ name: descriptor.links, data: JSON.stringify(unit.links, null, 2) + '\n' });
  }

  for (const descriptor of manifest.frames) {
    const frame = frames.get(descriptor.id);
    if (!frame) throw new Error(`frame ${descriptor.id} is not loaded`);
    SsvgPackageModel.validateFrameDocument(frame, manifest);
    entries.push({ name: descriptor.file, data: JSON.stringify(frame, null, 2) + '\n' });
  }

  entries.push({ name: manifest.all_view.file, data: JSON.stringify(allView, null, 2) + '\n' });
  return { bytes: createStoreZip(entries), manifest };
}

function downloadBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  try {
    const anchor = globalThis.document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = 'none';
    globalThis.document.body.append(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

export function downloadSsvgPackage({ world, semantic, geometry = {}, filename = 'structure.ssvg' }) {
  const built = buildCwSsvgPackage({ world, semantic, geometry });
  downloadBytes(built.bytes, filename);
  return built;
}

export function downloadCurrentWorkspacePackage({
  world,
  semantic,
  geometry = {},
  manifest,
  frames,
  allView,
  filename = 'structure.ssvg',
}) {
  const built = buildCurrentWorkspacePackage({ world, semantic, geometry, manifest, frames, allView });
  downloadBytes(built.bytes, filename);
  return built;
}

export function downloadWorkspacePackage({ manifest, parents, frames, allView, filename = 'structure.ssvg' }) {
  const built = buildWorkspacePackage({ manifest, parents, frames, allView });
  downloadBytes(built.bytes, filename);
  return built;
}

export const SsvgExport = Object.freeze({
  serializeDualSvg,
  serializeParentSvg,
  buildCwSsvgPackage,
  buildWorkspacePackage,
  buildCurrentWorkspacePackage,
  downloadSsvgPackage,
  downloadCurrentWorkspacePackage,
  downloadWorkspacePackage,
  defaultFrameFromDocument,
  defaultAllViewFromDocument,
});
