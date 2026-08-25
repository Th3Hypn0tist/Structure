// Stable Structure scene drawing boundary.
// Render backends are registered explicitly; callers never replace functions.
let backend = null;

function assertBackend() {
  if (!backend) throw new Error('Structure scene drawing backend is not configured');
  return backend;
}

function setBackend(next) {
  if (!next || typeof next !== 'object') throw new Error('scene drawing backend must be an object');
  for (const name of ['clear', 'box', 'line', 'text', 'billboardText', 'project', 'screenBounds', 'resize']) {
    if (typeof next[name] !== 'function') throw new Error(`scene drawing backend missing ${name}()`);
  }
  backend = next;
  return backend;
}

export const Drawing = Object.freeze({
  setBackend,
  getBackend: () => assertBackend(),
  clear: (...args) => assertBackend().clear(...args),
  box: (...args) => assertBackend().box(...args),
  line: (...args) => assertBackend().line(...args),
  text: (...args) => assertBackend().text(...args),
  billboardText: (...args) => assertBackend().billboardText(...args),
  project: (...args) => assertBackend().project(...args),
  screenBounds: (...args) => assertBackend().screenBounds(...args),
  resize: (...args) => assertBackend().resize(...args),
});
