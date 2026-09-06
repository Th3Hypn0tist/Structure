from __future__ import annotations

import unittest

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
        install_builtin_modules(python_extractor=extract_python)

    def test_python_suffix_selects_stdlib_parser(self):
        module = detect("pkg/service.py")
        self.assertIsNotNone(module)
        self.assertEqual(module.language_id, "python")
        self.assertTrue(module.parser_available)

    def test_javascript_and_typescript_are_recognized_but_parser_unavailable(self):
        for path, language_id in (("web/app.js", "javascript"), ("web/app.ts", "typescript"), ("view.jsx", "javascript"), ("view.tsx", "typescript")):
            with self.subTest(path=path):
                module = detect(path)
                self.assertIsNotNone(module)
                self.assertEqual(module.language_id, language_id)
                self.assertFalse(module.parser_available)
                result = extract(path, "source\n")
                self.assertEqual(result["language_id"], language_id)
                self.assertFalse(result["parser_available"])
                self.assertEqual(result["diagnostics"][0]["code"], "PARSER_UNAVAILABLE")
                self.assertEqual(result["symbols"], [])
                self.assertEqual(result["imports"], [])
                self.assertEqual(result["exports"], [])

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

    def test_non_python_languages_are_recognized_without_guessing(self):
        for path, language_id in (("web/index.html", "html"), ("web/theme.css", "css"), ("src/app.js", "javascript"), ("src/app.ts", "typescript")):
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

    def test_python_syntax_error_is_preserved_as_diagnostic(self):
        result = extract_python("broken.py", "def broken(:\n    pass\n")
        self.assertEqual(result["diagnostics"][0]["code"], "SYNTAX_ERROR")
        self.assertEqual(result["symbols"], [])


if __name__ == "__main__":
    unittest.main()
