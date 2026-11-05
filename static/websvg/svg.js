// Shared SVG DOM primitive for WebSVG projections.
//
// All SVG element construction goes through this helper so editor modules do not
// create their own factories.

const SVG_NS = 'http://www.w3.org/2000/svg';

export function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value));
  }
  return node;
}
