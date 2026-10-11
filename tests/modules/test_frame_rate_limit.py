from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


class FrameRateLimitTests(unittest.TestCase):
    def test_frame_rate_limit_is_served_and_bootstrapped(self):
        app = (ROOT / "app.py").read_text(encoding="utf-8")
        bootstrap = (STATIC / "bootstrap3d.js").read_text(encoding="utf-8")
        playback = (STATIC / "playback_runtime.js").read_text(encoding="utf-8")
        self.assertIn('path.startswith("/static/")', app)
        self.assertTrue((STATIC / 'frame_rate_limit.js').is_file())
        self.assertIn("import './frame_rate_limit.js';", bootstrap)
        self.assertNotIn("frame_rate_limit.js", playback)

    def test_default_is_25_with_requested_settings_options(self):
        source = (STATIC / "frame_rate_limit.js").read_text(encoding="utf-8")
        pipeline = (STATIC / "render_pipeline.js").read_text(encoding="utf-8")
        self.assertIn("const DEFAULT_FPS = 25", source)
        self.assertIn("[15, 25, 30, 60, 120, 0]", source)
        self.assertIn("SDOM.option(String(value), value === 0 ? 'Display' : String(value))", source)
        self.assertIn("SDOM.select({ id: 'frameRateLimit' })", source)
        self.assertIn("let fpsLimit = 25", pipeline)

    def test_control_is_native_module_and_uses_sdom_without_parallel_ui_dom(self):
        source = (STATIC / "frame_rate_limit.js").read_text(encoding="utf-8")
        self.assertIn("import { SDOM } from './webgui/sdom.js';", source)
        self.assertIn("export const StructureFrameRateLimit", source)
        self.assertIn("SDOM.mount(settings", source)
        self.assertNotIn("document.createElement", source)

    def test_cap_delegates_to_pipeline_and_does_not_patch_render(self):
        source = (STATIC / "frame_rate_limit.js").read_text(encoding="utf-8")
        pipeline = (STATIC / "render_pipeline.js").read_text(encoding="utf-8")
        self.assertIn("StructureRenderPipeline.setFpsLimit", source)
        self.assertNotIn("render = capped", source)
        self.assertNotIn("renderBeforeFrameRateLimit", source)
        self.assertIn("function frameDue(timestamp)", pipeline)
        self.assertIn("requestAnimationFrame(renderDispatcher)", pipeline)
        self.assertNotIn("playbackClock", source)
        self.assertNotIn("event_activation_duration", source)


if __name__ == "__main__":
    unittest.main()
