from __future__ import annotations

import unittest
from pathlib import Path

from server.cw_authoring_catalog import build_authoring_catalog
from server.cw_package_reader import read_cw_package_files
from server.cw_projection import build_cw_projection
from server.cw_surface_projection import apply_canonical_property_surfaces
from test_cw_package_reader import package_upload

ROOT = Path(__file__).resolve().parents[2]


class CWAuthoringCatalogTests(unittest.TestCase):
    def test_catalog_is_derived_from_mounted_package_format_and_model(self):
        files = package_upload()
        package = read_cw_package_files(files)
        catalog = build_authoring_catalog(files)

        self.assertEqual(catalog["node_types"], sorted(package["nodetypes"], key=str.lower))
        self.assertEqual(
            {item["id"] for item in catalog["property_rulesets"]},
            {item["id"] for item in package["dr"]["property_rulesets"]},
        )
        self.assertEqual(
            {item["id"] for item in catalog["link_rulesets"]},
            {item["id"] for item in package["dr"]["link_rulesets"]},
        )
        self.assertEqual(catalog["link_types"], sorted(package["dr"]["link_types"], key=str.lower))
        self.assertEqual({item["ref"] for item in catalog["entities"]}, set(package["entity_index"]))

        expected_properties = {
            (owner_ref, property_id)
            for owner_ref, local in package["properties_by_entity"].items()
            for property_id in local
        }
        self.assertEqual(
            {(item["owner_entity_ref"], item["property_id"]) for item in catalog["properties"]},
            expected_properties,
        )

    def test_link_ruleset_authoring_metadata_comes_from_package_dr(self):
        files = package_upload()
        package = read_cw_package_files(files)
        catalog = build_authoring_catalog(files)
        expected = {item["id"]: item for item in package["dr"]["link_rulesets"]}
        actual = {item["id"]: item for item in catalog["link_rulesets"]}

        for rule_id, source_rule in expected.items():
            self.assertEqual(actual[rule_id]["link_type_ref"], source_rule.get("link_type_ref"))
            self.assertEqual(actual[rule_id]["parent_role"], source_rule.get("parent_role"))
            self.assertEqual(actual[rule_id]["child_role"], source_rule.get("child_role"))
            self.assertEqual(actual[rule_id]["direction"], source_rule.get("direction"))

    def test_event_condition_authoring_modes_are_copied_from_mounted_package(self):
        files = package_upload()
        package = read_cw_package_files(files)
        catalog = build_authoring_catalog(files)
        source = next(
            r for r in package["dr"]["link_rulesets"]
            if r.get("link_type_ref") == "event_condition"
        )
        projected = next(
            r for r in catalog["link_rulesets"]
            if r.get("link_type_ref") == "event_condition"
        )
        self.assertEqual(
            projected["supported_condition_modes"],
            source["supported_condition_modes"],
        )
        self.assertEqual(projected["mode_fields"], source["mode_fields"])
        self.assertEqual(
            projected["expected_value_types"],
            source["expected_value_types"],
        )
        self.assertIn("value_equals", projected["supported_condition_modes"])
        self.assertIn("expected_value", projected["mode_fields"]["value_equals"]["required"])

    def test_projection_carries_catalog_from_same_package_version(self):
        files = package_upload()
        model = apply_canonical_property_surfaces(build_cw_projection(files, source_id="catalog"), files)
        catalog = model["authoring_catalog"]
        self.assertEqual(catalog["format"]["cw_package_version"], model["format_context"]["cw_package_version"])
        self.assertEqual(catalog["format"]["ccf_version"], model["format_context"]["ccf_version"])
        self.assertEqual(catalog["format"]["dr_version"], model["format_context"]["dr_version"])
        self.assertTrue(model["projection_policy"]["authoring_catalog_is_package_derived"])

    def test_browser_authoring_contains_no_ruleset_name_registry(self):
        source = (ROOT / "static" / "cw_authoring.js").read_text(encoding="utf-8")
        self.assertNotIn("RULESET_", source)
        self.assertIn("authoring_catalog", source)
        self.assertIn("+ Event", source)
        self.assertIn("+ Link", source)
        self.assertIn("catalog.link_rulesets", source)
        self.assertIn("catalog.property_rulesets", source)


if __name__ == "__main__":
    unittest.main()
