from __future__ import annotations

import unittest

from server.specification import load_current_structure_contracts


def entity_index(contract: dict) -> dict[str, dict]:
    return {entity["id"]: entity for entity in contract["entities"]}


def data_value(entity: dict, property_id: str) -> dict:
    prop = next(prop for prop in entity["properties"] if prop["id"] == property_id)
    return prop["value"]["value"]


def invariant_index(contract: dict) -> dict[str, dict]:
    return {
        item["id"]: item
        for item in contract.get("constraints", {}).get("invariants", [])
        if isinstance(item, dict) and isinstance(item.get("id"), str)
    }


class ReaderHierarchyContractTests(unittest.TestCase):
    def setUp(self):
        self.contracts = load_current_structure_contracts()["contracts"]

    def test_reader_accepts_only_cw_artifacts(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_CW_ARTIFACT_READER"], "DATA_READER_CW_ARTIFACT")
        self.assertEqual(rules["accepted_extension"], ".cw")
        self.assertFalse(rules["generic_json_accepted"])
        self.assertFalse(rules["source_code_accepted"])
        self.assertEqual(rules["manifest_name"], "model.cw")
        self.assertTrue(rules["shard_manifest_supported"])

    def test_reader_owns_cw_not_source_language_semantics(self):
        reader = self.contracts["reader"]
        self.assertIn("CW artifact acquisition", reader["scope"]["owns"])
        self.assertIn("thin StructureTree construction", reader["scope"]["owns"])
        self.assertIn("source code acquisition", reader["scope"]["does_not_own"])
        self.assertIn("language parsing", reader["scope"]["does_not_own"])
        self.assertIn("source-language provenance interpretation", reader["scope"]["does_not_own"])

    def test_reader_uses_language_agnostic_canonical_file_identity(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_FILE_ENTITY_READER"], "DATA_READER_FILE_ENTITY")
        self.assertEqual(rules["identity_pattern"], "#FILE:<canonical path>")
        self.assertFalse(rules["source_suffix_in_identity"])
        self.assertFalse(rules["source_language_in_identity"])
        self.assertTrue(rules["creates_one_structure_node"])

    def test_reader_keeps_functions_as_file_properties(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_FUNCTION_PROPERTY_READER"], "DATA_READER_FUNCTION_PROPERTY")
        self.assertFalse(rules["function_is_entity"])
        self.assertTrue(rules["function_is_property_surface"])
        self.assertEqual(rules["owner"], "canonical #FILE Entity")

    def test_reader_derives_relation_topology_from_canonical_links(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_LINK_PROPERTY_READER"], "DATA_READER_LINK_PROPERTY")
        self.assertEqual(rules["hierarchy_source"], "exact canonical link_type_ref")
        self.assertEqual(rules["direction"], "parent_ref -> child_ref")
        self.assertTrue(rules["multi_parent_supported"])

    def test_reader_assembles_shards_before_cross_shard_validation(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        self.assertIn("STRUCTURE_CW_SHARD_ASSEMBLER", entities)
        self.assertIn("STRUCTURE_CW_VALIDATOR_READER", entities)
        invariants = invariant_index(reader)
        self.assertIn("READER_ASSEMBLE_BEFORE_VALIDATE", invariants)
        self.assertIn("one model identity closure", invariants["READER_ASSEMBLE_BEFORE_VALIDATE"]["rule"])

    def test_structuretree_is_thin_cw_not_second_truth(self):
        reader = self.contracts["reader"]
        invariants = invariant_index(reader)
        self.assertIn("READER_STRUCTURETREE_THIN_CW", invariants)
        self.assertIn("validated CW", invariants["READER_STRUCTURETREE_THIN_CW"]["rule"])
        self.assertIn("MUST NOT add semantic truth absent from CW", invariants["READER_STRUCTURETREE_THIN_CW"]["rule"])

    def test_hierarchy_selector_exposes_structuretree_baseline_and_derived_views(self):
        hierarchy = self.contracts["hierarchy"]
        entities = entity_index(hierarchy)
        rules = data_value(entities["STRUCTURE_HIERARCHY_SELECTOR"], "DATA_HIERARCHY_SELECTOR")
        self.assertEqual(rules["control"], "list/dropdown")
        self.assertEqual(rules["selection_state"], "active_hierarchy_id")
        self.assertTrue(rules["directory_hierarchy_always_available"])
        self.assertTrue(rules["directory_hierarchy_is_baseline"])
        self.assertTrue(rules["known_derived_hierarchy_examples_are_not_a_closed_enum"])

    def test_surgical_navigation_is_view_state_and_dependencies_remain_separate(self):
        hierarchy = self.contracts["hierarchy"]
        entities = entity_index(hierarchy)
        rules = data_value(entities["STRUCTURE_SURGICAL_HIERARCHY_NAVIGATION"], "DATA_SURGICAL_HIERARCHY_NAVIGATION")
        self.assertEqual(rules["left_right"], "previous/next member on same hierarchy/navigation context")
        self.assertTrue(rules["dependency_topology_is_not_repository_hierarchy_topology"])


if __name__ == "__main__":
    unittest.main()
