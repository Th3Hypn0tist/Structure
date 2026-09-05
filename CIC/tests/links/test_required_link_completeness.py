from __future__ import annotations

import copy
import unittest

from CIC.link_completeness import LinkCompletenessError, evaluate_required_links


def _required(**overrides):
    value = {
        "obligation_id": "REQ_DEP",
        "required": True,
        "link_type_ref": "dependency",
        "parent_ref": "FILE::a.py",
        "child_ref": "FILE::b.py",
        "min_count": 1,
    }
    value.update(overrides)
    return value


def _resolved(**overrides):
    value = {
        "link_id": "LINK_DEP",
        "link_type_ref": "dependency",
        "parent_ref": "FILE::a.py",
        "child_ref": "FILE::b.py",
        "resolution_status": "RESOLVED",
        "obligation_refs": ["REQ_DEP"],
    }
    value.update(overrides)
    return value


class CICRequiredLinkCompletenessTests(unittest.TestCase):
    def test_CW_REQUIRED_LINK_001_exact_required_link_solves_obligation(self):
        result = evaluate_required_links([_required()], [_resolved()])
        self.assertEqual(result.state, "SOLVED")
        self.assertTrue(result.solved)
        self.assertEqual(result.obligations[0].state, "SATISFIED")
        self.assertEqual(result.obligations[0].actual_count, 1)

    def test_CW_REQUIRED_LINK_002_missing_required_link_keeps_model_unsolved(self):
        result = evaluate_required_links([_required()], [])
        self.assertEqual(result.state, "UNSOLVED")
        self.assertEqual(result.obligations[0].state, "MISSING")

    def test_CW_REQUIRED_LINK_003_missing_optional_link_does_not_make_model_unsolved(self):
        optional = _required(required=False, min_count=0)
        result = evaluate_required_links([optional], [])
        self.assertEqual(result.state, "SOLVED")
        self.assertEqual(result.obligations[0].state, "SATISFIED")

    def test_CW_REQUIRED_LINK_004_explicit_unresolved_candidate_is_unsolved(self):
        link = _resolved(parent_ref=None, child_ref=None, resolution_status="UNRESOLVED")
        result = evaluate_required_links([_required()], [link])
        self.assertEqual(result.state, "UNSOLVED")
        self.assertEqual(result.obligations[0].state, "UNRESOLVED")

    def test_CW_REQUIRED_LINK_005_wrong_direction_does_not_satisfy(self):
        link = _resolved(parent_ref="FILE::b.py", child_ref="FILE::a.py")
        result = evaluate_required_links([_required()], [link])
        self.assertEqual(result.state, "UNSOLVED")
        self.assertEqual(result.obligations[0].state, "INVALID")

    def test_CW_REQUIRED_LINK_006_wrong_type_does_not_satisfy(self):
        link = _resolved(link_type_ref="architecture_parent")
        result = evaluate_required_links([_required()], [link])
        self.assertEqual(result.state, "UNSOLVED")
        self.assertEqual(result.obligations[0].state, "INVALID")

    def test_CW_REQUIRED_LINK_007_duplicate_semantic_link_counts_once(self):
        requirement = _required(child_ref=None, min_count=2)
        first = _resolved(link_id="LINK_1", child_ref="FILE::b.py")
        second = _resolved(link_id="LINK_2", child_ref="FILE::b.py")
        result = evaluate_required_links([requirement], [first, second])
        self.assertEqual(result.state, "UNSOLVED")
        self.assertEqual(result.obligations[0].actual_count, 1)
        self.assertEqual(result.obligations[0].state, "MISSING")

    def test_CW_REQUIRED_LINK_008_distinct_targets_satisfy_explicit_cardinality(self):
        requirement = _required(child_ref=None, min_count=2)
        first = _resolved(link_id="LINK_1", child_ref="FILE::b.py")
        second = _resolved(link_id="LINK_2", child_ref="FILE::c.py")
        result = evaluate_required_links([requirement], [first, second])
        self.assertEqual(result.state, "SOLVED")
        self.assertEqual(result.obligations[0].actual_count, 2)

    def test_CW_REQUIRED_LINK_009_extra_unrelated_link_does_not_compensate(self):
        unrelated = {
            "link_id": "LINK_OTHER",
            "link_type_ref": "dependency",
            "parent_ref": "FILE::x.py",
            "child_ref": "FILE::y.py",
            "resolution_status": "RESOLVED",
            "obligation_refs": [],
        }
        result = evaluate_required_links([_required()], [unrelated])
        self.assertEqual(result.state, "UNSOLVED")
        self.assertEqual(result.obligations[0].state, "MISSING")

    def test_CIC_TEST_REQUIRED_LINK_010_direction_mutation_flips_known_good_to_unsolved(self):
        obligation = _required()
        good = _resolved()
        self.assertEqual(evaluate_required_links([obligation], [good]).state, "SOLVED")

        mutated = copy.deepcopy(good)
        mutated["parent_ref"], mutated["child_ref"] = mutated["child_ref"], mutated["parent_ref"]
        verdict = evaluate_required_links([obligation], [mutated])
        self.assertEqual(verdict.state, "UNSOLVED")
        self.assertEqual(verdict.obligations[0].state, "INVALID")

    def test_CIC_TEST_REQUIRED_LINK_011_unresolved_never_silently_promotes_to_pass(self):
        unresolved = _resolved(parent_ref=None, child_ref=None, resolution_status="UNRESOLVED")
        verdict = evaluate_required_links([_required()], [unresolved])
        self.assertFalse(verdict.solved)
        self.assertNotEqual(verdict.obligations[0].state, "SATISFIED")

    def test_CW_REQUIRED_LINK_012_unknown_obligation_reference_is_rejected(self):
        link = _resolved(obligation_refs=["REQ_UNKNOWN"])
        with self.assertRaisesRegex(LinkCompletenessError, "unknown obligations"):
            evaluate_required_links([_required()], [link])

    def test_CW_REQUIRED_LINK_013_maximum_cardinality_overflow_is_invalid(self):
        requirement = _required(child_ref=None, min_count=1, max_count=1)
        first = _resolved(link_id="LINK_1", child_ref="FILE::b.py")
        second = _resolved(link_id="LINK_2", child_ref="FILE::c.py")
        result = evaluate_required_links([requirement], [first, second])
        self.assertEqual(result.state, "UNSOLVED")
        self.assertEqual(result.obligations[0].state, "INVALID")
        self.assertEqual(result.obligations[0].actual_count, 2)
        self.assertIn("max_count", result.obligations[0].reason)


if __name__ == "__main__":
    unittest.main()
