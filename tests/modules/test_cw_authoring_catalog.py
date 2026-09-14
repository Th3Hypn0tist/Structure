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
        self.assertEqual({item["ref"] for item in catalog["properties"]}, set(package["property_index"]))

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
