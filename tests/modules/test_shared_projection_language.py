from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


def source(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


class SharedProjectionLanguageTests(unittest.TestCase):
    def test_cw_source_host_uses_shared_projection_renderer(self):
        sources = source("cw_sources.js")
        self.assertIn("RepositoryProjectionRenderer", sources)
        self.assertIn("RepositoryProjectionRenderer.drawScene", sources)
        self.assertNotIn("RepositoryProjectionScene.drawScene", sources)

    def test_canonical_links_use_one_projection_language_color_authority(self):
        renderer = source("repository_projection_renderer.js")
        language = source("projection_language.js")
        self.assertIn("ProjectionLanguage.linkTypeRgb", renderer)
        self.assertIn("function uniqueLinkRuleset", language)
        self.assertIn("const COLORS = Object.freeze", language)
        self.assertIn("COLORS.link.base", language)
        self.assertIn("COLORS.link.flow", language)
        self.assertNotIn("colorSpace", language)
        self.assertNotIn("function linkColor", renderer)

    def test_projection_language_owns_surface_orientation_and_typed_sockets(self):
        language = source("projection_language.js")
        renderer = source("repository_projection_renderer.js")
        self.assertIn("eventSideItemLayout", renderer)
        self.assertIn("propertySideItemLayout", renderer)
        self.assertIn("typedSocketRows", renderer)
        self.assertIn("node.position[0] - node.half_size[0] - metrics.gap", language)
        self.assertIn("node.position[0] + node.half_size[0] + metrics.gap", language)
        self.assertIn("node.position[1] + node.half_size[1] + gap", language)
        self.assertIn("node.position[1] - node.half_size[1] - gap", language)

    def test_legacy_projection_paths_are_absent(self):
        for name in (
            "workspace_sources.js",
            "link_projection.js",
            "causal_projection.js",
            "canonical_link_overlay.js",
        ):
            self.assertFalse((STATIC / name).exists(), name)


if __name__ == "__main__":
    unittest.main()
