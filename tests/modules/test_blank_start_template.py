from __future__ import annotations

import json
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
        self.assertIn("Format/CCF.json", paths)
        self.assertIn("Format/DR.json", paths)
        self.assertIn("Model/model.cw", paths)

        documents = {
            item["path"]: json.loads(item["content"])
            for item in files
            if "content" in item and item["path"] in {"Format/CCF.json", "Format/DR.json", "Model/model.cw"}
        }
        self.assertEqual(documents["Format/CCF.json"]["version"], "2.5.0")
        self.assertEqual(documents["Format/DR.json"]["version"], "4.4.0-reference")
        self.assertEqual(documents["Model/model.cw"]["format"]["format_version"], "2.5.0")

        store = CWEditorStore()
        projection = store.project(files, source_id="cw:start:Blank")
        self.assertEqual(projection["kind"], "cw_projection")
        self.assertEqual(projection["summary"]["entities"], 0)
        self.assertEqual(projection["summary"]["canonical_properties"], 0)
        self.assertTrue(projection["authoring_catalog"]["node_types"])
        self.assertTrue(projection["projection_policy"]["package_local_dr_semantics_are_projection_gate"])

    def test_blank_and_golden_share_the_same_format_bytes(self):
        for relative in ("CCF.json", "CW.json", "DR.json"):
            self.assertEqual(
                (ROOT / "StartTemplate" / "Blank" / "Format" / relative).read_bytes(),
                (ROOT / "StartTemplate" / "Ultralight_CMS" / "Format" / relative).read_bytes(),
                relative,
            )

        blank_types = ROOT / "StartTemplate" / "Blank" / "Format" / "NodeTypes"
        golden_types = ROOT / "StartTemplate" / "Ultralight_CMS" / "Format" / "NodeTypes"
        blank_files = sorted(path.relative_to(blank_types) for path in blank_types.rglob("*") if path.is_file())
        golden_files = sorted(path.relative_to(golden_types) for path in golden_types.rglob("*") if path.is_file())
        self.assertEqual(blank_files, golden_files)
        for relative in blank_files:
            self.assertEqual((blank_types / relative).read_bytes(), (golden_types / relative).read_bytes(), str(relative))

    def test_blank_contains_no_parallel_startup_semantics(self):
        source = (ROOT / "static" / "start_templates.js").read_text(encoding="utf-8")
        app = (ROOT / "static" / "app.js").read_text(encoding="utf-8")
        controller = (ROOT / "static" / "ui_controller.js").read_text(encoding="utf-8")
        self.assertNotIn("blankWorkspace", source)
        self.assertNotIn("startBlank", source)
        self.assertIn("loadTemplate(template.id)", source)
        self.assertIn("requires at least one self-contained CW package", source)
        self.assertIn("loadBlankWorkspace", app)
        self.assertIn("/api/workspace/new", controller)
        self.assertNotIn("starting-scene", app)
        self.assertFalse((ROOT / "server" / "starting_scene.py").exists())


if __name__ == "__main__":
    unittest.main()
