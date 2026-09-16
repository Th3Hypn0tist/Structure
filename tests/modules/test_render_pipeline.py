from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


class RenderPipelineTests(unittest.TestCase):
    def source(self, name: str) -> str:
        return (STATIC / name).read_text(encoding="utf-8")

    def test_pipeline_is_only_render_raf_scheduler(self):
        app = self.source("app.js")
        pipeline = self.source("render_pipeline.js")
        batch = self.source("structure_render_batch.js")

        self.assertNotIn("requestAnimationFrame(render)", app)
        self.assertNotIn("requestAnimationFrame(render)", batch)
        self.assertIn("requestAnimationFrame(renderDispatcher)", pipeline)
        self.assertIn("function renderDispatcher", pipeline)

    def test_bootstrap_owns_render_start_after_workspace_and_template_initialization(self):
        app = self.source("app.js")
        pipeline = self.source("render_pipeline.js")

        self.assertNotIn("startWhenWorkspaceReady", pipeline)
        self.assertNotIn("state.workspace", pipeline)
        self.assertNotIn("window.addEventListener('load'", pipeline)
        self.assertIn("await loadBlankWorkspace();", app)
        self.assertIn("await StartTemplates.choose();", app)
        self.assertIn("StructureRenderPipeline.start();", app)
        self.assertLess(app.index("await loadBlankWorkspace();"), app.index("await StartTemplates.choose();"))
        self.assertLess(app.index("await StartTemplates.choose();"), app.index("StructureRenderPipeline.start();"))


if __name__ == "__main__":
    unittest.main()
