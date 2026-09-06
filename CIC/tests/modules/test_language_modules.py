from __future__ import annotations

import unittest

from CIC.modules.javascript import extract_javascript, extract_typescript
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
            typescript_extractor=extract_typescript,
        )

    def test_python_suffix_selects_python_module(self):
        module = detect("pkg/service.py")
        self.assertIsNotNone(module)
        self.assertEqual(module.language_id, "python")
        self.assertTrue(module.parser_available)

    def test_javascript_and_typescript_modules_have_real_extractors(self):
        for path, language_id in (("web/app.js", "javascript"), ("web/app.ts", "typescript")):
            with self.subTest(path=path):
                module = detect(path)
                self.assertIsNotNone(module)
                self.assertEqual(module.language_id, language_id)
                self.assertTrue(module.parser_available)

    def test_known_language_without_extractor_stays_explicit(self):
        result = extract("web/index.html", "<main></main>\n")
        self.assertEqual(result["language_id"], "html")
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

    def test_html_and_css_are_recognized_but_not_guessed(self):
        for path, language_id in (("web/index.html", "html"), ("web/theme.css", "css")):
            with self.subTest(path=path):
                result = extract(path, "source\n")
                self.assertEqual(result["language_id"], language_id)
                self.assertFalse(result["parser_available"])
                self.assertEqual(result["diagnostics"][0]["code"], "PARSER_UNAVAILABLE")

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
        self.assertIsInstance(function["source"], str)
        self.assertIn("def handle", function["source"])

    def test_javascript_extracts_import_function_class_and_behavior(self):
        source = (
            "import { value as readValue } from './dep.js';\n"
            "export function run(input) {\n"
            "  let total = input + 1;\n"
            "  if (total > 2) total = readValue(total);\n"
            "  while (total < 4) total++;\n"
            "  return total;\n"
            "}\n"
            "export class Controller {\n"
            "  async open(value) { return await readValue(value); }\n"
            "}\n"
        )
        result = extract_javascript("app.js", source)
        self.assertEqual(result["diagnostics"], [])
        self.assertEqual(result["imports"][0]["module"], "./dep.js")
        function = next(item for item in result["symbols"] if item.get("kind") == "function")
        self.assertEqual(function["name"], "run")
        self.assertTrue(function["logic"]["calls"])
        self.assertTrue(function["logic"]["assignments"])
        self.assertTrue(function["logic"]["operators"])
        self.assertTrue(function["logic"]["comparisons"])
        self.assertTrue(function["logic"]["branches"])
        self.assertTrue(function["logic"]["loops"])
        self.assertTrue(function["logic"]["returns"])
        klass = next(item for item in result["symbols"] if item.get("kind") == "class")
        self.assertEqual(klass["name"], "Controller")
        self.assertEqual(klass["methods"][0]["qualified_name"], "Controller.open")
        self.assertTrue(klass["methods"][0]["logic"]["awaits"])

    def test_typescript_extracts_annotations_and_arrow_function(self):
        source = (
            "import type { Item } from './types';\n"
            "export const render = (item: Item, count: number = 1): string => {\n"
            "  return item.name.repeat(count);\n"
            "};\n"
        )
        result = extract_typescript("view.ts", source)
        self.assertEqual(result["diagnostics"], [])
        function = next(item for item in result["symbols"] if item.get("kind") == "function")
        self.assertEqual(function["name"], "render")
        self.assertEqual(function["returns_annotation"], "string")
        self.assertEqual(function["parameters"][0]["annotation"], "Item")
        self.assertTrue(function["logic"]["calls"])
        self.assertEqual(function["primitive_decomposition"]["decomposition_state"], "not_decomposed")
        self.assertFalse(function["primitive_decomposition"]["canonical_ready"])

    def test_jsx_and_tsx_are_parsed_by_same_language_frontends(self):
        jsx = extract_javascript("view.jsx", "export const View = () => <main>ok</main>;\n")
        tsx = extract_typescript("view.tsx", "export const View = (x: string) => <main>{x}</main>;\n")
        self.assertEqual(jsx["diagnostics"], [])
        self.assertEqual(tsx["diagnostics"], [])
        self.assertEqual(jsx["symbols"][0]["name"], "View")
        self.assertEqual(tsx["symbols"][0]["name"], "View")

    def test_javascript_syntax_error_is_preserved_as_diagnostic(self):
        result = extract_javascript("broken.js", "export function broken( {\n")
        self.assertEqual(result["diagnostics"][0]["code"], "SYNTAX_ERROR")
        self.assertEqual(result["symbols"], [])

    def test_python_syntax_error_is_preserved_as_diagnostic(self):
        result = extract_python("broken.py", "def broken(:\n    pass\n")
        self.assertEqual(result["diagnostics"][0]["code"], "SYNTAX_ERROR")
        self.assertEqual(result["symbols"], [])


if __name__ == "__main__":
    unittest.main()
