from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


def source(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


class UIStartupBoundaryTests(unittest.TestCase):
    def test_projection_visibility_is_safe_before_workspace_initialization(self):
        visibility = source("projection_visibility.js")
        self.assertIn("if (!state.workspace) return null;", visibility)
        self.assertIn("Workspace initializing", visibility)

    def test_cw_source_ui_does_not_depend_on_authoring_export_button(self):
        sources = source("cw_sources.js")
        install = sources.split("function installUi()", 1)[1].split("StructureRenderPipeline.addBeforeFrame", 1)[0]
        self.assertIn("id: 'addCWSource'", install)
        self.assertIn("id: 'workspaceSourcesButton'", install)
        self.assertNotIn("#exportCw", install)
        self.assertNotIn("insertBefore", install)

    def test_ingress_binds_to_source_owned_add_button(self):
        ingress = source("cw_ingress_ui.js")
        self.assertIn("const oldAddButton = $('#addCWSource');", ingress)
        self.assertIn("oldAddButton.replaceWith(addButton)", ingress)


if __name__ == "__main__":
    unittest.main()
