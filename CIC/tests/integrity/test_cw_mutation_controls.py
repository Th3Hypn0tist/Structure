from __future__ import annotations

import copy
import unittest

from CIC import CWValidationError, validate_cw


def _valid_document() -> dict:
    return {
        "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
        "identity": {"id": "MUTATION_CONTROL", "name": "Mutation Control", "type": "test", "version": "1.0.0"},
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
                    },
                    {
                        "id": "LINK_AB",
                        "property_type_ref": "link",
                        "ruleset_ref": "RULESET_LINK_DEPENDENCY",
                        "status": "unlocked",
                        "value": {
                            "link_type_ref": "dependency",
                            "parent_ref": "FILE::a.py",
                            "child_ref": "FILE::b.py",
                            "properties": {},
                        },
                    },
                ],
            },
            {"id": "FILE::b.py", "name": "b.py", "entity_type_ref": "generic", "status": "unlocked", "properties": []},
        ],
        "references": [],
        "gaps": [],
    }


class CICCwMutationControlTests(unittest.TestCase):
    def test_CIC_TEST_010_positive_control_is_accepted(self):
        document = _valid_document()
        self.assertIs(validate_cw(document), document)

    def test_CIC_TEST_011_duplicate_identity_mutation_is_detected(self):
        mutated = _valid_document()
        mutated["entities"].append(copy.deepcopy(mutated["entities"][0]))
        with self.assertRaisesRegex(CWValidationError, "duplicate canonical identity"):
            validate_cw(mutated)

    def test_CIC_TEST_012_property_type_mutation_is_detected(self):
        mutated = _valid_document()
        mutated["entities"][0]["properties"][0]["property_type_ref"] = "INVALID_TYPE"
        with self.assertRaisesRegex(CWValidationError, "unsupported property_type_ref"):
            validate_cw(mutated)

    def test_CIC_TEST_013_required_ruleset_mutation_is_detected(self):
        mutated = _valid_document()
        mutated["entities"][0]["properties"][0]["ruleset_ref"] = None
        with self.assertRaisesRegex(CWValidationError, "ruleset_ref missing"):
            validate_cw(mutated)

    def test_CIC_TEST_014_link_endpoint_mutation_is_detected(self):
        mutated = _valid_document()
        mutated["entities"][0]["properties"][1]["value"]["child_ref"] = "FILE::missing.py"
        with self.assertRaisesRegex(CWValidationError, "dangling child_ref"):
            validate_cw(mutated)

    def test_CIC_TEST_015_link_shape_mutation_is_detected(self):
        mutated = _valid_document()
        del mutated["entities"][0]["properties"][1]["value"]["link_type_ref"]
        with self.assertRaisesRegex(CWValidationError, "missing link_type_ref"):
            validate_cw(mutated)


if __name__ == "__main__":
    unittest.main()
