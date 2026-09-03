from __future__ import annotations

import json
import unittest

from server.repo_structure_tree import build_repo_structure_tree


class SemanticStructureTreeMappingTests(unittest.TestCase):
    def test_spec_projection_exposes_explicit_structuretree_member_mapping(self):
        main_map = {
            "identity": {"id": "AIGMos_2.0_Main_Abstraction_Map", "type": "migration_abstraction_inventory"},
            "source_role": "reconciliation",
            "ecosystem_projection": {"root": "AIGM ecosystem"},
            "AIGMos": {"Meta": {"children": []}},
            "structure_projection": {
                "default_visible_child_count": 0,
                "default_visible": ["abstraction_head"],
                "tree_projection": {"AIGM ecosystem": ["Core"]},
                "cross_cutting_outside_tree": [],
            },
            "cross_boundary_relations": [],
        }
        coverage = {
            "identity": {"id": "COVERAGE", "type": "coverage_audit"},
            "source_role": "coverage_audit",
            "nodes": [{
                "entity_id": "CORE_ID",
                "label": "Core",
                "coverage": {"events": "PARTIAL", "dependencies": "UNRESOLVED"},
                "evidence": {"event_semantics": ["core emits changed"]},
            }],
        }
        definition = {
            "format": {"contract_format": "AIGMOS_CANONICAL_CONTRACT", "format_version": "1.1"},
            "identity": {"id": "CORE_ID", "name": "Core", "type": "contract", "version": 1},
            "source_role": "definition",
            "structure": {"dependencies": []},
            "behavior": {"events": [{"id": "CORE_CHANGED"}]},
        }
        model = build_repo_structure_tree(
            [
                {"path": "spec/main.json", "content": json.dumps(main_map)},
                {"path": "spec/coverage.json", "content": json.dumps(coverage)},
                {"path": "spec/core.json", "content": json.dumps(definition)},
            ],
            source_id="repo:mapping",
        )

        wrapper = model["semantic_projections"][0]
        self.assertEqual(
            wrapper["structure_tree_member_refs"],
            ["FILE::spec/core.json", "FILE::spec/coverage.json", "FILE::spec/main.json"],
        )
        self.assertEqual(
            wrapper["source_members"],
            [
                {"source_path": "spec/core.json", "structure_tree_member_ref": "FILE::spec/core.json"},
                {"source_path": "spec/coverage.json", "structure_tree_member_ref": "FILE::spec/coverage.json"},
                {"source_path": "spec/main.json", "structure_tree_member_ref": "FILE::spec/main.json"},
            ],
        )

        semantic = wrapper["model"]
        core = next(node for node in semantic["nodes"] if node.get("canonical_ref") == "CORE_ID")
        self.assertEqual(core["structure_tree_mapping_state"], "MAPPED")
        self.assertEqual(
            set(core["structure_tree_member_refs"]),
            {"FILE::spec/core.json", "FILE::spec/coverage.json", "FILE::spec/main.json"},
        )
        self.assertTrue(model["projection_policy"]["semantic_projection_mapping_requires_explicit_file_evidence"])

    def test_unresolved_semantic_node_mapping_is_not_inferred_from_label(self):
        contract = {
            "format": {"contract_format": "AIGMOS_CANONICAL_CONTRACT", "format_version": "1.1"},
            "identity": {"id": "KNOWN_ID", "name": "Known", "type": "contract", "version": 1},
            "source_role": "definition",
        }
        model = build_repo_structure_tree(
            [{"path": "spec/known.json", "content": json.dumps(contract)}],
            source_id="repo:generic-mapping",
        )
        wrapper = model["semantic_projections"][0]
        for node in wrapper["model"].get("nodes", []):
            refs = node.get("structure_tree_member_refs", [])
            self.assertTrue(all(ref == "FILE::spec/known.json" for ref in refs))
            if not refs:
                self.assertEqual(node["structure_tree_mapping_state"], "UNRESOLVED")


if __name__ == "__main__":
    unittest.main()
