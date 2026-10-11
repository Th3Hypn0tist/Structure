from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"
LIB = STATIC / "3d"


class ThreeDLibraryTests(unittest.TestCase):
    def test_generic_object_library_exists(self):
        expected = (
            "core.js", "math.js", "index.js", "renderer.js", "render_store.js",
            "webgl_batch_renderer.js", "benchmark.js", "benchmark_webgl.js",
            "objects/object.js", "objects/primitives.js", "objects/anchors.js",
            "objects/links.js", "objects/props.js", "objects/props_item.js",
            "objects/events.js", "objects/event_item.js", "objects/pulse.js",
            "objects/highlight.js",
        )
        for name in expected:
            with self.subTest(name=name):
                self.assertTrue((LIB / name).is_file())

    def test_library_does_not_own_structure_canonical_semantics(self):
        source = "\n".join(path.read_text(encoding="utf-8") for path in LIB.rglob("*.js"))
        for token in (
            "property_type_ref", "ruleset_ref", "link_type_ref",
            "canonical_property_records", "canonical_relation_records",
            "assertWorkspace", "CWCausalRuntime",
        ):
            with self.subTest(token=token):
                self.assertNotIn(token, source)

    def test_s3d_core_is_native_module_graph(self):
        core = (LIB / "core.js").read_text(encoding="utf-8")
        index = (LIB / "index.js").read_text(encoding="utf-8")
        math = (LIB / "math.js").read_text(encoding="utf-8")
        self.assertIn("export { S3D_VERSION, Scene, Selection, Playback, normalizePlaybackBoundaries }", core)
        self.assertIn("const S3D = Object.freeze({", index)
        self.assertIn("version: S3D_VERSION", index)
        self.assertNotIn("globalThis.S3D", core + index + math)

    def test_anchor_and_link_are_generic_object_mechanics(self):
        anchors = (LIB / "objects" / "anchors.js").read_text(encoding="utf-8")
        links = (LIB / "objects" / "links.js").read_text(encoding="utf-8")
        self.assertIn("class Anchor", anchors)
        self.assertIn("worldPosition()", anchors)
        self.assertIn("class Link extends SceneObject", links)
        self.assertIn("from instanceof Anchor", links)
        self.assertIn("to instanceof Anchor", links)
        for forbidden in ("property_type_ref", "ruleset_ref", "link_type_ref"):
            self.assertNotIn(forbidden, anchors + links)

    def test_structure_playback_uses_library_playback_instance(self):
        adapter = (STATIC / "playback_runtime.js").read_text(encoding="utf-8")
        self.assertIn("import { Playback, normalizePlaybackBoundaries", adapter)
        self.assertIn("const playbackClock = new Playback", adapter)
        self.assertIn("playbackClock.step()", adapter)
        self.assertNotIn("window.S3D", adapter)

    def test_structure_semantics_stay_in_cw_host_modules(self):
        causal = (STATIC / "cw_causal_runtime.js").read_text(encoding="utf-8")
        visibility = (STATIC / "projection_visibility.js").read_text(encoding="utf-8")
        renderer = (STATIC / "repository_projection_renderer.js").read_text(encoding="utf-8")
        library = "\n".join(path.read_text(encoding="utf-8") for path in LIB.rglob("*.js"))
        self.assertIn("canonical_property_records", causal)
        self.assertIn("canonical_relation_records", causal + visibility + renderer)
        self.assertIn("propertyRuntimeKey", causal + renderer)
        self.assertNotIn("canonical_property_records", library)
        self.assertNotIn("canonical_relation_records", library)
        self.assertNotIn("propertyRuntimeKey", library)

    def test_webgl_renderer_is_native_instanced_and_batched(self):
        source = (LIB / "webgl_batch_renderer.js").read_text(encoding="utf-8")
        self.assertIn("class WebGLBatchRenderer", source)
        self.assertIn("gl.vertexAttribDivisor", source)
        self.assertIn("gl.drawElementsInstanced", source)
        self.assertIn("gl.drawArraysInstanced", source)
        self.assertIn("commitPersistent()", source)
        self.assertIn("drawPersistent(", source)
        self.assertNotIn("property_type_ref", source)
        self.assertNotIn("ruleset_ref", source)

    def test_structure_render_bridge_owns_s3d_backend(self):
        source = (STATIC / "structure_render_batch.js").read_text(encoding="utf-8")
        self.assertIn("import { WebGLBatchRenderer } from './webgui/s3d.js'", source)
        self.assertIn("new WebGLBatchRenderer(gl)", source)
        self.assertIn("Drawing.setBackend(batchDrawingBackend)", source)
        self.assertIn("StructureRenderPipeline.setBackend('s3d-batch'", source)
        self.assertNotIn("render = function", source)

    def test_removed_frame_cache_does_not_reintroduce_semantic_graph_ownership(self):
        runtime = (STATIC / "structure_runtime.js").read_text(encoding="utf-8")
        causal = (STATIC / "cw_causal_runtime.js").read_text(encoding="utf-8")
        self.assertFalse((STATIC / "structure_frame_cache.js").exists())
        self.assertNotIn("canonicalIndex", runtime)
        self.assertNotIn("linkProperties", runtime)
        self.assertIn("canonicalIndexForModel", causal)
        self.assertIn("canonicalLinksForModel", causal)

    def test_render_pipeline_is_single_render_composition_owner(self):
        pipeline = (STATIC / "render_pipeline.js").read_text(encoding="utf-8")
        causal = (STATIC / "cw_causal_renderer.js").read_text(encoding="utf-8")
        batch = (STATIC / "structure_render_batch.js").read_text(encoding="utf-8")
        fps = (STATIC / "frame_rate_limit.js").read_text(encoding="utf-8")
        self.assertIn("function renderDispatcher", pipeline)
        self.assertIn("addPass('cw-causal-playback'", causal)
        self.assertIn("setBackend('s3d-batch'", batch)
        self.assertIn("StructureRenderPipeline.setFpsLimit", fps)
        for name, source in {"causal": causal, "batch": batch, "fps": fps}.items():
            with self.subTest(name=name):
                self.assertNotIn("render = function", source)
                self.assertNotIn("renderBefore", source)
                self.assertNotIn("renderBase = render", source)

    def test_bootstrap_loads_only_active_structure_render_modules(self):
        bootstrap = (STATIC / "bootstrap3d.js").read_text(encoding="utf-8")
        self.assertIn("import './structure_render_batch.js';", bootstrap)
        self.assertIn("import './cw_causal_runtime.js';", bootstrap)
        self.assertIn("import './cw_causal_renderer.js';", bootstrap)
        self.assertNotIn("import './structure_benchmark.js';", bootstrap)
        self.assertNotIn("import './benchmark_panel.js';", bootstrap)
        self.assertNotIn("causal_projection.js", bootstrap)
        self.assertNotIn("link_projection.js", bootstrap)


if __name__ == "__main__":
    unittest.main()
