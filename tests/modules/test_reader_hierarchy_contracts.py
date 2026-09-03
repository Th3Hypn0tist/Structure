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

    def test_reader_does_not_turn_every_function_into_event(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_EVENT_READER"], "DATA_READER_EVENT")
        self.assertFalse(rules["function_or_method_is_event_by_default"])
        self.assertTrue(rules["target_required"])
        self.assertEqual(rules["event_owner"], "owning source file Entity")
        self.assertTrue(rules["unresolved_target_allowed"])

    def test_reader_keeps_dependencies_independent_from_hierarchy(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_DEPENDENCY_READER"], "DATA_READER_DEPENDENCY")
        self.assertEqual(rules["direction"], "importing Entity -> imported Entity")
        self.assertTrue(rules["dependency_topology_independent_of_hierarchy"])
        self.assertFalse(rules["invent_internal_entity"])

    def test_hierarchy_selector_is_dynamic_and_stateful(self):
        hierarchy = self.contracts["hierarchy"]
        entities = entity_index(hierarchy)
        rules = data_value(entities["STRUCTURE_HIERARCHY_SELECTOR"], "DATA_HIERARCHY_SELECTOR")
        self.assertEqual(rules["control"], "list/dropdown")
        self.assertEqual(rules["selection_state"], "active_hierarchy_id")
        self.assertEqual(rules["source"], "available hierarchy definitions in HierarchyStore")
        self.assertTrue(rules["known_hierarchy_examples_are_not_a_closed_enum"])

    def test_hierarchy_switch_preserves_canonical_semantics(self):
        hierarchy = self.contracts["hierarchy"]
        entities = entity_index(hierarchy)
        rules = data_value(
            entities["STRUCTURE_ACTIVE_HIERARCHY_PROJECTION"],
            "DATA_ACTIVE_HIERARCHY_PROJECTION",
        )
        self.assertTrue(rules["projection_uses_same_entity_store"])
        self.assertIn("Dependencies", rules["switch_must_not_change"])
        self.assertIn("Events", rules["switch_must_not_change"])
        self.assertIn("Entity identity", rules["switch_must_not_change"])
        self.assertIn("semantic Node count", rules["switch_must_not_change"])


if __name__ == "__main__":
    unittest.main()
