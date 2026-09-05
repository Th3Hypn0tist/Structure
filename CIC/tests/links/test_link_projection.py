from __future__ import annotations

import copy
import unittest

from server.relation_hierarchy_projection import apply_relation_hierarchy_projection


class CICLinkProjectionTests(unittest.TestCase):
    def _model(self) -> dict:
        return {
            "kind": "repository_projection_model",
            "source_id": "link-fixture",
            "nodes": [],
            "links": [],
            "hierarchies": [],
            "canonical_relation_records": [
                {
                    "property_id": "LINK::DEP_AUTH",
                    "link_type_ref": "dependency",
                    "ruleset_ref": "CW_LINK_DEPENDENCY",
                    "parent_ref": "FILE::auth.py",
                    "child_ref": "FILE::service.py",
                    "endpoint_resolution_state": "RESOLVED",
                    "property_owner_entity_ref": "FILE::service.py",
                    "properties": {},
                    "value": {},
                }
            ],
            "summary": {},
        }

    def _canonical_edges(self, model: dict) -> list[dict]:
        projected = apply_relation_hierarchy_projection(model)
        return [
            edge
            for hierarchy in projected.get("hierarchies", [])
            if isinstance(hierarchy, dict)
            and hierarchy.get("hierarchy_id") == "cw:dependency"
            for edge in hierarchy.get("edges", [])
            if isinstance(edge, dict)
        ]

    def test_CW_LINK_001_canonical_link_preserves_identity(self):
        edges = self._canonical_edges(self._model())
        self.assertEqual(len(edges), 1)
        self.assertEqual(edges[0]["edge_id"], "LINK::DEP_AUTH")
        self.assertEqual(edges[0]["property_id"], "LINK::DEP_AUTH")
        self.assertEqual(edges[0]["authority"], "canonical")

    def test_CW_LINK_002_parent_child_orientation_is_preserved(self):
        edge = self._canonical_edges(self._model())[0]
        self.assertEqual(edge["parent_ref"], "FILE::auth.py")
        self.assertEqual(edge["child_ref"], "FILE::service.py")
        self.assertEqual(edge["source_ref"], "FILE::auth.py")
        self.assertEqual(edge["target_ref"], "FILE::service.py")

    def test_CW_LINK_003_duplicate_projection_of_same_link_identity_is_deduplicated(self):
        model = self._model()
        model["canonical_relation_records"].append(copy.deepcopy(model["canonical_relation_records"][0]))
        edges = self._canonical_edges(model)
        self.assertEqual([edge["edge_id"] for edge in edges], ["LINK::DEP_AUTH"])

    def test_CW_LINK_004_unresolved_canonical_link_is_not_drawn_as_resolved_edge(self):
        model = self._model()
        model["canonical_relation_records"][0]["endpoint_resolution_state"] = "UNRESOLVED"
        self.assertEqual(self._canonical_edges(model), [])

    def test_CW_LINK_005_mutating_direction_changes_semantic_projection(self):
        good = self._canonical_edges(self._model())[0]
        mutated_model = self._model()
        record = mutated_model["canonical_relation_records"][0]
        record["parent_ref"], record["child_ref"] = record["child_ref"], record["parent_ref"]
        mutated = self._canonical_edges(mutated_model)[0]
        self.assertNotEqual(
            (good["parent_ref"], good["child_ref"]),
            (mutated["parent_ref"], mutated["child_ref"]),
        )


if __name__ == "__main__":
    unittest.main()
