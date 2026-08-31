from __future__ import annotations

import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


class SelfProjectionRendererAdapterTests(unittest.TestCase):
    def source(self) -> str:
        return (ROOT / "static" / "self_projection_renderer_adapter.js").read_text(encoding="utf-8")

    def test_adapter_requires_projection_model_not_workspace(self):
        source = self.source()
        self.assertIn("structure_self_projection_model", source)
        self.assertNotIn("assertWorkspace", source)
        self.assertNotIn("state.workspace", source)
        self.assertNotIn("WorkspaceRead", source)

    def test_adapter_preserves_projection_and_canonical_identity(self):
        source = self.source()
        self.assertIn("projection_id: node.projection_id", source)
        self.assertIn("canonical_ref: node.canonical_ref", source)
        self.assertIn("canonical_ref: link.canonical_ref", source)

    def test_adapter_resolves_links_against_projected_node_identity(self):
        source = self.source()
        self.assertIn("byCanonicalRef.get(refKey(link.source_canonical_ref))", source)
        self.assertIn("byCanonicalRef.get(refKey(link.target_canonical_ref))", source)
        self.assertIn("projection link endpoints do not resolve", source)

    def test_layout_is_derived_in_renderer_adapter(self):
        source = self.source()
        self.assertIn("positionForSlot(node.layout_slot)", source)
        self.assertNotIn("node.position =", source)
        self.assertNotIn("canonical_ref.position", source)

    def test_adapter_outputs_renderer_scene_not_canonical_document(self):
        source = self.source()
        self.assertIn("structure_self_renderer_scene", source)
        self.assertNotIn("source_snapshot", source)
        self.assertNotIn("specification_ref =", source)


if __name__ == "__main__":
    unittest.main()
