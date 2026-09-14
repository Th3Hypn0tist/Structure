from __future__ import annotations

import copy
import unittest

from CIC.cw_version import verify_entity_version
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
