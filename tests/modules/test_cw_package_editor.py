from __future__ import annotations

import unittest

from CIC.cw_version import verify_entity_version
from server.cw_editor import CWEditorStore
from test_cw_package_reader import package_upload


class StructureCWPackageEditorTests(unittest.TestCase):
    def test_package_entity_read_uses_package_reader(self):
        store = CWEditorStore()
        projection = store.project(package_upload(), source_id="package-dogfood")

        entity = store.entity(source_id="package-dogfood", entity_ref="#FILE:service")

        self.assertEqual(entity["id"], "#FILE:service")
        self.assertEqual(entity["entity_type_ref"], "FILE")
        self.assertEqual(projection["adapter"], "cw-package")

    def test_package_entity_name_edit_updates_declared_model_shard(self):
        store = CWEditorStore()
        store.project(package_upload(), source_id="package-dogfood")

        result = store.rename_entity(
            source_id="package-dogfood",
            entity_ref="#FILE:service",
            name="Service Core",
        )
        entity = store.entity(source_id="package-dogfood", entity_ref="#FILE:service")

        self.assertEqual(entity["name"], "Service Core")
        verify_entity_version(entity)
        self.assertEqual(result["projection"]["adapter"], "cw-package")

    def test_package_property_mutation_resolves_package_global_owner(self):
        store = CWEditorStore()
        store.project(package_upload(), source_id="package-dogfood")

        store.mutate(
            source_id="package-dogfood",
            mutations=[{
                "target_ref": "DATA_FILE",
                "op": "set",
                "path": ["value", "properties", "edited"],
                "value": True,
            }],
        )
        entity = store.entity(source_id="package-dogfood", entity_ref="#FILE:service")
        prop = next(item for item in entity["properties"] if item.get("id") == "DATA_FILE")

        self.assertTrue(prop["value"]["properties"]["edited"])
        verify_entity_version(entity)


if __name__ == "__main__":
    unittest.main()
