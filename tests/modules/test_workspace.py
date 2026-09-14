from __future__ import annotations

import copy
import tempfile
import unittest
from pathlib import Path

from server.workspace import DEFAULT_WORKSPACE, WORKSPACE_VERSION, WorkspaceStore

ROOT_NODE = "source:cw:demo:cw:entity:root"
CHILD_NODE = "source:cw:demo:cw:entity:child"
ABS_ROOT_NODE = "source:cw:demo:cw:abstraction:demo"


class WorkspaceTests(unittest.TestCase):
    def validate(self, workspace):
        return WorkspaceStore("unused")._validate(workspace)

    def projection_workspace(self):
        workspace = copy.deepcopy(DEFAULT_WORKSPACE)
        workspace["sources"] = [{
            "id": "cw:demo",
            "name": "Demo",
            "transport": "cw",
            "origin": "Demo",
            "read_only": False,
            "visible": True,
        }]
        workspace["projections"] = [{
            "id": "projection:cw:demo:primary",
            "source_id": "cw:demo",
            "hierarchy_ref": "structure_tree",
            "dimensionality": "3d",
            "view_mode": "semantic_space",
            "transform": {
                "position": [10, 2, -3],
                "rotation_deg": [0, 90, 0],
                "scale": [1, 1, 1],
            },
            "hierarchy_states": {
                "structure_tree": {
                    "root_ref": ROOT_NODE,
                    "depth": 8,
                    "node_positions": {
                        ROOT_NODE: [0, 0, 0],
                        CHILD_NODE: [3, 2, 0],
                    },
                },
                "#ABS:demo": {
                    "root_ref": ABS_ROOT_NODE,
                    "depth": None,
                    "node_positions": {
                        ROOT_NODE: [-4, 1, 0],
                        CHILD_NODE: [5, 1, 0],
                    },
                },
            },
            "display": {
                "hidden_link_types": {},
                "events_visible": True,
                "vertical_sort": "structure_tree",
                "collapse_equal": False,
            },
            "visible": True,
            "order": 0,
        }]
        return workspace

    def test_default_workspace_is_projection_state_only(self):
        workspace = self.validate(copy.deepcopy(DEFAULT_WORKSPACE))
        self.assertEqual(workspace["version"], "1.0.0")
        self.assertEqual(workspace["sources"], [])
        self.assertEqual(workspace["projections"], [])
        for forbidden in ("specification_ref", "entities", "node_types", "rulesets", "color_spaces"):
            self.assertNotIn(forbidden, workspace)

    def test_workspace_round_trip_preserves_projection_state(self):
        workspace = self.projection_workspace()
        original = copy.deepcopy(workspace)
        with tempfile.TemporaryDirectory() as directory:
            store = WorkspaceStore(str(Path(directory) / "workspace.json"))
            saved = store.save(workspace)
            loaded = store.load()
        self.assertEqual(saved, original)
        self.assertEqual(loaded, original)

    def test_projection_node_positions_are_absolute_local_positions_per_hierarchy(self):
        workspace = self.validate(self.projection_workspace())
        projection = workspace["projections"][0]
        structure = projection["hierarchy_states"]["structure_tree"]["node_positions"]
        abstraction = projection["hierarchy_states"]["#ABS:demo"]["node_positions"]
        self.assertEqual(structure[CHILD_NODE], [3.0, 2.0, 0.0])
        self.assertEqual(abstraction[CHILD_NODE], [5.0, 1.0, 0.0])
        self.assertNotEqual(structure[CHILD_NODE], abstraction[CHILD_NODE])
        self.assertEqual(projection["transform"]["position"], [10.0, 2.0, -3.0])
        self.assertNotIn("#FILE:child", structure)

    def test_projection_display_state_is_persisted_per_projection(self):
        workspace = self.projection_workspace()
        display = workspace["projections"][0]["display"]
        display["hidden_link_types"] = {"dependency": True}
        display["events_visible"] = False
        display["vertical_sort"] = "dependency"
        display["collapse_equal"] = True
        validated = self.validate(workspace)
        self.assertEqual(validated["projections"][0]["display"], display)

    def test_projection_requires_state_for_active_hierarchy(self):
        workspace = self.projection_workspace()
        del workspace["projections"][0]["hierarchy_states"]["structure_tree"]
        with self.assertRaisesRegex(ValueError, "no state for active hierarchy"):
            self.validate(workspace)

    def test_projection_source_must_resolve(self):
        workspace = self.projection_workspace()
        workspace["projections"][0]["source_id"] = "cw:missing"
        with self.assertRaisesRegex(ValueError, "source_id does not resolve"):
            self.validate(workspace)

    def test_workspace_source_transport_is_cw_only(self):
        workspace = self.projection_workspace()
        workspace["sources"][0]["transport"] = "directory"
        with self.assertRaisesRegex(ValueError, "transport must be 'cw'"):
            self.validate(workspace)

    def test_workspace_may_describe_read_only_or_editable_cw(self):
        workspace = self.projection_workspace()
        workspace["sources"][0]["read_only"] = True
        self.validate(workspace)
        workspace["sources"][0]["read_only"] = False
        self.validate(workspace)

    def test_workspace_rejects_semantic_authority_fields(self):
        for field, value in (
            ("entities", []), ("node_types", []), ("rulesets", []),
            ("color_spaces", []), ("specification_ref", "CW_SPEC"),
        ):
            with self.subTest(field=field):
                workspace = self.projection_workspace()
                workspace[field] = value
                with self.assertRaisesRegex(ValueError, "unsupported fields"):
                    self.validate(workspace)

    def test_node_positions_are_vectors_not_offsets(self):
        workspace = self.projection_workspace()
        state = workspace["projections"][0]["hierarchy_states"]["structure_tree"]
        state["node_offsets"] = {}
        with self.assertRaisesRegex(ValueError, "must contain exactly"):
            self.validate(workspace)

    def test_projection_transform_scale_must_be_nonzero(self):
        workspace = self.projection_workspace()
        workspace["projections"][0]["transform"]["scale"] = [1, 0, 1]
        with self.assertRaisesRegex(ValueError, "scale components must be non-zero"):
            self.validate(workspace)

    def test_old_workspace_version_is_not_silently_migrated(self):
        workspace = self.projection_workspace()
        workspace["version"] = "0.7.0"
        with self.assertRaisesRegex(ValueError, f"exactly {WORKSPACE_VERSION}"):
            self.validate(workspace)

    def test_missing_workspace_file_is_not_replaced_with_other_truth(self):
        with tempfile.TemporaryDirectory() as directory:
            store = WorkspaceStore(str(Path(directory) / "workspace.json"))
            with self.assertRaises(FileNotFoundError):
                store.load()


if __name__ == "__main__":
    unittest.main()
