from __future__ import annotations

import re
import unittest
from pathlib import Path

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
        html, bootstrap, shell, runtime, sdom = map(source, ("structure.html", "bootstrap.js", "ui_shell.js", "structure_runtime.js", "webgui/sdom.js"))
        scripts = re.findall(r'<script[^>]+>', html)
        self.assertEqual(len(scripts), 1)
        self.assertIn('type="module"', scripts[0])
        self.assertIn('src="/static/bootstrap.js"', scripts[0])
        self.assertIn("import './ui_shell.js';", bootstrap)
        self.assertIn("import { SDOM } from './webgui/sdom.js'", shell)
        self.assertIn("import { SDOM } from './webgui/sdom.js'", runtime)
        self.assertIn("import { Vec3, Mat4 } from './webgui/s3d.js'", runtime)
        self.assertIn("const ui = SDOM", shell)
        for tag in ("<button", "<input", "<select", "<textarea", "<aside", "<header", "<canvas"):
            self.assertNotIn(tag, html)
        self.assertIn("export const SDOM", sdom)
        self.assertNotIn("S3D", sdom)

    def test_structure_ui_features_do_not_create_parallel_dom(self):
        files = (
            "ui_shell.js", "entity_create_dialog.js", "app.js", "ui_controller.js",
            "scene_view.js", "scene_interaction.js", "entity_editor.js",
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
        style, ui, components = map(source, ("style.css", "ui.css", "components.css"))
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
        for token in ("updateButtons = function", "inspect = function", "clearLink = function", "openLinkTypePopup =", "createLink =", "UpdateButtonsBase", "InspectBase", "ClearLinkBase"):
            self.assertNotIn(token, links)
        self.assertIn("export const StructureLinkAuthoring", links)
        self.assertIn("registerService('linkAuthoring', StructureLinkAuthoring)", links)
        self.assertNotIn("window.StructureLinkAuthoring", links)

    def test_client_canonical_index_reads_entities_and_properties_without_parallel_model(self):
        runtime = source("structure_runtime.js")
        self.assertIn("function canonicalIndex()", runtime)
        self.assertIn("for (const entity of assertWorkspace().entities)", runtime)
        self.assertIn("for (const property of entity.properties)", runtime)
        self.assertNotIn("canonicalEntities", runtime)
        self.assertNotIn("semanticGraph", runtime)

    def test_event_editor_writes_canonical_properties_and_links(self):
        event_editor = source("event_rule_editor.js")
        for token in ("subject.owner.properties.push", "property_type_ref: 'link'", "property_type_ref: 'effect'", "ruleset.semantic_roles"):
            self.assertIn(token, event_editor)
        for pattern in ("eventRules =", "eventEffects =", "eventGraph =", "eventModel ="):
            self.assertNotIn(pattern, event_editor)

    def test_type_editor_writes_entity_type_ref_from_nodetypes(self):
        editor, ui, shell = map(source, ("entity_editor.js", "ui_controller.js", "ui_shell.js"))
        self.assertIn("entity.entity_type_ref = typeRef || null", editor)
        self.assertIn("assertWorkspace().node_types", ui)
        self.assertIn("id: 'entityType'", shell)
        self.assertNotIn("property_type_ref: 'type'", editor)
        self.assertNotIn("RULESET_TYPE", editor)

    def test_semantic_export_boundary_includes_nodetypes_and_excludes_view_runtime(self):
        export = source("abstraction_library.js")
        body = export.split("function canonicalSemanticPayload()", 1)[1].split("function cwExportDocument()", 1)[0]
        for token in ("entities: structuredClone(source.entities)", "node_types: structuredClone(source.node_types)", "rulesets: structuredClone(source.rulesets)", "color_spaces: structuredClone(source.color_spaces)"):
            self.assertIn(token, body)
        for forbidden in ("camera", "settings", "runtime", "projection", "playback"):
            self.assertNotIn(forbidden, body)

    def test_scene_semantic_objects_are_world_space_not_dom_instances(self):
        causal, links, scene = map(source, ("causal_projection.js", "link_projection.js", "scene_renderer.js"))
        for token in ("drawBox", "drawLine", "drawSceneText3D"):
            self.assertIn(token, causal)
        self.assertIn("drawBox", links)
        self.assertIn("drawLine", links)
        self.assertIn("gl.drawArrays", scene)
        for semantic_source in (causal, links):
            self.assertNotIn("createElementNS", semantic_source)
            self.assertNotIn("document.createElement('button')", semantic_source)

    def test_only_entity_names_are_camera_facing_text(self):
        causal = source("causal_projection.js")
        projection = causal.split("function drawSceneProjection3D()", 1)[1].split("function hitSceneTarget", 1)[0]
        self.assertIn("drawBillboardText3D(entity.name", projection)
        self.assertNotIn("drawSceneText3D(entity.name", projection)
        self.assertIn("drawSceneText3D(propertyDisplayName(row.property, entity)", projection)
        self.assertIn("drawSceneText3D(`${row.item.propertyType.toUpperCase()}", projection)
        self.assertEqual(projection.count("drawBillboardText3D("), 1)

    def test_drawing_boundary_distinguishes_surface_and_billboard_text(self):
        drawing, direct, batch = map(source, ("drawing.js", "scene_renderer.js", "structure_render_batch.js"))
        self.assertIn("text: (...args) => assertBackend().text(...args)", drawing)
        self.assertIn("billboardText: (...args) => assertBackend().billboardText(...args)", drawing)
        self.assertIn("billboardText(text, center, width, height", direct)
        self.assertIn("billboardText: (...args) => renderer.billboardText(...args)", batch)

    def test_projection_derives_events_properties_and_functions_from_canonical_property_type(self):
        causal = source("causal_projection.js")
        for token in (
            "property.property_type_ref === 'event'",
            "item.propertyType",
            "['link', 'event', 'function'].includes",
            "item.propertyType !== 'function'",
            "ProjectionLanguage.propertyPanelLayout",
            "ProjectionLanguage.functionFoldLayout",
        ):
            self.assertIn(token, causal)
        self.assertNotIn("propsData", causal)
        self.assertNotIn("eventsData", causal)

    def test_event_io_uses_shared_directional_socket_policy(self):
        causal = source("causal_projection.js")
        projection = source("projection_language.js")
        self.assertIn("ProjectionLanguage.eventSocketRowLayout", causal)
        socket_policy = projection.split("function eventSocketRowLayout", 1)[1].split("function typedSocketRows", 1)[0]
        for token in (
            "inCenter: [node.position[0], topY",
            "outCenter: [node.position[0], bottomY",
            "node.position[1] + node.half_size[1] + gap",
            "node.position[1] - node.half_size[1] - gap",
            "ordinary * 1.22",
            "ordering_priority: 0",
        ):
            self.assertIn(token, socket_policy)
        self.assertNotIn("outCenter: [node.position[0], topY", socket_policy)
        self.assertNotIn("inCenter: [node.position[0], bottomY", socket_policy)
        for token in ("drawSceneText3D('Event in'", "drawSceneText3D('Event out'", "row.inAnchor", "row.outAnchor", "propsCenter[1]"):
            self.assertNotIn(token, causal)

    def test_generic_link_sockets_ignore_side_property_panel_geometry(self):
        links = source("link_projection.js")
        self.assertNotIn("propertyGroups", links)
        self.assertNotIn("propsListLayout", links)
        self.assertNotIn("propertyBoxBottom", links)
        self.assertIn("placeRow(entity, typed.bottom, entity.position[1] - nodeHalfSize() - gap)", links)

    def test_structuretree_hierarchy_requires_explicit_membership_evidence(self):
        repository = source("repository_projection_scene.js")
        self.assertIn("function hierarchyIndexFor(model, hierarchy)", repository)
        self.assertIn("const memberships = Array.isArray(hierarchy.memberships)", repository)
        self.assertNotIn("hierarchy.edges", repository)
        self.assertIn("function traversalDepths(index, projectionId, hierarchyDepth)", repository)
        self.assertIn("item?.hierarchy_id === 'structure_tree'", repository)
        for forbidden in (
            "FALLBACK_HIERARCHY_ID",
            "hasFallbackStructure",
            "fallbackHierarchyIndex",
            "virtual: true",
            "['contains', 'owns_property', 'hierarchy', 'containment'].includes(link.link_kind)",
            "Number(node?.layout_slot?.depth)",
        ):
            self.assertNotIn(forbidden, repository)

    def test_event_trace_is_derived_only_from_canonical_links(self):
        causal = source("causal_projection.js")
        for token in ("canonicalLinks()", "buildCausalGraph", "currentEvents: []", "trace.graph.edges", "EVENT_TRACE_COLORS", "drawTransientTraceRoute"):
            self.assertIn(token, causal)
        self.assertNotIn("syntheticEdge", causal)
        self.assertNotIn("inferredRoute", causal)

    def test_event_sequence_is_predecessor_driven_not_depth_driven(self):
        semantics = source("causal_semantics.js")
        scheduler = semantics.split("function causalEdgeSchedules(graph, timing)", 1)[1].split("export {", 1)[0]
        for token in ("bestReady", "current.readyAt", "const start = forwardReadyAt + branchIndex * timing.branch", "const nextAt = effectEnd + (targetIsEvent ? timing.next : 0)", "bestReady.set(edge.to, nextAt)", "edges.sort((a, b) => edgeOrder.get(a.id) - edgeOrder.get(b.id))"):
            self.assertIn(token, scheduler)
        self.assertNotIn("edge.depth", scheduler)
        self.assertNotIn("generationStart", scheduler)

    def test_event_route_aggregation_cannot_teleport_trace_progress(self):
        causal = source("causal_projection.js")
        renderer = causal.split("function drawTransientTraceRoute", 1)[1].split("function drawFunctionFold", 1)[0]
        for token in ("state.active", "schedule.start", "schedule.order", "drawLine(route.start, endpoint"):
            self.assertIn(token, renderer)
        self.assertNotIn("Math.max(furthest", renderer)
        self.assertNotIn("furthest =", renderer)

    def test_event_activation_is_bounded_to_target_window(self):
        causal = source("causal_projection.js")
        playback_state = causal.split("function causalPlaybackState", 1)[1].split("function ensureIncoming", 1)[0]
        activation = causal.split("function activeTraceForRef", 1)[1].split("function syncPlaybackBoundaryProvider", 1)[0]
        self.assertIn("localElapsed >= schedule.arrival && localElapsed < schedule.effectEnd", playback_state)
        self.assertIn("causalPlaybackState(schedule, local).targetActive", activation)
        self.assertNotIn("local < reached", activation)

    def test_event_playback_state_is_runtime_not_server_semantics(self):
        playback = source("playback_runtime.js")
        semantics = (SERVER / "semantics.py").read_text(encoding="utf-8")
        for field in ("event_activation_duration", "effect_travel_duration", "target_effect_duration", "next_event_delay", "branch_delay", "completion_hold", "fade_out_duration", "playback_speed"):
            self.assertIn(field, playback)
            self.assertNotIn(field, semantics)
        self.assertIn("stepPlayback", playback)
        self.assertIn("setPlaybackPaused", playback)

    def test_projection_visibility_filters_view_without_rewriting_canonical_properties(self):
        projection = source("projection_visibility.js")
        for token in ("function activeLinkProperties()", "linkProperties()", "hidden_link_types"):
            self.assertIn(token, projection)
        self.assertNotIn(".properties =", projection)
        self.assertNotIn("splice(", projection)
        self.assertNotIn("push({", projection)

    def test_generic_visual_aggregation_key_retains_link_type(self):
        self.assertIn("${parentEntity.id}\\u0000${childEntity.id}\\u0000${linkType}", source("projection_visibility.js"))

    def test_dependency_projection_flows_from_dependent_top_to_dependency_bottom(self):
        links = source("link_projection.js")
        direction = links.split("function structuralLinkDirection(property)", 1)[1].split("function linkProjectionRgb", 1)[0]
        self.assertIn("value.link_type_ref === 'dependency'", direction)
        self.assertIn("sourceRef: value.child_ref", direction)
        self.assertIn("targetRef: value.parent_ref", direction)
        self.assertIn("sourceSide: 'top'", direction)
        self.assertIn("targetSide: 'bottom'", direction)
        self.assertNotIn("sourceRef: value.parent_ref, targetRef: value.child_ref", direction)

    def test_app_is_thin_bootstrap_and_features_import_their_owners(self):
        app = source("app.js")
        self.assertLessEqual(len(app.splitlines()), 20)
        self.assertIn("from './ui_controller.js'", app)
        self.assertIn("from './scene_interaction.js'", app)
        feature_sources = "\n".join(path.read_text(encoding="utf-8") for path in STATIC.glob("*.js") if path.name != "bootstrap.js")
        self.assertNotIn("from './app.js'", feature_sources)

    def test_no_silent_client_or_server_semantic_compatibility_layer(self):
        server_sources = "\n".join((SERVER / name).read_text(encoding="utf-8") for name in ("workspace.py", "semantics.py", "abstractions.py"))
        self.assertNotIn(".setdefault(", server_sources)
        client_sources = "\n".join(source(name) for name in ("app.js", "ui_controller.js", "entity_editor.js", "event_rule_editor.js"))
        for legacy in ("ensureWorkspace", "DEFAULT_RULESETS", "DEFAULT_COLOR_SPACES", "RULESET_TYPE", "property_type_ref: 'type'"):
            self.assertNotIn(legacy, client_sources)


if __name__ == "__main__":
    unittest.main()
