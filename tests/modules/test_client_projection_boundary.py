from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


class ClientProjectionBoundaryTests(unittest.TestCase):
    def test_application_state_has_workspace_but_no_parallel_projection_model_slot(self):
        source = (STATIC / "core" / "app_state.js").read_text(encoding="utf-8")
        self.assertIn("workspace: null", source)
        self.assertNotIn("projectionModel", source)
        self.assertFalse((STATIC / "core" / "projection_source.js").exists())

    def test_mounted_cw_models_are_owned_by_cw_source_host(self):
        source = (STATIC / "cw_sources.js").read_text(encoding="utf-8")
        self.assertIn("const projections = new Map()", source)
        self.assertIn("function projectionViewModel(instance)", source)
        self.assertIn("projections.get(instance.source_id)", source)
        self.assertNotIn("state.projectionModel", source)

    def test_workspace_save_serializes_workspace_only(self):
        source = (STATIC / "ui_controller.js").read_text(encoding="utf-8")
        start = source.index("async function saveWorkspace()")
        end = source.index("async function loadWorkspace()", start)
        body = source[start:end]
        self.assertIn("const workspace = assertWorkspace()", body)
        self.assertIn("body: JSON.stringify(workspace)", body)
        self.assertNotIn("projection", body)
        self.assertNotIn("cw", body.lower())

    def test_workspace_reader_never_reads_mounted_projection_models(self):
        source = (STATIC / "core" / "workspace.js").read_text(encoding="utf-8")
        self.assertNotIn("projectionModel", source)
        self.assertNotIn("projection_model", source)
        self.assertNotIn("cw_projection", source)


if __name__ == "__main__":
    unittest.main()
