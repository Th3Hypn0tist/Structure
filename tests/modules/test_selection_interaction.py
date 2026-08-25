from __future__ import annotations

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INTERACTION_SOURCE = (ROOT / "static" / "scene_interaction.js").read_text(encoding="utf-8")
RUNTIME_SOURCE = (ROOT / "static" / "structure_runtime.js").read_text(encoding="utf-8")
SELECTION_SOURCE = (ROOT / "static" / "core" / "selection.js").read_text(encoding="utf-8")
WORKSPACE_SOURCE = (ROOT / "server" / "workspace.py").read_text(encoding="utf-8")


class SelectionInteractionTests(unittest.TestCase):
    def mouse_down_source(self) -> str:
        return INTERACTION_SOURCE.split("canvas.addEventListener('mousedown', event => {", 1)[1].split("window.addEventListener('mouseup'", 1)[0]

    def test_selection_is_runtime_state_with_one_toggle_operation(self):
        self.assertIn("selected: new Set()", (ROOT / "static" / "core" / "app_state.js").read_text(encoding="utf-8"))
        self.assertIn("function toggle(selection, activeEntityId, ids)", SELECTION_SOURCE)
        self.assertIn("if (next.has(id)) next.delete(id)", SELECTION_SOURCE)
        self.assertIn("next.add(id)", SELECTION_SOURCE)
        self.assertIn("normalizeActive(next, active)", SELECTION_SOURCE)
        self.assertIn("Selection.toggle(state.selected, state.activeEntityId, ids)", RUNTIME_SOURCE)
        self.assertNotIn("assertWorkspace().selected", SELECTION_SOURCE + RUNTIME_SOURCE)

    def test_modifier_node_binding_uses_toggle_selection_before_gizmo(self):
        mouse_down = self.mouse_down_source()
        modifier = "if (!state.linkSource && entity && (event.ctrlKey || event.shiftKey))"
        self.assertIn(modifier, mouse_down)
        modifier_branch = mouse_down.split(modifier, 1)[1].split("const axis = gizmoAxisHit", 1)[0]
        self.assertIn("toggleSelection(entity.id)", modifier_branch)
        self.assertIn("return", modifier_branch)
        self.assertLess(mouse_down.index(modifier), mouse_down.index("const axis = gizmoAxisHit"))

    def test_ctrl_empty_space_starts_box_selection_instead_of_pan(self):
        mouse_down = self.mouse_down_source()
        empty_branch = mouse_down.split("if (!entity)", 1)[1].split("if (event.ctrlKey || event.shiftKey)", 1)[0]
        self.assertRegex(empty_branch, re.compile(r"if\s*\(\s*event\.ctrlKey\s*\)", re.S))
        self.assertIn("state.boxSelection = { startX: event.clientX, startY: event.clientY, currentX: event.clientX, currentY: event.clientY }", empty_branch)
        self.assertLess(empty_branch.index("state.boxSelection ="), empty_branch.index("state.pan ="))

    def test_box_result_uses_same_toggle_operation_and_never_replaces_selection(self):
        mouseup = INTERACTION_SOURCE.split("window.addEventListener('mouseup', event => {", 1)[1].split("window.addEventListener('mousemove'", 1)[0]
        self.assertIn("const ids = entitiesInSelectionBox(box).map(entity => entity.id)", mouseup)
        self.assertIn("toggleSelection(ids)", mouseup)
        self.assertNotIn("setSelection(ids)", mouseup)
        self.assertNotIn("clearSelection()", mouseup.split("if (state.boxSelection)", 1)[1].split("if (state.pan)", 1)[0])

    def test_box_membership_is_projected_visible_node_center(self):
        box = INTERACTION_SOURCE.split("function entitiesInSelectionBox(box)", 1)[1].split("function beginOrbit", 1)[0]
        self.assertIn("visibleEntityIds()", box)
        self.assertIn("project(entity.position, vp)", box)
        self.assertIn("center[0] >= left", box)
        self.assertIn("center[1] >= top", box)

    def test_selection_state_is_not_persisted_in_workspace_schema(self):
        self.assertNotIn('"selected"', WORKSPACE_SOURCE)
        self.assertNotIn('"boxSelection"', WORKSPACE_SOURCE)


if __name__ == "__main__":
    unittest.main()
