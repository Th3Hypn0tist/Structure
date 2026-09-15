from __future__ import annotations

import unittest

from CIC.cw_version import verify_entity_version
from server.cw_editor import CWEditorError, CWEditorStore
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

    def test_package_property_mutation_requires_owner_plus_local_property_id(self):
        _, entity_ref, _, property_id = self._target()
        store = CWEditorStore()
        store.project(package_upload(), source_id="package-dogfood")

        store.mutate(
            source_id="package-dogfood",
            mutations=[{
                "entity_ref": entity_ref,
                "property_id": property_id,
                "op": "set",
                "path": ["value", "properties", "structure_test_marker"],
                "value": True,
            }],
        )
        entity = store.entity(source_id="package-dogfood", entity_ref=entity_ref)
        prop = next(item for item in entity["properties"] if item.get("id") == property_id)

        self.assertTrue(prop["value"]["properties"]["structure_test_marker"])
        verify_entity_version(entity)

    def test_property_mutation_without_owner_is_rejected(self):
        _, _, _, property_id = self._target()
        store = CWEditorStore()
        store.project(package_upload(), source_id="package-dogfood")
        with self.assertRaisesRegex(CWEditorError, "entity_ref is required"):
            store.mutate(
                source_id="package-dogfood",
                mutations=[{
                    "property_id": property_id,
                    "op": "set",
                    "path": ["value", "properties", "illegal_global_lookup"],
                    "value": True,
                }],
            )

    def test_entity_create_and_delete_mutate_package_closure_transactionally(self):
        store = CWEditorStore()
        store.project(package_upload(), source_id="package-dogfood")
        entity_ref = "#ABS:StructureTestEntity"
        result = store.create_entity(
            source_id="package-dogfood",
            entity={
                "id": entity_ref,
                "name": "Structure Test Entity",
                "entity_type_ref": "ABS",
                "status": "unlocked",
                "properties": [],
            },
        )

        created = store.entity(source_id="package-dogfood", entity_ref=entity_ref)
        self.assertEqual(created["id"], entity_ref)
        verify_entity_version(created)
        self.assertTrue(any(node.get("canonical_ref") == entity_ref for node in result["projection"]["nodes"]))
        files = store.files(source_id="package-dogfood")
        self.assertTrue(any(item["path"].endswith("/Model/ABS/StructureTestEntity.cw") for item in files))

        deleted = store.delete_entity(source_id="package-dogfood", entity_ref=entity_ref)
        self.assertFalse(any(node.get("canonical_ref") == entity_ref for node in deleted["projection"]["nodes"]))
        with self.assertRaisesRegex(CWEditorError, "must resolve exactly once"):
            store.entity(source_id="package-dogfood", entity_ref=entity_ref)
        self.assertFalse(any(item["path"].endswith("/Model/ABS/StructureTestEntity.cw") for item in store.files(source_id="package-dogfood")))

    def test_property_create_and_delete_mutate_owner_entity_transactionally(self):
        _, entity_ref, _, _ = self._target()
        store = CWEditorStore()
        store.project(package_upload(), source_id="package-dogfood")
        property_id = "STRUCTURE_TEST_DATA"
        created = store.create_property(
            source_id="package-dogfood",
            owner_entity_ref=entity_ref,
            property={
                "id": property_id,
                "property_type_ref": "data",
                "ruleset_ref": "RULESET_DATA",
                "status": "unlocked",
                "value": {
                    "data_type_ref": "structure_test",
                    "value": None,
                    "properties": {},
                },
            },
        )
        self.assertEqual(created["property"]["id"], property_id)
        entity = store.entity(source_id="package-dogfood", entity_ref=entity_ref)
        self.assertTrue(any(item.get("id") == property_id for item in entity["properties"]))
        verify_entity_version(entity)

        deleted = store.delete_property(
            source_id="package-dogfood",
            owner_entity_ref=entity_ref,
            property_id=property_id,
        )
        self.assertEqual(deleted["owner_entity_ref"], entity_ref)
        self.assertEqual(deleted["deleted_property_id"], property_id)
        entity = store.entity(source_id="package-dogfood", entity_ref=entity_ref)
        self.assertFalse(any(item.get("id") == property_id for item in entity["properties"]))
        verify_entity_version(entity)

    def test_delete_referenced_entity_is_rejected_and_previous_source_survives(self):
        store = CWEditorStore()
        store.project(package_upload(), source_id="package-dogfood")
        before = store.files(source_id="package-dogfood")
        target = "#FILE:index"

        with self.assertRaises(Exception):
            store.delete_entity(source_id="package-dogfood", entity_ref=target)

        self.assertEqual(store.files(source_id="package-dogfood"), before)
        self.assertEqual(store.entity(source_id="package-dogfood", entity_ref=target)["id"], target)


if __name__ == "__main__":
    unittest.main()
