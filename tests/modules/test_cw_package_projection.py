from __future__ import annotations

import unittest

from server.cw_package_reader import CWPackageError, read_cw_package_files
from server.cw_projection import build_cw_projection
from server.cw_surface_projection import apply_canonical_property_surfaces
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

    def test_agreed_members_property_creates_selectable_flat_hierarchy_without_copying_entities(self):
        files = package_upload()
        package = read_cw_package_files(files)
        model = build_cw_projection(files, source_id="dogfood")
        expected = {}
        for entity in package["entity_index"].values():
            members = [
                prop for prop in entity.get("properties", [])
                if prop.get("id") == "MEMBERS" and prop.get("property_type_ref") == "members"
            ]
            for prop in members:
                expected[entity["id"]] = (entity, prop)

        hierarchies = {item["hierarchy_id"]: item for item in model["hierarchies"]}
        self.assertTrue(expected)
        self.assertEqual(set(hierarchies), {"structure_tree", *expected})
        self.assertEqual(model["summary"]["members_hierarchies"], len(expected))
        self.assertTrue(model["projection_policy"]["agreed_members_property_id_defines_selectable_hierarchies"])

        canonical_nodes = [node for node in model["nodes"] if node.get("canonical_ref")]
        self.assertEqual(len(canonical_nodes), len(package["entity_index"]))
        self.assertEqual(len({node["canonical_ref"] for node in canonical_nodes}), len(canonical_nodes))

        for hierarchy_id, (owner, prop) in expected.items():
            hierarchy = hierarchies[hierarchy_id]
            self.assertEqual(hierarchy["kind"], "members")
            self.assertEqual(hierarchy["owner_entity_ref"], owner["id"])
            self.assertEqual(hierarchy["members_property_id"], "MEMBERS")
            memberships = hierarchy["memberships"]
            self.assertEqual(memberships[0]["member_ref"], owner["id"])
            self.assertIsNone(memberships[0]["parent_ref"])
            self.assertEqual(
                [item["member_ref"] for item in memberships[1:]],
                prop["value"]["member_refs"],
            )
            self.assertTrue(all(item["parent_ref"] == owner["id"] for item in memberships[1:]))

    def test_owner_local_bare_link_endpoint_is_projected_as_property_endpoint(self):
        files = package_upload()
        model = apply_canonical_property_surfaces(build_cw_projection(files, source_id="dogfood"), files)
        record = next(
            item for item in model["canonical_relation_records"]
            if item["property_owner_entity_ref"] == "#FILE:index"
            and item["property_id"] == "LINK_PAGE_REQUEST_HANDLER"
        )
        self.assertEqual(record["parent_endpoint"], {
            "kind": "property", "entity_ref": "#FILE:index", "property_id": "EVENT_OPEN_PAGE",
        })
        self.assertEqual(record["child_endpoint"], {
            "kind": "property", "entity_ref": "#FILE:index", "property_id": "FUNCTION_OPEN_PAGE",
        })

    def test_cross_entity_property_endpoint_keeps_explicit_owner(self):
        files = package_upload()
        model = apply_canonical_property_surfaces(build_cw_projection(files, source_id="dogfood"), files)
        record = next(
            item for item in model["canonical_relation_records"]
            if item["property_owner_entity_ref"] == "#FILE:index"
            and item["property_id"] == "LINK_OPEN_PAGE_CAUSES_RENDER_PAGE"
        )
        self.assertEqual(record["parent_endpoint"], {
            "kind": "property", "entity_ref": "#FILE:index", "property_id": "FUNCTION_OPEN_PAGE",
        })
        self.assertEqual(record["child_endpoint"], {
            "kind": "property", "entity_ref": "#FILE:renderer", "property_id": "EVENT_RENDER_PAGE",
        })

    def test_projection_contains_no_implementation_evidence_compatibility_fields(self):
        model = build_cw_projection(package_upload(), source_id="dogfood")
        self.assertNotIn("implementation_dependency_evidence", model)
        self.assertNotIn("implementation_function_call_evidence", model)
        self.assertNotIn("cw-only", model.values())
        self.assertTrue(model["projection_policy"]["nodetype_reads_are_projection_not_property_whitelist"])


if __name__ == "__main__":
    unittest.main()
