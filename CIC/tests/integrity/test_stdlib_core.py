from __future__ import annotations

import unittest

from CIC import import_files
from CIC.modules.registry import detect


class CICStdlibCoreTests(unittest.TestCase):
    def test_CIC_CORE_001_public_import_chain_requires_no_external_parser_runtime(self):
        bundle = import_files([
            {"path": "app.py", "content": "def run():\n    return True\n"},
            {"path": "web/app.js", "content": "export function run() { return true; }\n"},
            {"path": "web/view.ts", "content": "export const value: number = 1;\n"},
        ])

        self.assertTrue(bundle.ir["policy"]["stdlib_core_only"])
        self.assertFalse(bundle.ir["policy"]["external_parser_runtime_required"])

        by_path = {item["path"]: item["language_ir"] for item in bundle.ir["files"]}
        self.assertTrue(by_path["app.py"]["parser_available"])
        for path in ("web/app.js", "web/view.ts"):
            with self.subTest(path=path):
                self.assertFalse(by_path[path]["parser_available"])
                self.assertEqual(by_path[path]["diagnostics"][0]["code"], "PARSER_UNAVAILABLE")
                self.assertEqual(by_path[path]["symbols"], [])

    def test_CIC_CORE_002_only_python_builtin_frontend_is_parser_available(self):
        expected = {
            "service.py": True,
            "app.js": False,
            "view.ts": False,
            "index.html": False,
            "main.cpp": False,
            "logic.hgi": False,
        }
        import_files([])  # installs the dependency-free built-in registry
        for path, parser_available in expected.items():
            with self.subTest(path=path):
                module = detect(path)
                self.assertIsNotNone(module)
                self.assertEqual(module.parser_available, parser_available)


if __name__ == "__main__":
    unittest.main()
