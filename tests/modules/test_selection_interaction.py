from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"
INTERACTION = (STATIC / "scene_interaction.js").read_text(encoding="utf-8")
APP_STATE = (STATIC / "core" / "app_state.js").read_text(encoding="utf-8")
WORKSPACE = (ROOT / "server" / "workspace.py").read_text(encoding="utf-8")


class ProjectionSelectionInteractionTests(unittest.TestCase):
    def test_projection_selection_is_runtime_only(self):
        self.assertIn("selectedProjectionIds: new Set()", APP_STATE)
        self.assertIn("state.selectedProjectionIds.add(node.projection_id)", INTERACTION)
        self.assertIn("state.activeProjectionInstanceId = node.projection_instance_id || null", INTERACTION)
        self.assertNotIn('"selectedProjectionIds"', WORKSPACE)
        self.assertNotIn('"activeProjectionId"', WORKSPACE)

    def test_modifier_click_toggles_projection_nodes(self):
        self.assertIn("if (sourceNode && (event.ctrlKey || event.shiftKey))", INTERACTION)
        self.assertIn("selectProjectionNode(sourceNode, true)", INTERACTION)
        self.assertIn("selectProjectionNode(sourceNode, false)", INTERACTION)

    def test_ctrl_empty_space_starts_projection_box_selection(self):
        self.assertIn("state.boxSelection = { startX: event.clientX", INTERACTION)
        self.assertIn("projectionNodesInSelectionBox(box)", INTERACTION)
        self.assertIn("toggleProjectionBox(nodes)", INTERACTION)

    def test_gizmo_drag_writes_projection_local_positions(self):
        self.assertIn("function worldDeltaToLocal(instance, worldDelta)", INTERACTION)
        self.assertIn("inverseRotateVector(worldDelta, rotation)", INTERACTION)
        self.assertIn("setHierarchyNodePositions", INTERACTION)
        self.assertNotIn("setHierarchyNodeOffsets", INTERACTION)

    def test_selection_does_not_mutate_canonical_cw_semantics(self):
        for forbidden in (
            "assertWorkspace().entities",
            "owner.properties",
            "property_type_ref",
            "canonicalIndex()",
        ):
            self.assertNotIn(forbidden, INTERACTION)


if __name__ == "__main__":
    unittest.main()
