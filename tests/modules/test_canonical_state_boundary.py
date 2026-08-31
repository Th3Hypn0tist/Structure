from __future__ import annotations

import copy
import unittest

from cw_oracle import workspace_fixture
from server.canonical_state import (
    CANONICAL_STATE_KEYS,
    RUNTIME_VIEW_KEYS,
    apply_canonical_state,
    extract_canonical_state,
)


class CanonicalStateBoundaryTests(unittest.TestCase):
    def test_extract_contains_only_semantic_source(self):
        workspace = workspace_fixture()
        state = extract_canonical_state(workspace)
        self.assertEqual(set(state), CANONICAL_STATE_KEYS)
        self.assertTrue(set(state).isdisjoint(RUNTIME_VIEW_KEYS))

    def test_extract_does_not_mutate_or_alias_host_state(self):
        workspace = workspace_fixture()
        before = copy.deepcopy(workspace)
        state = extract_canonical_state(workspace)
        self.assertEqual(workspace, before)
        state["entities"].append({"id": "MUTATION_TEST"})
        self.assertEqual(workspace, before)

    def test_apply_replaces_semantics_but_preserves_runtime_view_state(self):
        workspace = workspace_fixture()
        canonical = extract_canonical_state(workspace)
        canonical["entities"] = []
        host_before = copy.deepcopy(workspace)
        result = apply_canonical_state(workspace, canonical)
        self.assertEqual(result["entities"], [])
        for key in RUNTIME_VIEW_KEYS & set(workspace):
            self.assertEqual(result[key], host_before[key])
        self.assertEqual(workspace, host_before)

    def test_runtime_view_changes_do_not_change_extracted_canonical_state(self):
        workspace = workspace_fixture()
        before = extract_canonical_state(workspace)
        workspace["camera"]["position"] = [99.0, 88.0, 77.0]
        workspace["settings"]["view_defaults"]["grid_visible"] = not workspace["settings"]["view_defaults"]["grid_visible"]
        after = extract_canonical_state(workspace)
        self.assertEqual(after, before)

    def test_canonical_state_requires_root_specification_provenance(self):
        workspace = workspace_fixture()
        del workspace["specification_ref"]
        with self.assertRaisesRegex(ValueError, "specification_ref"):
            extract_canonical_state(workspace)


if __name__ == "__main__":
    unittest.main()
