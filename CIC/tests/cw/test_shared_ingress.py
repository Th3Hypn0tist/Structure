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
        "specification_ref": "TEST_SPEC@1.0.0",
        "status": "unlocked",
        "entities": [
            {
                "id": "FILE::a.py",
                "name": "a.py",
                "entity_type_ref": "generic",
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
            }
        ],
        "references": [],
        "gaps": [],
    }


class CICSharedCWIngressTests(unittest.TestCase):
    def test_CW_INGRESS_001_valid_document_is_accepted(self):
        document = _valid_document()
        self.assertIs(validate_cw(document), document)

    def test_CW_INGRESS_002_duplicate_identity_is_rejected(self):
        document = _valid_document()
        duplicate = copy.deepcopy(document["entities"][0])
        document["entities"].append(duplicate)
        with self.assertRaisesRegex(CWValidationError, "duplicate canonical identity"):
            validate_cw(document)

    def test_CW_INGRESS_003_dangling_link_is_rejected(self):
        document = _valid_document()
        document["entities"][0]["properties"].append({
            "id": "LINK_BAD",
            "property_type_ref": "link",
            "ruleset_ref": "RULESET_LINK_DEPENDENCY",
            "status": "unlocked",
            "value": {
                "link_type_ref": "dependency",
                "parent_ref": "FILE::missing.py",
                "child_ref": "FILE::a.py",
                "properties": {},
            },
        })
        with self.assertRaisesRegex(CWValidationError, "dangling parent_ref"):
            validate_cw(document)

    def test_CW_INGRESS_004_folder_input_uses_model_cw_only(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "model.cw").write_text(json.dumps(_valid_document()), encoding="utf-8")
            document = ingest_cw(root)
            self.assertEqual(document["identity"]["id"], "TEST_CW")

    def test_CW_INGRESS_005_invalid_property_type_is_rejected(self):
        document = _valid_document()
        document["entities"][0]["properties"][0]["property_type_ref"] = "mystery"
        with self.assertRaisesRegex(CWValidationError, "unsupported property_type_ref"):
            validate_cw(document)

    def test_CW_INGRESS_006_valid_cw_content_in_json_file_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "model.cw.json"
            path.write_text(json.dumps(_valid_document()), encoding="utf-8")
            with self.assertRaisesRegex(CWValidationError, r"must use \.cw extension"):
                ingest_cw(path)

    def test_CW_INGRESS_007_generic_json_is_never_a_cw_ingress(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "whatever.json"
            path.write_text(json.dumps(_valid_document()), encoding="utf-8")
            with self.assertRaisesRegex(CWValidationError, r"must use \.cw extension"):
                ingest_cw(path)

    def test_CW_INGRESS_008_folder_does_not_fallback_to_legacy_json_name(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "model.cw.json").write_text(json.dumps(_valid_document()), encoding="utf-8")
            with self.assertRaisesRegex(CWValidationError, "CW input not found"):
                ingest_cw(root)


if __name__ == "__main__":
    unittest.main()
