from __future__ import annotations

import unittest

from server.cw_package_reader import CWPackageError
from server.cw_projection import build_cw_projection
from cw_test_fixture import sharded_cw_upload
from test_cw_package_reader import package_upload


class StructureCWPackageOnlyProjectionTests(unittest.TestCase):
    def test_non_package_cw_is_rejected(self):
        with self.assertRaisesRegex(CWPackageError, "self-contained CW package"):
            build_cw_projection(sharded_cw_upload(), source_id="rejected")

    def test_projection_uses_package_identity_and_dynamic_families(self):
        model = build_cw_projection(package_upload(), source_id="dogfood")
        node = next(node for node in model["nodes"] if node.get("canonical_ref") == "#FILE:service")

        self.assertEqual(model["adapter"], "cw-package")
        self.assertEqual(node["identity_ref"], "#FILE:service")
        self.assertEqual(node["canonical_ref"], "#FILE:service")
        self.assertEqual(set(model["structure_tree"]["identity_family_roots"]), {"#FILE", "#EVID"})
        self.assertEqual({item["hierarchy_id"] for item in model["hierarchies"]}, {"structure_tree"})

    def test_projection_contains_no_implementation_evidence_compatibility_fields(self):
        model = build_cw_projection(package_upload(), source_id="dogfood")

        self.assertNotIn("implementation_dependency_evidence", model)
        self.assertNotIn("implementation_function_call_evidence", model)
        self.assertNotIn("cw-only", model.values())
        self.assertTrue(model["projection_policy"]["nodetype_reads_are_projection_not_property_whitelist"])


if __name__ == "__main__":
    unittest.main()
