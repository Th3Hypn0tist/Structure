from __future__ import annotations

import copy
import unittest

from CIC import import_files
from CIC.event_canonicalization import propose_canonical_event
from CIC.event_causality import EventCausalityError, evaluate_code_event_causality
from CIC.event_logic import EventTriggerRule
from CIC.event_mapping import propose_event_mapping


RULE = EventTriggerRule(
    rule_id="PY_EXPLICIT_EXTERNAL_TRIGGER",
    language_id="python",
    evidence_kind="decorator_exact",
    evidence_value="external_trigger",
    event_type_ref="external_trigger",
)


class CICEventCausalityTests(unittest.TestCase):
    def _cw_with_event(self, *, include_handler: bool = True):
        bundle = import_files(
            [{"path": "service.py", "content": "@external_trigger\ndef handle():\n    return True\n"}],
            event_rules=[RULE],
            materialize_events=False,
        )
        mapping = propose_event_mapping(bundle.cw, bundle.ir["event_candidates"][0])
        proposal = propose_canonical_event(mapping)
        cw = copy.deepcopy(bundle.cw)
        owner = cw["entities"][0]
        owner["properties"].append(copy.deepcopy(proposal.event_property))
        if include_handler:
            owner["properties"].append(copy.deepcopy(proposal.handler_link_property))
        return cw, proposal

    def test_EVENT_CAUSAL_001_explicit_handler_solves_code_event_target(self):
        cw, proposal = self._cw_with_event()
        report = evaluate_code_event_causality(cw, proposal.event_property["id"])
        self.assertEqual(report.status, "SOLVED")
        self.assertEqual(report.handler_targets, (proposal.target_function_ref,))
        self.assertFalse(report.handler_missing)
        self.assertTrue(report.effect_missing)
        self.assertEqual(report.effect_refs, ())

    def test_EVENT_CAUSAL_002_handler_does_not_count_as_effect(self):
        cw, proposal = self._cw_with_event()
        report = evaluate_code_event_causality(
            cw,
            proposal.event_property["id"],
            require_effect=True,
        )
        self.assertEqual(report.status, "UNSOLVED")
        self.assertFalse(report.handler_missing)
        self.assertTrue(report.effect_missing)

    def test_EVENT_CAUSAL_003_missing_handler_leaves_imported_event_unsolved(self):
        cw, proposal = self._cw_with_event(include_handler=False)
        report = evaluate_code_event_causality(cw, proposal.event_property["id"])
        self.assertEqual(report.status, "UNSOLVED")
        self.assertTrue(report.handler_missing)
        self.assertEqual(report.handler_targets, ())

    def test_EVENT_CAUSAL_004_explicit_event_effect_is_separate_causality(self):
        cw, proposal = self._cw_with_event()
        event_ref = proposal.event_property["id"]
        owner = cw["entities"][0]
        effect_ref = "EFFECT::service.py::handled"
        owner["properties"].extend([
            {
                "id": effect_ref,
                "property_type_ref": "effect",
                "ruleset_ref": "RULESET_EFFECT",
                "status": "unlocked",
                "value": {"effect_type_ref": "handled", "properties": {}},
            },
            {
                "id": "LINK::EVENT_EFFECT::handled",
                "property_type_ref": "link",
                "ruleset_ref": "RULESET_LINK_EVENT_EFFECT",
                "status": "unlocked",
                "value": {
                    "link_type_ref": "event_effect",
                    "parent_ref": event_ref,
                    "child_ref": effect_ref,
                    "properties": {},
                },
            },
        ])
        report = evaluate_code_event_causality(cw, event_ref, require_effect=True)
        self.assertEqual(report.status, "SOLVED")
        self.assertEqual(report.effect_refs, (effect_ref,))
        self.assertFalse(report.effect_missing)

    def test_EVENT_CAUSAL_005_reversed_event_handler_is_rejected(self):
        cw, proposal = self._cw_with_event()
        link = next(
            prop for prop in cw["entities"][0]["properties"]
            if prop.get("property_type_ref") == "link"
            and prop.get("value", {}).get("link_type_ref") == "event_handler"
        )
        link["value"]["parent_ref"], link["value"]["child_ref"] = (
            link["value"]["child_ref"],
            link["value"]["parent_ref"],
        )
        with self.assertRaisesRegex(EventCausalityError, "direction is reversed"):
            evaluate_code_event_causality(cw, proposal.event_property["id"])

    def test_EVENT_CAUSAL_006_handler_target_must_be_function_property(self):
        cw, proposal = self._cw_with_event()
        owner = cw["entities"][0]
        data_ref = next(
            prop["id"] for prop in owner["properties"]
            if prop.get("property_type_ref") == "data"
        )
        link = next(
            prop for prop in owner["properties"]
            if prop.get("property_type_ref") == "link"
            and prop.get("value", {}).get("link_type_ref") == "event_handler"
        )
        link["value"]["child_ref"] = data_ref
        with self.assertRaisesRegex(EventCausalityError, "target must be Function Property"):
            evaluate_code_event_causality(cw, proposal.event_property["id"])

    def test_EVENT_CAUSAL_007_event_effect_target_must_be_effect_property(self):
        cw, proposal = self._cw_with_event()
        owner = cw["entities"][0]
        data_ref = next(
            prop["id"] for prop in owner["properties"]
            if prop.get("property_type_ref") == "data"
        )
        owner["properties"].append({
            "id": "LINK::BAD_EVENT_EFFECT",
            "property_type_ref": "link",
            "ruleset_ref": "RULESET_LINK_EVENT_EFFECT",
            "status": "unlocked",
            "value": {
                "link_type_ref": "event_effect",
                "parent_ref": proposal.event_property["id"],
                "child_ref": data_ref,
                "properties": {},
            },
        })
        with self.assertRaisesRegex(EventCausalityError, "target must be Effect Property"):
            evaluate_code_event_causality(cw, proposal.event_property["id"])


if __name__ == "__main__":
    unittest.main()
