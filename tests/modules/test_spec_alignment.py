from __future__ import annotations

import unittest

from server.specification import (
    PINNED_BASELINE,
    REQUIRED_CONTRACT_SCOPES,
    load_current_structure_contracts,
)


class SpecAlignmentTests(unittest.TestCase):
    def setUp(self):
        self.resolved = load_current_structure_contracts()

    def test_contract_index_is_the_current_authority(self):
        index = self.resolved["index"]
        self.assertEqual(index["status"], "locked")
        self.assertEqual(index["baseline"], PINNED_BASELINE)
        self.assertFalse(index["legacy_documents"]["authority"])
        self.assertFalse(index["ruleset_mapping"]["authority"])

    def test_pinned_specification_set_matches_index_baseline(self):
        spec_set = self.resolved["specification_set"]
        self.assertEqual(spec_set["status"], "locked")
        self.assertEqual(spec_set["validation_dispatch"]["canonical_contract_format_version"], "2.1")
        self.assertEqual(spec_set["validation_dispatch"]["validation_contract_ref"], "CANONICAL_CONTRACT_FORMAT@2.4.3")
        members = {member["id"]: member["version"] for member in spec_set["members"]}
        self.assertEqual(
            members,
            {
                "CANONICAL_CONTRACT_FORMAT": "2.4.3",
                "CW_NODETYPES": "1.15.1",
                "CW_RULESETS": "3.11.1",
            },
        )

    def test_all_current_contracts_share_one_immutable_specification_ref(self):
        contracts = self.resolved["contracts"]
        self.assertEqual(set(contracts), set(REQUIRED_CONTRACT_SCOPES))
        refs = {contract["specification_ref"] for contract in contracts.values()}
        self.assertEqual(refs, {self.resolved["specification_ref"]})
        self.assertRegex(
            self.resolved["specification_ref"],
            r"^github:Th3Hypn0tist/Structure@[0-9a-f]{40}:spec/canonical/Structure_CW_Specification_Set_v1\.2\.0\.json$",
        )

    def test_current_contracts_are_locked_ccf_2_1_artifacts(self):
        for scope, contract in self.resolved["contracts"].items():
            with self.subTest(scope=scope):
                self.assertEqual(contract["status"], "locked")
                self.assertEqual(contract["format"]["contract_format"], "CANONICAL_CONTRACT")
                self.assertEqual(contract["format"]["format_version"], "2.1")
                self.assertIsInstance(contract["identity"]["id"], str)
                self.assertTrue(contract["identity"]["id"])


if __name__ == "__main__":
    unittest.main()
