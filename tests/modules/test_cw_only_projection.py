from __future__ import annotations

import json
import unittest

from CIC import import_files
from CIC.api import _manifest_document, _shard_document
from server.cw_projection import build_cw_projection


class StructureCWOnlyProjectionTests(unittest.TestCase):
    def _upload(self):
        bundle = import_files([
            {"path": "pkg/service.py", "content": "def handle(value):\n    return value\n"},
        ])
        item = bundle.ir["files"][0]
        entity = bundle.cw["entities"][0]
        return [
            {"path": "cw/model.cw", "content": json.dumps(_manifest_document(bundle.cw, [item]))},
            {"path": f"cw/{item['cw_shard_path']}", "content": json.dumps(_shard_document(bundle.cw, entity))},
        ]

    def test_STRUCTURE_CW_ONLY_001_projection_identity_is_canonical_file(self):
        model = build_cw_projection(self._upload(), source_id="dogfood")
        node = next(node for node in model["nodes"] if node.get("semantic_node"))
        self.assertEqual(node["identity_ref"], "#FILE:pkg:service")
        self.assertEqual(node["canonical_ref"], "#FILE:pkg:service")
        self.assertNotIn("observed_entity_ref", node)
        self.assertNotIn("target_lang", node)

    def test_STRUCTURE_CW_ONLY_002_function_remains_property_surface(self):
        model = build_cw_projection(self._upload(), source_id="dogfood")
        semantic_nodes = [node for node in model["nodes"] if node.get("semantic_node")]
        self.assertEqual(len(semantic_nodes), 1)
        self.assertEqual(len(semantic_nodes[0]["function_surfaces"]), 1)
        self.assertTrue(semantic_nodes[0]["function_surfaces"][0]["function_property_ref"].startswith("FUNCTION::#FILE:pkg:service::"))

    def test_STRUCTURE_CW_ONLY_003_structuretree_is_thin_cw_projection(self):
        model = build_cw_projection(self._upload(), source_id="dogfood")
        self.assertEqual(model["adapter"], "cw-only")
        self.assertEqual(model["structure_tree"]["file_refs"], ["#FILE:pkg:service"])
        self.assertTrue(model["projection_policy"]["structure_reads_only_cw"])
        self.assertFalse(model["projection_policy"]["source_code_ingress"])
        self.assertEqual(model["implementation_dependency_evidence"], [])
        self.assertEqual(model["implementation_function_call_evidence"], [])

    def test_STRUCTURE_CW_ONLY_004_directory_topology_comes_from_canonical_file_path(self):
        model = build_cw_projection(self._upload(), source_id="dogfood")
        hierarchy = next(item for item in model["hierarchies"] if item["hierarchy_id"] == "cw_structure")
        refs = {item["member_ref"] for item in hierarchy["memberships"]}
        self.assertIn("DIR::pkg", refs)
        self.assertIn("#FILE:pkg:service", refs)
        self.assertFalse(any(".py" in ref for ref in refs))


if __name__ == "__main__":
    unittest.main()
