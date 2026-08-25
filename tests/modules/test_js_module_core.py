from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


def source(path: str) -> str:
    return (STATIC / path).read_text(encoding="utf-8")


class JsModuleCoreTests(unittest.TestCase):
    def test_bootstrap_imports_explicit_core_modules(self):
        bootstrap = source("bootstrap.js")
        self.assertIn("import { WorkspaceRead } from './core/workspace.js';", bootstrap)
        self.assertIn("import { AppState } from './core/app_state.js';", bootstrap)
        self.assertIn("export const StructureCore", bootstrap)

    def test_workspace_core_is_pure_canonical_read_logic(self):
        workspace = source("core/workspace.js")
        self.assertIn("export const WorkspaceRead", workspace)
        self.assertIn("function canonicalIndex(workspace)", workspace)
        self.assertIn("property.property_type_ref === 'link'", workspace)
        self.assertNotIn("document.", workspace)
        self.assertNotIn("window.", workspace)
        self.assertNotIn("globalThis.", workspace)
        self.assertNotIn(".push(", workspace)
        self.assertNotIn(".splice(", workspace)

    def test_app_state_contains_runtime_state_not_semantic_catalogs(self):
        state = source("core/app_state.js")
        self.assertIn("workspace: null", state)
        self.assertIn("selected: new Set()", state)
        self.assertIn("lookAtEntityId: null", state)
        self.assertIn("linkSource: null", state)
        self.assertIn("export const AppState", state)
        for forbidden in ("rulesets:", "node_types:", "color_spaces:", "properties:"):
            self.assertNotIn(forbidden, state)

    def test_core_modules_have_no_sdom_or_s3d_cross_dependency(self):
        combined = source("core/workspace.js") + source("core/app_state.js")
        self.assertNotIn("SDOM", combined)
        self.assertNotIn("S3D", combined)


if __name__ == "__main__":
    unittest.main()
