from __future__ import annotations

import copy
import unittest

from CIC.cw_version import verify_entity_version
from server.cw_batch import create_properties_batch
from server.cw_editor import CWEditorError, CWEditorStore
from server.cw_package_reader import CWPackageError
from cw_test_fixture import non_package_cw_upload
from test_cw_package_reader import editable_entity_and_property, package_upload


class StructureCWEditorTests(unittest.TestCase):
    def _package_upload(self):
        return package_upload()

    def _target(self):
        _, entity, prop = editable_entity_and_property(self._package_upload())
        return entity["id"], prop["id"]

    def test_editor_rejects_non_package_cw(self):
        store = CWEditorStore()
        with self.assertRaisesRegex(CWPackageError, "self-contained CW package"):
            store.project(non_package_cw_upload(), source_id="rejected")

    def test_entity_name_edit_is_transactional(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        ref, _ = self._target()
        result = store.rename_entity(source_id="dogfood", entity_ref=ref, name="Golden Edited Entity")
        entity = store.entity(source_id="dogfood", entity_ref=ref)
        self.assertEqual(entity["id"], ref)
        self.assertEqual(entity["name"], "Golden Edited Entity")
        verify_entity_version(entity)
        projected = next(node for node in result["projection"]["nodes"] if node.get("canonical_ref") == ref)
        self.assertEqual(projected["canonical_ref"], ref)

    def test_property_target_mutates_inside_owner_entity(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        ref, property_ref = self._target()
        store.mutate(
            source_id="dogfood",
            mutations=[{
                "target_ref": property_ref,
                "op": "set",
                "path": ["value", "properties", "structure_test_marker"],
                "value": True,
            }],
        )
        after = store.entity(source_id="dogfood", entity_ref=ref)
        changed = next(prop for prop in after["properties"] if prop.get("id") == property_ref)
        self.assertTrue(changed["value"]["properties"]["structure_test_marker"])
        verify_entity_version(after)

    def test_binary_asset_payloads_survive_transactional_mutation_unchanged(self):
        files = self._package_upload()
        expected_assets = {
            item["path"]: item["content_base64"]
            for item in files
            if "content_base64" in item
        }
        self.assertTrue(expected_assets)

        store = CWEditorStore()
        store.project(files, source_id="dogfood")
        ref, _ = self._target()
        store.rename_entity(source_id="dogfood", entity_ref=ref, name="Asset Preservation Edit")

        accepted = store._files_by_source["dogfood"]
        actual_assets = {
            item["path"]: item["content_base64"]
            for item in accepted
            if "content_base64" in item
        }
        self.assertEqual(actual_assets, expected_assets)
        self.assertTrue(all("content" not in item for item in accepted if "content_base64" in item))

    def test_atomic_dependency_batch_keeps_each_dependent_as_property_owner(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")

        provider = "#FILE:renderer"
        dependents = ("#FILE:content", "#FILE:style")
        operations = []
        for index, dependent in enumerate(dependents, start=1):
            operations.append({
                "owner_entity_ref": dependent,
                "property": {
                    "id": f"LINK_BATCH_DEPENDENCY_{index}",
                    "property_type_ref": "link",
                    "ruleset_ref": "RULESET_LINK_DEPENDENCY",
                    "status": "unlocked",
                    "value": {
                        "link_type_ref": "dependency",
                        "parent_ref": provider,
                        "child_ref": dependent,
                        "properties": {},
                    },
                },
            })

        result = create_properties_batch(store, source_id="dogfood", operations=operations)
        self.assertEqual(result["created_property_refs"], ["LINK_BATCH_DEPENDENCY_1", "LINK_BATCH_DEPENDENCY_2"])

        for index, dependent in enumerate(dependents, start=1):
            entity = store.entity(source_id="dogfood", entity_ref=dependent)
            prop = next(item for item in entity["properties"] if item.get("id") == f"LINK_BATCH_DEPENDENCY_{index}")
            self.assertEqual(prop["value"]["parent_ref"], provider)
            self.assertEqual(prop["value"]["child_ref"], dependent)
            verify_entity_version(entity)

    def test_atomic_property_batch_rejects_all_when_one_owner_is_invalid(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        dependent = "#FILE:content"
        before = copy.deepcopy(store.entity(source_id="dogfood", entity_ref=dependent))

        with self.assertRaisesRegex(CWEditorError, "owner does not resolve"):
            create_properties_batch(
                store,
                source_id="dogfood",
                operations=[
                    {
                        "owner_entity_ref": dependent,
                        "property": {
                            "id": "DATA_BATCH_SHOULD_ROLL_BACK",
                            "property_type_ref": "data",
                            "ruleset_ref": "RULESET_DATA",
                            "status": "unlocked",
                            "value": {"data_type_ref": "test", "value": None, "schema_ref": "SCHEMA_TEST", "properties": {}},
                        },
                    },
                    {
                        "owner_entity_ref": "#FILE:does-not-exist",
                        "property": {
                            "id": "DATA_BATCH_INVALID_OWNER",
                            "property_type_ref": "data",
                            "ruleset_ref": "RULESET_DATA",
                            "status": "unlocked",
                            "value": {"data_type_ref": "test", "value": None, "schema_ref": "SCHEMA_TEST", "properties": {}},
                        },
                    },
                ],
            )

        self.assertEqual(store.entity(source_id="dogfood", entity_ref=dependent), before)

    def test_rejected_batch_keeps_previous_authoritative_source(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        ref, _ = self._target()
        before = copy.deepcopy(store.entity(source_id="dogfood", entity_ref=ref))
        with self.assertRaises(CWEditorError):
            store.mutate(
                source_id="dogfood",
                mutations=[
                    {"target_ref": ref, "op": "set", "path": ["name"], "value": "Would Be Valid"},
                    {"target_ref": ref, "op": "set", "path": ["id"], "value": f"{ref}:illegal-rewrite"},
                ],
            )
        self.assertEqual(store.entity(source_id="dogfood", entity_ref=ref), before)

    def test_canonical_identity_is_immutable(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        ref, _ = self._target()
        with self.assertRaisesRegex(CWEditorError, "canonical identity"):
            store.mutate(
                source_id="dogfood",
                mutations=[{"target_ref": ref, "op": "set", "path": ["id"], "value": f"{ref}:other"}],
            )
        self.assertEqual(store.entity(source_id="dogfood", entity_ref=ref)["id"], ref)


if __name__ == "__main__":
    unittest.main()
