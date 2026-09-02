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

        self.assertEqual(projection["adapter"], "aigmos-main-abstraction-map")
        self.assertEqual(projection["projection_policy"]["default_visible_child_count"], 0)
        self.assertEqual(projection["summary"]["declared_abstractions"], 16)
        self.assertEqual(projection["summary"]["abstractions_including_ecosystem_root"], 17)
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
        self.assertNotEqual(projection.get("adapter"), "aigmos-main-abstraction-map")
        self.assertGreater(projection["summary"]["projected_nodes"], 1)
        self.assertEqual(projection["summary"]["declared_abstractions"], 0)


if __name__ == "__main__":
    unittest.main()
