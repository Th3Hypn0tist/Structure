from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"
SERVER = ROOT / "server"


def source(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


class RepositoryRendererBoundaryTests(unittest.TestCase):
    def test_repository_scene_owns_layout_not_visual_rendering(self):
        scene = source("repository_projection_scene.js")
        self.assertIn("ProjectionLanguage.nodeHalfScale()", scene)
        self.assertIn("function hierarchyPositionMap", scene)
        self.assertIn("function buildScene", scene)
        for forbidden in (
            "from './drawing.js'", "Drawing.", "function nodeColor", "function linkColor",
            "function eventColor", "function drawEventSurfaces", "function drawScene", "function drawProjectionModel",
        ):
            self.assertNotIn(forbidden, scene)

    def test_structuretree_renderer_accepts_the_current_cw_projection_ir(self):
        scene = source("repository_projection_scene.js")
        projection = (SERVER / "cw_projection.py").read_text(encoding="utf-8")
        self.assertIn('"kind": "cw_projection"', projection)
        self.assertIn("model.kind !== 'cw_projection'", scene)
        self.assertNotIn("repository_projection_model", scene)

    def test_renderer_uses_shared_projection_language_boundary(self):
        renderer = source("repository_projection_renderer.js")
        self.assertIn("from './projection_language.js'", renderer)
        for token in (
            "ProjectionLanguage.nodeHalfScale()",
            "ProjectionLanguage.typedSocketRows",
            "ProjectionLanguage.eventSideItemLayout",
            "ProjectionLanguage.propertySideItemLayout",
            "ProjectionLanguage.functionFoldLayout",
            "ProjectionLanguage.linkTypeRgb",
        ):
            self.assertIn(token, renderer)
        self.assertNotIn("pure-codebase", renderer)

    def test_dependency_direction_is_not_reinterpreted_by_layout(self):
        scene = source("repository_projection_scene.js")
        renderer = source("repository_projection_renderer.js")
        self.assertNotIn("const dependent = link.source_projection_id", scene)
        self.assertNotIn("const dependency = link.target_projection_id", scene)
        self.assertIn("sourceId: link.source_projection_id", renderer)
        self.assertIn("targetId: link.target_projection_id", renderer)
        self.assertNotIn("model.adapter", scene)
        self.assertNotIn("scene.adapter", renderer)

    def test_old_parallel_link_and_event_renderers_are_absent(self):
        for name in ("link_projection.js", "causal_projection.js", "canonical_link_overlay.js"):
            self.assertFalse((STATIC / name).exists(), name)
        renderer = source("repository_projection_renderer.js")
        self.assertIn("eventSideItemLayout", renderer)
        self.assertIn("canonical_relation_records", source("repository_projection_renderer.js"))


if __name__ == "__main__":
    unittest.main()
