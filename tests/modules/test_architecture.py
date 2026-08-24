from __future__ import annotations

import re
import unittest
from pathlib import Path

from cw_oracle import CW_EVENT_IO_POINT_SCALE

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"
SERVER = ROOT / "server"


def source(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


class ArchitectureTests(unittest.TestCase):
    def test_static_assets_are_served_from_one_safe_root(self):
        html = source("structure.html")
        app = (ROOT / "app.py").read_text(encoding="utf-8")
        self.assertIn('/static/bootstrap.js', html)
        self.assertTrue((STATIC / "bootstrap.js").is_file())
        self.assertIn('path.startswith("/static/")', app)
        self.assertIn('safe_asset_path(STATIC_DIR', app)
        self.assertIn('os.path.commonpath([root, candidate]) != root', app)
        self.assertNotIn('STATIC = {', app)

    def test_html_has_one_native_module_entry_and_application_dom_is_sdom_owned(self):
        html = source("structure.html")
        bootstrap = source("bootstrap.js")
        shell = source("ui_shell.js")
        sdom = source("sdom.js")
        scripts = re.findall(r'<script[^>]+>', html)
        self.assertEqual(len(scripts), 1)
        self.assertIn('type="module"', scripts[0])
        self.assertIn('src="/static/bootstrap.js"', scripts[0])
        self.assertIn("import './sdom.js';", bootstrap)
        self.assertIn("'./ui_shell.js'", bootstrap)
        for tag in ("<button", "<input", "<select", "<textarea", "<aside", "<header", "<canvas"):
            self.assertNotIn(tag, html)
        self.assertIn("export const SDOM", sdom)
        self.assertIn("globalThis.SDOM = SDOM", sdom)
        self.assertIn("const ui = window.SDOM", shell)
        self.assertNotIn("S3D", sdom)

    def test_structure_ui_features_do_not_create_parallel_dom(self):
        files = (
            "ui_shell.js", "entity_create_dialog.js", "app.js", "entity_editor.js",
            "event_rule_editor.js", "canonical_deletion.js", "link_authoring.js",
            "abstraction_library.js", "projection_visibility.js", "progress.js",
        )
        for name in files:
            text = source(name)
            with self.subTest(name=name):
                self.assertNotIn("document.createElement(", text)
                self.assertNotIn(".innerHTML", text)
                self.assertNotIn("document.createElement('style')", text)
                self.assertNotIn('document.createElement("style")', text)

    def test_legacy_popup_and_dom_scene_projection_css_is_gone(self):
        style = source("style.css")
        ui = source("ui.css")
        components = source("components.css")
        for legacy in (".popup{", ".popup-card", ".entity-create-card", ".entity-create-actions", ".entity-create-description", ".event-button", "#causalLines", "#causalNodes", ".property-panel", ".property-row"):
            self.assertNotIn(legacy, style)
        self.assertIn('[data-ui="dialog"]', ui)
        self.assertIn('.popup-buttons', components)
        self.assertIn('.canonical-link-delete', components)
        self.assertIn('#structureProgress', components)

    def test_s3d_has_no_sdom_dependency(self):
        for path in (STATIC / "3d").rglob("*.js"):
            with self.subTest(path=path.relative_to(STATIC)):
                self.assertNotIn("SDOM", path.read_text(encoding="utf-8"))

    def test_link_authoring_does_not_monkey_patch_other_modules(self):
        links = source("link_authoring.js")
        for token in (
            "updateButtons = function", "inspect = function", "clearLink = function",
            "openLinkTypePopup =", "createLink =", "UpdateButtonsBase", "InspectBase", "ClearLinkBase",
        ):
            self.assertNotIn(token, links)
        self.assertIn("window.StructureLinkAuthoring", links)

    def test_client_canonical_index_reads_entities_and_properties_without_parallel_model(self):
        app = source("app.js")
        self.assertIn("function canonicalIndex()", app)
        self.assertIn("for (const entity of assertWorkspace().entities)", app)
        self.assertIn("for (const property of entity.properties)", app)
        self.assertNotIn("canonicalEntities", app)
        self.assertNotIn("semanticGraph", app)

    def test_event_editor_writes_canonical_properties_and_links(self):
        event_editor = source("event_rule_editor.js")
        self.assertIn("subject.owner.properties.push", event_editor)
        self.assertIn("property_type_ref: 'link'", event_editor)
        self.assertIn("property_type_ref: 'effect'", event_editor)
        self.assertIn("ruleset.semantic_roles", event_editor)
        for pattern in ("eventRules =", "eventEffects =", "eventGraph =", "eventModel ="):
            self.assertNotIn(pattern, event_editor)

    def test_type_editor_writes_entity_type_ref_from_nodetypes(self):
        editor = source("entity_editor.js")
        app = source("app.js")
        shell = source("ui_shell.js")
        self.assertIn("entity.entity_type_ref = typeRef || null", editor)
        self.assertIn("assertWorkspace().node_types", app)
        self.assertIn("id: 'entityType'", shell)
        self.assertNotIn("property_type_ref: 'type'", editor)
        self.assertNotIn("RULESET_TYPE", editor)

    def test_semantic_export_boundary_includes_nodetypes_and_excludes_view_runtime(self):
        export = source("abstraction_library.js")
        semantic_body = export.split("function canonicalSemanticPayload()", 1)[1].split("function cwExportDocument()", 1)[0]
        self.assertIn("entities: structuredClone(source.entities)", semantic_body)
        self.assertIn("node_types: structuredClone(source.node_types)", semantic_body)
        self.assertIn("rulesets: structuredClone(source.rulesets)", semantic_body)
        self.assertIn("color_spaces: structuredClone(source.color_spaces)", semantic_body)
        for forbidden in ("camera", "settings", "runtime", "projection", "playback"):
            self.assertNotIn(forbidden, semantic_body)

    def test_scene_semantic_objects_are_world_space_not_dom_instances(self):
        causal = source("causal_projection.js")
        links = source("link_projection.js")
        scene = source("scene_ui_3d.js")
        self.assertIn("drawBox", causal)
        self.assertIn("drawLine", causal)
        self.assertIn("drawBox", links)
        self.assertIn("drawLine", links)
        self.assertIn("drawSceneText3D", causal)
        self.assertIn("gl.drawArrays", scene)
        for semantic_source in (causal, links):
            self.assertNotIn("createElementNS", semantic_source)
            self.assertNotIn("document.createElement('button')", semantic_source)
            self.assertNotIn('document.createElement("button")', semantic_source)

    def test_projection_derives_props_and_events_from_canonical_property_type(self):
        causal = source("causal_projection.js")
        self.assertIn("property.property_type_ref === 'event'", causal)
        self.assertIn("item.propertyType", causal)
        self.assertIn("['link', 'event'].includes", causal)
        self.assertNotIn("propsData", causal)
        self.assertNotIn("eventsData", causal)

    def test_event_io_is_one_tiny_shared_point_pair_per_entity_layout(self):
        causal = source("causal_projection.js")
        expected = f"const pointHalf = nodeHalf * {CW_EVENT_IO_POINT_SCALE:.2f}".rstrip("0")
        self.assertRegex(causal, r"const\s+pointHalf\s*=\s*nodeHalf\s*\*\s*(?:0?\.10|0?\.1)\s*;")
        self.assertIn("inCenter:", causal)
        self.assertIn("outCenter:", causal)
        self.assertIn("propsCenter[1]", causal)
        self.assertNotIn("drawSceneText3D('Event in'", causal)
        self.assertNotIn("drawSceneText3D('Event out'", causal)
        self.assertNotIn("row.inAnchor", causal)
        self.assertNotIn("row.outAnchor", causal)
        self.assertTrue(expected.startswith("const pointHalf"))

    def test_event_trace_is_derived_only_from_canonical_links(self):
        causal = source("causal_projection.js")
        self.assertIn("canonicalLinks()", causal)
        self.assertIn("buildCausalGraph", causal)
        self.assertIn("currentEvents: []", causal)
        self.assertIn("trace.graph.edges", causal)
        self.assertIn("EVENT_TRACE_COLORS", causal)
        self.assertIn("drawTransientTraceRoute", causal)
        self.assertNotIn("syntheticEdge", causal)
        self.assertNotIn("inferredRoute", causal)

    def test_event_sequence_is_predecessor_driven_not_depth_driven(self):
        causal = source("causal_projection.js")
        scheduler = causal.split("function causalEdgeSchedules(graph)", 1)[1].split("function causalPlaybackBoundariesForTrace", 1)[0]
        self.assertIn("bestReady", scheduler)
        self.assertIn("current.readyAt", scheduler)
        self.assertIn("const start = current.readyAt + branchIndex * timing.branch", scheduler)
        self.assertIn("const nextAt = effectEnd + timing.next", scheduler)
        self.assertIn("bestReady.set(edge.to, nextAt)", scheduler)
        self.assertIn("edges.sort((a, b) => edgeOrder.get(a.id) - edgeOrder.get(b.id))", scheduler)
        self.assertNotIn("edge.depth", scheduler)
        self.assertNotIn("generationStart", scheduler)

    def test_event_route_aggregation_cannot_teleport_trace_progress(self):
        causal = source("causal_projection.js")
        renderer = causal.split("function drawTransientTraceRoute", 1)[1].split("function activeTraceForRef", 1)[0]
        self.assertIn("state.active", renderer)
        self.assertIn("schedule.start", renderer)
        self.assertIn("schedule.order", renderer)
        self.assertIn("drawLine(route.start, endpoint", renderer)
        self.assertNotIn("Math.max(furthest", renderer)
        self.assertNotIn("furthest =", renderer)

    def test_event_activation_is_bounded_to_target_window(self):
        causal = source("causal_projection.js")
        activation = causal.split("function activeTraceForRef", 1)[1].split("function drawSceneProjection3D", 1)[0]
        self.assertIn("state.targetActive", activation)
        self.assertIn("local < playbackApi().timingMs().activation", activation)
        self.assertNotIn("local < reached", activation)

    def test_event_playback_state_is_runtime_not_server_semantics(self):
        playback = source("playback_runtime.js")
        semantics = (SERVER / "semantics.py").read_text(encoding="utf-8")
        timing_fields = (
            "event_activation_duration", "effect_travel_duration", "target_effect_duration",
            "next_event_delay", "branch_delay", "completion_hold", "fade_out_duration", "playback_speed",
        )
        for field in timing_fields:
            self.assertIn(field, playback)
            self.assertNotIn(field, semantics)
        self.assertIn("stepPlayback", playback)
        self.assertIn("setPlaybackPaused", playback)

    def test_projection_visibility_filters_view_without_rewriting_canonical_properties(self):
        projection = source("projection_visibility.js")
        self.assertIn("function activeLinkProperties()", projection)
        self.assertIn("linkProperties()", projection)
        self.assertIn("hidden_link_types", projection)
        self.assertNotIn(".properties =", projection)
        self.assertNotIn("splice(", projection)
        self.assertNotIn("push({", projection)

    def test_generic_visual_aggregation_key_retains_link_type(self):
        projection = source("projection_visibility.js")
        self.assertIn("${parentEntity.id}\\u0000${childEntity.id}\\u0000${linkType}", projection)

    def test_no_silent_client_or_server_semantic_compatibility_layer(self):
        server_sources = "\n".join((SERVER / name).read_text(encoding="utf-8") for name in ("workspace.py", "semantics.py", "abstractions.py"))
        self.assertNotIn(".setdefault(", server_sources)
        client_sources = "\n".join(source(name) for name in ("app.js", "entity_editor.js", "event_rule_editor.js"))
        for legacy in ("ensureWorkspace", "DEFAULT_RULESETS", "DEFAULT_COLOR_SPACES", "RULESET_TYPE", "property_type_ref: 'type'"):
            self.assertNotIn(legacy, client_sources)


if __name__ == "__main__":
    unittest.main()
