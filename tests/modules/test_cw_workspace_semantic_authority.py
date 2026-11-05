from __future__ import annotations

import unittest
from unittest import mock

import app


class CanonicalCwWorkspaceTests(unittest.TestCase):
    def request_workspace(self, snapshot):
        handler = object.__new__(app.Handler)
        handler.path = "/api/ssvg/state"
        handler._json = lambda payload, status=200: payload
        with mock.patch.object(app, "SSVG_STATE") as workspace_store:
            with mock.patch.object(app, "CW_EDITOR") as cw_store:
                workspace_store.load.return_value = snapshot
                cw_store.document.return_value = {"entities": [{"id": "#CANONICAL"}]}
                result = handler.do_GET()
                return result, cw_store

    def test_mounted_workspace_rehydrates_semantics_from_canonical_cw(self):
        snapshot = {
            "document": {"projections": [{"id": "p"}]},
            "cw_source": {"source_id": "cw:package:test", "name": "Test"},
        }
        result, cw_store = self.request_workspace(snapshot)
        self.assertEqual(result["state"]["document"]["cw"], {"entities": [{"id": "#CANONICAL"}]})
        cw_store.document.assert_called_once_with(source_id="cw:package:test")
        self.assertEqual(result["state"]["document"]["projections"], [{"id": "p"}])

    def test_unmounted_workspace_is_not_rehydrated(self):
        snapshot = {"document": {"projections": []}, "cw_source": None}
        result, cw_store = self.request_workspace(snapshot)
        self.assertNotIn("cw", result["state"]["document"])
        cw_store.document.assert_not_called()


if __name__ == "__main__":
    unittest.main()
