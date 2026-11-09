from __future__ import annotations

import unittest
from unittest import mock
from urllib.parse import quote

import app


class CanonicalCwWorkspaceTests(unittest.TestCase):
    """The native 2D editor rehydrates mounted canonical CW, never a second document."""

    def request_document(self, path: str):
        handler = object.__new__(app.Handler)
        handler.path = path
        handler._json = lambda payload, status=200: {"status": status, **payload}
        with mock.patch.object(app, "CW_EDITOR") as cw_store:
            cw_store.document.return_value = {"entities": [{"id": "#CANONICAL"}]}
            result = handler.do_GET()
            return result, cw_store

    def test_native_editor_reads_only_mounted_canonical_cw(self):
        source_id = "cw:package:test"
        result, cw_store = self.request_document(
            "/api/cw/document?source_id=" + quote(source_id, safe="")
        )
        self.assertTrue(result["ok"])
        self.assertEqual(result["document"], {"entities": [{"id": "#CANONICAL"}]})
        cw_store.document.assert_called_once_with(source_id=source_id)
        self.assertNotIn("state", result)
        self.assertNotIn("items", result["document"])

    def test_missing_source_is_rejected_before_canonical_lookup(self):
        result, cw_store = self.request_document("/api/cw/document")
        self.assertEqual(result["status"], 400)
        self.assertIn("exactly one source_id", result["error"])
        cw_store.document.assert_not_called()

    def test_legacy_parallel_workspace_endpoint_is_absent(self):
        result, cw_store = self.request_document("/api/ssvg/state")
        self.assertEqual(result["status"], 404)
        self.assertEqual(result["error"], "not_found")
        cw_store.document.assert_not_called()


if __name__ == "__main__":
    unittest.main()
