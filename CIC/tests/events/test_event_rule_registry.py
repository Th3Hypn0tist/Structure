from __future__ import annotations

import unittest

from CIC.event_logic import EventTriggerRule
from CIC.event_rules import DEFAULT_EVENT_RULES, EventRuleRegistry, EventRuleRegistryError


PY_RULE = EventTriggerRule(
    rule_id="PY_ROUTE",
    language_id="python",
    evidence_kind="decorator_exact",
    evidence_value="route",
    event_type_ref="external_request",
)

JS_RULE = EventTriggerRule(
    rule_id="JS_CLICK",
    language_id="javascript",
    evidence_kind="registration_exact",
    evidence_value="click",
    event_type_ref="ui_event",
)


class CICEventRuleRegistryTests(unittest.TestCase):
    def test_EVENT_RULES_001_default_registry_is_empty(self):
        self.assertEqual(DEFAULT_EVENT_RULES.rules(), ())
        self.assertEqual(len(DEFAULT_EVENT_RULES), 0)

    def test_EVENT_RULES_002_rule_requires_explicit_registration(self):
        registry = EventRuleRegistry()
        registry.register(PY_RULE)
        self.assertEqual(registry.rules(), (PY_RULE,))

    def test_EVENT_RULES_003_duplicate_rule_id_is_rejected(self):
        registry = EventRuleRegistry()
        registry.register(PY_RULE)
        with self.assertRaisesRegex(EventRuleRegistryError, "already registered"):
            registry.register(PY_RULE)

    def test_EVENT_RULES_004_replace_is_explicit(self):
        registry = EventRuleRegistry()
        registry.register(PY_RULE)
        replacement = EventTriggerRule(
            rule_id=PY_RULE.rule_id,
            language_id="python",
            evidence_kind="decorator_exact",
            evidence_value="new_route",
            event_type_ref="external_request",
        )
        registry.register(replacement, replace=True)
        self.assertEqual(registry.rules(), (replacement,))

    def test_EVENT_RULES_005_language_filter_does_not_guess_cross_language_rules(self):
        registry = EventRuleRegistry()
        registry.register(PY_RULE)
        registry.register(JS_RULE)
        self.assertEqual(registry.rules_for_language("python"), (PY_RULE,))
        self.assertEqual(registry.rules_for_language("javascript"), (JS_RULE,))
        self.assertEqual(registry.rules_for_language("rust"), ())


if __name__ == "__main__":
    unittest.main()
