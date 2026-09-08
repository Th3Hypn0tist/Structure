from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from CIC import import_folder, ingest_cw, load_cw


class CICShardedCWIngressTests(unittest.TestCase):
    def test_CW_SHARD_001_import_folder_writes_one_direct_entity_shard_per_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            source = base / "source"
            output = base / "cw"
            (source / "foo").mkdir(parents=True)
            (source / "foo" / "bar.py").write_text("def run():\n    return True\n", encoding="utf-8")
            result = import_folder(source, output)
            manifest = json.loads(result.cw_path.read_text(encoding="utf-8"))
            shard = json.loads((output / "FILE" / "foo" / "bar.cw").read_text(encoding="utf-8"))

            self.assertEqual(result.shard_count, 1)
            self.assertNotIn("specification_ref", manifest)
            self.assertEqual(manifest["entities"], [])
            self.assertEqual(manifest["serialization"]["mode"], "cw_entity_shards")
            self.assertEqual(manifest["shards"], [
                {"entity_ref": "#FILE:foo:bar", "artifact_ref": "FILE/foo/bar.cw"}
            ])
            self.assertEqual(shard["id"], "#FILE:foo:bar")
            self.assertEqual(shard["entity_type_ref"], "code")
            self.assertEqual(shard["required_links"], [])
            self.assertNotIn("format", shard)
            self.assertNotIn("entities", shard)

            assembled = ingest_cw(output)
            self.assertEqual([entity["id"] for entity in assembled["entities"]], ["#FILE:foo:bar"])
            self.assertTrue(assembled["serialization"]["assembled_from_shards"])

    def test_CW_SHARD_002_artifact_path_is_representation_not_semantic_authority(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            source = base / "source"
            output = base / "cw"
            source.mkdir()
            (source / "bar.py").write_text("VALUE = 1\n", encoding="utf-8")
            result = import_folder(source, output)

            old_path = output / "FILE" / "bar.cw"
            new_path = output / "FILE" / "renamed.cw"
            old_path.rename(new_path)
            manifest = json.loads(result.cw_path.read_text(encoding="utf-8"))
            manifest["shards"][0]["artifact_ref"] = "FILE/renamed.cw"
            result.cw_path.write_text(json.dumps(manifest), encoding="utf-8")

            assembled = load_cw(output)
            self.assertEqual(assembled["entities"][0]["id"], "#FILE:bar")

    def test_CW_SHARD_003_cross_shard_refs_are_composed_before_semantic_validation(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "FILE").mkdir()
            manifest = {
                "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
                "identity": {"id": "SHARD_TEST", "name": "Shard Test", "type": "code_model", "version": "1.0.0"},
                "status": "unlocked",
                "entities": [],
                "shards": [
                    {"entity_ref": "#FILE:a", "artifact_ref": "FILE/a.cw"},
                    {"entity_ref": "#FILE:b", "artifact_ref": "FILE/b.cw"},
                ],
                "serialization": {"mode": "cw_entity_shards"},
            }
            (root / "model.cw").write_text(json.dumps(manifest), encoding="utf-8")

            shard_a = {
                "id": "#FILE:a",
                "name": "a",
                "entity_type_ref": "code",
                "status": "unlocked",
                "required_links": [],
                "properties": [{
                    "id": "LINK::A_TO_B",
                    "property_type_ref": "link",
                    "ruleset_ref": "RULESET_LINK",
                    "status": "unlocked",
                    "value": {
                        "link_type_ref": "dependency",
                        "parent_ref": "#FILE:a",
                        "child_ref": "#FILE:b",
                        "properties": {},
                    },
                }],
            }
            shard_b = {
                "id": "#FILE:b",
                "name": "b",
                "entity_type_ref": "code",
                "status": "unlocked",
                "required_links": [],
                "properties": [],
            }
            (root / "FILE" / "a.cw").write_text(json.dumps(shard_a), encoding="utf-8")
            (root / "FILE" / "b.cw").write_text(json.dumps(shard_b), encoding="utf-8")

            assembled = ingest_cw(root)
            self.assertEqual({entity["id"] for entity in assembled["entities"]}, {"#FILE:a", "#FILE:b"})
            self.assertEqual(assembled["entities"][0]["properties"][0]["value"]["child_ref"], "#FILE:b")


if __name__ == "__main__":
    unittest.main()
