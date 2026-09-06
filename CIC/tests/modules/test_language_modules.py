from __future__ import annotations

import unittest

from CIC.modules.css import extract_css
from CIC.modules.html import extract_html
from CIC.modules.javascript import extract_javascript
from CIC.modules.python import extract_python
from CIC.modules.registry import (
    detect,
    extract,
    install_builtin_modules,
    is_recognized_source_path,
    recognized_suffixes,
)


class CICLanguageModuleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        install_builtin_modules(
            python_extractor=extract_python,
            javascript_extractor=extract_javascript,
            html_extractor=extract_html,
            css_extractor=extract_css,
        )

    def test_dependency_free_frontends_are_available(self):
        expected = {
            "pkg/service.py": "python",
            "web/app.js": "javascript",
            "web/index.html": "html",
            "web/theme.css": "css",
        }
        for path, language_id in expected.items():
            with self.subTest(path=path):
                module = detect(path)
                self.assertIsNotNone(module)
                self.assertEqual(module.language_id, language_id)
                self.assertTrue(module.parser_available)

    def test_typescript_is_recognized_but_not_guessed_as_javascript(self):
        for path in ("web/app.ts", "view.tsx"):
            with self.subTest(path=path):
                module = detect(path)
                self.assertIsNotNone(module)
                self.assertEqual(module.language_id, "typescript")
                self.assertFalse(module.parser_available)
                result = extract(path, "export const value: number = 1;\n")
                self.assertFalse(result["parser_available"])
                self.assertEqual(result["diagnostics"][0]["code"], "PARSER_UNAVAILABLE")

    def test_registry_owns_complete_builtin_source_suffix_vocabulary(self):
        expected = {
            ".py", ".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx",
            ".html", ".htm", ".css",
            ".c", ".cc", ".cpp", ".cxx", ".h", ".hh", ".hpp", ".hxx",
            ".cs", ".java", ".kt", ".kts", ".go", ".rs", ".php", ".hgi",
        }
        self.assertEqual(set(recognized_suffixes()), expected)
        self.assertTrue(is_recognized_source_path("web/view.jsx"))
        self.assertTrue(is_recognized_source_path("web/index.html"))
        self.assertTrue(is_recognized_source_path("web/theme.css"))
        self.assertFalse(is_recognized_source_path("docs/readme.md"))

    def test_unknown_suffix_is_not_guessed(self):
        result = extract("notes.weird", "hello\n")
        self.assertEqual(result["language_id"], "unclassified")
        self.assertEqual(result["diagnostics"][0]["code"], "LANGUAGE_UNCLASSIFIED")

    def test_python_extracts_import_function_and_behavior(self):
        result = extract_python(
            "service.py",
            "import os\n\ndef handle(value):\n    total = value + 1\n    if total > 2:\n        return os.path.join('x', str(total))\n    while total < 2:\n        total += 1\n    return str(total)\n",
        )
        self.assertEqual(result["imports"][0]["module"], "os")
        function = next(item for item in result["symbols"] if item.get("kind") == "function")
        self.assertEqual(function["name"], "handle")
        self.assertTrue(function["logic"]["calls"])
        self.assertTrue(function["logic"]["assignments"])
        self.assertTrue(function["logic"]["operators"])
        self.assertTrue(function["logic"]["comparisons"])
        self.assertTrue(function["logic"]["branches"])
        self.assertTrue(function["logic"]["loops"])
        self.assertTrue(function["logic"]["returns"])

    def test_javascript_extracts_import_export_function_class_and_calls(self):
        source = (
            "import { helper as h } from './dep.js';\n"
            "export function run(value) { return h(value); }\n"
            "export class Controller { open() { return this.close(); } close() { return true; } }\n"
        )
        result = extract_javascript("app.js", source)
        self.assertTrue(result["parser_available"])
        self.assertEqual(result["imports"][0]["module"], "./dep.js")
        function = next(item for item in result["symbols"] if item.get("kind") == "function")
        self.assertEqual(function["qualified_name"], "run")
        self.assertTrue(function["logic"]["calls"])
        self.assertTrue(any(item.get("exported_name") == "run" for item in result["exports"]))
        klass = next(item for item in result["symbols"] if item.get("kind") == "class")
        self.assertEqual(klass["name"], "Controller")
        self.assertEqual({item["qualified_name"] for item in klass["methods"]}, {"Controller.open", "Controller.close"})

    def test_html_extracts_structure_references_and_inline_event_evidence(self):
        result = extract_html(
            "index.html",
            '<!doctype html><main id="app" class="shell active" onclick="openPage()"><script src="./app.js"></script><link rel="stylesheet" href="./theme.css"></main>',
        )
        self.assertTrue(result["parser_available"])
        main = next(item for item in result["html"]["elements"] if item["tag"] == "main")
        self.assertEqual(main["id"], "app")
        self.assertEqual(main["classes"], ["shell", "active"])
        targets = {item["target"] for item in result["html"]["references"]}
        self.assertEqual(targets, {"./app.js", "./theme.css"})
        self.assertEqual(result["html"]["inline_event_attributes"][0]["event_name"], "click")
        self.assertFalse(result["html"]["inline_event_attributes"][0]["canonical_semantic_authority"])

    def test_css_extracts_selectors_declarations_at_rules_and_urls(self):
        result = extract_css(
            "theme.css",
            "@import './base.css';\n#app, .shell { color: red; background-image: url('./bg.png'); --gap: 4px !important; }\n",
        )
        self.assertTrue(result["parser_available"])
        rule = result["css"]["rules"][0]
        self.assertEqual(rule["selectors"], ["#app", ".shell"])
        declarations = {item["name"]: item for item in rule["declarations"]}
        self.assertEqual(declarations["color"]["value"], "red")
        self.assertTrue(declarations["--gap"]["important"])
        self.assertTrue(any(item.get("target") == "./bg.png" for item in result["css"]["references"]))
        self.assertTrue(any(item.get("reference_type") == "import" for item in result["css"]["references"]))

    def test_python_syntax_error_is_preserved_as_diagnostic(self):
        result = extract_python("broken.py", "def broken(:\n    pass\n")
        self.assertEqual(result["diagnostics"][0]["code"], "SYNTAX_ERROR")
        self.assertEqual(result["symbols"], [])


if __name__ == "__main__":
    unittest.main()
