from __future__ import annotations

import json
import unittest

from server.cic_repository_projection_dispatch import build_cic_repository_projection


def implementation_ref(prop_id: str, file_ref: str) -> dict:
    return {
        "id": prop_id,
        "property_type_ref": "data",
        "ruleset_ref": "RULESET_DATA",
        "status": "unlocked",
        "value": {"data_type_ref": "implementation_ref", "value": file_ref, "properties": {}},
    }


class CICRepositoryProjectionDispatchTests(unittest.TestCase):
    def test_external_cw_binds_semantics_onto_existing_file_node(self):
        cw = {
            "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
            "identity": {"id": "MODEL", "version": "1.0.0"},
            "entities": [
                {
                    "id": "SERVICE_A",
                    "name": "Service A",
                    "entity_type_ref": "generic",
                    "status": "unlocked",
                    "properties": [implementation_ref("A_IMPL", "FILE::src/a.py")],
                }
            ],
        }
        projection = build_cic_repository_projection([
            {"path": "src/a.py", "content": "def run():\n    return 1\n"},
            {"path": "model.json", "content": json.dumps(cw)},
        ], source_id="repo:binding")

        file_nodes = [node for node in projection["nodes"] if node.get("identity_ref") == "FILE::src/a.py"]
        self.assertEqual(len(file_nodes), 1)
        node = file_nodes[0]
        self.assertEqual(node["canonical_binding_ref"], "SERVICE_A")
        self.assertEqual(node["canonical_binding_state"], "RESOLVED")
        self.assertIn("FILE::src/a.py", node["identity_aliases"])
        self.assertIn("SERVICE_A", node["identity_aliases"])
        self.assertEqual(projection["summary"]["canonical_file_bindings_materialized"], 1)

    def test_canonical_link_creates_topology_without_duplicate_file_nodes(self):
        cw = {
            "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
            "identity": {"id": "MODEL", "version": "1.0.0"},
            "entities": [
                {
                    "id": "SERVICE_A",
                    "name": "Service A",
                    "entity_type_ref": "generic",
                    "status": "unlocked",
                    "properties": [
                        implementation_ref("A_IMPL", "FILE::src/a.py"),
                        {
                            "id": "A_TO_B",
                            "property_type_ref": "link",
                            "ruleset_ref": "RULESET_LINK",
                            "status": "unlocked",
                            "value": {
                                "link_type_ref": "dependency",
                                "parent_ref": "SERVICE_A",
                                "child_ref": "SERVICE_B",
                                "properties": {},
                            },
                        },
                    ],
                },
                {
                    "id": "SERVICE_B",
                    "name": "Service B",
                    "entity_type_ref": "generic",
                    "status": "unlocked",
                    "properties": [implementation_ref("B_IMPL", "FILE::src/b.py")],
                },
            ],
        }
        projection = build_cic_repository_projection([
            {"path": "src/a.py", "content": "def a():\n    return 1\n"},
            {"path": "src/b.py", "content": "def b():\n    return 2\n"},
            {"path": "model.json", "content": json.dumps(cw)},
        ], source_id="repo:topology")

        file_nodes = [
            node for node in projection["nodes"]
            if isinstance(node.get("identity_ref"), str) and node["identity_ref"].startswith("FILE::")
        ]
        self.assertEqual(len(file_nodes), 3)
        self.assertEqual(len([node for node in file_nodes if node["identity_ref"] == "FILE::src/a.py"]), 1)
        self.assertEqual(len([node for node in file_nodes if node["identity_ref"] == "FILE::src/b.py"]), 1)

        hierarchy = next(item for item in projection["hierarchies"] if item.get("hierarchy_id") == "cw:dependency")
        self.assertEqual(len(hierarchy["edges"]), 1)
        edge = hierarchy["edges"][0]
        self.assertEqual(edge["edge_id"], "A_TO_B")
        self.assertEqual(edge["parent_ref"], "SERVICE_A")
        self.assertEqual(edge["child_ref"], "SERVICE_B")
        self.assertEqual(edge["authority"], "canonical")


if __name__ == "__main__":
    unittest.main()
