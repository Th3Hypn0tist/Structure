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

    def test_resolved_cw_records_expose_dependency_and_ownership_without_cloning_nodes(self):
        model = {
            "kind": "repository_projection_model",
            "source_id": "repo:cw-relations",
            "nodes": [
                {
                    "projection_id": "p-a",
                    "structural_ref": "FILE::a.py",
                    "canonical_binding_ref": "ENTITY_A",
                    "identity_aliases": ["FILE::a.py", "ENTITY_A"],
                },
                {
                    "projection_id": "p-b",
                    "structural_ref": "FILE::b.py",
                    "canonical_binding_ref": "ENTITY_B",
                    "identity_aliases": ["FILE::b.py", "ENTITY_B"],
                },
            ],
            "links": [],
            "hierarchies": [
                {
                    "hierarchy_id": "repository_structure",
                    "label": "StructureTree",
                    "kind": "directory",
                    "default": True,
                    "memberships": [],
                },
                {
                    "hierarchy_id": "implementation_function_calls",
                    "label": "Implementation Function Calls",
                    "kind": "relation_graph",
                    "edges": [],
                },
            ],
            "canonical_relation_records": [
                {
                    "property_id": "DEP_B_ON_A",
                    "ruleset_ref": "RULESET_LINK_DEPENDENCY",
                    "link_type_ref": "dependency",
                    "parent_ref": "ENTITY_A",
                    "child_ref": "ENTITY_B",
                    "property_owner_entity_ref": "ENTITY_B",
                    "properties": {"reason": "explicit"},
                    "value": {
                        "link_type_ref": "dependency",
                        "parent_ref": "ENTITY_A",
                        "child_ref": "ENTITY_B",
                        "properties": {"reason": "explicit"},
                    },
                    "endpoint_resolution_state": "RESOLVED",
                },
                {
                    "property_id": "OWNER_A_B",
                    "ruleset_ref": "RULESET_LINK_OWNERSHIP",
                    "link_type_ref": "ownership",
                    "parent_ref": "ENTITY_A",
                    "child_ref": "ENTITY_B",
                    "property_owner_entity_ref": "ENTITY_B",
                    "properties": {},
                    "value": {
                        "link_type_ref": "ownership",
                        "parent_ref": "ENTITY_A",
                        "child_ref": "ENTITY_B",
                        "properties": {},
                    },
                    "endpoint_resolution_state": "RESOLVED",
                },
            ],
            "implementation_dependency_evidence": [],
            "projection_policy": {},
            "summary": {},
        }

        result = apply_relation_hierarchy_projection(model)
        hierarchy_by_id = {item["hierarchy_id"]: item for item in result["hierarchies"]}
        self.assertEqual(len(result["nodes"]), 2)
        self.assertIn("repository_structure", hierarchy_by_id)
        self.assertIn("implementation_function_calls", hierarchy_by_id)
        self.assertIn("cw:dependency", hierarchy_by_id)
        self.assertIn("cw:ownership", hierarchy_by_id)

        dependency = hierarchy_by_id["cw:dependency"]["edges"][0]
        self.assertEqual(dependency["edge_id"], "DEP_B_ON_A")
        self.assertEqual(dependency["source_ref"], "ENTITY_A")
        self.assertEqual(dependency["target_ref"], "ENTITY_B")
        self.assertEqual(dependency["parent_ref"], "ENTITY_A")
        self.assertEqual(dependency["child_ref"], "ENTITY_B")
        self.assertEqual(dependency["ruleset_ref"], "RULESET_LINK_DEPENDENCY")
        self.assertEqual(dependency["properties"], {"reason": "explicit"})

        ownership = hierarchy_by_id["cw:ownership"]["edges"][0]
        self.assertEqual(ownership["edge_id"], "OWNER_A_B")
        self.assertEqual(ownership["source_ref"], "ENTITY_A")
        self.assertEqual(ownership["target_ref"], "ENTITY_B")
        self.assertEqual(result["summary"]["canonical_relation_hierarchies"], 2)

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
