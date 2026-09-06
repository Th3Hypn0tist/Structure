from __future__ import annotations

import unittest

from CIC.event_logic import EventTriggerRule
from server.cic_repository_projection import build_cic_repository_projection


RULE = EventTriggerRule(
    rule_id="PY_EXPLICIT_EXTERNAL_TRIGGER",
    language_id="python",
    evidence_kind="decorator_exact",
    evidence_value="external_trigger",
    event_type_ref="external_trigger",
)


class StructureCanonicalEventSurfaceTests(unittest.TestCase):
    def test_STRUCTURE_EVENT_001_canonical_event_stays_on_same_observed_file_node(self):
        model = build_cic_repository_projection(
            [{"path": "service.py", "content": "@external_trigger\ndef handle():\n    return True\n"}],
            source_id="canonical-event-surface",
            event_rules=[RULE],
        )
        file_nodes = [node for node in model["nodes"] if node.get("identity_ref") == "FILE::service.py"]
        self.assertEqual(len(file_nodes), 1)
        node = file_nodes[0]
        self.assertEqual(node["canonical_binding_ref"], "#FILE:service")
        self.assertEqual(len(node["function_surfaces"]), 1)
        self.assertEqual(len(node["event_surfaces"]), 1)
        event = node["event_surfaces"][0]
        self.assertEqual(event["owner_entity_ref"], "#FILE:service")
        self.assertEqual(event["target_function_ref"], "FUNCTION::#FILE:service::handle")
        self.assertEqual(event["handler_function_refs"], ["FUNCTION::#FILE:service::handle"])
        self.assertEqual(event["event_type_ref"], "external_trigger")
        self.assertEqual(event["trigger_rule_ref"], RULE.rule_id)
        self.assertEqual(event["evidence_kind"], "canonical_cw_event")
        self.assertTrue(event["canonical"])
        self.assertEqual(model["summary"]["event_properties"], 1)

    def test_STRUCTURE_EVENT_002_no_explicit_rule_means_no_event_surface(self):
        model = build_cic_repository_projection(
            [{"path": "service.py", "content": "@external_trigger\ndef handle():\n    return True\n"}],
            source_id="no-event-rule",
        )
        node = next(node for node in model["nodes"] if node.get("identity_ref") == "FILE::service.py")
        self.assertEqual(node["canonical_binding_ref"], "#FILE:service")
        self.assertEqual(node["event_surfaces"], [])
        self.assertEqual(model["summary"]["event_properties"], 0)

    def test_STRUCTURE_EVENT_003_event_never_creates_second_entity_node(self):
        model = build_cic_repository_projection(
            [{"path": "service.py", "content": "@external_trigger\ndef handle():\n    return True\n"}],
            source_id="event-no-node",
            event_rules=[RULE],
        )
        identities = [node.get("identity_ref") for node in model["nodes"]]
        self.assertEqual(identities, ["FILE::service.py"])
        self.assertEqual(model["nodes"][0]["canonical_binding_ref"], "#FILE:service")
        self.assertFalse(any(isinstance(identity, str) and identity.startswith("EVENT::") for identity in identities))


if __name__ == "__main__":
    unittest.main()
