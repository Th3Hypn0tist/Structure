from __future__ import annotations

import unittest

from CIC import import_files
from CIC.event_logic import EventLogicError, EventTriggerRule, detect_event_candidates


RULE = EventTriggerRule(
    rule_id="PY_EXPLICIT_EXTERNAL_TRIGGER",
    language_id="python",
    evidence_kind="decorator_exact",
    evidence_value="external_trigger",
    event_type_ref="external_trigger",
)


class CICEventLogicGateTests(unittest.TestCase):
    def _ir(self, source: str):
        return import_files([{"path": "service.py", "content": source}]).ir

    def test_EVENT_LOGIC_001_exact_trigger_evidence_creates_candidate(self):
        candidates = detect_event_candidates(
            self._ir("@external_trigger\ndef handle(value):\n    return value\n"),
            [RULE],
        )
        self.assertEqual(len(candidates), 1)
        candidate = candidates[0]
        self.assertEqual(candidate.owner_entity_ref, "FILE::service.py")
        self.assertEqual(candidate.function_qualified_name, "handle")
        self.assertEqual(candidate.event_type_ref, "external_trigger")
        self.assertEqual(candidate.trigger_rule_ref, RULE.rule_id)
        self.assertFalse(candidate.canonical_ready)
        self.assertEqual(candidate.authority, "implementation_evidence")

    def test_EVENT_LOGIC_002_plain_callable_is_not_an_event(self):
        candidates = detect_event_candidates(self._ir("def handle(value):\n    return value\n"), [RULE])
        self.assertEqual(candidates, ())

    def test_EVENT_LOGIC_003_function_name_does_not_substitute_for_trigger_evidence(self):
        candidates = detect_event_candidates(self._ir("def external_trigger():\n    return 1\n"), [RULE])
        self.assertEqual(candidates, ())

    def test_EVENT_LOGIC_004_near_match_decorator_is_not_guessed(self):
        candidates = detect_event_candidates(self._ir("@external_triggered\ndef handle():\n    return 1\n"), [RULE])
        self.assertEqual(candidates, ())

    def test_EVENT_LOGIC_005_method_candidate_keeps_file_and_surface_target(self):
        candidates = detect_event_candidates(
            self._ir("class Controller:\n    @external_trigger\n    def open(self):\n        return True\n"),
            [RULE],
        )
        self.assertEqual(len(candidates), 1)
        self.assertEqual(candidates[0].owner_entity_ref, "FILE::service.py")
        self.assertEqual(candidates[0].function_qualified_name, "Controller.open")
        self.assertEqual(candidates[0].function_owner, "Controller")

    def test_EVENT_LOGIC_006_nested_candidate_keeps_lexical_surface_target(self):
        candidates = detect_event_candidates(
            self._ir(
                "def outer():\n"
                "    @external_trigger\n"
                "    def inner():\n"
                "        return True\n"
                "    return inner\n"
            ),
            [RULE],
        )
        self.assertEqual(len(candidates), 1)
        self.assertEqual(candidates[0].function_qualified_name, "outer.<locals>.inner")
        self.assertEqual(candidates[0].function_owner, "outer.<locals>")

    def test_EVENT_LOGIC_007_duplicate_exact_decorator_does_not_duplicate_truth(self):
        candidates = detect_event_candidates(
            self._ir("@external_trigger\n@external_trigger\ndef handle():\n    return 1\n"),
            [RULE],
        )
        self.assertEqual(len(candidates), 1)

    def test_EVENT_LOGIC_008_rule_language_must_match(self):
        wrong_language = EventTriggerRule(
            rule_id="JS_ONLY",
            language_id="javascript",
            evidence_kind="decorator_exact",
            evidence_value="external_trigger",
            event_type_ref="external_trigger",
        )
        candidates = detect_event_candidates(
            self._ir("@external_trigger\ndef handle():\n    return 1\n"),
            [wrong_language],
        )
        self.assertEqual(candidates, ())

    def test_EVENT_LOGIC_009_duplicate_rule_id_is_rejected(self):
        with self.assertRaisesRegex(EventLogicError, "duplicate event trigger rule_id"):
            detect_event_candidates(
                self._ir("@external_trigger\ndef handle():\n    return 1\n"),
                [RULE, RULE],
            )

    def test_EVENT_LOGIC_010_mutating_exact_trigger_value_changes_verdict(self):
        ir = self._ir("@external_trigger\ndef handle():\n    return 1\n")
        self.assertEqual(len(detect_event_candidates(ir, [RULE])), 1)
        mutated = EventTriggerRule(
            rule_id=RULE.rule_id,
            language_id=RULE.language_id,
            evidence_kind=RULE.evidence_kind,
            evidence_value="other_trigger",
            event_type_ref=RULE.event_type_ref,
        )
        self.assertEqual(detect_event_candidates(ir, [mutated]), ())

    def test_EVENT_LOGIC_011_pipeline_records_candidate_only_with_explicit_rule(self):
        source = "@external_trigger\ndef handle():\n    return 1\n"
        without_rule = import_files([{"path": "service.py", "content": source}])
        with_rule = import_files([{"path": "service.py", "content": source}], event_rules=[RULE])
        self.assertEqual(without_rule.ir["event_candidates"], [])
        self.assertEqual(len(with_rule.ir["event_candidates"]), 1)
        self.assertEqual(with_rule.ir["event_candidates"][0]["owner_entity_ref"], "FILE::service.py")
        self.assertFalse(with_rule.ir["event_candidates"][0]["canonical_ready"])

    def test_EVENT_LOGIC_012_validated_candidate_materializes_event_and_handler(self):
        bundle = import_files(
            [{"path": "service.py", "content": "@external_trigger\ndef handle():\n    return 1\n"}],
            event_rules=[RULE],
        )
        event_properties = [
            prop for entity in bundle.cw["entities"] for prop in entity["properties"]
            if prop.get("property_type_ref") == "event"
        ]
        handler_links = [
            prop for entity in bundle.cw["entities"] for prop in entity["properties"]
            if prop.get("property_type_ref") == "link"
            and prop.get("value", {}).get("link_type_ref") == "event_handler"
        ]
        self.assertEqual(len(bundle.ir["event_candidates"]), 1)
        self.assertEqual(len(event_properties), 1)
        self.assertEqual(len(handler_links), 1)
        self.assertEqual(handler_links[0]["value"]["parent_ref"], event_properties[0]["id"])
        self.assertEqual(handler_links[0]["value"]["child_ref"], "FUNCTION::service.py::handle")
        self.assertEqual(len(bundle.ir["event_materialization"]), 1)
        self.assertEqual(bundle.ir["event_materialization"][0]["status"], "MATERIALIZED")
        self.assertEqual(bundle.ir["solver"]["tokens_used"], 0)
        self.assertEqual(bundle.ir["solver"]["canonical_changes"], 0)

    def test_EVENT_LOGIC_013_materialization_can_be_disabled_for_boundary_testing(self):
        bundle = import_files(
            [{"path": "service.py", "content": "@external_trigger\ndef handle():\n    return 1\n"}],
            event_rules=[RULE],
            materialize_events=False,
        )
        self.assertEqual(len(bundle.ir["event_candidates"]), 1)
        self.assertEqual(bundle.ir["event_materialization"], [])
        self.assertFalse(any(
            prop.get("property_type_ref") == "event"
            for entity in bundle.cw["entities"]
            for prop in entity["properties"]
        ))


if __name__ == "__main__":
    unittest.main()
