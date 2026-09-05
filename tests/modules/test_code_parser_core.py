from __future__ import annotations

import unittest

from code_parser import (
    FileIR,
    FunctionLogic,
    PrimitiveRecord,
    SourceFragment,
    SymbolRecord,
    parse_file,
    parse_files,
    register_parser,
)


class _PythonStubParser:
    parser_id = "python"
    language_id = "python"

    def parse(self, path: str, source: str) -> FileIR:
        logic = FunctionLogic(
            state="LOCKED",
            entry_primitive_ref="p0",
            primitives=[PrimitiveRecord("p0", "entry")],
        )
        return FileIR(
            path=path,
            language_id=self.language_id,
            parser_id=self.parser_id,
            symbols=[SymbolRecord("f0", "function", "f", logic=logic)],
        )


class CodeParserCoreTests(unittest.TestCase):
    def test_unknown_text_suffix_is_preserved_as_unclassified_file_ir(self):
        file_ir = parse_file("notes.weird", "hello")
        self.assertEqual(file_ir.path, "notes.weird")
        self.assertEqual(file_ir.language_id, "unclassified")
        self.assertFalse(file_ir.metadata["specialized_parser"])

    def test_known_language_without_plugin_is_preserved_with_diagnostic(self):
        file_ir = parse_file("module.js", "export const x = 1;")
        self.assertEqual(file_ir.language_id, "javascript")
        self.assertEqual(file_ir.parser_id, "javascript")
        self.assertEqual(file_ir.diagnostics[0].code, "PARSER_UNAVAILABLE")

    def test_function_logic_is_a_first_class_symbol_field(self):
        logic = FunctionLogic(
            state="UNLOCKED",
            fallback_source=SourceFragment("def f():\n    dynamic()\n", language_id="python"),
        )
        symbol = SymbolRecord("f0", "function", "f", logic=logic)
        self.assertIs(symbol.logic, logic)
        self.assertNotIn("logic", symbol.attributes)

    def test_unlocked_logic_requires_exact_fallback_source(self):
        with self.assertRaises(ValueError):
            FunctionLogic(state="UNLOCKED").validate()

    def test_locked_logic_rejects_dangling_transition_or_entry_refs(self):
        logic = FunctionLogic(
            state="LOCKED",
            entry_primitive_ref="missing",
            primitives=[PrimitiveRecord("p0", "entry")],
        )
        with self.assertRaises(ValueError):
            logic.validate()

    def test_registered_plugin_drives_stable_api(self):
        register_parser("python", _PythonStubParser, replace=True)
        file_ir = parse_file("module.py", "def f():\n    pass\n")
        self.assertEqual(file_ir.symbols[0].logic.state, "LOCKED")
        self.assertTrue(file_ir.metadata["specialized_parser"])

    def test_parse_files_preserves_every_text_file(self):
        register_parser("python", _PythonStubParser, replace=True)
        project = parse_files(
            {
                "module.py": "def f():\n    pass\n",
                "layout.tmpl": "<div/>",
                "notes.weird": "hello",
            }
        )
        self.assertEqual([file_ir.path for file_ir in project.files], [
            "module.py",
            "layout.tmpl",
            "notes.weird",
        ])


if __name__ == "__main__":
    unittest.main()
