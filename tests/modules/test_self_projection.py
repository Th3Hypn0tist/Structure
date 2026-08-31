from __future__ import annotations

import copy
import unittest

from server.self_projection import PROJECTION_SCOPES, build_structure_self_projection
from server.specification import load_current_structure_contracts
from server.structure_tree import canonical_contract_to_structure_tree


class StructureSelfProjectionTests(unittest.TestCase):
    def test_self_projection_contains_all_four_current_contract_scopes(self):
        projection = build_structure_self_projection()
        self.assertEqual(
            [document["scope"] for document in projection["documents"]],
            list(PROJECTION_SCOPES),
        )
        self.assertTrue(projection["nodes"])
        self.assertTrue(projection["links"])

    def test_projection_qualifies_local_identity_by_contract(self):
        projection = build_structure_self_projection()
        for node in projection["nodes"]:
            self.assertEqual(set(node["canonical_ref"]), {"contract_ref", "local_ref"})
            self.assertTrue(node["canonical_ref"]["contract_ref"])
            self.assertTrue(node["canonical_ref"]["local_ref"])
            self.assertTrue(node["projection_id"].startswith("structure-self:"))

    def test_layout_is_projection_metadata_not_injected_into_canonical_contract(self):
        before = copy.deepcopy(load_current_structure_contracts()["contracts"])
        projection = build_structure_self_projection()
        after = load_current_structure_contracts()["contracts"]
        self.assertEqual(after, before)
        self.assertTrue(all("layout_slot" in node for node in projection["nodes"]))
        for contract in after.values():
            for entity in contract["entities"]:
                self.assertNotIn("layout_slot", entity)
                self.assertNotIn("projection_id", entity)

    def test_link_projection_preserves_canonical_link_identity_and_endpoints(self):
        projection = build_structure_self_projection()
        node_refs = {
            (node["canonical_ref"]["contract_ref"], node["canonical_ref"]["local_ref"])
            for node in projection["nodes"]
        }
        for link in projection["links"]:
            source = (
                link["source_canonical_ref"]["contract_ref"],
                link["source_canonical_ref"]["local_ref"],
            )
            target = (
                link["target_canonical_ref"]["contract_ref"],
                link["target_canonical_ref"]["local_ref"],
            )
            self.assertIn(source, node_refs)
            self.assertIn(target, node_refs)
            self.assertEqual(
                link["canonical_ref"]["contract_ref"],
                link["source_canonical_ref"]["contract_ref"],
            )

    def test_event_and_property_side_items_follow_projection_contract(self):
        projection = build_structure_self_projection()
        for item in projection["properties"]:
            if item["projection_kind"] == "event_side_item":
                self.assertEqual(item["side"], "left")
            elif item["projection_kind"] == "property_side_item":
                self.assertEqual(item["side"], "right")
            else:
                self.assertEqual(item["projection_kind"], "canonical_link")
                self.assertIsNone(item["side"])

    def test_runtime_state_is_separate_from_canonical_nodes(self):
        projection = build_structure_self_projection()
        self.assertEqual(
            set(projection["runtime_state"]),
            {"selection", "hover", "filters", "collapse"},
        )
        for node in projection["nodes"]:
            self.assertNotIn("selected", node)
            self.assertNotIn("hover", node)

    def test_self_projection_is_built_through_structure_tree_boundary(self):
        resolved = load_current_structure_contracts()
        projection = build_structure_self_projection()
        projected_documents = {document["scope"]: document for document in projection["documents"]}
        for scope in PROJECTION_SCOPES:
            expected_tree = canonical_contract_to_structure_tree(resolved["contracts"][scope])
            projected = projected_documents[scope]
            self.assertEqual(projected["source_kind"], "canonical_contract")
            self.assertEqual(projected["source_digest"], expected_tree["source_digest"])

    def test_self_projection_does_not_expose_structure_tree_as_semantic_authority(self):
        projection = build_structure_self_projection()
        self.assertNotIn("structure_tree", projection)
        self.assertNotIn("source_snapshot", projection)
        for document in projection["documents"]:
            self.assertNotIn("source_snapshot", document)
            self.assertNotIn("nodes", document)


if __name__ == "__main__":
    unittest.main()
