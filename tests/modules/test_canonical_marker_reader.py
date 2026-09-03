from __future__ import annotations

import unittest

from server.canonical_marker_reader import parse_canonical_markers, resolve_file_marker_binding
from server.repository_projection_dispatch import build_repository_projection


class CanonicalMarkerReaderTests(unittest.TestCase):
    def test_host_language_wrappers_expose_same_canonical_marker(self):
        cases = [
            ("# #FILE:system:runtime:dispatch.py", "system:runtime:dispatch.py"),
            ("// #FILE:system:runtime:dispatch.js", "system:runtime:dispatch.js"),
            ("<!-- #FILE:web:index.html -->", "web:index.html"),
        ]
        for source, identity in cases:
            with self.subTest(source=source):
                markers = parse_canonical_markers(source)
                self.assertEqual(markers[0]["marker_type"], "FILE")
                self.assertEqual(markers[0]["identity"], identity)
                self.assertEqual(markers[0]["marker_class"], "semantic")

    def test_file_binding_is_unresolved_without_marker(self):
        binding = resolve_file_marker_binding([])
        self.assertEqual(binding["state"], "UNRESOLVED")
        self.assertIsNone(binding["canonical_binding_ref"])

    def test_conflicting_file_markers_are_not_silently_resolved(self):
        markers = parse_canonical_markers("# #FILE:A\n# #FILE:B\n")
        binding = resolve_file_marker_binding(markers)
        self.assertEqual(binding["state"], "SEMANTIC_CONFLICT")
        self.assertIsNone(binding["canonical_binding_ref"])
        self.assertEqual(binding["candidate_refs"], ["A", "B"])

    def test_provenance_markers_are_separate_from_semantic_markers(self):
        markers = parse_canonical_markers("# #CW:2.0\n# #CWREV:abc123\n# #EVENT:runtime:dispatch\n")
        classes = [(item["marker_type"], item["marker_class"]) for item in markers]
        self.assertEqual(classes, [("CW", "provenance"), ("CWREV", "provenance"), ("EVENT", "semantic")])

    def test_repo_code_file_marker_resolves_only_against_file_inventory_identity(self):
        projection = build_repository_projection(
            [{"path": "runtime/dispatch.py", "content": "# #FILE:runtime:dispatcher\ndef dispatch():\n    return True\n"}],
            source_id="repo:marker",
        )
        node = next(node for node in projection["nodes"] if node.get("source_kind") == "code_file")
        self.assertEqual(node["observed_entity_ref"], "FILE::runtime/dispatch.py")
        self.assertEqual(node["identity_ref"], "FILE::runtime/dispatch.py")
        self.assertEqual(node["file_marker_identity_ref"], "FILE::runtime/dispatcher")
        self.assertEqual(node["file_marker_identity_state"], "IDENTITY_CONFLICT")
        self.assertEqual(node["entity_id"], "FILE::runtime/dispatch.py")
        self.assertNotIn("canonical_binding_ref", node)
        self.assertNotIn("canonical_binding_state", node)

    def test_event_marker_does_not_turn_plain_callable_into_observed_event(self):
        projection = build_repository_projection(
            [{"path": "runtime.py", "content": "# #FILE:runtime.py\n# #EVENT:runtime:dispatch\ndef dispatch():\n    return True\n"}],
            source_id="repo:event-marker",
        )
        node = next(node for node in projection["nodes"] if node.get("source_kind") == "code_file")
        self.assertEqual(node["file_marker_identity_state"], "CONFIRMED")
        self.assertEqual(node["event_surfaces"], [])
        self.assertEqual(len(node["surface_marker_bindings"]), 1)
        self.assertEqual(node["surface_marker_bindings"][0]["marker_type"], "EVENT")
        self.assertEqual(node["surface_marker_bindings"][0]["scope_resolution"], "UNRESOLVED")
        self.assertFalse(projection["projection_policy"]["marker_is_implementation_truth"])


if __name__ == "__main__":
    unittest.main()
