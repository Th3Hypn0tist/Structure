from __future__ import annotations

import json
import unittest

from server.repository_projection_dispatch import build_repository_projection


class AIGMosRepositoryAdapterTests(unittest.TestCase):
    def _map(self) -> dict:
        return {
            "identity": {
                "id": "AIGMos_2.0_Main_Abstraction_Map",
                "name": "AIGMos 2.0 Main Abstraction Map",
                "type": "migration_abstraction_inventory",
                "version": "0.4.0",
            },
            "status": "unlocked",
            "source_role": "reconciliation",
            "ecosystem_projection": {
                "root": "AIGM ecosystem",
                "heads": ["AIGMos", "Home"],
            },
            "AIGMos": {
                "children": ["Core", "Runtime", "Meta", "Expose"],
                "Meta": {
                    "children": [
                        {
                            "id": "Universal MetaModules",
                            "children": {
                                "Business": ["Identity", "Project"],
                                "Platform": ["IAM", "DWH"],
                                "GUI": ["LiveBinding"],
                            },
                        },
                        {"id": "Composition MetaModules"},
                    ]
                },
            },
            "Home": {
                "confirmed_children": ["Hello", "IAM usecase", "FreeMarket"],
            },
            "structure_projection": {
                "default_visible_child_count": 0,
                "default_visible": ["abstraction_head", "projected_io_interface"],
                "tree_projection": {
                    "AIGM ecosystem": ["AIGMos", "Home"],
                    "AIGMos": ["Core", "Runtime", "Meta", "Expose"],
                    "Core": ["System Configuration", "Native IO"],
                    "Native IO": ["#REST", "#OSC"],
                    "Runtime": ["System Lifecycle", "UserModules", "Tool Definition Surfaces"],
                    "System Lifecycle": ["Reload / Import Mapping"],
                    "UserModules": ["command", "input", "output", "adapter", "view"],
                    "Tool Definition Surfaces": ["#T", "#MCP"],
                    "Meta": ["Universal MetaModules", "Composition MetaModules"],
                    "Universal MetaModules": ["Business", "Platform", "GUI"],
                    "Expose": ["nanoCMS", "NetworkService"],
                    "Home": ["Hello", "IAM usecase", "FreeMarket"],
                    "FreeMarket": ["IdentityCore", "ContractCore"],
                },
                "cross_cutting_outside_tree": ["Shared Error / Audit / Log Schema"],
            },
            "cross_boundary_relations": [],
            "gaps": [
                {
                    "id": "GAP_STRUCTURE_NODE_RECOUNT",
                    "status": "open",
                }
            ],
        }

    def test_reconciled_map_drives_semantic_projection_not_json_expansion(self):
        projection = build_repository_projection(
            [
                {
                    "path": "canonical/json/migration/13_Main_Abstraction_Map.json",
                    "content": json.dumps(self._map()),
                },
                {
                    "path": "README.md",
                    "content": "# AIGMos\n",
                },
            ],
            source_id="repo:aigmos",
        )

        self.assertEqual(projection["adapter"], "aigmos-abstraction-coverage-sweep")
        self.assertEqual(projection["projection_policy"]["default_visible_child_count"], 0)
        self.assertEqual(projection["summary"]["declared_abstractions"], 16)
        self.assertEqual(projection["summary"]["abstraction_count_status"], "UNRESOLVED")
        self.assertEqual(projection["summary"]["semantic_node_count"], "UNRESOLVED")
        self.assertLess(projection["summary"]["projected_nodes"], 100)

        labels = {node["label"] for node in projection["nodes"]}
        self.assertIn("AIGM ecosystem", labels)
        self.assertIn("Composition MetaModules", labels)
        self.assertIn("Business", labels)
        self.assertIn("Identity", labels)
        self.assertIn("Shared Error / Audit / Log Schema", labels)

        abstractions = {node["label"] for node in projection["nodes"] if node.get("abstraction_head")}
        self.assertNotIn("AIGM ecosystem", abstractions)
        self.assertIn("Composition MetaModules", abstractions)
        self.assertEqual(len(abstractions), 16)

    def test_dependency_and_event_surfaces_do_not_create_extra_nodes(self):
        main_map = {
            "identity": {"id": "AIGMos_2.0_Main_Abstraction_Map"},
            "ecosystem_projection": {"root": "AIGM ecosystem"},
            "AIGMos": {"Meta": {"children": []}},
            "structure_projection": {
                "default_visible_child_count": 0,
                "default_visible": ["abstraction_head", "projected_io_interface"],
                "tree_projection": {
                    "AIGM ecosystem": ["Core"],
                    "Core": ["System Configuration"],
                },
                "cross_cutting_outside_tree": [],
            },
            "cross_boundary_relations": [],
            "gaps": [{"id": "GAP_STRUCTURE_NODE_RECOUNT", "status": "open"}],
        }
        coverage = {
            "identity": {"id": "AIGMos_2.0_Core_Runtime_Abstraction_Coverage_Audit"},
            "source_role": "coverage_audit",
            "core_nodes": [
                {
                    "entity_id": "CORE_ID",
                    "label": "Core",
                    "coverage": {"dependencies": "PARTIAL", "events": "PARTIAL"},
                    "evidence": {"event_semantics": ["event payload is inert"]},
                },
                {
                    "entity_id": "CONFIG_ID",
                    "label": "System Configuration",
                    "coverage": {"dependencies": "PARTIAL", "events": "UNRESOLVED"},
                },
            ],
        }
        core_definition = {
            "format": {"contract_format": "AIGMOS_CANONICAL_CONTRACT", "format_version": "1.1"},
            "identity": {"id": "CORE_ID", "name": "Core", "type": "contract", "version": 1},
            "source_role": "definition",
            "structure": {
                "dependencies": [
                    {
                        "source_ref": "CORE_ID",
                        "target_ref": "CONFIG_ID",
                        "dependency_type": "uses",
                        "required": True,
                        "scope": "runtime config",
                    }
                ]
            },
            "behavior": {"events": [{"id": "CORE_EVENT"}]},
        }
        config_definition = {
            "format": {"contract_format": "AIGMOS_CANONICAL_CONTRACT", "format_version": "1.1"},
            "identity": {"id": "CONFIG_ID", "name": "System Configuration", "type": "contract", "version": 1},
            "source_role": "definition",
            "structure": {"dependencies": []},
            "behavior": {"events": []},
        }

        files = [
            {"path": "canonical/json/migration/13_Main_Abstraction_Map.json", "content": json.dumps(main_map)},
            {"path": "canonical/json/migration/20_Core_Runtime_Abstraction_Coverage_Audit.json", "content": json.dumps(coverage)},
            {"path": "canonical/json/core/core.json", "content": json.dumps(core_definition)},
            {"path": "canonical/json/runtime/config.json", "content": json.dumps(config_definition)},
        ]
        projection = build_repository_projection(files, source_id="repo:aigmos")

        self.assertEqual(projection["summary"]["projected_nodes"], 3)
        self.assertEqual(projection["summary"]["semantic_node_count"], "UNRESOLVED")
        core_node = next(node for node in projection["nodes"] if node["label"] == "Core")
        config_node = next(node for node in projection["nodes"] if node["label"] == "System Configuration")
        self.assertEqual(core_node["canonical_ref"], "CORE_ID")
        self.assertEqual(config_node["canonical_ref"], "CONFIG_ID")

        self.assertEqual(core_node["event_coverage"], "PARTIAL")
        self.assertEqual(len(core_node["event_surfaces"]), 2)
        self.assertTrue(any(surface["materialized"] for surface in core_node["event_surfaces"]))
        self.assertTrue(any(not surface["materialized"] for surface in core_node["event_surfaces"]))

        dependencies = [link for link in projection["links"] if link["link_kind"] == "dependency"]
        self.assertEqual(len(dependencies), 1)
        dependency = dependencies[0]
        self.assertEqual(dependency["source_projection_id"], core_node["projection_id"])
        self.assertEqual(dependency["target_projection_id"], config_node["projection_id"])
        self.assertEqual(dependency["dependency_type"], "uses")
        self.assertTrue(dependency["required"])
        self.assertEqual(dependency["scope"], "runtime config")
        self.assertEqual(projection["summary"]["projected_dependencies"], 1)
        self.assertEqual(projection["summary"]["event_surfaces"], 2)

    def test_empty_placeholders_do_not_erase_explicit_event_evidence(self):
        main_map = {
            "identity": {"id": "AIGMos_2.0_Main_Abstraction_Map"},
            "ecosystem_projection": {"root": "AIGM ecosystem"},
            "AIGMos": {"Meta": {"children": []}},
            "structure_projection": {
                "default_visible_child_count": 0,
                "default_visible": ["abstraction_head", "projected_io_interface"],
                "tree_projection": {"AIGM ecosystem": ["Core"]},
                "cross_cutting_outside_tree": [],
            },
        }
        coverage = {
            "source_role": "coverage_audit",
            "nodes": [
                {
                    "entity_id": "CORE_ID",
                    "label": "Core",
                    "coverage": {"events": "PARTIAL", "dependencies": "UNRESOLVED"},
                    "evidence": {"event_semantics": ["event emission is core-owned"]},
                }
            ],
        }
        definition = {
            "format": {"contract_format": "AIGMOS_CANONICAL_CONTRACT", "format_version": "1.1"},
            "identity": {"id": "CORE_ID", "name": "Core", "type": "contract", "version": 1},
            "source_role": "definition",
            "structure": {"dependencies": []},
            "behavior": {"events": []},
        }
        projection = build_repository_projection(
            [
                {"path": "13_Main_Abstraction_Map.json", "content": json.dumps(main_map)},
                {"path": "20_Coverage.json", "content": json.dumps(coverage)},
                {"path": "core.json", "content": json.dumps(definition)},
            ],
            source_id="repo:aigmos",
        )
        core = next(node for node in projection["nodes"] if node["label"] == "Core")
        self.assertEqual(core["event_coverage"], "PARTIAL")
        self.assertEqual(len(core["event_surfaces"]), 1)
        self.assertEqual(core["event_surfaces"][0]["label"], "event emission is core-owned")
        self.assertFalse(core["event_surfaces"][0]["materialized"])

    def test_without_reconciled_map_aigmos_contract_stays_generic_unresolved(self):
        contract = {
            "format": {
                "contract_format": "AIGMOS_CANONICAL_CONTRACT",
                "format_version": "1.2",
            },
            "identity": {
                "id": "EXAMPLE",
                "name": "Example",
                "type": "canonical_contract",
                "version": "1.0.0",
            },
            "status": "locked",
            "source_role": "definition",
            "semantics": {},
        }
        projection = build_repository_projection(
            [{"path": "canonical/example.json", "content": json.dumps(contract)}],
            source_id="repo:aigmos",
        )
        self.assertNotEqual(projection.get("adapter"), "aigmos-abstraction-coverage-sweep")
        self.assertGreater(projection["summary"]["projected_nodes"], 1)
        self.assertEqual(projection["summary"]["declared_abstractions"], 0)


if __name__ == "__main__":
    unittest.main()
