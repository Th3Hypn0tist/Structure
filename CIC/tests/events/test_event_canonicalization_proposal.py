from __future__ import annotations

import copy
import unittest

from CIC import import_files
from CIC.event_canonicalization import EventCanonicalizationError, propose_canonical_event
from CIC.event_logic import EventTriggerRule
from CIC.event_mapping import EventMappingProposal, propose_event_mapping


RULE = EventTriggerRule(
    rule_id="PY_EXPLICIT_EXTERNAL_TRIGGER",
    language_id="python",
    evidence_kind="decorator_exact",
    evidence_value="external_trigger",
    event_type_ref="external_trigger",
)


class CICCanonicalEventProposalTests(unittest.TestCase):
    def _bundle_and_mapping(self):
        bundle = import_files(
            [{"path": "service.py", "content": "@external_trigger\ndef handle():\n    return True\n"}],
            event_rules=[RULE],
            materialize_events=False,
        )
        mapping = propose_event_mapping(bundle.cw, bundle.ir["event_candidates"][0])
        return bundle, mapping

    def test_EVENT_CANON_001_proposes_exact_event_property_shape(self):
        _, mapping = self._bundle_and_mapping()
        proposal = propose_canonical_event(mapping)
        event = proposal.event_property
        self.assertEqual(event["property_type_ref"], "event")
        self.assertEqual(event["ruleset_ref"], "RULESET_EVENT")
        self.assertEqual(event["value"]["event_type_ref"], "external_trigger")
        self.assertEqual(event["value"]["properties"]["trigger_rule_ref"], RULE.rule_id)
        self.assertEqual(proposal.owner_entity_ref, "#FILE:service")
        self.assertFalse(proposal.canonical_ready)
        self.assertFalse(proposal.canonical_semantic_authority)

    def test_EVENT_CANON_002_handler_link_is_event_to_function(self):
        _, mapping = self._bundle_and_mapping()
        proposal = propose_canonical_event(mapping)
        event = proposal.event_property
        link = proposal.handler_link_property
        self.assertEqual(link["property_type_ref"], "link")
        self.assertEqual(link["ruleset_ref"], "RULESET_LINK_EVENT_HANDLER")
        self.assertEqual(link["value"]["link_type_ref"], "event_handler")
        self.assertEqual(link["value"]["parent_ref"], event["id"])
        self.assertEqual(link["value"]["child_ref"], mapping.target_function_ref)
        self.assertEqual(mapping.target_function_ref, "FUNCTION::#FILE:service::handle")
        self.assertNotEqual(link["value"]["parent_ref"], mapping.target_function_ref)

    def test_EVENT_CANON_003_handler_binding_does_not_claim_effect_or_causality(self):
        _, mapping = self._bundle_and_mapping()
        proposal = propose_canonical_event(mapping)
        self.assertNotIn("effect_ref", proposal.event_property["value"]["properties"])
        self.assertNotIn("effect_ref", proposal.handler_link_property["value"]["properties"])
        self.assertNotEqual(proposal.handler_link_property["value"]["link_type_ref"], "event_effect")

    def test_EVENT_CANON_004_proposal_does_not_mutate_cw(self):
        bundle, mapping = self._bundle_and_mapping()
        before = copy.deepcopy(bundle.cw)
        propose_canonical_event(mapping)
        self.assertEqual(bundle.cw, before)
        self.assertFalse(any(
            prop.get("property_type_ref") == "event"
            for entity in bundle.cw["entities"]
            for prop in entity["properties"]
        ))

    def test_EVENT_CANON_005_unvalidated_mapping_is_rejected(self):
        _, mapping = self._bundle_and_mapping()
        invalid = EventMappingProposal(
            proposal_id=mapping.proposal_id,
            owner_entity_ref=mapping.owner_entity_ref,
            target_function_ref=mapping.target_function_ref,
            target_function_qualified_name=mapping.target_function_qualified_name,
            event_type_ref=mapping.event_type_ref,
            trigger_rule_ref=mapping.trigger_rule_ref,
            status="UNVALIDATED",
        )
        with self.assertRaisesRegex(EventCanonicalizationError, "must be validated"):
            propose_canonical_event(invalid)

    def test_EVENT_CANON_006_non_canonical_file_owner_is_rejected(self):
        _, mapping = self._bundle_and_mapping()
        invalid = EventMappingProposal(
            proposal_id=mapping.proposal_id,
            owner_entity_ref="OTHER::service",
            target_function_ref=mapping.target_function_ref,
            target_function_qualified_name=mapping.target_function_qualified_name,
            event_type_ref=mapping.event_type_ref,
            trigger_rule_ref=mapping.trigger_rule_ref,
        )
        with self.assertRaisesRegex(EventCanonicalizationError, "owner must be canonical #FILE identity"):
            propose_canonical_event(invalid)


if __name__ == "__main__":
    unittest.main()
