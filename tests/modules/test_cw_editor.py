from __future__ import annotations

import copy
import unittest

from CIC.cw_version import verify_entity_version
from server.cw_editor import CWEditorError, CWEditorStore
from server.cw_package_reader import CWPackageError
from cw_test_fixture import sharded_cw_upload
from test_cw_package_reader import package_upload


class StructureCWEditorTests(unittest.TestCase):
    def _package_upload(self):
        return package_upload()

    def test_editor_rejects_non_package_cw(self):
        store = CWEditorStore()
        with self.assertRaisesRegex(CWPackageError, "self-contained CW package"):
            store.project(sharded_cw_upload(), source_id="rejected")

    def test_entity_name_edit_is_transactional(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        ref = "#FILE:service"

        result = store.rename_entity(source_id="dogfood", entity_ref=ref, name="Service Core")
        entity = store.entity(source_id="dogfood", entity_ref=ref)

        self.assertEqual(entity["id"], ref)
        self.assertEqual(entity["name"], "Service Core")
        verify_entity_version(entity)
        projected = next(node for node in result["projection"]["nodes"] if node.get("canonical_ref") == ref)
        self.assertEqual(projected["canonical_ref"], ref)

    def test_property_target_mutates_inside_owner_entity(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        ref = "#FILE:service"

        store.mutate(
            source_id="dogfood",
            mutations=[{
                "target_ref": "DATA_FILE",
                "op": "set",
                "path": ["value", "properties", "edited"],
                "value": True,
            }],
        )

        after = store.entity(source_id="dogfood", entity_ref=ref)
        changed = next(prop for prop in after["properties"] if prop.get("id") == "DATA_FILE")
        self.assertTrue(changed["value"]["properties"]["edited"])
        verify_entity_version(after)

    def test_rejected_batch_keeps_previous_authoritative_source(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        ref = "#FILE:service"
        before = copy.deepcopy(store.entity(source_id="dogfood", entity_ref=ref))

        with self.assertRaises(CWEditorError):
            store.mutate(
                source_id="dogfood",
                mutations=[
                    {"target_ref": ref, "op": "set", "path": ["name"], "value": "Would Be Valid"},
                    {"target_ref": ref, "op": "set", "path": ["id"], "value": "#FILE:illegal:rewrite"},
                ],
            )

        self.assertEqual(store.entity(source_id="dogfood", entity_ref=ref), before)

    def test_canonical_identity_is_immutable(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        ref = "#FILE:service"

        with self.assertRaisesRegex(CWEditorError, "canonical identity"):
            store.mutate(
                source_id="dogfood",
                mutations=[{"target_ref": ref, "op": "set", "path": ["id"], "value": "#FILE:other"}],
            )

        self.assertEqual(store.entity(source_id="dogfood", entity_ref=ref)["id"], ref)


if __name__ == "__main__":
    unittest.main()
