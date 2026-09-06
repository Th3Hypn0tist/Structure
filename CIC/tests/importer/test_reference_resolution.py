from __future__ import annotations

import unittest

from CIC import import_files
from CIC.reference_resolution import resolve_code_references
from server.cic_repository_projection import build_cic_repository_projection


class CICReferenceResolutionTests(unittest.TestCase):
    def test_CIC_RESOLVE_001_direct_python_import_resolves_exact_local_file(self):
        bundle = import_files([
            {"path": "app.py", "content": "import pkg.service\n"},
            {"path": "pkg/service.py", "content": "VALUE = 1\n"},
        ])
        evidence = bundle.ir["reference_evidence"]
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
        item = bundle.ir["reference_evidence"][0]
        self.assertEqual(item["target_reference"], "pkg.service")
        self.assertEqual(item["target_entity_ref"], "FILE::pkg/service.py")
        self.assertNotIn("handler.py", item["candidate_paths"])

    def test_CIC_RESOLVE_003_relative_from_import_uses_source_package(self):
        bundle = import_files([
            {"path": "pkg/app.py", "content": "from .service import handler\n"},
            {"path": "pkg/service.py", "content": "def handler():\n    return True\n"},
        ])
        item = bundle.ir["reference_evidence"][0]
        self.assertEqual(item["target_entity_ref"], "FILE::pkg/service.py")
        self.assertEqual(item["candidate_paths"], ["pkg/service.py", "pkg/service/__init__.py"])

    def test_CIC_RESOLVE_004_no_proven_local_target_remains_unresolved(self):
        bundle = import_files([
            {"path": "app.py", "content": "import os\n"},
        ])
        item = bundle.ir["reference_evidence"][0]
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
        item = bundle.ir["reference_evidence"][0]
        self.assertIsNone(item["target_entity_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertEqual(item["resolution_reason"], "AMBIGUOUS_LOCAL_TARGET")
        self.assertEqual(item["matched_paths"], ["pkg.py", "pkg/__init__.py"])

    def test_CIC_RESOLVE_006_resolution_never_creates_canonical_cw_links(self):
        bundle = import_files([
            {"path": "app.py", "content": "import helper\n"},
            {"path": "helper.py", "content": "VALUE = 1\n"},
        ])
        links = [
            prop
            for entity in bundle.cw["entities"]
            for prop in entity["properties"]
            if prop.get("property_type_ref") == "link"
        ]
        self.assertEqual(links, [])
        self.assertEqual(bundle.ir["reference_evidence"][0]["target_entity_ref"], "FILE::helper.py")
        self.assertEqual(bundle.ir["reference_evidence"][0]["canonical_dependency_status"], "UNRESOLVED")

    def test_CIC_RESOLVE_007_pipeline_evidence_matches_pure_resolver(self):
        bundle = import_files([
            {"path": "app.py", "content": "import helper\n"},
            {"path": "helper.py", "content": "VALUE = 1\n"},
        ])
        self.assertEqual(bundle.ir["reference_evidence"], resolve_code_references(bundle.ir))

    def test_CIC_RESOLVE_008_structure_consumes_same_cic_reference_evidence(self):
        files = [
            {"path": "app.py", "content": "import helper\n"},
            {"path": "helper.py", "content": "VALUE = 1\n"},
        ]
        bundle = import_files(files)
        projection = build_cic_repository_projection(files, source_id="resolver-boundary")
        self.assertEqual(projection["implementation_dependency_evidence"], bundle.ir["reference_evidence"])

    def test_CIC_RESOLVE_020_js_explicit_relative_suffix_resolves_exact_file(self):
        bundle = import_files([
            {"path": "web/app.js", "content": "import { value } from './dep.js';\nexport const run = () => value;\n"},
            {"path": "web/dep.js", "content": "export const value = 1;\n"},
        ])
        item = bundle.ir["reference_evidence"][0]
        self.assertEqual(item["target_reference"], "./dep.js")
        self.assertEqual(item["candidate_paths"], ["web/dep.js"])
        self.assertEqual(item["target_entity_ref"], "FILE::web/dep.js")
        self.assertEqual(item["resolution_reason"], "EXACT_LOCAL_RELATIVE_MODULE")
        self.assertFalse(item["canonical_semantic_authority"])

    def test_CIC_RESOLVE_021_extensionless_js_resolves_only_unique_local_candidate(self):
        bundle = import_files([
            {"path": "web/app.js", "content": "import { value } from './dep';\n"},
            {"path": "web/dep.ts", "content": "export const value: number = 1;\n"},
        ])
        item = bundle.ir["reference_evidence"][0]
        self.assertEqual(item["target_entity_ref"], "FILE::web/dep.ts")
        self.assertEqual(item["matched_paths"], ["web/dep.ts"])
        self.assertEqual(item["resolution_reason"], "EXACT_LOCAL_RELATIVE_MODULE")

    def test_CIC_RESOLVE_022_extensionless_directory_index_resolves_unique_candidate(self):
        bundle = import_files([
            {"path": "web/app.ts", "content": "import { value } from './dep';\n"},
            {"path": "web/dep/index.ts", "content": "export const value = 1;\n"},
        ])
        item = bundle.ir["reference_evidence"][0]
        self.assertEqual(item["target_entity_ref"], "FILE::web/dep/index.ts")
        self.assertEqual(item["resolution_reason"], "EXACT_LOCAL_RELATIVE_MODULE")

    def test_CIC_RESOLVE_023_parent_relative_reference_is_lexically_normalized(self):
        bundle = import_files([
            {"path": "web/pages/app.ts", "content": "import { value } from '../dep';\n"},
            {"path": "web/dep.ts", "content": "export const value = 1;\n"},
        ])
        item = bundle.ir["reference_evidence"][0]
        self.assertEqual(item["target_entity_ref"], "FILE::web/dep.ts")
        self.assertIn("web/dep.ts", item["candidate_paths"])

    def test_CIC_RESOLVE_024_multiple_extensionless_candidates_remain_ambiguous(self):
        bundle = import_files([
            {"path": "web/app.js", "content": "import './dep';\n"},
            {"path": "web/dep.js", "content": "export const js = 1;\n"},
            {"path": "web/dep.ts", "content": "export const ts = 1;\n"},
        ])
        item = bundle.ir["reference_evidence"][0]
        self.assertIsNone(item["target_entity_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertEqual(item["resolution_reason"], "AMBIGUOUS_LOCAL_RELATIVE_MODULE")
        self.assertEqual(item["matched_paths"], ["web/dep.js", "web/dep.ts"])

    def test_CIC_RESOLVE_025_bare_package_import_is_not_guessed(self):
        bundle = import_files([
            {"path": "web/app.js", "content": "import React from 'react';\n"},
        ])
        item = bundle.ir["reference_evidence"][0]
        self.assertIsNone(item["target_entity_ref"])
        self.assertEqual(item["candidate_paths"], [])
        self.assertEqual(item["resolution_reason"], "EXTERNAL_OR_UNPROVEN_REFERENCE")
        self.assertEqual(item["target_reference"], "react")

    def test_CIC_RESOLVE_026_re_export_uses_same_relative_resolution(self):
        bundle = import_files([
            {"path": "web/index.ts", "content": "export { value } from './dep';\n"},
            {"path": "web/dep.ts", "content": "export const value = 1;\n"},
        ])
        item = bundle.ir["reference_evidence"][0]
        self.assertEqual(item["import_kind"], "re_export")
        self.assertEqual(item["target_entity_ref"], "FILE::web/dep.ts")

    def test_CIC_RESOLVE_027_js_resolution_never_materializes_dependency_link(self):
        bundle = import_files([
            {"path": "web/app.js", "content": "import './dep.js';\n"},
            {"path": "web/dep.js", "content": "export const value = 1;\n"},
        ])
        canonical_links = [
            prop
            for entity in bundle.cw["entities"]
            for prop in entity["properties"]
            if prop.get("property_type_ref") == "link"
        ]
        self.assertEqual(canonical_links, [])
        self.assertEqual(bundle.ir["reference_evidence"][0]["target_entity_ref"], "FILE::web/dep.js")
        self.assertEqual(bundle.ir["reference_evidence"][0]["canonical_dependency_status"], "UNRESOLVED")

    def test_CIC_RESOLVE_028_structure_consumes_same_js_reference_evidence(self):
        files = [
            {"path": "web/app.ts", "content": "import { value } from './dep';\n"},
            {"path": "web/dep.ts", "content": "export const value = 1;\n"},
        ]
        bundle = import_files(files)
        projection = build_cic_repository_projection(files, source_id="resolver-js-boundary")
        self.assertEqual(projection["implementation_dependency_evidence"], bundle.ir["reference_evidence"])


if __name__ == "__main__":
    unittest.main()
