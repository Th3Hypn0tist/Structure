from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from CIC import import_folder


class CICFileIdentityTests(unittest.TestCase):
    def _import(self, files: dict[str, str]) -> tuple[dict, dict]:
        with tempfile.TemporaryDirectory() as source_dir, tempfile.TemporaryDirectory() as cw_dir:
            root = Path(source_dir)
            for relative, content in files.items():
                path = root / relative
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(content, encoding="utf-8")
            result = import_folder(root, cw_dir)
            cw = json.loads(result.cw_path.read_text(encoding="utf-8"))
            ir = json.loads(result.ir_path.read_text(encoding="utf-8"))
            return cw, ir

    def _file_refs(self, cw: dict) -> list[str]:
        return [
            entity["id"]
            for entity in cw.get("entities", [])
            if isinstance(entity, dict) and isinstance(entity.get("id"), str) and entity["id"].startswith("FILE::")
        ]

    def test_CW_FILE_TREE_001_one_source_file_produces_one_file_identity(self):
        cw, _ = self._import({"app.py": "VALUE = 1\n"})
        self.assertEqual(self._file_refs(cw), ["FILE::app.py"])

    def test_CW_FILE_TREE_002_distinct_paths_do_not_collapse(self):
        cw, _ = self._import({
            "a/common.py": "A = 1\n",
            "b/common.py": "B = 2\n",
        })
        refs = self._file_refs(cw)
        self.assertEqual(set(refs), {"FILE::a/common.py", "FILE::b/common.py"})
        self.assertEqual(len(refs), len(set(refs)))

    def test_CW_FILE_TREE_005_function_is_property_not_entity(self):
        cw, ir = self._import({"service.py": "def handle(value):\n    return value + 1\n"})
        self.assertEqual(self._file_refs(cw), ["FILE::service.py"])
        entity = cw["entities"][0]
        functions = [prop for prop in entity.get("properties", []) if prop.get("property_type_ref") == "function"]
        self.assertEqual(len(functions), 1)
        self.assertEqual(functions[0]["value"]["properties"]["name"], "handle")
        self.assertFalse(any(item.get("file_ref", "").startswith("FUNCTION::") for item in ir.get("files", [])))

    def test_CW_FILE_TREE_008_unknown_text_file_is_preserved(self):
        cw, ir = self._import({"notes.weird": "hello\n"})
        self.assertEqual(self._file_refs(cw), ["FILE::notes.weird"])
        self.assertEqual(ir["files"][0]["language_ir"]["language_id"], "unclassified")
        self.assertEqual(ir["files"][0]["language_ir"]["diagnostics"][0]["code"], "LANGUAGE_UNCLASSIFIED")

    def test_CW_FILE_TREE_010_excluded_dependency_directory_does_not_enter_tree(self):
        cw, _ = self._import({
            "app.py": "VALUE = 1\n",
            "node_modules/pkg/index.js": "module.exports = 1;\n",
        })
        self.assertEqual(self._file_refs(cw), ["FILE::app.py"])


if __name__ == "__main__":
    unittest.main()
