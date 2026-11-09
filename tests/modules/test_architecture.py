from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"
SERVER = ROOT / "server"


def source(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


class ArchitectureTests(unittest.TestCase):
    def test_browser_has_one_native_module_entry(self):
        html = source("structure.html")
        bootstrap = source("bootstrap.js")
        legacy_html = source("structure3d.html")
        legacy_bootstrap = source("bootstrap3d.js")
        self.assertEqual(html.count("<script"), 1)
        self.assertIn('type="module"', html)
        self.assertIn('/static/bootstrap.js', html)
        self.assertIn("SurfaceHost", bootstrap)
        self.assertIn("Cw2dSurface", bootstrap)
        self.assertIn("activate('cw2d')", bootstrap)
        self.assertNotIn("SsvgSurface", bootstrap)
        self.assertNotIn("/ssvg/", bootstrap)
        self.assertIn("Cw3dSurface", bootstrap)
        self.assertIn('/static/bootstrap3d.js', legacy_html)
        self.assertIn("import './cw_sources.js';", legacy_bootstrap)
        self.assertIn("import './cw_ingress_ui.js';", legacy_bootstrap)
        self.assertIn("import './cw_entity_editor.js';", legacy_bootstrap)

    def test_shared_brand_element_is_reused_by_surfaces(self):
        brand = source("structure_brand.js")
        shell = source("ui_shell.js")
        cw_editor = source("cw/editor2d.js")
        self.assertIn("customElements.define(TAG, StructureBrandElement)", brand)
        self.assertIn("AIGM-LOGO-tight.png", brand)
        self.assertIn("<strong>Structure</strong>", brand)
        self.assertIn("h('structure-brand')", shell)
        self.assertIn("document.createElement('structure-brand')", cw_editor)
        self.assertNotIn("/ssvg/", cw_editor)

    def test_legacy_workspace_semantic_modules_are_physically_absent(self):
        for module in (
            "entity_create_dialog.js",
            "entity_editor.js",
            "canonical_deletion.js",
            "link_authoring.js",
            "event_rule_editor.js",
            "abstraction_library.js",
            "link_projection.js",
            "causal_projection.js",
            "canonical_link_overlay.js",
            "contract_projection_controls.js",
            "self_projection_scene.js",
            "self_projection_renderer_adapter.js",
            "workspace_sources.js",
        ):
            self.assertFalse((STATIC / module).exists(), module)

    def test_legacy_structure_owned_server_authorities_are_physically_absent(self):
        for module in (
            "canonical_marker_reader.py",
            "cw_registry_adapter.py",
            "cw_spec_integrity.py",
            "nodetypes.py",
            "readiness.py",
            "reference_compatibility.py",
            "semantics.py",
            "spec_integrity.py",
            "specification.py",
            "specification_provider.py",
            "provenance.py",
            "starting_scene.py",
            "repository_projection_dispatch.py",
            "repo_structure_tree.py",
            "structure_tree.py",
            "structure_tree_identity.py",
            "directory_hierarchy_projection.py",
            "relation_hierarchy_projection.py",
            "abstraction_boundary.py",
            "aigmos_coverage_projection.py",
            "aigmos_repository_adapter.py",
            "cic_repository_projection.py",
            "cic_repository_projection_dispatch.py",
            "codebase_projection.py",
            "codebase_semantic_analysis.py",
            "cw_implementation_correspondence.py",
        ):
            self.assertFalse((SERVER / module).exists(), module)

    def test_startup_gate_has_no_parallel_structure_specification(self):
        runner = (SERVER / "test_runner.py").read_text(encoding="utf-8")
        self.assertNotIn("server.specification", runner)
        self.assertNotIn("validate_current_structure_specification", runner)
        self.assertIn("implementation conformance gate", runner)

    def test_startup_is_blank_workspace_then_package_chooser(self):
        app = source("app.js")
        controller = source("ui_controller.js")
        server = (ROOT / "app.py").read_text(encoding="utf-8")
        self.assertIn("await loadBlankWorkspace();", app)
        self.assertIn("await StartTemplates.choose();", app)
        self.assertIn("/api/workspace/new", controller)
        self.assertIn('path == "/api/workspace/new"', server)
        self.assertNotIn("/api/starting-scene", server)

    def test_workspace_server_contains_no_canonical_semantic_authority(self):
        workspace = (SERVER / "workspace.py").read_text(encoding="utf-8")
        for forbidden in (
            '"entities"', '"node_types"', '"rulesets"', '"color_spaces"',
            '"specification_ref"', "validate_properties", "validate_node_types", "validate_rulesets",
        ):
            self.assertNotIn(forbidden, workspace)
        self.assertIn('WORKSPACE_VERSION = "1.0.0"', workspace)
        self.assertIn('"projections": []', workspace)
        self.assertIn('"hierarchy_states"', workspace)
        self.assertIn('"node_positions"', workspace)

    def test_client_runtime_exposes_no_workspace_semantic_api(self):
        runtime = source("structure_runtime.js")
        for forbidden in (
            "assertWorkspace().entities", "assertWorkspace().node_types",
            "assertWorkspace().rulesets", "assertWorkspace().color_spaces",
            "canonicalIndex", "linkProperties", "nodeTypeMap", "rulesetMap",
            "colorSpaceMap", "entityForCanonicalRef", "nextId",
        ):
            self.assertNotIn(forbidden, runtime)

    def test_client_workspace_reader_is_projection_state_only(self):
        workspace = source("core/workspace.js")
        for required in (
            "requiredArray(workspace, 'sources'",
            "requiredArray(workspace, 'projections'",
            "requiredObject(workspace, 'camera'",
            "requiredObject(workspace, 'settings'",
        ):
            self.assertIn(required, workspace)
        for forbidden in ("workspace.entities", "workspace.node_types", "workspace.rulesets", "workspace.color_spaces"):
            self.assertNotIn(forbidden, workspace)

    def test_projection_instances_are_workspace_state(self):
        sources = source("cw_sources.js")
        self.assertIn("assertWorkspace().projections.push(instance)", sources)
        self.assertIn("hierarchy_states", sources)
        self.assertIn("node_positions", sources)
        self.assertNotIn("const projectionInstances = new Map", sources)
        self.assertNotIn("hierarchy_node_offsets", sources)

    def test_node_positions_are_absolute_projection_local_coordinates(self):
        sources = source("cw_sources.js")
        interaction = source("scene_interaction.js")
        self.assertIn("function applyHierarchyLocalPositions", sources)
        self.assertIn("store[update.source_projection_id] = vector3(update.position", sources)
        self.assertIn("function localToWorld", sources)
        self.assertIn("function worldDeltaToLocal", interaction)
        self.assertIn("setHierarchyNodePositions", interaction)
        self.assertNotIn("setHierarchyNodeOffsets", interaction)

    def test_projection_transform_is_local_to_world(self):
        sources = source("cw_sources.js")
        body = sources.split("function localToWorld", 1)[1].split("function applyProjectionTransform", 1)[0]
        self.assertIn("transform.scale", body)
        self.assertIn("transform.rotation_deg", body)
        self.assertIn("transform.position", body)
        self.assertNotIn("centroid", body)

    def test_hierarchy_selection_uses_workspace_hierarchy_state(self):
        selector = source("hierarchy_selector.js")
        self.assertIn("instance.hierarchy_ref", selector)
        self.assertIn("setProjectionHierarchy", selector)
        self.assertIn("activeHierarchySelect", selector)
        self.assertNotIn("instance.root_projection_id", selector)
        self.assertNotIn("instance.hierarchy_id", selector)

    def test_package_ingress_is_the_only_active_cw_ingress(self):
        ingress = source("cw_ingress_ui.js")
        shell = source("ui_shell.js")
        sources = source("cw_sources.js")
        self.assertIn("Format/CW.json", ingress)
        self.assertIn("Model/model.cw", ingress)
        self.assertIn("mountProjectionSource", ingress)
        self.assertIn("id: 'addCWSource'", sources)
        self.assertNotIn("id: 'addCWSource'", shell)
        self.assertNotIn("id: 'exportCw'", shell)

    def test_projection_visibility_is_workspace_display_state(self):
        visibility = source("projection_visibility.js")
        self.assertIn("instance.display", visibility)
        self.assertIn("hidden_link_types", visibility)
        self.assertIn("events_visible", visibility)
        self.assertNotIn("assertWorkspace().entities", visibility)
        self.assertNotIn("assertWorkspace().rulesets", visibility)

    def test_cw_projection_is_the_renderer_ir(self):
        scene = source("repository_projection_scene.js")
        self.assertIn("model.kind !== 'cw_projection'", scene)
        self.assertNotIn("repository_projection_model", scene)

    def test_structuretree_requires_explicit_membership_evidence(self):
        scene = source("repository_projection_scene.js")
        self.assertIn("const memberships = Array.isArray(hierarchy.memberships)", scene)
        self.assertNotIn("hierarchy.edges", scene)
        self.assertNotIn("fallbackHierarchyIndex", scene)

    def test_projection_composition_uses_workspace_projection_display_state(self):
        composition = source("projection_composition.js")
        self.assertIn("instance?.display?.collapse_equal", composition)
        self.assertNotIn("instance?.collapse_equal", composition)

    def test_function_call_is_same_owner_only_not_globally_forbidden(self):
        semantics = (SERVER / "cw_package_semantics.py").read_text(encoding="utf-8")
        causal = source("causal_semantics.js")
        self.assertIn('link_type == "function_call"', semantics)
        self.assertIn("function_call must remain inside one owning Entity", semantics)
        self.assertIn("'function_call'", causal)
        self.assertNotIn("cross-Entity Function invocation", causal)


if __name__ == "__main__":
    unittest.main()
