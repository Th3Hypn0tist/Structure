from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


def source(path: str) -> str:
    return (STATIC / path).read_text(encoding="utf-8")


class WebGuiLibraryTests(unittest.TestCase):
    def test_public_surface_exports_independent_entry_points(self):
        webgui = source("webgui/index.js")
        sdom_entry = source("webgui/sdom.js")
        s3d_entry = source("webgui/s3d.js")
        self.assertIn("export { SDOM } from './sdom.js';", webgui)
        self.assertIn("export * from './s3d.js';", webgui)
        self.assertIn("export { SDOM } from '../sdom.js';", sdom_entry)
        self.assertIn("export * from '../3d/index.js';", s3d_entry)

    def test_sdom_has_no_host_semantics_or_global_registration(self):
        sdom = source("sdom.js")
        self.assertIn("export const SDOM", sdom)
        for forbidden in ("Structure", "AIGMos", "Canonical", "Workspace", "S3D", "globalThis.", "window.SDOM"):
            self.assertNotIn(forbidden, sdom)

    def test_exported_s3d_graph_has_no_host_or_sdom_dependency(self):
        paths = [
            "3d/core.js", "3d/math.js", "3d/renderer.js",
            "3d/objects/object.js", "3d/objects/primitives.js", "3d/objects/anchors.js",
            "3d/objects/links.js", "3d/objects/props_item.js", "3d/objects/props.js",
            "3d/objects/event_item.js", "3d/objects/events.js", "3d/objects/pulse.js",
            "3d/objects/highlight.js",
        ]
        for path in paths:
            text = source(path)
            with self.subTest(path=path):
                for forbidden in ("Structure", "AIGMos", "Canonical", "Workspace", "SDOM", "globalThis."):
                    self.assertNotIn(forbidden, text)

    def test_host_bootstrap_owns_legacy_global_bridge(self):
        bootstrap = source("bootstrap.js")
        self.assertIn("import { SDOM, S3D } from './webgui/index.js';", bootstrap)
        self.assertIn("globalThis.SDOM = SDOM", bootstrap)
        self.assertIn("globalThis.S3D = S3D", bootstrap)

    def test_theme_is_replaceable_and_layout_has_no_color_fallbacks(self):
        layout = source("ui.css")
        theme = source("webgui/theme-default.css")
        self.assertIn("var(--ui-dialog-overlay)", layout)
        self.assertNotIn("var(--ui-dialog-overlay,", layout)
        for token in ("--ui-dialog-overlay", "--ui-panel-bg", "--ui-border", "--ui-radius", "--ui-dialog-shadow"):
            self.assertIn(token, theme)


if __name__ == "__main__":
    unittest.main()
