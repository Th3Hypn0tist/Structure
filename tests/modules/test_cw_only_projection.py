from __future__ import annotations

import unittest

from cw_test_fixture import sharded_cw_upload
from server.cw_projection import build_cw_projection


class StructureCWOnlyProjectionTests(unittest.TestCase):
    def _upload(self):
        return sharded_cw_upload()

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
        self.assertTrue(
            semantic_nodes[0]["function_surfaces"][0]["function_property_ref"].startswith(
                "FUNCTION::#FILE:pkg:service::"
            )
        )

    def test_STRUCTURE_CW_ONLY_003_structuretree_is_thin_cw_projection(self):
        model = build_cw_projection(self._upload(), source_id="dogfood")
        self.assertEqual(model["adapter"], "cw-only")
        self.assertEqual(model["structure_tree"]["file_refs"], ["#FILE:pkg:service"])
        self.assertTrue(model["projection_policy"]["structure_reads_only_cw"])
        self.assertTrue(model["projection_policy"]["structure_tree_is_only_projection"])
        self.assertTrue(model["projection_policy"]["canonical_links_are_not_hierarchies"])
        self.assertFalse(model["projection_policy"]["source_code_ingress"])
        self.assertEqual(model["implementation_dependency_evidence"], [])
        self.assertEqual(model["implementation_function_call_evidence"], [])

    def test_STRUCTURE_CW_ONLY_004_single_structuretree_contains_root_family_directory_and_node(self):
        model = build_cw_projection(self._upload(), source_id="dogfood")
        self.assertEqual(model["active_hierarchy_id"], "structure_tree")
        self.assertEqual(len(model["hierarchies"]), 1)
        hierarchy = model["hierarchies"][0]
        self.assertEqual(hierarchy["hierarchy_id"], "structure_tree")

        refs = {item["member_ref"] for item in hierarchy["memberships"]}
        self.assertIn(model["structure_tree"]["root_ref"], refs)
        self.assertIn("ST_FAMILY::#FILE", refs)
        self.assertIn("ST_DIR::#FILE::pkg", refs)
        self.assertIn("#FILE:pkg:service", refs)
        self.assertFalse(any(".py" in ref for ref in refs))

        structure_links = [link for link in model["links"] if link.get("link_kind") == "structure_tree"]
        self.assertTrue(structure_links)
        self.assertTrue(all(link.get("semantic_status") == "structural" for link in structure_links))

    def test_STRUCTURE_CW_ONLY_005_identity_families_are_branches_not_alternate_hierarchies(self):
        model = build_cw_projection(self._upload(), source_id="dogfood")
        roots = model["structure_tree"]["identity_family_roots"]
        self.assertEqual(set(roots), {"#FILE", "#ABS", "#DOC", "#CTRCT"})
        self.assertEqual({item["hierarchy_id"] for item in model["hierarchies"]}, {"structure_tree"})


if __name__ == "__main__":
    unittest.main()
