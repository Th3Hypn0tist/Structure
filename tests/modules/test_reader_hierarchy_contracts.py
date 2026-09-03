from __future__ import annotations

import unittest

from server.specification import load_current_structure_contracts


def entity_index(contract: dict) -> dict[str, dict]:
    return {entity["id"]: entity for entity in contract["entities"]}


def data_value(entity: dict, property_id: str) -> dict:
    prop = next(prop for prop in entity["properties"] if prop["id"] == property_id)
    return prop["value"]["value"]


class ReaderHierarchyContractTests(unittest.TestCase):
    def setUp(self):
        self.contracts = load_current_structure_contracts()["contracts"]

    def test_reader_locks_one_file_one_entity_one_node(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_CODE_ENTITY_READER"], "DATA_READER_CODE_ENTITY")
        self.assertEqual(rules["identity_pattern"], "FILE::<normalized relative path>")
        self.assertEqual(
            rules["one_source_file"],
            "one canonical Entity = one semantic Structure Node",
        )
        self.assertFalse(rules["function_or_method_creates_node"])

    def test_reader_locks_directory_as_structural_abstraction(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(
            entities["STRUCTURE_DIRECTORY_ABSTRACTION_READER"],
            "DATA_READER_DIRECTORY_ABSTRACTION",
        )
        self.assertEqual(rules["identity_pattern"], "DIR::<normalized relative path>")
        self.assertTrue(rules["contains_direct_file_nodes"])
        self.assertTrue(rules["contains_child_directory_abstractions"])
        self.assertFalse(rules["abstraction_is_file_entity"])
        self.assertFalse(rules["abstraction_is_semantic_file_node"])

    def test_directory_hierarchy_is_highest_structural_truth(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(
            entities["STRUCTURE_DIRECTORY_HIERARCHY_READER"],
            "DATA_READER_DIRECTORY_HIERARCHY",
        )
        self.assertEqual(rules["authority"], "canonical structural source of truth")
        self.assertTrue(rules["all_other_hierarchies_must_map_to_directory_hierarchy"])
        self.assertTrue(rules["derived_hierarchy_may_not_override_directory_membership"])

    def test_reader_does_not_turn_every_function_into_event(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_EVENT_READER"], "DATA_READER_EVENT")
        self.assertFalse(rules["function_or_method_is_event_by_default"])
        self.assertTrue(rules["target_required"])
        self.assertEqual(rules["event_owner"], "owning source file Entity")
        self.assertTrue(rules["unresolved_target_allowed"])

    def test_reader_keeps_dependencies_semantically_independent_from_directory_hierarchy(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_DEPENDENCY_READER"], "DATA_READER_DEPENDENCY")
        self.assertEqual(rules["direction"], "importing Entity -> imported Entity")
        self.assertTrue(rules["dependency_topology_independent_of_directory_hierarchy"])
        self.assertTrue(rules["dependency_view_is_mirrored_against_directory_hierarchy"])
        self.assertFalse(rules["invent_internal_entity"])

    def test_hierarchy_selector_exposes_directory_baseline_and_derived_views(self):
        hierarchy = self.contracts["hierarchy"]
        entities = entity_index(hierarchy)
        rules = data_value(entities["STRUCTURE_HIERARCHY_SELECTOR"], "DATA_HIERARCHY_SELECTOR")
        self.assertEqual(rules["control"], "list/dropdown")
        self.assertEqual(rules["selection_state"], "active_hierarchy_id")
        self.assertTrue(rules["directory_hierarchy_always_available"])
        self.assertTrue(rules["directory_hierarchy_is_baseline"])
        self.assertTrue(rules["known_derived_hierarchy_examples_are_not_a_closed_enum"])

    def test_hierarchy_switch_preserves_directory_truth_and_canonical_semantics(self):
        hierarchy = self.contracts["hierarchy"]
        entities = entity_index(hierarchy)
        rules = data_value(
            entities["STRUCTURE_ACTIVE_HIERARCHY_PROJECTION"],
            "DATA_ACTIVE_HIERARCHY_PROJECTION",
        )
        self.assertTrue(rules["projection_maps_to_directory_baseline"])
        self.assertIn("physical directory membership", rules["switch_must_not_change"])
        self.assertIn("Dependencies", rules["switch_must_not_change"])
        self.assertIn("Events", rules["switch_must_not_change"])
        self.assertIn("FILE Entity identity", rules["switch_must_not_change"])
        self.assertIn("semantic file Node count", rules["switch_must_not_change"])


if __name__ == "__main__":
    unittest.main()
