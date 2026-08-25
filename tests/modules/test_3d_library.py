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
            "objects/object.js", "objects/primitives.js",
            "objects/anchors.js", "objects/links.js", "objects/props.js",
            "objects/props_item.js", "objects/events.js", "objects/event_item.js",
            "objects/pulse.js", "objects/highlight.js",
        )
        for name in expected:
            with self.subTest(name=name):
                self.assertTrue((LIB / name).is_file())
        self.assertFalse((LIB / "persistent_gpu.js").exists())
        self.assertFalse((LIB / "text_camera_baseline.js").exists())
        self.assertFalse((LIB / "benchmark_panel.js").exists())

    def test_library_does_not_own_structure_canonical_semantics(self):
        semantic_library_files = list(LIB.rglob("*.js"))
        source = "\n".join(path.read_text(encoding="utf-8") for path in semantic_library_files)
        forbidden = (
            "property_type_ref", "ruleset_ref", "link_type_ref", "canonicalIndex",
            "assertWorkspace", "StructurePlayback", "StructureCausalProjection",
        )
        for token in forbidden:
            with self.subTest(token=token):
                self.assertNotIn(token, source)

    def test_s3d_core_and_object_graph_use_explicit_es_module_dependencies(self):
        core = (LIB / "core.js").read_text(encoding="utf-8")
        index = (LIB / "index.js").read_text(encoding="utf-8")
        math = (LIB / "math.js").read_text(encoding="utf-8")
        objects = (LIB / "objects" / "object.js").read_text(encoding="utf-8")
        self.assertIn("export { S3D_VERSION, Scene, Selection, Playback, normalizePlaybackBoundaries }", core)
        self.assertNotIn("globalThis.S3D", core)
        self.assertNotIn("const S3D =", core)
        self.assertNotIn("import { S3D }", math)
        self.assertNotIn("import { S3D }", objects)
        self.assertIn("const S3D = Object.freeze({", index)
        self.assertIn("version: S3D_VERSION", index)
        self.assertNotIn("must load before math", math)
        self.assertNotIn("must load before objects/object", objects)

    def test_anchor_and_link_are_generic_object_mechanics(self):
        anchors = (LIB / "objects" / "anchors.js").read_text(encoding="utf-8")
        links = (LIB / "objects" / "links.js").read_text(encoding="utf-8")
        self.assertIn("class Anchor", anchors)
        self.assertIn("worldPosition()", anchors)
        self.assertIn("import { Anchor } from './anchors.js'", links)
        self.assertIn("class Link extends SceneObject", links)
        self.assertIn("from instanceof Anchor", links)
        self.assertIn("to instanceof Anchor", links)
        self.assertIn("pointAt", links)
        self.assertIn("renderer.flow", links)

    def test_props_and_events_are_instantiable_drawable_object_groups(self):
        props = (LIB / "objects" / "props.js").read_text(encoding="utf-8")
        props_item = (LIB / "objects" / "props_item.js").read_text(encoding="utf-8")
        events = (LIB / "objects" / "events.js").read_text(encoding="utf-8")
        event_item = (LIB / "objects" / "event_item.js").read_text(encoding="utf-8")
        self.assertIn("class Props extends Group", props)
        self.assertIn("class Events extends Group", events)
        self.assertIn("import { PropsItem } from './props_item.js'", props)
        self.assertIn("import { EventItem } from './event_item.js'", events)
        self.assertIn("addItem", props)
        self.assertIn("addItem", events)
        self.assertIn("renderer?.box", props_item)
        self.assertIn("renderer?.box", event_item)

    def test_structure_playback_uses_library_instance(self):
        adapter = (STATIC / "playback_runtime.js").read_text(encoding="utf-8")
        self.assertIn("import { Playback, normalizePlaybackBoundaries", adapter)
        self.assertIn("const playbackClock = new Playback", adapter)
        self.assertIn("clock: playbackClock", adapter)
        self.assertIn("playbackClock.step()", adapter)
        self.assertNotIn("manualAdvanceMs += next - current", adapter)
        self.assertNotIn("window.S3D", adapter)

    def test_structure_composes_s3d_through_explicit_drawing_and_pipeline_apis(self):
        drawing = (STATIC / "drawing.js").read_text(encoding="utf-8")
        batch = (STATIC / "structure_render_batch.js").read_text(encoding="utf-8")
        self.assertIn("export const Drawing", drawing)
        self.assertIn("Drawing.setBackend(batchDrawingBackend)", batch)
        self.assertIn("StructureRenderPipeline.setBackend('s3d-batch', renderBackend)", batch)
        self.assertNotIn(".prototype.", batch)
        self.assertFalse((STATIC / "structure_s3d_adapter.js").exists())

    def test_structure_semantics_stay_outside_library_boundary(self):
        host = (STATIC / "causal_projection.js").read_text(encoding="utf-8") + (STATIC / "projection_visibility.js").read_text(encoding="utf-8")
        library = "\n".join(path.read_text(encoding="utf-8") for path in LIB.rglob("*.js"))
        self.assertIn("propertyDisplayName", host)
        self.assertIn("activeLinkProperties", host)
        self.assertNotIn("propertyDisplayName", library)
        self.assertNotIn("activeLinkProperties", library)

    def test_render_store_is_a_pure_native_module(self):
        source = (LIB / "render_store.js").read_text(encoding="utf-8")
        for token in ("class RenderStore", "solidBoxes", "outlineBoxes", "lineVertices", "glyphs", "flowPulses"):
            self.assertIn(token, source)
        self.assertIn("export { FloatStore, RenderStore }", source)
        self.assertNotIn("globalThis", source)
        self.assertNotIn("S3D.", source)
        self.assertIn("glyph(center, size, uvRect, color, baselineOffset = 0, billboard = false)", source)
        self.assertIn("billboard ? 1 : 0", source)
        self.assertIn("flow(start, end, scale, color", source)

    def test_webgl_production_renderer_is_native_instanced_and_batched(self):
        source = (LIB / "webgl_batch_renderer.js").read_text(encoding="utf-8")
        self.assertIn("import { RenderStore } from './render_store.js'", source)
        self.assertIn("export { GlyphAtlas, WebGLBatchRenderer }", source)
        self.assertNotIn("globalThis", source)
        self.assertNotIn("S3D.", source)
        self.assertIn("class WebGLBatchRenderer", source)
        self.assertIn("gl.vertexAttribDivisor", source)
        self.assertIn("gl.drawElementsInstanced", source)
        self.assertIn("gl.drawArrays(gl.LINES", source)
        self.assertIn("billboardText(text, center, width, height, color)", source)
        self.assertIn("this.queueText(text, center, width, height, color, false)", source)
        self.assertIn("this.queueText(text, center, width, height, color, true)", source)
        self.assertIn("textRight=mix(vec3(1.0,0.0,0.0),cameraRight,billboard)", source)
        self.assertIn("textUp=mix(vec3(0.0,1.0,0.0),cameraUp,billboard)", source)
        self.assertIn("class GlyphAtlas", source)
        self.assertIn("gl.drawArraysInstanced(gl.TRIANGLE_STRIP", source)
        self.assertIn("drawFlow(data, count, vp, nowSeconds)", source)
        self.assertIn("+ textRight*(baselineOffset + corner.x*size.x)", source)
        self.assertNotIn("property_type_ref", source)
        self.assertNotIn("ruleset_ref", source)

    def test_persistent_gpu_path_is_owned_by_renderer_without_prototype_patch(self):
        source = (LIB / "webgl_batch_renderer.js").read_text(encoding="utf-8")
        for token in ("commitPersistent()", "drawPersistent(", "flushPersistent(", "invalidatePersistent()", "gl.STATIC_DRAW"):
            self.assertIn(token, source)
        self.assertIn("this.stats.uploads = 0", source)
        self.assertIn("gl.uniformMatrix4fv", source)
        self.assertIn("gl.uniform1f(loc.flowTime", source)
        self.assertNotIn(".prototype.", source)
        self.assertNotIn("property_type_ref", source)
        self.assertNotIn("canonicalIndex", source)

    def test_structure_render_bridge_uses_pipeline_backend_and_residency(self):
        source = (STATIC / "structure_render_batch.js").read_text(encoding="utf-8")
        self.assertIn("import { WebGLBatchRenderer } from './webgui/s3d.js'", source)
        self.assertIn("new WebGLBatchRenderer(gl)", source)
        self.assertIn("const batchDrawingBackend = Object.freeze", source)
        self.assertIn("Drawing.setBackend(batchDrawingBackend)", source)
        self.assertIn("dynamicProjectionActive", source)
        self.assertIn("renderer.drawPersistent", source)
        self.assertIn("renderer.flushPersistent", source)
        self.assertIn("context.renderContent(context)", source)
        self.assertIn("StructureRenderPipeline.setBackend('s3d-batch'", source)
        self.assertNotIn("render = function", source)

    def test_removed_frame_cache_does_not_create_parallel_graph_ownership(self):
        runtime = (STATIC / "structure_runtime.js").read_text(encoding="utf-8")
        self.assertFalse((STATIC / "structure_frame_cache.js").exists())
        self.assertIn("function canonicalIndex()", runtime)
        self.assertIn("function linkProperties()", runtime)
        self.assertNotIn("canonicalIndexCached", runtime)

    def test_render_pipeline_is_single_render_composition_owner(self):
        pipeline = (STATIC / "render_pipeline.js").read_text(encoding="utf-8")
        causal = (STATIC / "causal_projection.js").read_text(encoding="utf-8")
        links = (STATIC / "link_projection.js").read_text(encoding="utf-8")
        batch = (STATIC / "structure_render_batch.js").read_text(encoding="utf-8")
        fps = (STATIC / "frame_rate_limit.js").read_text(encoding="utf-8")
        self.assertIn("function renderDispatcher", pipeline)
        self.assertIn("addPass('causal-projection'", causal)
        self.assertIn("addPass('link-projection'", links)
        self.assertIn("setBackend('s3d-batch'", batch)
        self.assertIn("StructureRenderPipeline.setFpsLimit", fps)
        for name, source in {"causal": causal, "links": links, "batch": batch, "fps": fps}.items():
            with self.subTest(name=name):
                self.assertNotIn("render = function", source)
                self.assertNotIn("renderBefore", source)
                self.assertNotIn("renderBase = render", source)

    def test_native_library_assets_are_not_classic_loaded_by_playback_runtime(self):
        playback = (STATIC / "playback_runtime.js").read_text(encoding="utf-8")
        index = (LIB / "index.js").read_text(encoding="utf-8")
        native = (
            "/static/3d/renderer.js", "/static/3d/render_store.js",
            "/static/3d/webgl_batch_renderer.js", "/static/3d/persistent_gpu.js",
            "/static/3d/text_camera_baseline.js", "/static/3d/benchmark.js",
            "/static/3d/benchmark_webgl.js",
        )
        for path in native:
            self.assertNotIn(path, playback)
        self.assertIn("import { FloatStore, RenderStore } from './render_store.js'", index)
        self.assertIn("import { GlyphAtlas, WebGLBatchRenderer } from './webgl_batch_renderer.js'", index)
        self.assertIn("import { BENCHMARK_PRESETS, Benchmark, FrameMetrics } from './benchmark.js'", index)
        self.assertIn("import { WebGLBenchmark } from './benchmark_webgl.js'", index)

    def test_structure_native_assets_are_in_the_single_module_graph(self):
        app = (ROOT / "app.py").read_text(encoding="utf-8")
        bootstrap = (STATIC / "bootstrap.js").read_text(encoding="utf-8")
        html = (STATIC / "structure.html").read_text(encoding="utf-8")
        native_modules = (
            "./structure_render_batch.js", "./structure_benchmark.js", "./benchmark_panel.js",
        )
        self.assertIn('path.startswith("/static/")', app)
        for module in native_modules:
            self.assertTrue((STATIC / module.removeprefix('./')).is_file(), module)
            self.assertIn(f"import '{module}';", bootstrap)
        for removed in ("structure_s3d_adapter.js", "causal_perf.js", "structure_frame_cache.js", "structure_interaction_perf.js"):
            self.assertFalse((STATIC / removed).exists())
        self.assertIn('<script type="module" src="/static/bootstrap.js"></script>', html)

    def test_gpu_microbenchmark_remains_instanced_batched_baseline(self):
        source = (LIB / "benchmark_webgl.js").read_text(encoding="utf-8")
        benchmark = (LIB / "benchmark.js").read_text(encoding="utf-8")
        self.assertIn("nodes: 20000", benchmark)
        self.assertIn("import { Vec3, Mat4 } from './math.js'", source)
        self.assertIn("import { Benchmark, FrameMetrics } from './benchmark.js'", source)
        self.assertIn("gl.drawArraysInstanced", source)
        self.assertIn("gl.vertexAttribDivisor(1, 1)", source)
        self.assertIn("gl.drawArrays(gl.LINES", source)
        self.assertIn("camera-only frame: 0 object uploads", source)
        self.assertNotIn("globalThis", source)

    def test_real_benchmark_builds_normal_structure_nodes_props_events_effects_and_links(self):
        source = (STATIC / "structure_benchmark.js").read_text(encoding="utf-8")
        self.assertIn("workspace.entities = [trigger, ...nodes.map(item => item.entity)]", source)
        self.assertIn("'data', 'RULESET_DATA'", source)
        self.assertIn("'event', 'RULESET_EVENT'", source)
        self.assertIn("'effect', 'RULESET_EFFECT'", source)
        self.assertIn("'RULESET_LINK_EVENT_EFFECT'", source)
        self.assertIn("'RULESET_LINK_EFFECT_TARGET'", source)
        self.assertIn("'RULESET_LINK_EVENT_CAUSE'", source)
        self.assertIn("'RULESET_LINK_DEPENDENCY'", source)
        self.assertNotIn("new S3D.WebGLBenchmark", source)

    def test_real_benchmark_has_left_trigger_entity_and_uses_normal_causal_trigger(self):
        source = (STATIC / "structure_benchmark.js").read_text(encoding="utf-8")
        self.assertIn("const triggerId = 'BENCH_TRIGGER'", source)
        self.assertIn("entity(triggerId, 'TRIGGER', [minX - 5.0, 0, 0]", source)
        self.assertIn("triggerEventRef: 'EVENT_BENCH_TRIGGER'", source)
        self.assertIn("triggerCausalProjection(BENCH.triggerEventRef)", source)
        self.assertIn("RULESET_LINK_EVENT_CAUSE", source)
        self.assertIn("StructureCausalProjection.state.maxDepth", source)

    def test_real_benchmark_is_temporary_and_restores_original_workspace(self):
        source = (STATIC / "structure_benchmark.js").read_text(encoding="utf-8")
        self.assertIn("workspace: state.workspace", source)
        self.assertIn("state.workspace = built.workspace", source)
        self.assertIn("state.workspace = previous.workspace", source)
        self.assertIn("benchmark stopped · workspace restored", source)

    def test_benchmark_is_hidden_in_settings_with_100_to_20k_slider_and_residency_metrics(self):
        panel = (STATIC / "benchmark_panel.js").read_text(encoding="utf-8")
        self.assertIn("document.querySelector('#settings')", panel)
        self.assertIn("S3D Benchmark", panel)
        self.assertIn("min: '100'", panel)
        self.assertIn("max: '20000'", panel)
        self.assertIn("step: '100'", panel)
        self.assertIn("Run real Structure benchmark", panel)
        self.assertIn("STRUCTURE BENCHMARK", panel)
        self.assertIn("GPU resident", panel)
        self.assertIn("resident compiles", panel)
        self.assertIn("upload bytes", panel)
        self.assertIn("camera-only = 0 uploads/frame", panel)
        self.assertNotIn("s3dBenchmarkCanvas", panel)


if __name__ == "__main__":
    unittest.main()
