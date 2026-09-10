from __future__ import annotations

import copy
import json
import unittest

from server.cic_repository_projection_dispatch import (
    _merge_canonical_relation_records,
    _validated_cw_correspondence_files,
)


VALID_CW = {
    "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
    "identity": {"id": "TEST_CW", "name": "Test", "type": "test", "version": "1.0.0"},
    "specification_ref": "TEST_SPEC",
    "status": "unlocked",
    "entities": [
        {
            "id": "FILE::a.py",
            "name": "a.py",
            "entity_type_ref": "generic",
            "status": "unlocked",
            "properties": [],
        }
    ],
}


class CICProjectionDispatchBoundaryTests(unittest.TestCase):
    def test_json_with_cw_payload_is_masked_from_correspondence(self):
        files = [{"path": "legacy.json", "content": json.dumps(VALID_CW)}]
        result = _validated_cw_correspondence_files(files)
        self.assertEqual(result[0]["path"], "legacy.json")
        self.assertEqual(result[0]["content"], "")

    def test_cw_payload_is_validated_and_preserved(self):
        content = json.dumps(VALID_CW)
        result = _validated_cw_correspondence_files([{"path": "model.cw", "content": content}])
        self.assertEqual(result[0]["content"], content)

    def test_unbound_cw_is_valid_at_representation_boundary(self):
        unbound = copy.deepcopy(VALID_CW)
        unbound.pop("specification_ref")
        content = json.dumps(unbound)
        result = _validated_cw_correspondence_files([{"path": "model.cw", "content": content}])
        self.assertEqual(result[0]["content"], content)

    def test_invalid_cw_is_rejected_before_correspondence(self):
        broken = copy.deepcopy(VALID_CW)
        broken["entities"][0].pop("id")
        with self.assertRaisesRegex(ValueError, "entity id"):
            _validated_cw_correspondence_files([{"path": "model.cw", "content": json.dumps(broken)}])

    def test_same_link_identity_and_semantics_deduplicates(self):
        record = {
            "property_id": "LINK::X",
            "property_type_ref": "link",
            "ruleset_ref": "RULESET_LINK_EVENT_HANDLER",
            "status": "unlocked",
            "link_type_ref": "event_handler",
            "parent_ref": "EVENT::X",
            "child_ref": "FUNCTION::a.py::run",
            "value": {
                "link_type_ref": "event_handler",
                "parent_ref": "EVENT::X",
                "child_ref": "FUNCTION::a.py::run",
                "properties": {},
            },
            "endpoint_resolution_state": "RESOLVED",
        }
        merged = _merge_canonical_relation_records([record], [copy.deepcopy(record)])
        self.assertEqual(len(merged), 1)
        self.assertEqual(merged[0]["property_id"], "LINK::X")

    def test_same_link_identity_with_different_semantics_is_hard_conflict(self):
        left = {
            "property_id": "LINK::X",
            "property_type_ref": "link",
            "ruleset_ref": "RULESET_LINK_EVENT_HANDLER",
            "status": "unlocked",
            "link_type_ref": "event_handler",
            "parent_ref": "EVENT::X",
            "child_ref": "FUNCTION::a.py::run",
            "value": {
                "link_type_ref": "event_handler",
                "parent_ref": "EVENT::X",
                "child_ref": "FUNCTION::a.py::run",
                "properties": {},
            },
        }
        right = copy.deepcopy(left)
        right["child_ref"] = "FUNCTION::a.py::other"
        right["value"]["child_ref"] = "FUNCTION::a.py::other"
        with self.assertRaisesRegex(ValueError, "canonical Link identity conflict"):
            _merge_canonical_relation_records([left], [right])


if __name__ == "__main__":
    unittest.main()
