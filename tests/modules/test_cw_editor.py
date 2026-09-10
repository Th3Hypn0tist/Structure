from __future__ import annotations

import copy
import json
import unittest

from CIC import import_files
from CIC.api_legacy import _manifest_document, _shard_document
from CIC.cw_version import verify_entity_version
from server.cw_editor import CWEditorError, CWEditorStore


class StructureCWEditorTests(unittest.TestCase):
    def _bundle(self):
        return import_files([
            {"path": "pkg/service.py", "content": "def handle(value):\n    return value\n"},
        ])

    def _sharded_upload(self):
        bundle = self._bundle()
        item = bundle.ir["files"][0]
        entity = bundle.cw["entities"][0]
        return [
            {"path": "cw/model.cw", "content": json.dumps(_manifest_document(bundle.cw, [item]))},
            {"path": f"cw/{item['cw_shard_path']}", "content": json.dumps(_shard_document(bundle.cw, entity))},
        ]

    def test_STRUCTURE_CW_EDITOR_001_entity_name_edit_is_transactional(self):
        store = CWEditorStore()
        store.project(self._sharded_upload(), source_id="dogfood")
        ref = "#FILE:pkg:service"

        result = store.rename_entity(source_id="dogfood", entity_ref=ref, name="Service Core")
        entity = store.entity(source_id="dogfood", entity_ref=ref)

        self.assertEqual(entity["id"], ref)
        self.assertEqual(entity["name"], "Service Core")
        verify_entity_version(entity)
        projected = next(node for node in result["projection"]["nodes"] if node.get("canonical_ref") == ref)
        self.assertEqual(projected["canonical_ref"], ref)

    def test_STRUCTURE_CW_EDITOR_002_property_target_mutates_inside_owner_entity(self):
        store = CWEditorStore()
        store.project(self._sharded_upload(), source_id="dogfood")
        ref = "#FILE:pkg:service"
        before = store.entity(source_id="dogfood", entity_ref=ref)
        function = next(prop for prop in before["properties"] if prop.get("property_type_ref") == "function")

        store.mutate(
            source_id="dogfood",
            mutations=[{
                "target_ref": function["id"],
                "op": "set",
                "path": ["value", "properties", "name"],
                "value": "handle_edited",
            }],
        )

        after = store.entity(source_id="dogfood", entity_ref=ref)
        changed = next(prop for prop in after["properties"] if prop.get("id") == function["id"])
        self.assertEqual(changed["value"]["properties"]["name"], "handle_edited")
        verify_entity_version(after)

    def test_STRUCTURE_CW_EDITOR_003_rejected_batch_keeps_previous_authoritative_source(self):
        store = CWEditorStore()
        store.project(self._sharded_upload(), source_id="dogfood")
        ref = "#FILE:pkg:service"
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

    def test_STRUCTURE_CW_EDITOR_004_canonical_identity_is_immutable(self):
        store = CWEditorStore()
        store.project(self._sharded_upload(), source_id="dogfood")
        ref = "#FILE:pkg:service"

        with self.assertRaisesRegex(CWEditorError, "canonical identity"):
            store.mutate(
                source_id="dogfood",
                mutations=[{"target_ref": ref, "op": "set", "path": ["id"], "value": "#FILE:other"}],
            )

        self.assertEqual(store.entity(source_id="dogfood", entity_ref=ref)["id"], ref)


if __name__ == "__main__":
    unittest.main()
