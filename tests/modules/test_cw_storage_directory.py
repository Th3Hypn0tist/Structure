"""Regression tests for CW identity-family vs Model storage-directory separation.

These tests do not rename #FILE or migrate existing package artifacts.
"""
from __future__ import annotations

import unittest

from server.cw_editor import CWEditorError, _default_model_artifact_ref, _family_model_directory


class ModelStorageDirectoryTests(unittest.TestCase):
    def setUp(self):
        self.package = {"nodetypes": {"FILE": {"family_ref": "#FILE"}}}
        self.entity = {
            "id": "#FILE:module:renderer",
            "entity_type_ref": "FILE",
        }

    def test_existing_file_layout_is_preserved(self):
        shards = [
            {"entity_ref": "#FILE:module:other", "artifact_ref": "FILE/module/other.cw"},
        ]
        self.assertEqual(
            _default_model_artifact_ref(self.entity, self.package, shards),
            "FILE/module/renderer.cw",
        )

    def test_future_logic_layout_keeps_file_identity(self):
        shards = [
            {"entity_ref": "#FILE:module:other", "artifact_ref": "LOGIC/module/other.cw"},
        ]
        self.assertEqual(
            _default_model_artifact_ref(self.entity, self.package, shards),
            "LOGIC/module/renderer.cw",
        )
        self.assertEqual(self.entity["id"], "#FILE:module:renderer")

    def test_other_identity_families_do_not_affect_file_storage(self):
        shards = [
            {"entity_ref": "#ABS:root", "artifact_ref": "ABS/root.cw"},
            {"entity_ref": "#FILE:module:other", "artifact_ref": "FILE/module/other.cw"},
        ]
        self.assertEqual(_family_model_directory("#FILE", shards), "FILE")

    def test_ambiguous_storage_requires_explicit_artifact_ref(self):
        shards = [
            {"entity_ref": "#FILE:one", "artifact_ref": "FILE/one.cw"},
            {"entity_ref": "#FILE:two", "artifact_ref": "LOGIC/two.cw"},
        ]
        with self.assertRaisesRegex(CWEditorError, "ambiguous"):
            _default_model_artifact_ref(self.entity, self.package, shards)

    def test_new_family_without_existing_shards_keeps_legacy_default(self):
        self.assertEqual(
            _default_model_artifact_ref(self.entity, self.package, []),
            "FILE/module/renderer.cw",
        )


if __name__ == "__main__":
    unittest.main()
