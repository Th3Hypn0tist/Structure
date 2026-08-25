// Structure browser bootstrap.
// Native module entry owns dependency order. Reusable WEB-GUI libraries stay
// host-neutral; this adapter owns temporary globals required by classic Structure code.
import { SDOM, S3D } from './webgui/index.js';
import './ui_shell.js';
import './entity_create_dialog.js';
import './progress.js';
import { WorkspaceRead } from './core/workspace.js';
import { AppState } from './core/app_state.js';
import { Selection } from './core/selection.js';

// Structure-only migration bridge. Library namespaces themselves remain immutable.
// The mutable S3D copy exists only because remaining classic Structure render modules
// still attach temporary implementation details during this refactor.
globalThis.SDOM = SDOM;
globalThis.S3D = { ...S3D };

export const StructureCore = Object.freeze({ WorkspaceRead, AppState, Selection });
// Single migration boundary for classic files. Remove when CLASSIC_MODULES is empty.
globalThis.StructureCore = StructureCore;

const CLASSIC_MODULES = Object.freeze([
  './app.js',
  // Native dependency boundary: './render_pipeline.js' loads here.
  './scene_ui_3d.js',
  './entity_editor.js',
  './playback_runtime.js',
  './causal_projection.js',
  './causal_read_semantics.js',
  './projection_visibility.js',
  './event_rule_editor.js',
  // Native dependency boundary: canonical deletion + Link Authoring load here.
  './abstraction_library.js',
  './link_projection.js',
  './flow_material.js',
]);

function loadClassic(relativePath) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL(relativePath, import.meta.url).href;
    script.async = false;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${relativePath}`));
    document.head.appendChild(script);
  });
}

await loadClassic(CLASSIC_MODULES[0]);
await import('./render_pipeline.js');
for (const path of CLASSIC_MODULES.slice(1)) {
  await loadClassic(path);
  if (path === './event_rule_editor.js') {
    await import('./canonical_deletion.js');
    await import('./link_authoring.js');
  }
}
await import('./frame_rate_limit.js');
await import('./workspace_actions.js');

export const StructureBootstrap = Object.freeze({ classicModules: CLASSIC_MODULES, core: StructureCore });
