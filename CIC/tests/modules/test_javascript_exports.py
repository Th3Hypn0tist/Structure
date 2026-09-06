from __future__ import annotations

import unittest

from CIC.modules.javascript import extract_javascript, extract_typescript


class CICJavaScriptExportExtractionTests(unittest.TestCase):
    def test_EXPORT_001_named_function_export_targets_function_surface(self):
        result = extract_javascript("dep.js", "export function helper() { return 1; }\n")
        self.assertEqual(result["diagnostics"], [])
        self.assertEqual(result["exports"], [{
            "kind": "local_export",
            "exported_name": "helper",
            "local_name": "helper",
            "target_kind": "function",
            "target_qualified_name": "helper",
            "span": result["exports"][0]["span"],
        }])

    def test_EXPORT_002_default_named_function_preserves_local_and_default_names(self):
        result = extract_javascript("dep.js", "export default function helper() { return 1; }\n")
        export = result["exports"][0]
        self.assertEqual(export["exported_name"], "default")
        self.assertEqual(export["local_name"], "helper")
        self.assertEqual(export["target_kind"], "function")
        self.assertEqual(export["target_qualified_name"], "helper")
        function = next(item for item in result["symbols"] if item.get("kind") == "function")
        self.assertEqual(function["qualified_name"], "helper")

    def test_EXPORT_003_anonymous_default_function_gets_deterministic_default_surface(self):
        result = extract_javascript("dep.js", "export default function () { return 1; }\n")
        export = result["exports"][0]
        self.assertEqual(export["exported_name"], "default")
        self.assertEqual(export["target_qualified_name"], "default")
        function = next(item for item in result["symbols"] if item.get("kind") == "function")
        self.assertEqual(function["name"], "default")
        self.assertEqual(function["qualified_name"], "default")

    def test_EXPORT_004_export_alias_keeps_exported_and_local_identity_separate(self):
        result = extract_javascript(
            "dep.js",
            "function helper() { return 1; }\nexport { helper as publicHelper };\n",
        )
        export = result["exports"][0]
        self.assertEqual(export["exported_name"], "publicHelper")
        self.assertEqual(export["local_name"], "helper")
        self.assertEqual(export["target_kind"], "reference")
        self.assertEqual(export["target_qualified_name"], "helper")

    def test_EXPORT_005_default_identifier_export_points_to_local_reference(self):
        result = extract_javascript(
            "dep.js",
            "function helper() { return 1; }\nexport default helper;\n",
        )
        export = result["exports"][0]
        self.assertEqual(export["exported_name"], "default")
        self.assertEqual(export["local_name"], "helper")
        self.assertEqual(export["target_kind"], "reference")
        self.assertEqual(export["target_qualified_name"], "helper")

    def test_EXPORT_006_re_export_is_evidence_not_local_function_identity(self):
        result = extract_javascript("index.js", "export { helper } from './dep.js';\n")
        export = result["exports"][0]
        self.assertEqual(export["kind"], "re_export")
        self.assertEqual(export["source_module"], "./dep.js")
        self.assertEqual(export["target_kind"], "unresolved_re_export")
        self.assertIsNone(export["target_qualified_name"])

    def test_EXPORT_007_typescript_exported_arrow_function_is_function_target(self):
        result = extract_typescript(
            "dep.ts",
            "export const helper = (value: number): number => value + 1;\n",
        )
        export = result["exports"][0]
        self.assertEqual(export["exported_name"], "helper")
        self.assertEqual(export["target_kind"], "function")
        self.assertEqual(export["target_qualified_name"], "helper")


if __name__ == "__main__":
    unittest.main()
