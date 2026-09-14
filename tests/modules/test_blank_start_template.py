from __future__ import annotations

import unittest
from pathlib import Path

from server.cw_editor import CWEditorStore
from server.start_templates import StartTemplateLibrary

ROOT = Path(__file__).resolve().parents[2]


class BlankStartTemplateTests(unittest.TestCase):
    def test_blank_is_an_ordinary_self_contained_cw_package(self):
        library = StartTemplateLibrary(str(ROOT / "StartTemplate"))
        templates = {item["id"] for item in library.list()}
        self.assertIn("Blank", templates)
        self.assertIn("Ultralight_CMS", templates)

        files = library.files("Blank")
        paths = {item["path"] for item in files}
        self.assertIn("Format/CW.json", paths)
        self.assertIn("Model/model.cw", paths)

        store = CWEditorStore()
        projection = store.project(files, source_id="cw:start:Blank")
        self.assertEqual(projection["kind"], "cw_projection")
        self.assertEqual(projection["summary"]["entities"], 0)
        self.assertEqual(projection["summary"]["canonical_properties"], 0)
        self.assertTrue(projection["authoring_catalog"]["node_types"])
        self.assertTrue(projection["projection_policy"]["package_local_dr_semantics_are_projection_gate"])

    def test_blank_contains_no_parallel_startup_semantics(self):
        source = (ROOT / "static" / "start_templates.js").read_text(encoding="utf-8")
        self.assertNotIn("blankWorkspace", source)
        self.assertNotIn("startBlank", source)
        self.assertIn("loadTemplate(template.id)", source)
        self.assertIn("requires at least one self-contained CW package", source)


if __name__ == "__main__":
    unittest.main()
