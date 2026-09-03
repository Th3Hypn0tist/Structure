from __future__ import annotations

import unittest

from server.relation_hierarchy_projection import apply_relation_hierarchy_projection


class RelationHierarchyProjectionTests(unittest.TestCase):
    def test_canonical_link_type_ref_creates_its_own_open_ended_hierarchy(self):
        model = {
            "kind": "repository_projection_model",
            "source_id": "repo:hierarchy-test",
            "nodes": [
                {
                    "projection_id": "p-a",
                    "canonical_ref": "ENTITY_A",
                    "structural_kind": "entity",
                },
                {
                    "projection_id": "p-b",
                    "canonical_ref": "ENTITY_B",
                    "structural_kind": "entity",
                },
            ],
            "links": [
                {
                    "projection_id": "link-a-b",
                    "source_projection_id": "p-a",
                    "target_projection_id": "p-b",
                    "link_kind": "custom_future_relation",
                    "ruleset_ref": "RULESET_FUTURE",
                    "semantic_status": "canonical",
                },
            ],
            "hierarchies": [
                {
                    "hierarchy_id": "repository_structure",
                    "label": "StructureTree",
                    "kind": "directory",
                    "default": True,
                    "memberships": [],
                },
            ],
            "implementation_dependency_evidence": [],
            "projection_policy": {},
            "summary": {},
        }

        result = apply_relation_hierarchy_projection(model)
        hierarchy_by_id = {item["hierarchy_id"]: item for item in result["hierarchies"]}
        self.assertIn("cw:custom_future_relation", hierarchy_by_id)
        relation = hierarchy_by_id["cw:custom_future_relation"]
        self.assertEqual(relation["relation_type_ref"], "custom_future_relation")
        self.assertEqual(relation["authority"], "canonical_relation")
        self.assertTrue(relation["multi_parent"])
        self.assertEqual(relation["edges"][0]["source_ref"], "ENTITY_A")
        self.assertEqual(relation["edges"][0]["target_ref"], "ENTITY_B")
        self.assertEqual(relation["edges"][0]["ruleset_ref"], "RULESET_FUTURE")
        self.assertTrue(result["projection_policy"]["relation_hierarchy_registry_is_open_ended"])
        self.assertTrue(result["projection_policy"]["view_does_not_select_topology"])

    def test_implementation_import_is_separate_from_canonical_dependency_hierarchy(self):
        model = {
            "kind": "repository_projection_model",
            "source_id": "repo:import-test",
            "nodes": [
                {"projection_id": "p-main", "structural_ref": "FILE::main.py"},
                {"projection_id": "p-core", "structural_ref": "FILE::core.py"},
            ],
            "links": [],
            "hierarchies": [],
            "implementation_dependency_evidence": [
                {
                    "evidence_id": "import-main-core",
                    "source_entity_ref": "FILE::main.py",
                    "target_entity_ref": "FILE::core.py",
                    "resolution_status": "RESOLVED",
                    "canonical_dependency_status": "UNRESOLVED",
                },
            ],
            "projection_policy": {},
            "summary": {},
        }

        result = apply_relation_hierarchy_projection(model)
        hierarchy_by_id = {item["hierarchy_id"]: item for item in result["hierarchies"]}
        self.assertIn("implementation_imports", hierarchy_by_id)
        self.assertNotIn("cw:dependency", hierarchy_by_id)
        imports = hierarchy_by_id["implementation_imports"]
        self.assertEqual(imports["authority"], "implementation_evidence")
        self.assertEqual(imports["relation_type_ref"], "implementation_import")
        self.assertEqual(imports["edges"][0]["canonical_dependency_status"], "UNRESOLVED")


if __name__ == "__main__":
    unittest.main()
