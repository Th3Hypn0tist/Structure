from __future__ import annotations

import unittest

from CIC import import_files
from CIC.modules.registry import detect


class CICStdlibCoreTests(unittest.TestCase):
    def test_CIC_CORE_001_public_import_chain_requires_no_external_parser_runtime(self):
        bundle = import_files([
            {"path": "app.py", "content": "def run():\n    return True\n"},
            {"path": "web/app.js", "content": "export function run() { return true; }\n"},
            {"path": "web/index.html", "content": "<main id=\"app\"><script src=\"./app.js\"></script></main>\n"},
            {"path": "web/style.css", "content": "#app { background-image: url('./bg.png'); }\n"},
            {"path": "web/view.ts", "content": "export const value: number = 1;\n"},
        ])

        self.assertTrue(bundle.ir["policy"]["stdlib_core_only"])
        self.assertFalse(bundle.ir["policy"]["external_parser_runtime_required"])
        self.assertEqual(bundle.ir["policy"]["builtin_frontends"], ["python", "javascript", "html", "css"])

        by_path = {item["path"]: item["language_ir"] for item in bundle.ir["files"]}
        for path in ("app.py", "web/app.js", "web/index.html", "web/style.css"):
            with self.subTest(path=path):
                self.assertTrue(by_path[path]["parser_available"])
                self.assertFalse(any(item.get("code") == "PARSER_UNAVAILABLE" for item in by_path[path]["diagnostics"]))

        self.assertFalse(by_path["web/view.ts"]["parser_available"])
        self.assertEqual(by_path["web/view.ts"]["diagnostics"][0]["code"], "PARSER_UNAVAILABLE")

    def test_CIC_CORE_002_dependency_free_builtin_frontends_are_parser_available(self):
        expected = {
            "service.py": True,
            "app.js": True,
            "index.html": True,
            "theme.css": True,
            "view.ts": False,
            "main.cpp": False,
            "logic.hgi": False,
        }
        import_files([])
        for path, parser_available in expected.items():
            with self.subTest(path=path):
                module = detect(path)
                self.assertIsNotNone(module)
                self.assertEqual(module.parser_available, parser_available)


if __name__ == "__main__":
    unittest.main()
