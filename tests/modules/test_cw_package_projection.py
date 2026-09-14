from __future__ import annotations

import unittest

from server.cw_package_reader import CWPackageError, read_cw_package_files
from server.cw_projection import build_cw_projection
from cw_test_fixture import non_package_cw_upload
from test_cw_package_reader import package_upload


class StructureCWPackageProjectionTests(unittest.TestCase):
    def test_non_package_cw_is_rejected(self):
        with self.assertRaisesRegex(CWPackageError, "self-contained CW package"):
            build_cw_projection(non_package_cw_upload(), source_id="rejected")

    def test_projection_uses_package_identity_and_dynamic_families(self):
        files = package_upload()
        package = read_cw_package_files(files)
        model = build_cw_projection(files, source_id="dogfood")
        entity_ref = next(iter(package["entity_index"]))
        node = next(node for node in model["nodes"] if node.get("canonical_ref") == entity_ref)

        self.assertEqual(model["adapter"], "cw-package")
        self.assertEqual(node["identity_ref"], entity_ref)
        self.assertEqual(node["canonical_ref"], entity_ref)
        projected_families = set(model["structure_tree"]["identity_family_roots"])
        declared_families = {item["family_ref"] for item in package["families"]}
        self.assertTrue(projected_families.issubset(declared_families))
        self.assertIn(package["primary_family_ref"], projected_families)
        self.assertIn("structure_tree", {item["hierarchy_id"] for item in model["hierarchies"]})

    def test_projection_contains_no_implementation_evidence_compatibility_fields(self):
        model = build_cw_projection(package_upload(), source_id="dogfood")
        self.assertNotIn("implementation_dependency_evidence", model)
        self.assertNotIn("implementation_function_call_evidence", model)
        self.assertNotIn("cw-only", model.values())
        self.assertTrue(model["projection_policy"]["nodetype_reads_are_projection_not_property_whitelist"])


if __name__ == "__main__":
    unittest.main()
