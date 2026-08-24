// Structure browser bootstrap.
// Native module entry owns dependency order. Legacy feature files are loaded
// through one explicit boundary while they are migrated to ES modules.
import './sdom.js';

const CLASSIC_MODULES = Object.freeze([
  './ui_shell.js',
  './3d/core.js',
  './3d/math.js',
  './3d/objects/object.js',
  './3d/objects/primitives.js',
  './3d/objects/anchors.js',
  './3d/objects/links.js',
  './3d/objects/props_item.js',
  './3d/objects/props.js',
  './3d/objects/event_item.js',
  './3d/objects/events.js',
  './3d/objects/pulse.js',
  './3d/objects/highlight.js',
  './entity_create_dialog.js',
  './app.js',
  './render_pipeline.js',
  './scene_ui_3d.js',
  './entity_editor.js',
  './playback_runtime.js',
  './causal_projection.js',
  './causal_read_semantics.js',
  './projection_visibility.js',
  './event_rule_editor.js',
  './canonical_deletion.js',
  './link_authoring.js',
  './abstraction_library.js',
  './link_projection.js',
  './flow_material.js',
  './workspace_actions.js',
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

for (const path of CLASSIC_MODULES) await loadClassic(path);

export const StructureBootstrap = Object.freeze({ classicModules: CLASSIC_MODULES });
