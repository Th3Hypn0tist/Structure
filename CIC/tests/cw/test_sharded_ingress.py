from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from CIC import CWValidationError, import_folder, ingest_cw, load_cw


class CICShardedCWIngressTests(unittest.TestCase):
    def test_CW_SHARD_001_import_folder_writes_one_language_agnostic_shard_per_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            source = base / "source"
            output = base / "cw"
            (source / "foo").mkdir(parents=True)
            (source / "foo" / "bar.py").write_text("def run():\n    return True\n", encoding="utf-8")
            result = import_folder(source, output)
            manifest = json.loads(result.cw_path.read_text(encoding="utf-8"))

            self.assertEqual(result.shard_count, 1)
            self.assertEqual(manifest["entities"], [])
            self.assertEqual(manifest["shards"], [
                {"entity_ref": "#FILE:foo:bar", "artifact_ref": "FILE/foo/bar.cw"}
            ])
            self.assertTrue((output / "FILE" / "foo" / "bar.cw").is_file())
            self.assertFalse((output / "FILE" / "foo" / "bar.py.cw").exists())

            assembled = ingest_cw(output)
            self.assertEqual([entity["id"] for entity in assembled["entities"]], ["#FILE:foo:bar"])
            self.assertTrue(assembled["serialization"]["assembled_from_shards"])

    def test_CW_SHARD_002_manifest_cannot_restore_source_suffix_to_shard_name(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            source = base / "source"
            output = base / "cw"
            source.mkdir()
            (source / "bar.py").write_text("VALUE = 1\n", encoding="utf-8")
            result = import_folder(source, output)
            manifest = json.loads(result.cw_path.read_text(encoding="utf-8"))
            manifest["shards"][0]["artifact_ref"] = "FILE/bar.py.cw"
            result.cw_path.write_text(json.dumps(manifest), encoding="utf-8")

            with self.assertRaisesRegex(CWValidationError, "must match canonical #FILE identity exactly"):
                load_cw(output)

    def test_CW_SHARD_003_cross_shard_links_validate_after_complete_assembly(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "FILE").mkdir()
            manifest = {
                "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
                "identity": {"id": "SHARD_TEST", "name": "Shard Test", "type": "code_model", "version": "1.0.0"},
                "specification_ref": "spec:test",
                "status": "unlocked",
                "entities": [],
                "shards": [
                    {"entity_ref": "#FILE:a", "artifact_ref": "FILE/a.cw"},
                    {"entity_ref": "#FILE:b", "artifact_ref": "FILE/b.cw"},
                ],
                "serialization": {"mode": "cw_file_shards"},
            }
            (root / "model.cw").write_text(json.dumps(manifest), encoding="utf-8")

            shard_a = {
                "format": manifest["format"],
                "identity": {"id": "SHARD_A", "name": "A", "type": "cw_file_shard", "version": "1.0.0"},
                "specification_ref": "spec:test",
                "status": "unlocked",
                "entities": [{
                    "id": "#FILE:a",
                    "name": "a",
                    "entity_type_ref": "generic",
                    "status": "unlocked",
                    "properties": [{
                        "id": "LINK::A_TO_B",
                        "property_type_ref": "link",
                        "ruleset_ref": "RULESET_LINK_DEPENDENCY",
                        "status": "unlocked",
                        "value": {
                            "link_type_ref": "dependency",
                            "parent_ref": "#FILE:a",
                            "child_ref": "#FILE:b",
                            "properties": {},
                        },
                    }],
                }],
            }
            shard_b = {
                "format": manifest["format"],
                "identity": {"id": "SHARD_B", "name": "B", "type": "cw_file_shard", "version": "1.0.0"},
                "specification_ref": "spec:test",
                "status": "unlocked",
                "entities": [{
                    "id": "#FILE:b",
                    "name": "b",
                    "entity_type_ref": "generic",
                    "status": "unlocked",
                    "properties": [],
                }],
            }
            (root / "FILE" / "a.cw").write_text(json.dumps(shard_a), encoding="utf-8")
            (root / "FILE" / "b.cw").write_text(json.dumps(shard_b), encoding="utf-8")

            assembled = ingest_cw(root)
            self.assertEqual({entity["id"] for entity in assembled["entities"]}, {"#FILE:a", "#FILE:b"})


if __name__ == "__main__":
    unittest.main()
