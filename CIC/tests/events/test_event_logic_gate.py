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
        candidates = detect_event_candidates(
            self._ir("def handle(value):\n    return value\n"),
            [RULE],
        )
        self.assertEqual(candidates, ())

    def test_EVENT_LOGIC_003_function_name_does_not_substitute_for_trigger_evidence(self):
        candidates = detect_event_candidates(
            self._ir("def external_trigger():\n    return 1\n"),
            [RULE],
        )
        self.assertEqual(candidates, ())

    def test_EVENT_LOGIC_004_near_match_decorator_is_not_guessed(self):
        candidates = detect_event_candidates(
            self._ir("@external_triggered\ndef handle():\n    return 1\n"),
            [RULE],
        )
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


if __name__ == "__main__":
    unittest.main()
