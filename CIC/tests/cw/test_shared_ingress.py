from __future__ import annotations

import copy
import json
import tempfile
import unittest
from pathlib import Path

from CIC import CWValidationError, ingest_cw, validate_cw


def _valid_document() -> dict:
    return {
        "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
        "identity": {"id": "TEST_CW", "name": "Test", "type": "test", "version": "1.0.0"},
        "status": "unlocked",
        "entities": [
            {
                "id": "#FILE:a",
                "name": "a",
                "entity_type_ref": "code",
                "status": "unlocked",
                "properties": [
                    {
                        "id": "DATA_A",
                        "property_type_ref": "data",
                        "ruleset_ref": "RULESET_DATA",
                        "status": "unlocked",
                        "value": {"data_type_ref": "source_path", "value": "a.py", "properties": {}},
                    }
                ],
                "required_links": [],
            }
        ],
        "references": [],
        "gaps": [],
    }


class CICSharedCWIngressTests(unittest.TestCase):
    def test_CW_INGRESS_001_unbound_document_is_accepted_at_composition_boundary(self):
        document = _valid_document()
        self.assertNotIn("specification_ref", document)
        self.assertIs(validate_cw(document), document)

    def test_CW_INGRESS_002_duplicate_identity_is_rejected(self):
        document = _valid_document()
        duplicate = copy.deepcopy(document["entities"][0])
        document["entities"].append(duplicate)
        with self.assertRaisesRegex(CWValidationError, "duplicate canonical identity"):
            validate_cw(document)

    def test_CW_INGRESS_003_dangling_link_is_not_semantically_judged_here(self):
        document = _valid_document()
        document["entities"][0]["properties"].append({
            "id": "LINK_UNRESOLVED",
            "property_type_ref": "link",
            "ruleset_ref": "RULESET_LINK",
            "status": "unlocked",
            "value": {
                "link_type_ref": "dependency",
                "parent_ref": "#FILE:missing",
                "child_ref": "#FILE:a",
                "properties": {},
            },
        })
        self.assertIs(validate_cw(document), document)

    def test_CW_INGRESS_004_folder_input_uses_model_cw_only(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "model.cw").write_text(json.dumps(_valid_document()), encoding="utf-8")
            document = ingest_cw(root)
            self.assertEqual(document["identity"]["id"], "TEST_CW")

    def test_CW_INGRESS_005_unknown_property_type_is_left_for_selected_specification(self):
        document = _valid_document()
        document["entities"][0]["properties"][0]["property_type_ref"] = "mystery"
        self.assertIs(validate_cw(document), document)

    def test_CW_INGRESS_006_monolithic_cw_json_name_is_accepted(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "model.cw.json"
            path.write_text(json.dumps(_valid_document()), encoding="utf-8")
            document = ingest_cw(path)
            self.assertEqual(document["identity"]["id"], "TEST_CW")

    def test_CW_INGRESS_007_arbitrary_json_name_is_accepted_when_content_is_monolithic_cw(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "whatever.json"
            path.write_text(json.dumps(_valid_document()), encoding="utf-8")
            document = ingest_cw(path)
            self.assertEqual(document["entities"][0]["id"], "#FILE:a")

    def test_CW_INGRESS_008_folder_does_not_use_json_as_sharded_entrypoint(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "model.json").write_text(json.dumps(_valid_document()), encoding="utf-8")
            with self.assertRaisesRegex(CWValidationError, "CW input not found"):
                ingest_cw(root)

    def test_CW_INGRESS_009_json_cannot_declare_shards(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            path = root / "model.json"
            document = _valid_document()
            document["entities"] = []
            document["shards"] = [{"entity_ref": "#FILE:a", "artifact_ref": "FILE/a.cw"}]
            path.write_text(json.dumps(document), encoding="utf-8")
            with self.assertRaisesRegex(CWValidationError, "monolithic-only"):
                ingest_cw(path)


if __name__ == "__main__":
    unittest.main()
