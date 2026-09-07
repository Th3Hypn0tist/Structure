from __future__ import annotations

import json
import unittest

from CIC import import_files
from CIC.api import _manifest_document, _shard_document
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

    def _monolithic_upload(self):
        bundle = self._bundle()
        return [{"path": "model.cw", "content": json.dumps(bundle.cw)}]

    def test_STRUCTURE_CW_EDITOR_001_sharded_entity_name_edit_revalidates_and_reprojects(self):
        store = CWEditorStore()
        initial = store.project(self._sharded_upload(), source_id="dogfood")
        ref = "#FILE:pkg:service"
        initial_node = next(node for node in initial["nodes"] if node.get("canonical_ref") == ref)
        self.assertEqual(initial_node["canonical_ref"], ref)
        self.assertEqual(initial_node["label"], "service")

        result = store.rename_entity(source_id="dogfood", entity_ref=ref, name="Service Core")

        self.assertEqual(result["entity"]["id"], ref)
        self.assertEqual(result["entity"]["name"], "Service Core")
        projected = next(node for node in result["projection"]["nodes"] if node.get("canonical_ref") == ref)
        self.assertEqual(projected["canonical_ref"], ref)
        self.assertEqual(projected["label"], "Service Core")
        self.assertEqual(store.entity(source_id="dogfood", entity_ref=ref)["name"], "Service Core")

    def test_STRUCTURE_CW_EDITOR_002_monolithic_entity_name_edit_uses_same_boundary(self):
        store = CWEditorStore()
        store.project(self._monolithic_upload(), source_id="manual")
        ref = "#FILE:pkg:service"

        result = store.rename_entity(source_id="manual", entity_ref=ref, name="Manual Service")

        self.assertEqual(result["entity"]["name"], "Manual Service")
        projected = next(node for node in result["projection"]["nodes"] if node.get("canonical_ref") == ref)
        self.assertEqual(projected["label"], "Manual Service")
        self.assertTrue(result["projection"]["projection_policy"]["structure_reads_only_cw"])
        self.assertFalse(result["projection"]["projection_policy"]["source_code_ingress"])

    def test_STRUCTURE_CW_EDITOR_003_rejected_edit_does_not_replace_mounted_cw(self):
        store = CWEditorStore()
        store.project(self._sharded_upload(), source_id="dogfood")
        ref = "#FILE:pkg:service"
        before = store.entity(source_id="dogfood", entity_ref=ref)

        with self.assertRaises(CWEditorError):
            store.rename_entity(source_id="dogfood", entity_ref=ref, name="   ")

        self.assertEqual(store.entity(source_id="dogfood", entity_ref=ref), before)

    def test_STRUCTURE_CW_EDITOR_004_projection_identity_is_not_rewritten_by_display_name_edit(self):
        store = CWEditorStore()
        store.project(self._sharded_upload(), source_id="dogfood")
        ref = "#FILE:pkg:service"

        result = store.rename_entity(source_id="dogfood", entity_ref=ref, name="Renamed Display")
        projected = next(node for node in result["projection"]["nodes"] if node.get("canonical_ref") == ref)
        hierarchy = next(item for item in result["projection"]["hierarchies"] if item["hierarchy_id"] == "cw_structure")

        self.assertEqual(result["entity"]["id"], ref)
        self.assertEqual(projected["label"], "Renamed Display")
        self.assertEqual(projected["source_path"], "pkg/service")
        self.assertIn(ref, result["projection"]["structure_tree"]["canonical_file_refs"])
        self.assertEqual(result["projection"]["cw"]["file_refs"], [ref])
        self.assertIn(ref, {item["member_ref"] for item in hierarchy["memberships"]})


if __name__ == "__main__":
    unittest.main()
