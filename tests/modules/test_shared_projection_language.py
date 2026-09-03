from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


def source(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


class SharedProjectionLanguageTests(unittest.TestCase):
    def test_workspace_repo_rendering_uses_shared_projection_renderer(self):
        workspace_sources = source("workspace_sources.js")
        self.assertIn("RepositoryProjectionRenderer", workspace_sources)
        self.assertIn("RepositoryProjectionRenderer.drawScene", workspace_sources)
        self.assertNotIn("RepositoryProjectionScene.drawScene", workspace_sources)
        self.assertNotIn("RepositoryProjectionScene.drawProjectionModel", workspace_sources)

    def test_authored_and_imported_links_share_projection_language_color_authority(self):
        authored = source("link_projection.js")
        imported = source("repository_projection_renderer.js")
        language = source("projection_language.js")
        self.assertIn("ProjectionLanguage.propertyLinkRgb", authored)
        self.assertIn("ProjectionLanguage.linkTypeRgb", imported)
        self.assertIn("function uniqueLinkRuleset", language)
        self.assertIn("colorSpace.colors?.[variant]", language)
        self.assertNotIn("function linkColor", imported)

    def test_imported_projection_language_owns_normal_side_orientation_and_typed_sockets(self):
        language = source("projection_language.js")
        imported = source("repository_projection_renderer.js")
        self.assertIn("eventSideItemLayout", imported)
        self.assertIn("propertySideItemLayout", imported)
        self.assertIn("typedSocketRows", imported)
        self.assertIn("node.position[0] - node.half_size[0] - metrics.gap", language)
        self.assertIn("node.position[0] + node.half_size[0] + metrics.gap", language)
        self.assertIn("node.position[1] + node.half_size[1] + gap", language)
        self.assertIn("node.position[1] - node.half_size[1] - gap", language)


if __name__ == "__main__":
    unittest.main()
