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

    def test_dependency_visual_flows_from_dependent_to_provider_without_mutating_canonical_endpoints(self):
        renderer = source("repository_projection_renderer.js")
        direction = renderer.split("function projectedLinkDirection(link)", 1)[1].split("function resolvableSharedLink", 1)[0]
        refs = renderer.split("function canonicalVisualKeys(record)", 1)[1].split("function buildRenderState", 1)[0]

        self.assertIn("link.link_kind === 'dependency'", direction)
        self.assertIn("sourceId: link.target_projection_id", direction)
        self.assertIn("targetId: link.source_projection_id", direction)
        self.assertIn("record.link_type_ref === 'dependency'", refs)
        self.assertIn("sourceKey: endpointSurfaceKey(record.child_endpoint)", refs)
        self.assertIn("targetKey: endpointSurfaceKey(record.parent_endpoint)", refs)
        self.assertIn("canonical_parent_endpoint: record?.parent_endpoint", renderer)
        self.assertIn("canonical_child_endpoint: record?.child_endpoint", renderer)
        self.assertNotIn("model.adapter", scene := source("repository_projection_scene.js"))
        self.assertNotIn("scene.adapter", renderer)

    def test_old_parallel_link_and_event_renderers_are_absent(self):
        for name in ("link_projection.js", "causal_projection.js", "canonical_link_overlay.js"):
            self.assertFalse((STATIC / name).exists(), name)
        renderer = source("repository_projection_renderer.js")
        self.assertIn("eventSideItemLayout", renderer)
        self.assertIn("canonical_relation_records", renderer)


if __name__ == "__main__":
    unittest.main()
