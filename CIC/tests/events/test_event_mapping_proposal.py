from __future__ import annotations

import copy
import unittest

from CIC import import_files
from CIC.event_logic import EventTriggerRule
from CIC.event_mapping import EventMappingError, propose_event_mapping


RULE = EventTriggerRule(
    rule_id="PY_EXPLICIT_EXTERNAL_TRIGGER",
    language_id="python",
    evidence_kind="decorator_exact",
    evidence_value="external_trigger",
    event_type_ref="external_trigger",
)


class CICEventMappingProposalTests(unittest.TestCase):
    def _bundle(self):
        return import_files(
            [{"path": "service.py", "content": "@external_trigger\ndef handle():\n    return True\n"}],
            event_rules=[RULE],
            materialize_events=False,
        )

    def test_EVENT_MAP_001_valid_candidate_resolves_exact_function_property(self):
        bundle = self._bundle()
        proposal = propose_event_mapping(bundle.cw, bundle.ir["event_candidates"][0])
        self.assertEqual(proposal.owner_entity_ref, "#FILE:service")
        self.assertEqual(proposal.target_function_qualified_name, "handle")
        self.assertEqual(proposal.target_function_ref, "FUNCTION::#FILE:service::handle")
        self.assertEqual(proposal.status, "TARGET_VALIDATED")
        self.assertFalse(proposal.canonical_ready)
        self.assertFalse(proposal.canonical_semantic_authority)

    def test_EVENT_MAP_002_missing_owner_file_is_rejected(self):
        bundle = self._bundle()
        candidate = dict(bundle.ir["event_candidates"][0])
        candidate["owner_entity_ref"] = "#FILE:missing"
        with self.assertRaisesRegex(EventMappingError, "owner #FILE does not exist"):
            propose_event_mapping(bundle.cw, candidate)

    def test_EVENT_MAP_003_missing_function_surface_is_rejected(self):
        bundle = self._bundle()
        candidate = dict(bundle.ir["event_candidates"][0])
        candidate["function_qualified_name"] = "missing"
        with self.assertRaisesRegex(EventMappingError, "target Function Property does not exist"):
            propose_event_mapping(bundle.cw, candidate)

    def test_EVENT_MAP_004_non_canonical_file_owner_is_rejected(self):
        bundle = self._bundle()
        candidate = dict(bundle.ir["event_candidates"][0])
        candidate["owner_entity_ref"] = "OTHER::service"
        bundle.cw["entities"][0]["id"] = "OTHER::service"
        with self.assertRaisesRegex(EventMappingError, "owner must be canonical #FILE identity"):
            propose_event_mapping(bundle.cw, candidate)

    def test_EVENT_MAP_005_mapping_proposal_does_not_mutate_cw(self):
        bundle = self._bundle()
        before = copy.deepcopy(bundle.cw)
        proposal = propose_event_mapping(bundle.cw, bundle.ir["event_candidates"][0])
        self.assertEqual(bundle.cw, before)
        self.assertFalse(proposal.canonical_ready)
        event_properties = [
            prop
            for entity in bundle.cw["entities"]
            for prop in entity["properties"]
            if prop.get("property_type_ref") == "event"
        ]
        self.assertEqual(event_properties, [])


if __name__ == "__main__":
    unittest.main()
