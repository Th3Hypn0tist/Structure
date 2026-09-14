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
        self.assertEqual(html.count("<script"), 1)
        self.assertIn('type="module"', html)
        self.assertIn('/static/bootstrap.js', html)
        self.assertIn("import './cw_sources.js';", bootstrap)
        self.assertIn("import './cw_ingress_ui.js';", bootstrap)
        self.assertIn("import './cw_entity_editor.js';", bootstrap)

    def test_legacy_workspace_semantic_authoring_is_not_bootstrapped(self):
        bootstrap = source("bootstrap.js")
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
        ):
            self.assertNotIn(f"import './{module}';", bootstrap)

    def test_workspace_server_contains_no_canonical_semantic_authority(self):
        workspace = (SERVER / "workspace.py").read_text(encoding="utf-8")
        for forbidden in (
            '"entities"',
            '"node_types"',
            '"rulesets"',
            '"color_spaces"',
            '"specification_ref"',
            "validate_properties",
            "validate_node_types",
            "validate_rulesets",
        ):
            self.assertNotIn(forbidden, workspace)
        self.assertIn('WORKSPACE_VERSION = "1.0.0"', workspace)
        self.assertIn('"projections": []', workspace)
        self.assertIn('"hierarchy_states"', workspace)
        self.assertIn('"node_positions"', workspace)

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
        sources = source("cw_sources.js")
        self.assertIn("Format/CW.json", ingress)
        self.assertIn("Model/model.cw", ingress)
        self.assertIn("mountProjectionSource", ingress)
        for forbidden in ("function projectFiles", "function addCW", "CW_SUFFIX", "workspaceCWPicker"):
            self.assertNotIn(forbidden, sources)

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

    def test_ui_has_no_legacy_workspace_semantic_controls(self):
        shell = source("ui_shell.js")
        for forbidden in (
            "id: 'addEntity'",
            "id: 'deleteEntity'",
            "id: 'addLink'",
            "id: 'addEvent'",
            "id: 'rulesetView'",
            "id: 'publishAbstraction'",
            "id: 'mountAbstraction'",
        ):
            self.assertNotIn(forbidden, shell)
        for required in ("id: 'newWorkspace'", "id: 'save'", "id: 'load'", "id: 'exportCw'", "id: 'settingsButton'"):
            self.assertIn(required, shell)

    def test_no_function_call_link_primitive_returns(self):
        for path in (SERVER / "cw_projection.py", STATIC / "cw_sources.js", STATIC / "repository_projection_renderer.js"):
            self.assertNotIn("function_call", path.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
