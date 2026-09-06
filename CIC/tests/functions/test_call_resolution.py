from __future__ import annotations

import unittest

from CIC import import_files
from CIC.call_resolution import resolve_function_calls


class CICFunctionCallResolutionTests(unittest.TestCase):
    def test_CALL_001_same_file_top_level_call_resolves_function_properties(self):
        bundle = import_files([
            {"path": "app.py", "content": "def helper():\n    return 1\n\ndef run():\n    return helper()\n"},
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertEqual(item["target_file_ref"], "FILE::app.py")
        self.assertEqual(item["target_function_ref"], "FUNCTION::app.py::helper")
        self.assertEqual(item["resolution_status"], "RESOLVED")
        self.assertEqual(item["resolution_reason"], "EXACT_FUNCTION_SURFACE")
        self.assertTrue(item["function_refs_are_property_refs"])
        self.assertFalse(item["canonical_semantic_authority"])

    def test_CALL_002_parent_call_resolves_nested_function_property(self):
        bundle = import_files([
            {
                "path": "app.py",
                "content": "def outer():\n    def inner():\n        return 1\n    return inner()\n",
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"] == "FUNCTION::app.py::outer")
        self.assertEqual(item["target_function_ref"], "FUNCTION::app.py::outer.<locals>.inner")
        self.assertEqual(item["resolution_status"], "RESOLVED")

    def test_CALL_003_python_self_method_resolves_same_class_surface(self):
        bundle = import_files([
            {
                "path": "controller.py",
                "content": (
                    "class Controller:\n"
                    "    def close(self):\n"
                    "        return True\n"
                    "    def open(self):\n"
                    "        return self.close()\n"
                ),
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::Controller.open"))
        self.assertEqual(item["target_function_ref"], "FUNCTION::controller.py::Controller.close")

    def test_CALL_004_python_from_import_resolves_target_file_function(self):
        bundle = import_files([
            {"path": "app.py", "content": "from dep import helper as h\n\ndef run():\n    return h()\n"},
            {"path": "dep.py", "content": "def helper():\n    return 1\n"},
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertEqual(item["target_file_ref"], "FILE::dep.py")
        self.assertEqual(item["target_function_ref"], "FUNCTION::dep.py::helper")

    def test_CALL_005_python_module_alias_resolves_target_surface(self):
        bundle = import_files([
            {"path": "app.py", "content": "import dep as d\n\ndef run():\n    return d.helper()\n"},
            {"path": "dep.py", "content": "def helper():\n    return 1\n"},
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertEqual(item["target_function_ref"], "FUNCTION::dep.py::helper")

    def test_CALL_020_js_named_import_alias_requires_and_resolves_exported_surface(self):
        bundle = import_files([
            {
                "path": "web/app.js",
                "content": "import { helper as h } from './dep.js';\nexport function run() { return h(); }\n",
            },
            {"path": "web/dep.js", "content": "export function helper() { return 1; }\n"},
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertEqual(item["target_file_ref"], "FILE::web/dep.js")
        self.assertEqual(item["target_function_ref"], "FUNCTION::web/dep.js::helper")
        self.assertEqual(item["resolution_status"], "RESOLVED")

    def test_CALL_021_js_namespace_import_requires_and_resolves_exported_member(self):
        bundle = import_files([
            {
                "path": "web/app.js",
                "content": "import * as dep from './dep.js';\nexport function run() { return dep.helper(); }\n",
            },
            {"path": "web/dep.js", "content": "export function helper() { return 1; }\n"},
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertEqual(item["target_function_ref"], "FUNCTION::web/dep.js::helper")

    def test_CALL_022_js_this_method_resolves_same_class_surface(self):
        bundle = import_files([
            {
                "path": "web/controller.js",
                "content": (
                    "export class Controller {\n"
                    "  close() { return true; }\n"
                    "  open() { return this.close(); }\n"
                    "}\n"
                ),
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::Controller.open"))
        self.assertEqual(item["target_function_ref"], "FUNCTION::web/controller.js::Controller.close")

    def test_CALL_023_default_import_resolves_explicit_default_function_export(self):
        bundle = import_files([
            {
                "path": "web/app.js",
                "content": "import helper from './dep.js';\nexport function run() { return helper(); }\n",
            },
            {"path": "web/dep.js", "content": "export default function helper() { return 1; }\n"},
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertEqual(item["target_file_ref"], "FILE::web/dep.js")
        self.assertEqual(item["target_function_ref"], "FUNCTION::web/dep.js::helper")
        self.assertEqual(item["resolution_status"], "RESOLVED")

    def test_CALL_024_unproven_runtime_call_remains_explicit_unresolved(self):
        bundle = import_files([
            {"path": "web/app.js", "content": "export function run(cb) { return cb(); }\n"},
        ])
        item = bundle.ir["call_evidence"][0]
        self.assertEqual(item["target_expression"], "cb")
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertEqual(item["candidate_function_refs"], [])

    def test_CALL_025_call_resolution_never_creates_canonical_link(self):
        bundle = import_files([
            {"path": "app.py", "content": "def helper():\n    return 1\n\ndef run():\n    return helper()\n"},
        ])
        self.assertTrue(any(item["resolution_status"] == "RESOLVED" for item in bundle.ir["call_evidence"]))
        links = [
            prop
            for entity in bundle.cw["entities"]
            for prop in entity["properties"]
            if prop.get("property_type_ref") == "link"
        ]
        self.assertEqual(links, [])

    def test_CALL_026_pipeline_evidence_matches_pure_call_resolver(self):
        bundle = import_files([
            {"path": "app.py", "content": "def helper():\n    return 1\n\ndef run():\n    return helper()\n"},
        ])
        self.assertEqual(bundle.ir["call_evidence"], resolve_function_calls(bundle.ir))

    def test_CALL_027_named_import_does_not_resolve_private_same_name_function(self):
        bundle = import_files([
            {
                "path": "web/app.js",
                "content": "import { helper } from './dep.js';\nexport function run() { return helper(); }\n",
            },
            {"path": "web/dep.js", "content": "function helper() { return 1; }\nexport const other = 2;\n"},
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertIsNone(item["target_function_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertEqual(item["resolution_reason"], "NO_PROVEN_FUNCTION_SURFACE")

    def test_CALL_028_namespace_import_does_not_resolve_private_member(self):
        bundle = import_files([
            {
                "path": "web/app.js",
                "content": "import * as dep from './dep.js';\nexport function run() { return dep.helper(); }\n",
            },
            {"path": "web/dep.js", "content": "function helper() { return 1; }\nexport const other = 2;\n"},
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertIsNone(item["target_function_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")

    def test_CALL_029_export_alias_resolves_by_exported_name_to_local_function(self):
        bundle = import_files([
            {
                "path": "web/app.js",
                "content": "import { publicHelper } from './dep.js';\nexport function run() { return publicHelper(); }\n",
            },
            {
                "path": "web/dep.js",
                "content": "function helper() { return 1; }\nexport { helper as publicHelper };\n",
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertEqual(item["target_function_ref"], "FUNCTION::web/dep.js::helper")
        self.assertEqual(item["resolution_status"], "RESOLVED")

    def test_CALL_030_default_export_identifier_resolves_local_function(self):
        bundle = import_files([
            {
                "path": "web/app.js",
                "content": "import helper from './dep.js';\nexport function run() { return helper(); }\n",
            },
            {
                "path": "web/dep.js",
                "content": "function internal() { return 1; }\nexport default internal;\n",
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertEqual(item["target_function_ref"], "FUNCTION::web/dep.js::internal")
        self.assertEqual(item["resolution_status"], "RESOLVED")


if __name__ == "__main__":
    unittest.main()
