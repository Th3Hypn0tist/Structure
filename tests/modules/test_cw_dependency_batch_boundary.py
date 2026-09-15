from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


class CWDependencyBatchBoundaryTests(unittest.TestCase):
    def source(self) -> str:
        return (STATIC / "cw_dependency_batch_gesture.js").read_text(encoding="utf-8")

    def test_selected_entities_are_explicit_dependents(self):
        source = self.source()
        self.assertIn("state.selectedProjectionIds", source)
        self.assertIn("dependent_entity_refs", source)
        self.assertIn("owner_entity_ref: dependentRef", source)
        self.assertIn("child_ref: dependentRef", source)
        self.assertIn("parent_ref: providerRef", source)

    def test_same_owner_local_link_id_is_used_for_every_dependent(self):
        source = self.source()
        self.assertIn("const propertyId = `LINK_${providerToken(providerRef)}_DEPENDENCY`;", source)
        self.assertIn("id: propertyId", source)
        self.assertNotIn("dependentToken", source)

    def test_members_topology_does_not_determine_dependency_ownership(self):
        source = self.source()
        self.assertNotIn("member_refs", source)
        self.assertNotIn("members_property", source)
        self.assertNotIn("hierarchy_ref", source)

    def test_batch_is_one_atomic_server_operation(self):
        source = self.source()
        self.assertEqual(source.count("/api/cw/property/create-batch"), 1)
        self.assertNotIn("/api/cw/property/create'", source)

    def test_required_link_is_resolved_only_inside_each_dependent(self):
        source = self.source()
        self.assertIn("record?.owner_entity_ref === dependentRef", source)
        self.assertIn("record?.property_type_ref === 'required_link'", source)
        self.assertIn("record?.value?.self_endpoint === 'child_ref'", source)
        self.assertIn("multiple dependency Required Link contracts", source)


if __name__ == "__main__":
    unittest.main()
