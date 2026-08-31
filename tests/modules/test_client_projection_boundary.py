from __future__ import annotations

import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


class ClientProjectionBoundaryTests(unittest.TestCase):
    def test_application_state_has_distinct_workspace_and_projection_slots(self):
        source = (ROOT / "static" / "core" / "app_state.js").read_text(encoding="utf-8")
        self.assertIn("workspace: null", source)
        self.assertIn("projectionModel: null", source)

    def test_projection_source_rejects_workspace_alias(self):
        source = (ROOT / "static" / "core" / "projection_source.js").read_text(encoding="utf-8")
        self.assertIn("model === workspace", source)
        self.assertIn("projection model must not alias canonical workspace", source)

    def test_self_projection_load_installs_projection_model_not_workspace(self):
        source = (ROOT / "static" / "ui_controller.js").read_text(encoding="utf-8")
        marker = "async function loadStructureSelfProjection()"
        start = source.index(marker)
        end = source.index("async function saveWorkspace()", start)
        body = source[start:end]
        self.assertIn("installProjectionModel(model)", body)
        self.assertNotIn("state.workspace =", body)

    def test_workspace_save_serializes_only_asserted_canonical_workspace(self):
        source = (ROOT / "static" / "ui_controller.js").read_text(encoding="utf-8")
        marker = "async function saveWorkspace()"
        start = source.index(marker)
        end = source.index("async function loadWorkspace()", start)
        body = source[start:end]
        self.assertIn("const workspace = assertWorkspace()", body)
        self.assertIn("ProjectionSource.assertNotWorkspace(projection, workspace)", body)
        self.assertIn("body: JSON.stringify(workspace)", body)
        self.assertNotIn("JSON.stringify(projection", body)
        self.assertNotIn("JSON.stringify(state.projectionModel", body)

    def test_workspace_reader_never_reads_projection_model(self):
        source = (ROOT / "static" / "core" / "workspace.js").read_text(encoding="utf-8")
        self.assertNotIn("projectionModel", source)
        self.assertNotIn("projection_model", source)


if __name__ == "__main__":
    unittest.main()
