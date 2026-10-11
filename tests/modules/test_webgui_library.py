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
        self.assertIn("export const SDOM", sdom_entry)
        self.assertIn("export * from '../3d/index.js';", s3d_entry)

    def test_density_adaptive_targeting_is_host_neutral_public_primitive(self):
        webgui = source("webgui/index.js")
        targeting = source("webgui/density_adaptive_targeting.js")
        self.assertIn("DensityAdaptiveTargeting", webgui)
        self.assertIn("minRadius: 6", targeting)
        self.assertIn("maxRadius: 30", targeting)
        self.assertIn("competitionScale: 0.5", targeting)
        self.assertIn("nearestCompetitor * competitionScale", targeting)
        for forbidden in ("Structure", "SSVG", "CW", "document.", "window."):
            self.assertNotIn(forbidden, targeting)

    def test_sdom_has_no_host_semantics_or_global_registration(self):
        sdom = source("webgui/sdom.js")
        self.assertIn("export const SDOM", sdom)
        for forbidden in ("Structure", "AIGMos", "Canonical", "Workspace", "S3D", "globalThis.", "window.SDOM"):
            self.assertNotIn(forbidden, sdom)

    def test_exported_s3d_graph_has_no_host_sdom_or_legacy_dependency(self):
        paths = [
            "3d/core.js", "3d/math.js", "3d/renderer.js", "3d/render_store.js",
            "3d/webgl_batch_renderer.js", "3d/benchmark.js", "3d/benchmark_webgl.js",
            "3d/objects/object.js", "3d/objects/primitives.js", "3d/objects/anchors.js",
            "3d/objects/links.js", "3d/objects/props_item.js", "3d/objects/props.js",
            "3d/objects/event_item.js", "3d/objects/events.js", "3d/objects/pulse.js",
            "3d/objects/highlight.js",
        ]
        for path in paths:
            text = source(path)
            with self.subTest(path=path):
                for forbidden in ("Structure", "AIGMos", "Canonical", "Workspace", "SDOM", "globalThis.", "window."):
                    self.assertNotIn(forbidden, text)
                self.assertNotIn("Object.assign(S3D", text)
                self.assertNotRegex(text, r"\bS3D\.[A-Za-z_]\w*\s*=")
                self.assertNotRegex(text, r"\.prototype\.[A-Za-z_]\w*\s*=")

    def test_s3d_namespace_is_assembled_only_at_public_boundary(self):
        core = source("3d/core.js")
        index = source("3d/index.js")
        self.assertIn("export { S3D_VERSION, Scene, Selection, Playback, normalizePlaybackBoundaries };", core)
        self.assertNotIn("const S3D =", core)
        self.assertIn("const S3D = Object.freeze({", index)
        self.assertIn("version: S3D_VERSION", index)
        self.assertIn("WebGLBatchRenderer", index)
        self.assertIn("Benchmark", index)
        self.assertIn("export {", index)
        self.assertNotIn("globalThis", index)
        self.assertNotIn("window.", index)

    def test_removed_patch_modules_do_not_exist(self):
        self.assertFalse((STATIC / "3d" / "persistent_gpu.js").exists())
        self.assertFalse((STATIC / "3d" / "text_camera_baseline.js").exists())

    def test_theme_is_replaceable_and_layout_has_no_color_fallbacks(self):
        layout = source("ui.css")
        theme = source("webgui/theme-default.css")
        self.assertIn("var(--ui-dialog-overlay)", layout)
        self.assertNotIn("var(--ui-dialog-overlay,", layout)
        for token in ("--ui-dialog-overlay", "--ui-panel-bg", "--ui-border", "--ui-radius", "--ui-dialog-shadow"):
            self.assertIn(token, theme)


if __name__ == "__main__":
    unittest.main()
