from __future__ import annotations

import copy
import unittest

from CIC import import_files
from CIC.event_canonicalization import (
    CanonicalEventProposal,
    EventCanonicalizationError,
    apply_canonical_event,
    approve_canonical_event,
    propose_canonical_event,
)
from CIC.event_causality import evaluate_code_event_causality
from CIC.event_logic import EventTriggerRule
from CIC.event_mapping import propose_event_mapping


RULE = EventTriggerRule(
    rule_id="PY_EXPLICIT_EXTERNAL_TRIGGER",
    language_id="python",
    evidence_kind="decorator_exact",
    evidence_value="external_trigger",
    event_type_ref="external_trigger",
)


class CICEventCanonicalizationApplyTests(unittest.TestCase):
    def _bundle_and_proposal(self):
        bundle = import_files(
            [{"path": "service.py", "content": "@external_trigger\ndef handle():\n    return True\n"}],
            event_rules=[RULE],
            materialize_events=False,
        )
        mapping = propose_event_mapping(bundle.cw, bundle.ir["event_candidates"][0])
        return bundle, propose_canonical_event(mapping)

    def test_EVENT_APPLY_001_approval_is_apply_ready_but_not_semantic_authority(self):
        bundle, proposal = self._bundle_and_proposal()
        approved = approve_canonical_event(bundle.cw, proposal)
        self.assertEqual(approved.status, "VALIDATED_FOR_APPLY")
        self.assertTrue(approved.apply_ready)
        self.assertFalse(approved.canonical_semantic_authority)

    def test_EVENT_APPLY_002_apply_returns_new_valid_cw_with_explicit_target(self):
        bundle, proposal = self._bundle_and_proposal()
        before = copy.deepcopy(bundle.cw)
        approved = approve_canonical_event(bundle.cw, proposal)
        applied = apply_canonical_event(bundle.cw, approved)
        self.assertEqual(bundle.cw, before)
        self.assertIsNot(applied, bundle.cw)

        owner = next(entity for entity in applied["entities"] if entity["id"] == proposal.owner_entity_ref)
        ids = {prop["id"] for prop in owner["properties"]}
        self.assertIn(proposal.event_property["id"], ids)
        self.assertIn(proposal.handler_link_property["id"], ids)

        report = evaluate_code_event_causality(applied, proposal.event_property["id"])
        self.assertEqual(report.status, "SOLVED")
        self.assertEqual(report.handler_targets, (proposal.target_function_ref,))

    def test_EVENT_APPLY_003_identity_collision_is_rejected_before_apply(self):
        bundle, proposal = self._bundle_and_proposal()
        bundle.cw["entities"][0]["properties"].append(copy.deepcopy(proposal.event_property))
        with self.assertRaisesRegex(EventCanonicalizationError, "identity already exists"):
            approve_canonical_event(bundle.cw, proposal)

    def test_EVENT_APPLY_004_reversed_handler_proposal_is_rejected(self):
        bundle, proposal = self._bundle_and_proposal()
        mutated_link = copy.deepcopy(proposal.handler_link_property)
        mutated_link["value"]["parent_ref"] = proposal.target_function_ref
        mutated_link["value"]["child_ref"] = proposal.event_property["id"]
        mutated = CanonicalEventProposal(
            owner_entity_ref=proposal.owner_entity_ref,
            event_property=copy.deepcopy(proposal.event_property),
            handler_link_property=mutated_link,
            target_function_ref=proposal.target_function_ref,
        )
        with self.assertRaisesRegex(EventCanonicalizationError, "parent_ref must be the Event Property"):
            approve_canonical_event(bundle.cw, mutated)

    def test_EVENT_APPLY_005_handler_target_must_resolve_to_function_property(self):
        bundle, proposal = self._bundle_and_proposal()
        data_ref = next(
            prop["id"]
            for prop in bundle.cw["entities"][0]["properties"]
            if prop.get("property_type_ref") == "data"
        )
        mutated_link = copy.deepcopy(proposal.handler_link_property)
        mutated_link["value"]["child_ref"] = data_ref
        mutated = CanonicalEventProposal(
            owner_entity_ref=proposal.owner_entity_ref,
            event_property=copy.deepcopy(proposal.event_property),
            handler_link_property=mutated_link,
            target_function_ref=data_ref,
        )
        with self.assertRaisesRegex(EventCanonicalizationError, "target must resolve to Function Property"):
            approve_canonical_event(bundle.cw, mutated)

    def test_EVENT_APPLY_006_wrong_event_ruleset_is_rejected(self):
        bundle, proposal = self._bundle_and_proposal()
        event = copy.deepcopy(proposal.event_property)
        event["ruleset_ref"] = "RULESET_DATA"
        mutated = CanonicalEventProposal(
            owner_entity_ref=proposal.owner_entity_ref,
            event_property=event,
            handler_link_property=copy.deepcopy(proposal.handler_link_property),
            target_function_ref=proposal.target_function_ref,
        )
        with self.assertRaisesRegex(EventCanonicalizationError, "RULESET_EVENT"):
            approve_canonical_event(bundle.cw, mutated)


if __name__ == "__main__":
    unittest.main()
