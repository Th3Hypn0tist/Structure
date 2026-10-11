import { createStoreZip } from './zip_store.js';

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
`;

function contentBounds(document, geometry = {}, padding = 48) {
  const refs = [
    ...document.items.map(record => record.id),
    ...document.boxes.map(record => record.id),
  ];
  const rects = refs.map(ref => geometry?.[ref]).filter(Boolean);
  if (!rects.length) return { x: -320, y: -180, w: 640, h: 360 };
  const left = Math.min(...rects.map(rect => rect.x - rect.w / 2)) - padding;
  const right = Math.max(...rects.map(rect => rect.x + rect.w / 2)) + padding;
  const top = Math.min(...rects.map(rect => rect.y - rect.h / 2)) - padding;
  const bottom = Math.max(...rects.map(rect => rect.y + rect.h / 2)) + padding;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

function cleanWorldClone(world) {
  const clone = world.cloneNode(true);
  for (const node of clone.querySelectorAll('.ssvg-anchor,.ssvg-reorder-handle,.ssvg-add-control,.ssvg-operation-control,.ssvg-link-preview,.ssvg-selection-outline')) node.remove();
  for (const node of clone.querySelectorAll('.selected,.hovered')) {
    node.classList.remove('selected');
    node.classList.remove('hovered');
  }
  clone.removeAttribute('transform');
  return clone;
}

export function serializeDualSvg(world, document, geometry = {}) {
  const bounds = contentBounds(document, geometry);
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

function documentNode(tag) {
  return globalThis.document.createElementNS(SVG_NS, tag);
}

export function buildSsvgPackage({ world, semantic, geometry = {}, dualId = 'main' }) {
  const semanticSnapshot = structuredClone(semantic);
  const manifest = {
    format: 'SSVG',
    version: '1.0',
    default_dual_ref: dualId,
    duals: [
      {
        id: dualId,
        svg: `${dualId}.svg`,
        semantic: `${dualId}.json`,
      },
    ],
  };

  const svgText = serializeDualSvg(world, semanticSnapshot, geometry);
  const semanticText = JSON.stringify(semanticSnapshot, null, 2) + '\n';
  const manifestText = JSON.stringify(manifest, null, 2) + '\n';

  const zip = createStoreZip([
    { name: 'ssvg.json', data: manifestText },
    { name: `${dualId}.svg`, data: svgText },
    { name: `${dualId}.json`, data: semanticText },
  ]);

  return {
    manifest,
    semantic: semanticSnapshot,
    svg: svgText,
    bytes: zip,
  };
}

export function downloadSsvgPackage({ world, semantic, geometry = {}, filename = 'structure.ssvg', dualId = 'main' }) {
  const built = buildSsvgPackage({ world, semantic, geometry, dualId });
  const blob = new Blob([built.bytes], { type: 'application/zip' });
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
  return built;
}

export const SsvgExport = Object.freeze({
  serializeDualSvg,
  buildSsvgPackage,
  downloadSsvgPackage,
});
