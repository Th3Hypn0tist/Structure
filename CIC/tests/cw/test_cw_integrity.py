from __future__ import annotations

import copy
import unittest

from server.specification import (
    PINNED_BASELINE,
    _validate_specification_set,
    load_contract_index,
    load_current_structure_contracts,
    validate_current_structure_specification,
)


class CICCwIntegrityTests(unittest.TestCase):
    def test_CW_INTEGRITY_001_locked_structure_closure_is_valid(self):
        validate_current_structure_specification()

    def test_CW_INTEGRITY_002_loaded_closure_matches_locked_baseline(self):
        resolved = load_current_structure_contracts()
        self.assertEqual(resolved["index"]["baseline"], PINNED_BASELINE)
        self.assertEqual(
            {member["id"]: member["version"] for member in resolved["specification_set"]["members"]},
            {
                "CANONICAL_CONTRACT_FORMAT": "2.4.3",
                "CW_NODETYPES": "1.15.1",
                "CW_RULESETS": "3.11.1",
            },
        )

    def test_CW_INTEGRITY_003_mutated_ruleset_member_is_rejected(self):
        index = load_contract_index()
        specification_set = copy.deepcopy(load_current_structure_contracts()["specification_set"])
        member = next(item for item in specification_set["members"] if item["id"] == "CW_RULESETS")
        member["version"] = "0.0.0-MUTATED"
        with self.assertRaises(ValueError):
            _validate_specification_set(specification_set, index)

    def test_CW_INTEGRITY_004_mutated_validation_dispatch_is_rejected(self):
        index = load_contract_index()
        specification_set = copy.deepcopy(load_current_structure_contracts()["specification_set"])
        specification_set["validation_dispatch"]["validation_contract_ref"] = "CANONICAL_CONTRACT_FORMAT@0.0.0"
        with self.assertRaises(ValueError):
            _validate_specification_set(specification_set, index)

    def test_CW_INTEGRITY_005_mutated_resolution_policy_is_rejected(self):
        index = load_contract_index()
        specification_set = copy.deepcopy(load_current_structure_contracts()["specification_set"])
        specification_set["resolution"]["moving_tags_forbidden"] = False
        with self.assertRaises(ValueError):
            _validate_specification_set(specification_set, index)


if __name__ == "__main__":
    unittest.main()
