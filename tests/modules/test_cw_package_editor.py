from __future__ import annotations

import unittest

from CIC.cw_version import verify_entity_version
from server.cw_editor import CWEditorStore
from test_cw_package_reader import editable_entity_and_property, package_upload


class StructureCWPackageEditorTests(unittest.TestCase):
    def _target(self):
        package, entity, prop = editable_entity_and_property(package_upload())
        return package, entity["id"], entity["entity_type_ref"], prop["id"]

    def test_package_entity_read_uses_package_reader(self):
        package, entity_ref, entity_type_ref, _ = self._target()
        store = CWEditorStore()
        projection = store.project(package_upload(), source_id="package-dogfood")

        entity = store.entity(source_id="package-dogfood", entity_ref=entity_ref)

        self.assertEqual(entity["id"], entity_ref)
        self.assertEqual(entity["entity_type_ref"], entity_type_ref)
        self.assertIn(entity_ref, package["entity_index"])
        self.assertEqual(projection["adapter"], "cw-package")

    def test_package_entity_name_edit_updates_declared_model_shard(self):
        _, entity_ref, _, _ = self._target()
        store = CWEditorStore()
        store.project(package_upload(), source_id="package-dogfood")

        result = store.rename_entity(
            source_id="package-dogfood",
            entity_ref=entity_ref,
            name="Golden Edited Entity",
        )
        entity = store.entity(source_id="package-dogfood", entity_ref=entity_ref)

        self.assertEqual(entity["name"], "Golden Edited Entity")
        verify_entity_version(entity)
        self.assertEqual(result["projection"]["adapter"], "cw-package")

    def test_package_property_mutation_resolves_package_global_owner(self):
        _, entity_ref, _, property_ref = self._target()
        store = CWEditorStore()
        store.project(package_upload(), source_id="package-dogfood")

        store.mutate(
            source_id="package-dogfood",
            mutations=[{
                "target_ref": property_ref,
                "op": "set",
                "path": ["value", "properties", "structure_test_marker"],
                "value": True,
            }],
        )
        entity = store.entity(source_id="package-dogfood", entity_ref=entity_ref)
        prop = next(item for item in entity["properties"] if item.get("id") == property_ref)

        self.assertTrue(prop["value"]["properties"]["structure_test_marker"])
        verify_entity_version(entity)


if __name__ == "__main__":
    unittest.main()
