from __future__ import annotations

import unittest

from server.codebase_event_projection import finalize_codebase_event_projection


class CICEventProjectionTests(unittest.TestCase):
    def _model(self) -> dict:
        return {
            "adapter": "pure-codebase",
            "nodes": [
                {
                    "source_kind": "code_file",
                    "canonical_ref": "FILE::gui.py",
                    "function_surfaces": [
                        {"label": "helper", "line": 2},
                        {"label": "open_page", "line": 10},
                    ],
                    "callable_surfaces": [
                        {"label": "helper", "line": 2, "event_id": "BAD", "target": "BAD"},
                    ],
                    "implementation_functions": [
                        {"label": "helper", "line": 2, "trigger_evidence": "BAD"},
                    ],
                    "event_surfaces": [
                        {"label": "open_page", "line": 10, "description": "Open a page"},
                    ],
                }
            ],
            "summary": {},
        }

    def test_CW_EVENT_001_event_gets_stable_identity_and_owner(self):
        model = finalize_codebase_event_projection(self._model())
        event = model["nodes"][0]["event_surfaces"][0]
        self.assertEqual(event["event_id"], "EVENT::FILE::gui.py::open_page")
        self.assertEqual(event["owner_entity_ref"], "FILE::gui.py")
        self.assertEqual(event["classification"], "event")

    def test_CW_EVENT_002_event_reuses_matching_function_surface_identity(self):
        model = finalize_codebase_event_projection(self._model())
        node = model["nodes"][0]
        function = next(item for item in node["function_surfaces"] if item["label"] == "open_page")
        event = node["event_surfaces"][0]
        self.assertEqual(event["function_ref"], function["function_ref"])

    def test_CW_EVENT_003_non_event_function_surfaces_do_not_keep_event_fields(self):
        model = finalize_codebase_event_projection(self._model())
        node = model["nodes"][0]
        for collection in ("function_surfaces", "callable_surfaces", "implementation_functions"):
            for surface in node[collection]:
                self.assertNotIn("event_id", surface)
                self.assertNotIn("trigger_evidence", surface)
                self.assertNotIn("target", surface)

    def test_CW_EVENT_004_event_is_not_promoted_to_entity_node(self):
        model = finalize_codebase_event_projection(self._model())
        self.assertEqual(len(model["nodes"]), 1)
        self.assertEqual(model["nodes"][0]["canonical_ref"], "FILE::gui.py")


if __name__ == "__main__":
    unittest.main()
