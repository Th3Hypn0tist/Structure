from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from CIC import import_files, import_folder, ingest_cw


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

        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            root = base / "source"
            output = base / "cw"
            root.mkdir()
            for item in files:
                path = root / item["path"]
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(item["content"], encoding="utf-8")

            folder_result = import_folder(root, output)
            self.assertEqual(folder_result.cw_path, output / "model.cw")
            self.assertEqual(folder_result.cw_path.suffix, ".cw")
            self.assertEqual(folder_result.shard_count, 2)
            self.assertFalse((output / "model.cw.json").exists())
            self.assertTrue((output / "FILE" / "app.cw").is_file())
            self.assertTrue((output / "FILE" / "core" / "helper.cw").is_file())
            self.assertFalse((output / "FILE" / "app.py.cw").exists())
            manifest = json.loads(folder_result.cw_path.read_text(encoding="utf-8"))
            folder_cw = ingest_cw(output)
            folder_ir = json.loads(folder_result.ir_path.read_text(encoding="utf-8"))

        self.assertNotIn("specification_ref", direct.cw)
        self.assertNotIn("specification_ref", manifest)
        self.assertEqual(manifest["entities"], [])
        self.assertEqual(manifest["serialization"]["mode"], "cw_entity_shards")
        self.assertEqual(
            manifest["shards"],
            [
                {"entity_ref": "#FILE:app", "artifact_ref": "FILE/app.cw"},
                {"entity_ref": "#FILE:core:helper", "artifact_ref": "FILE/core/helper.cw"},
            ],
        )
        self.assertEqual(folder_cw["entities"], direct.cw["entities"])
        self.assertEqual(folder_cw["identity"], direct.cw["identity"])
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
        self.assertEqual(bundle.cw["entities"][0]["id"], "#FILE:core:helper")
        self.assertEqual(bundle.cw["entities"][0]["entity_type_ref"], "code")
        self.assertEqual(bundle.cw["entities"][0]["required_links"], [])
        self.assertEqual(bundle.ir["files"][0]["path"], "core/helper.py")
        self.assertEqual(bundle.ir["files"][0]["file_ref"], "FILE::core/helper.py")
        self.assertEqual(bundle.ir["files"][0]["cw_shard_path"], "FILE/core/helper.cw")

    def test_CIC_IMPORT_004_existing_output_requires_force(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            source = base / "source"
            output = base / "cw"
            source.mkdir()
            output.mkdir()
            (source / "app.py").write_text("VALUE = 1\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "use --force"):
                import_folder(source, output)

    def test_CIC_IMPORT_005_force_replaces_existing_output_completely(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            source = base / "source"
            output = base / "cw"
            source.mkdir()
            output.mkdir()
            (source / "app.py").write_text("VALUE = 1\n", encoding="utf-8")
            (output / "stale.txt").write_text("stale", encoding="utf-8")
            result = import_folder(source, output, force=True)
            self.assertFalse((output / "stale.txt").exists())
            self.assertTrue(result.cw_path.is_file())
            self.assertTrue((output / "FILE" / "app.cw").is_file())

    def test_CIC_IMPORT_006_output_inside_source_does_not_import_itself(self):
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "source"
            source.mkdir()
            (source / "app.py").write_text("VALUE = 1\n", encoding="utf-8")
            output = source / "tmp" / "cw"
            result = import_folder(source, output)
            self.assertEqual(result.files_seen, 1)
            self.assertEqual(result.files_imported, 1)
            cw = ingest_cw(output)
            self.assertEqual([entity["id"] for entity in cw["entities"]], ["#FILE:app"])

    def test_CIC_IMPORT_007_root_git_file_is_excluded(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            source = base / "source"
            source.mkdir()
            (source / ".git").write_text("gitdir: /some/worktree\n", encoding="utf-8")
            (source / "app.py").write_text("VALUE = 1\n", encoding="utf-8")
            result = import_folder(source, base / "cw")
            self.assertEqual(result.files_seen, 1)
            self.assertEqual(result.files_imported, 1)


if __name__ == "__main__":
    unittest.main()
