from __future__ import annotations

import unittest

from CIC import import_files


class CICCallShadowingTests(unittest.TestCase):
    def test_CALL_SHADOW_001_parameter_blocks_top_level_function_fallback(self):
        bundle = import_files([
            {
                "path": "app.py",
                "content": (
                    "def helper():\n"
                    "    return 1\n\n"
                    "def run(helper):\n"
                    "    return helper()\n"
                ),
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertEqual(item["target_expression"], "helper")
        self.assertIsNone(item["target_function_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertEqual(item["resolution_reason"], "NO_PROVEN_FUNCTION_SURFACE")
        self.assertIn("helper", item["shadowed_names"])
        self.assertEqual(item["candidate_function_refs"], [])

    def test_CALL_SHADOW_002_local_assignment_blocks_top_level_function_fallback(self):
        bundle = import_files([
            {
                "path": "app.py",
                "content": (
                    "def helper():\n"
                    "    return 1\n\n"
                    "def run(callback):\n"
                    "    helper = callback\n"
                    "    return helper()\n"
                ),
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertIsNone(item["target_function_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertIn("helper", item["shadowed_names"])

    def test_CALL_SHADOW_003_parameter_blocks_imported_namespace_binding(self):
        bundle = import_files([
            {
                "path": "app.py",
                "content": "import dep as d\n\ndef run(d):\n    return d.helper()\n",
            },
            {
                "path": "dep.py",
                "content": "def helper():\n    return 1\n",
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertEqual(item["target_expression"], "d.helper")
        self.assertIsNone(item["target_file_ref"])
        self.assertIsNone(item["target_function_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertIn("d", item["shadowed_names"])

    def test_CALL_SHADOW_004_nested_function_wins_over_shadowed_outer_binding(self):
        bundle = import_files([
            {
                "path": "app.py",
                "content": (
                    "def outer(inner):\n"
                    "    def inner():\n"
                    "        return 1\n"
                    "    return inner()\n"
                ),
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"] == "FUNCTION::app.py::outer")
        self.assertIn("inner", item["shadowed_names"])
        self.assertEqual(item["target_function_ref"], "FUNCTION::app.py::outer.<locals>.inner")
        self.assertEqual(item["resolution_status"], "RESOLVED")

    def test_CALL_SHADOW_005_bare_method_name_is_not_implicit_self_method(self):
        bundle = import_files([
            {
                "path": "controller.py",
                "content": (
                    "class Controller:\n"
                    "    def close(self):\n"
                    "        return True\n"
                    "    def open(self):\n"
                    "        return close()\n"
                ),
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::Controller.open"))
        self.assertEqual(item["target_expression"], "close")
        self.assertIsNone(item["target_function_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertNotIn("FUNCTION::controller.py::Controller.close", item["candidate_function_refs"])

    def test_CALL_SHADOW_020_js_local_binding_blocks_imported_function(self):
        bundle = import_files([
            {
                "path": "web/app.js",
                "content": (
                    "import { helper } from './dep.js';\n"
                    "export function run(callback) {\n"
                    "  const helper = callback;\n"
                    "  return helper();\n"
                    "}\n"
                ),
            },
            {
                "path": "web/dep.js",
                "content": "export function helper() { return 1; }\n",
            },
        ])
        item = next(call for call in bundle.ir["call_evidence"] if call["source_function_ref"].endswith("::run"))
        self.assertIsNone(item["target_function_ref"])
        self.assertEqual(item["resolution_status"], "UNRESOLVED")
        self.assertIn("helper", item["shadowed_names"])
        self.assertEqual(item["candidate_function_refs"], [])


if __name__ == "__main__":
    unittest.main()
