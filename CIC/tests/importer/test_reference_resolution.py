from __future__ import annotations

import unittest

from CIC import import_files
from CIC.reference_resolution import resolve_code_references


class CICReferenceResolutionTests(unittest.TestCase):
    def test_CIC_RESOLVE_001_direct_python_import_resolves_exact_local_file(self):
        bundle = import_files([
            {"path": "app.py", "content": "import pkg.service\n"},
            {"path": "pkg/service.py", "content": "VALUE = 1\n"},
        ])
        evidence = resolve_code_references(bundle.ir)
        self.assertEqual(len(evidence), 1)
        item = evidence[0]
        self.assertEqual(item["source_entity_ref"], "FILE::app.py")
        self.assertEqual(item["target_entity_ref"], "FILE::pkg/service.py")
        self.assertEqual(item["resolution_status"], "RESOLVED")
        self.assertEqual(item["resolution_reason"], "EXACT_LOCAL_MODULE")
        self.assertFalse(item["canonical_semantic_authority"])
        self.assertEqual(item["canonical_dependency_status"], "UNRESOLVED")

    def test_CIC_RESOLVE_002_from_import_resolves_module_not_imported_symbol(self):
        bundle = import_files([
            {"path": "app.py", "content": "from pkg.service import handler\n"},
            {"path": "pkg/service.py", "content": "def handler():\n    return True\n"},
        ])
        item = resolve_code_references(bundle.ir)[0]
        self.assertEqual(item["target_reference"], "pkg.service")
        self.assertEqual(item["target_entity_ref"], "FILE::pkg/service.py")
        self.assertNotIn("handler.py", item["candidate_paths"])

    def test_CIC_RESOLVE_003_relative_from_import_uses_source_package(self):
        bundle = import_files([
            {"path": "pkg/app.py", "content": "from .service import handler\n"},
            {"path": "pkg/service.py", "content": "def handler():\n    return True\n"},
        ])
        item = resolve_code_references(bundle.ir)[0]
        self.assertEqual(item["target_entity_ref"], "FILE::pkg/service.py")
        self.assertEqual(item["candidate_paths"], ["pkg/service.py", "pkg/service/__init__.py"])

    def test_CIC_RESOLVE_004_no_proven_local_target_remains_unresolved(self):
        bundle = import_files([
            {"path": "app.py", "content": "import os\n"},
        ])
        item = resolve_code_references(bundle.ir)[0]
        self.assertIsNone(item["target_entity_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertEqual(item["resolution_reason"], "NO_PROVEN_LOCAL_TARGET")
        self.assertEqual(item["target_reference"], "os")

    def test_CIC_RESOLVE_005_multiple_local_module_shapes_remain_unresolved(self):
        bundle = import_files([
            {"path": "app.py", "content": "import pkg\n"},
            {"path": "pkg.py", "content": "VALUE = 1\n"},
            {"path": "pkg/__init__.py", "content": "VALUE = 2\n"},
        ])
        item = resolve_code_references(bundle.ir)[0]
        self.assertIsNone(item["target_entity_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertEqual(item["resolution_reason"], "AMBIGUOUS_LOCAL_TARGET")
        self.assertEqual(item["matched_paths"], ["pkg.py", "pkg/__init__.py"])

    def test_CIC_RESOLVE_006_resolution_never_creates_canonical_cw_links(self):
        bundle = import_files([
            {"path": "app.py", "content": "import helper\n"},
            {"path": "helper.py", "content": "VALUE = 1\n"},
        ])
        before = [
            prop
            for entity in bundle.cw["entities"]
            for prop in entity["properties"]
            if prop.get("property_type_ref") == "link"
        ]
        evidence = resolve_code_references(bundle.ir)
        after = [
            prop
            for entity in bundle.cw["entities"]
            for prop in entity["properties"]
            if prop.get("property_type_ref") == "link"
        ]
        self.assertEqual(before, [])
        self.assertEqual(after, [])
        self.assertEqual(evidence[0]["target_entity_ref"], "FILE::helper.py")
        self.assertEqual(evidence[0]["canonical_dependency_status"], "UNRESOLVED")


if __name__ == "__main__":
    unittest.main()
