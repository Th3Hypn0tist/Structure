from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SERVER = ROOT / "server"


class CWProjectionModularityTests(unittest.TestCase):
    def source(self, name: str) -> str:
        return (SERVER / name).read_text(encoding="utf-8")

    def test_projection_orchestrator_contains_no_builder_implementations(self):
        projection = self.source("cw_projection.py")
        for required in (
            "from server.cw_projection_hierarchy import apply_structure_tree",
            "from server.cw_projection_nodes import canonical_entity_node, safe_source_id",
            "from server.cw_relation_projection import canonical_relation_records",
            "def build_cw_projection",
        ):
            self.assertIn(required, projection)
        for forbidden in (
            "def function_surfaces",
            "def event_surfaces",
            "def canonical_entity_node",
            "def structural_node",
            "def members_hierarchies",
            "def apply_structure_tree",
            "def canonical_relation_records",
            "hashlib",
            "PurePosixPath",
            "canonical_file_key_from_ref",
        ):
            self.assertNotIn(forbidden, projection)

    def test_projection_responsibilities_have_separate_modules(self):
        expected = {
            "cw_projection.py",
            "cw_projection_nodes.py",
            "cw_projection_behavior_surfaces.py",
            "cw_projection_hierarchy.py",
            "cw_relation_projection.py",
        }
        self.assertTrue(expected.issubset({path.name for path in SERVER.iterdir()}))
        self.assertFalse((SERVER / "cw_projection_surfaces.py").exists())

    def test_hierarchy_projection_does_not_own_relation_semantics(self):
        hierarchy = self.source("cw_projection_hierarchy.py")
        self.assertIn("derived topology only", hierarchy)
        for forbidden in (
            "link_type_ref",
            "required_link_ref",
            "canonical_relation_records",
            "_endpoint_record",
            "apply_owner_scoped_relations",
        ):
            self.assertNotIn(forbidden, hierarchy)

    def test_relation_projection_is_owner_scoped(self):
        relations = self.source("cw_relation_projection.py")
        self.assertIn("properties_by_entity", relations)
        self.assertIn("No Model-wide Property", relations)
        self.assertIn("canonical_relation_records", relations)

    def test_legacy_repository_projection_module_is_absent(self):
        self.assertFalse((SERVER / "repository_projection.py").exists())


if __name__ == "__main__":
    unittest.main()
