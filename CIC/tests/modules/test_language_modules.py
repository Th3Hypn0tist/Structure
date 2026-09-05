from __future__ import annotations

import unittest

from CIC.modules.python import extract_python
from CIC.modules.registry import detect, extract, install_builtin_modules


class CICLanguageModuleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        install_builtin_modules(python_extractor=extract_python)

    def test_python_suffix_selects_python_module(self):
        module = detect("pkg/service.py")
        self.assertIsNotNone(module)
        self.assertEqual(module.language_id, "python")
        self.assertTrue(module.parser_available)

    def test_known_language_without_extractor_stays_explicit(self):
        result = extract("web/app.js", "export const x = 1;\n")
        self.assertEqual(result["language_id"], "javascript")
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
