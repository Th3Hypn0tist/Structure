from __future__ import annotations

import copy
import unittest

from server.derived_dependencies import evaluate_derived_dependencies
from server.workspace import starting_workspace


class DerivedDependencyTests(unittest.TestCase):
    def test_cross_owner_event_use_derives_locked_dependency(self):
        workspace = starting_workspace()
        derived = evaluate_derived_dependencies(workspace)
        by_pair = {
            (item["value"]["parent_ref"], item["value"]["child_ref"]): item
            for item in derived
        }
        item = by_pair[("CMS_ROOT", "RENDERER")]
        self.assertTrue(item["derived"])
        self.assertTrue(item["locked"])
        self.assertEqual(item["ruleset_ref"], "RULESET_LINK_DEPENDENCY")
        self.assertIn("LINK_CMS_GET_PAGE_TO_RENDERER_GET_PAGE", item["cause_property_ids"])

    def test_multiple_event_causes_aggregate_without_losing_causes(self):
        workspace = starting_workspace()
        renderer = next(entity for entity in workspace["entities"] if entity["id"] == "RENDERER")
        renderer["properties"].append({
            "id": "LINK_CMS_GET_PAGE_TO_RENDERER_GET_PAGE_2",
            "property_type_ref": "link",
            "ruleset_ref": "RULESET_LINK_EVENT_CAUSE",
            "status": "unlocked",
            "value": {
                "link_type_ref": "event_cause",
                "parent_ref": "EVENT_CMS_GET_PAGE",
                "child_ref": "EVENT_RENDERER_GET_PAGE",
                "properties": {},
            },
        })
        derived = evaluate_derived_dependencies(workspace)
        item = next(
            item for item in derived
            if item["value"]["parent_ref"] == "CMS_ROOT" and item["value"]["child_ref"] == "RENDERER"
        )
        self.assertEqual(item["cause_property_ids"], [
            "LINK_CMS_GET_PAGE_TO_RENDERER_GET_PAGE",
            "LINK_CMS_GET_PAGE_TO_RENDERER_GET_PAGE_2",
        ])

    def test_same_owner_event_semantics_do_not_create_self_dependency(self):
        workspace = starting_workspace()
        derived = evaluate_derived_dependencies(workspace)
        self.assertFalse(any(
            item["value"]["parent_ref"] == item["value"]["child_ref"]
            for item in derived
        ))

    def test_evaluation_does_not_mutate_workspace(self):
        workspace = starting_workspace()
        original = copy.deepcopy(workspace)
        evaluate_derived_dependencies(workspace)
        self.assertEqual(workspace, original)


if __name__ == "__main__":
    unittest.main()
