import { createStoreZip } from './zip_store.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const EXPORT_STYLE = `
  .ssvg-frame{fill:none;stroke:#243044;stroke-width:1;stroke-dasharray:6 6;vector-effect:non-scaling-stroke}
  .ssvg-link{fill:none;stroke:#6f86a5;stroke-width:2;vector-effect:non-scaling-stroke}
  .ssvg-item rect,.ssvg-item polygon,.ssvg-item ellipse{fill:#111722;stroke:#51627a;stroke-width:1.5;vector-effect:non-scaling-stroke}
  .ssvg-item[data-type="matrix"] rect,.ssvg-item[data-type="table"] rect,.ssvg-item[data-type="lane"] rect{fill:#0d1420;stroke:#3f5068}
  .ssvg-item[data-type="row"] rect{fill:#121b28}
  .ssvg-item[data-type="cell"] rect,.ssvg-item[data-type="field"] rect{fill:#172233}
  .ssvg-label{fill:#eaf0f7;font:13px system-ui,sans-serif;text-anchor:middle;dominant-baseline:middle}
  .ssvg-type{fill:#71839b;font:9px system-ui,sans-serif;text-anchor:middle;text-transform:uppercase}
`;

function contentBounds(document, padding = 48) {
  if (!document.items.length) return { x: -320, y: -180, w: 640, h: 360 };
  const left = Math.min(...document.items.map(item => item.x - item.w / 2)) - padding;
  const right = Math.max(...document.items.map(item => item.x + item.w / 2)) + padding;
  const top = Math.min(...document.items.map(item => item.y - item.h / 2)) - padding;
  const bottom = Math.max(...document.items.map(item => item.y + item.h / 2)) + padding;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

function cleanWorldClone(world) {
  const clone = world.cloneNode(true);
  for (const node of clone.querySelectorAll('.ssvg-anchor,.ssvg-reorder-handle,.ssvg-link-preview')) node.remove();
  for (const node of clone.querySelectorAll('.selected,.hovered')) {
    node.classList.remove('selected');
    node.classList.remove('hovered');
  }
  clone.removeAttribute('transform');
  return clone;
}

export function serializeDualSvg(world, document) {
  const bounds = contentBounds(document);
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

export function buildSsvgPackage({ world, semantic, dualId = 'main' }) {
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

  const svgText = serializeDualSvg(world, semanticSnapshot);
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

export function downloadSsvgPackage({ world, semantic, filename = 'structure.ssvg', dualId = 'main' }) {
  const built = buildSsvgPackage({ world, semantic, dualId });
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
