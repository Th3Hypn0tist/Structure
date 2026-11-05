// Canonical CW package member selection and transport serialization.
// Semantic validation and canonicalization remain server-owned.

const CW_TEXT_SUFFIXES = new Set(['.json', '.cwn', '.cw']);
const cwTextDecoder = new TextDecoder('utf-8');

function cwSuffix(path) {
  const dot = path.lastIndexOf('.');
  return dot < 0 ? '' : path.slice(dot).toLowerCase();
}

function bytesAsBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunk) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunk));
  }
  return btoa(binary);
}

export function cwPackageEntries(entries) {
  const paths = [...entries.keys()];
  const formatEntries = paths.filter(path =>
    path === 'Format/CW.json' || path.endsWith('/Format/CW.json')
  );
  if (formatEntries.length !== 1) {
    throw new Error(`CW import requires exactly one Format/CW.json; found ${formatEntries.length}`);
  }

  const formatPath = formatEntries[0];
  const root = formatPath.slice(0, -'Format/CW.json'.length);
  const modelManifest = `${root}Model/model.cw`;
  if (!entries.has(modelManifest)) throw new Error('CW import requires Model/model.cw');

  const selected = paths.filter(path => {
    if (!path.startsWith(root)) return false;
    const relative = path.slice(root.length);
    if (relative.startsWith('Format/')) return CW_TEXT_SUFFIXES.has(cwSuffix(relative));
    if (relative.startsWith('Model/')) return relative.toLowerCase().endsWith('.cw');
    if (relative.startsWith('Assets/')) return true;
    return false;
  });

  const name = root
    ? root.replace(/\/$/, '').split('/').pop() || 'CW'
    : 'CW';
  return { root, name, selected };
}

export function cwPayloadEntries(entries, selection) {
  return selection.selected.map(path => {
    const bytes = entries.get(path);
    const relative = path.slice(selection.root.length);
    if (relative.startsWith('Assets/')) {
      return { path, content_base64: bytesAsBase64(bytes) };
    }
    return { path, content: cwTextDecoder.decode(bytes) };
  });
}

