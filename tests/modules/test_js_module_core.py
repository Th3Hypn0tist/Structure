from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


def source(path: str) -> str:
    return (STATIC / path).read_text(encoding="utf-8")


class JsModuleCoreTests(unittest.TestCase):
    def test_bootstrap_imports_explicit_core_modules(self):
        bootstrap = source("bootstrap3d.js")
        runtime = source("structure_runtime.js")
        self.assertIn("import { WorkspaceRead } from './core/workspace.js';", runtime)
        self.assertIn("import { AppState } from './core/app_state.js';", runtime)
        self.assertIn("import { Selection } from './core/selection.js';", runtime)
        self.assertIn("import './app.js';", bootstrap)
        self.assertNotIn("globalThis.Structure", bootstrap + runtime)

    def test_workspace_core_is_pure_projection_state_read_logic(self):
        workspace = source("core/workspace.js")
        self.assertIn("export const WorkspaceRead", workspace)
        self.assertIn("function sourceMap(workspace)", workspace)
        self.assertIn("function projectionMap(workspace)", workspace)
        self.assertIn("function hierarchyState(projection", workspace)
        for forbidden in (
            "canonicalIndex", "property_type_ref", "ruleset_ref",
            "workspace.entities", "workspace.node_types", "workspace.rulesets",
            "document.", "window.", "globalThis.", ".push(", ".splice(",
        ):
            self.assertNotIn(forbidden, workspace)

    def test_app_state_contains_runtime_state_not_semantic_catalogs(self):
        state = source("core/app_state.js")
        self.assertIn("workspace: null", state)
        self.assertIn("selected: new Set()", state)
        self.assertIn("lookAtEntityId: null", state)
        self.assertIn("linkSource: null", state)
        self.assertIn("export const AppState", state)
        for forbidden in ("rulesets:", "node_types:", "color_spaces:", "properties:"):
            self.assertNotIn(forbidden, state)

    def test_selection_module_is_pure_runtime_state_transition_logic(self):
        selection = source("core/selection.js")
        self.assertIn("function normalizeActive", selection)
        self.assertIn("function toggle", selection)
        self.assertIn("function replace", selection)
        self.assertIn("function clear", selection)
        self.assertIn("export const Selection", selection)
        for forbidden in ("document.", "window.", "SDOM", "S3D", "property_type_ref", "ruleset_ref"):
            self.assertNotIn(forbidden, selection)

    def test_core_modules_have_no_sdom_or_s3d_cross_dependency(self):
        combined = source("core/workspace.js") + source("core/app_state.js") + source("core/selection.js")
        self.assertNotIn("SDOM", combined)
        self.assertNotIn("S3D", combined)


if __name__ == "__main__":
    unittest.main()
