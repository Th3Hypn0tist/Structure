from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from CIC import import_files, import_folder


class CICAcquisitionEquivalenceTests(unittest.TestCase):
    def test_CIC_IMPORT_001_folder_and_in_memory_paths_produce_same_semantics(self):
        files = [
            {
                "path": "app.py",
                "content": "from core.helper import inc\n\ndef run(value):\n    return inc(value)\n",
            },
            {
                "path": "core/helper.py",
                "content": "def inc(value):\n    return value + 1\n",
            },
        ]
        direct = import_files(files)

        with tempfile.TemporaryDirectory() as source_dir, tempfile.TemporaryDirectory() as cw_dir:
            root = Path(source_dir)
            for item in files:
                path = root / item["path"]
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(item["content"], encoding="utf-8")

            folder_result = import_folder(root, cw_dir)
            self.assertEqual(folder_result.cw_path.name, "model.cw")
            self.assertEqual(folder_result.cw_path.suffix, ".cw")
            self.assertFalse((Path(cw_dir) / "model.cw.json").exists())
            folder_cw = json.loads(folder_result.cw_path.read_text(encoding="utf-8"))
            folder_ir = json.loads(folder_result.ir_path.read_text(encoding="utf-8"))

        self.assertEqual(folder_cw, direct.cw)
        self.assertEqual(folder_ir["files"], direct.ir["files"])
        self.assertEqual(folder_ir["policy"], direct.ir["policy"])
        self.assertEqual(folder_result.files_imported, direct.files_imported)
        self.assertEqual(folder_result.diagnostics, direct.diagnostics)

    def test_CIC_IMPORT_002_duplicate_in_memory_path_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate CIC source path"):
            import_files([
                {"path": "same.py", "content": "A = 1\n"},
                {"path": "same.py", "content": "B = 2\n"},
            ])

    def test_CIC_IMPORT_003_windows_path_separator_is_normalized(self):
        bundle = import_files([{"path": "core\\helper.py", "content": "VALUE = 1\n"}])
        self.assertEqual(bundle.cw["entities"][0]["id"], "FILE::core/helper.py")
        self.assertEqual(bundle.ir["files"][0]["path"], "core/helper.py")


if __name__ == "__main__":
    unittest.main()
