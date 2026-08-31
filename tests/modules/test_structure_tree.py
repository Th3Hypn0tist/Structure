from __future__ import annotations

import copy
import unittest

from server.specification import load_current_structure_contracts
from server.structure_tree import (
    StructureTreeError,
    canonical_contract_to_structure_tree,
    canonicalize_structure_tree,
)


class StructureTreeTests(unittest.TestCase):
    def source_contract(self):
        return copy.deepcopy(
            load_current_structure_contracts()["contracts"]["interaction"]
        )

    def test_canonical_contract_round_trip_is_exact(self):
        source = self.source_contract()
        tree = canonical_contract_to_structure_tree(source)
        rebuilt = canonicalize_structure_tree(tree)
        self.assertEqual(rebuilt, source)

    def test_structure_tree_is_derived_and_does_not_mutate_source(self):
        source = self.source_contract()
        before = copy.deepcopy(source)
        tree = canonical_contract_to_structure_tree(source)
        self.assertEqual(source, before)
        self.assertEqual(tree["kind"], "structure_tree")
        self.assertEqual(tree["source_kind"], "canonical_contract")
        self.assertTrue(tree["nodes"])
        for entity in source["entities"]:
            self.assertNotIn("tree_id", entity)
            self.assertNotIn("ordinal", entity)

    def test_canonicalized_result_is_copy_not_tree_authority(self):
        source = self.source_contract()
        tree = canonical_contract_to_structure_tree(source)
        rebuilt = canonicalize_structure_tree(tree)
        rebuilt["identity"]["name"] = "MUTATED"
        self.assertNotEqual(
            tree["source_snapshot"]["identity"]["name"],
            "MUTATED",
        )
        self.assertEqual(canonicalize_structure_tree(tree), source)

    def test_mutated_tree_source_snapshot_fails_digest_check(self):
        tree = canonical_contract_to_structure_tree(self.source_contract())
        tree["source_snapshot"]["identity"]["name"] = "MUTATED"
        with self.assertRaisesRegex(StructureTreeError, "source snapshot changed"):
            canonicalize_structure_tree(tree)

    def test_noncanonical_source_is_rejected_without_guessing(self):
        source = self.source_contract()
        source["format"]["contract_format"] = "SOMETHING_ELSE"
        with self.assertRaisesRegex(StructureTreeError, "not CANONICAL_CONTRACT"):
            canonical_contract_to_structure_tree(source)

    def test_unknown_tree_source_kind_is_not_silently_canonicalized(self):
        tree = canonical_contract_to_structure_tree(self.source_contract())
        tree["source_kind"] = "unknown_mapper"
        with self.assertRaisesRegex(StructureTreeError, "unknown source semantics remain unresolved"):
            canonicalize_structure_tree(tree)

    def test_tree_metadata_never_enters_canonicalized_source(self):
        tree = canonical_contract_to_structure_tree(self.source_contract())
        rebuilt = canonicalize_structure_tree(tree)
        text = repr(rebuilt)
        self.assertNotIn("tree_id", text)
        self.assertNotIn("source_digest", text)
        self.assertNotIn("source_snapshot", text)

    def test_tree_preserves_entity_order_and_property_refs_without_semantic_inference(self):
        source = self.source_contract()
        tree = canonical_contract_to_structure_tree(source)
        self.assertEqual(
            [node["canonical_ref"] for node in tree["nodes"]],
            [entity["id"] for entity in source["entities"]],
        )
        for node, entity in zip(tree["nodes"], source["entities"]):
            self.assertEqual(
                node["property_refs"],
                [prop["id"] for prop in entity["properties"]],
            )
            self.assertEqual(node["entity_type_ref"], entity["entity_type_ref"])


if __name__ == "__main__":
    unittest.main()
