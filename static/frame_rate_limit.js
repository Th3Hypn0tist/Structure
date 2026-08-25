// Structure frame-rate setting.
// The render pipeline owns scheduling; this module only owns the Settings control
// and persisted local preference. It never wraps or replaces global render().
import { SDOM } from './sdom.js';

if (!window.StructureRenderPipeline) throw new Error('Structure render pipeline must load before frame-rate settings');

const STORAGE_KEY = 'structure.frame_rate_limit';
const DEFAULT_FPS = 25;
const OPTIONS = Object.freeze([15, 25, 30, 60, 120, 0]); // 0 = display / uncapped rAF

function normalize(value) {
  const numeric = Number(value);
  return OPTIONS.includes(numeric) ? numeric : DEFAULT_FPS;
}

function loadLimit() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === null ? DEFAULT_FPS : normalize(stored);
  } catch (_) {
    return DEFAULT_FPS;
  }
}

let frameRateLimit = loadLimit();

function syncControl() {
  const select = document.querySelector('#frameRateLimit');
  if (select) select.value = String(frameRateLimit);
}

function saveLimit(value) {
  frameRateLimit = normalize(value);
  window.StructureRenderPipeline.setFpsLimit(frameRateLimit);
  try { localStorage.setItem(STORAGE_KEY, String(frameRateLimit)); } catch (_) {}
  syncControl();
  return frameRateLimit;
}

function installControl() {
  const settings = document.querySelector('#settings');
  if (!settings || document.querySelector('#frameRateLimit')) return;
  const select = SDOM.select({ id: 'frameRateLimit' });
  SDOM.replace(select, OPTIONS.map(value => SDOM.option(String(value), value === 0 ? 'Display' : String(value))));
  select.addEventListener('change', () => saveLimit(select.value));
  SDOM.mount(settings, [
    SDOM.h('hr'),
    SDOM.h('h3', { text: 'Rendering' }),
    SDOM.h('label', {}, ['FPS limit ', select]),
  ]);
  syncControl();
}

window.StructureRenderPipeline.setFpsLimit(frameRateLimit);

export const StructureFrameRateLimit = Object.freeze({
  defaultFps: DEFAULT_FPS,
  options: OPTIONS,
  get: () => frameRateLimit,
  set: saveLimit,
  stats: () => ({ limit: frameRateLimit, ...window.StructureRenderPipeline.stats() }),
  installControl,
});
window.StructureFrameRateLimit = StructureFrameRateLimit;

if (document.readyState === 'loading') window.addEventListener('load', installControl, { once: true });
else installControl();
