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

    def test_reader_locks_repo_structuretree_as_derived_not_canonical_authority(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        repo = data_value(entities["STRUCTURE_REPO_READER"], "DATA_READER_REPO")
        evidence = data_value(entities["STRUCTURE_READER_EVIDENCE"], "DATA_READER_EVIDENCE")
        self.assertEqual(repo["structure_tree_role"], "Repo Abstraction / derived rebuildable structural IR")
        self.assertFalse(repo["source_transport_is_content_semantics"])
        self.assertTrue(repo["mixed_content_supported"])
        self.assertTrue(evidence["structure_tree_is_derived_and_rebuildable"])

    def test_reader_separates_observed_file_identity_from_canonical_binding(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_CODE_ENTITY_READER"], "DATA_READER_CODE_ENTITY")
        self.assertEqual(rules["implementation_identity_pattern"], "FILE::<normalized relative path>")
        self.assertEqual(
            rules["one_source_file"],
            "one observed implementation Entity = one semantic Structure Node",
        )
        self.assertIn("explicit marker-derived identity", rules["canonical_binding_ref"])
        self.assertFalse(rules["function_or_method_creates_node"])

    def test_reader_locks_directory_as_structural_abstraction(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_DIRECTORY_ABSTRACTION_READER"], "DATA_READER_DIRECTORY_ABSTRACTION")
        self.assertEqual(rules["identity_pattern"], "DIR::<normalized relative path>")
        self.assertTrue(rules["contains_direct_file_nodes"])
        self.assertTrue(rules["contains_child_directory_abstractions"])
        self.assertFalse(rules["abstraction_is_file_entity"])
        self.assertFalse(rules["abstraction_is_semantic_file_node"])
        self.assertFalse(rules["semantic_authority"])

    def test_directory_hierarchy_is_highest_structuretree_structural_truth_not_canonical_truth(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_DIRECTORY_HIERARCHY_READER"], "DATA_READER_DIRECTORY_HIERARCHY")
        self.assertEqual(rules["authority"], "highest structural truth inside the derived StructureTree")
        self.assertFalse(rules["canonical_semantic_authority"])
        self.assertTrue(rules["all_other_structural_views_must_map_to_structure_tree"])
        self.assertTrue(rules["derived_view_may_not_override_directory_membership"])

    def test_marker_contract_separates_identity_binding_from_implementation_truth(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_MARKER_READER"], "DATA_READER_MARKER")
        self.assertEqual(rules["grammar"], "#TYPE:identity")
        self.assertTrue(rules["exact_marker_is_identity_binding_evidence"])
        self.assertFalse(rules["marker_is_implementation_truth"])
        self.assertEqual(rules["missing_marker_binding_state"], "UNRESOLVED")

    def test_reader_does_not_turn_every_function_into_event(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_EVENT_READER"], "DATA_READER_EVENT")
        self.assertFalse(rules["function_or_method_is_event_by_default"])
        self.assertTrue(rules["target_required"])
        self.assertTrue(rules["unresolved_target_allowed"])
        self.assertTrue(rules["marker_event_claim_requires_observed_event_evidence"])

    def test_reader_keeps_dependencies_semantically_independent_from_directory_hierarchy(self):
        reader = self.contracts["reader"]
        entities = entity_index(reader)
        rules = data_value(entities["STRUCTURE_DEPENDENCY_READER"], "DATA_READER_DEPENDENCY")
        self.assertEqual(rules["observed_direction"], "importing implementation Entity -> imported implementation Entity")
        self.assertTrue(rules["dependency_topology_independent_of_directory_hierarchy"])
        self.assertTrue(rules["dependency_view_is_mirrored_against_directory_hierarchy"])
        self.assertFalse(rules["invent_internal_entity"])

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
