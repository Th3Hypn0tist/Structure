from __future__ import annotations

import copy
import unittest

from server.readiness import (
    RESULT_IMPLEMENTATION_FAILURE,
    RESULT_INVALID_MODEL,
    evaluate_current_canonical_readiness,
)
from server.specification_provider import ImmutableArtifactProvider
from server.workspace import DEFAULT_WORKSPACE


def complete_provider() -> ImmutableArtifactProvider:
    provider = ImmutableArtifactProvider()
    provider.register(
        "CANONICAL_CONTRACT_FORMAT",
        "2.4.3",
        {"name": "Canonical Contract Format", "version": "2.4.3"},
    )
    provider.register(
        "CW_NODETYPES",
        "1.15.1",
        {"id": "CW_NODETYPES", "version": "1.15.1"},
    )
    provider.register(
        "CW_RULESETS",
        "3.11.1",
        {"id": "CW_RULESETS", "version": "3.11.1"},
    )
    return provider


class CanonicalReadinessBoundaryTests(unittest.TestCase):
    def test_missing_root_provenance_is_invalid_model_not_guessed(self):
        snapshot = copy.deepcopy(DEFAULT_WORKSPACE)
        del snapshot["specification_ref"]
        result = evaluate_current_canonical_readiness(snapshot, complete_provider())
        self.assertEqual(result["status"], RESULT_INVALID_MODEL)

    def test_missing_exact_closure_member_is_implementation_failure(self):
        snapshot = copy.deepcopy(DEFAULT_WORKSPACE)
        provider = ImmutableArtifactProvider()
        provider.register(
            "CANONICAL_CONTRACT_FORMAT",
            "2.4.3",
            {"name": "Canonical Contract Format", "version": "2.4.3"},
        )
        provider.register(
            "CW_NODETYPES",
            "1.15.0",
            {"id": "CW_NODETYPES", "version": "1.15.0"},
        )
        provider.register(
            "CW_RULESETS",
            "3.11.1",
            {"id": "CW_RULESETS", "version": "3.11.1"},
        )
        result = evaluate_current_canonical_readiness(snapshot, provider)
        self.assertEqual(result["status"], RESULT_IMPLEMENTATION_FAILURE)
        self.assertIn("CW_NODETYPES@1.15.1", result["findings"][0]["reason"])

    def test_successful_closure_resolution_still_withholds_ready_until_full_adapter_exists(self):
        result = evaluate_current_canonical_readiness(
            copy.deepcopy(DEFAULT_WORKSPACE),
            complete_provider(),
        )
        self.assertEqual(result["status"], RESULT_IMPLEMENTATION_FAILURE)
        self.assertIn("canonical READY is withheld", result["findings"][0]["reason"])
        self.assertEqual(
            set(result["resolved_member_digests"]),
            {"CANONICAL_CONTRACT_FORMAT", "CW_NODETYPES", "CW_RULESETS"},
        )

    def test_snapshot_from_other_immutable_specification_is_not_reinterpreted_as_current(self):
        snapshot = copy.deepcopy(DEFAULT_WORKSPACE)
        snapshot["specification_ref"] = (
            "github:Th3Hypn0tist/Structure@"
            "0000000000000000000000000000000000000000:"
            "spec/canonical/Structure_CW_Specification_Set_v1.0.0.json"
        )
        result = evaluate_current_canonical_readiness(snapshot, complete_provider())
        self.assertEqual(result["status"], RESULT_IMPLEMENTATION_FAILURE)
        self.assertIn("does not match", result["findings"][0]["reason"])


if __name__ == "__main__":
    unittest.main()
