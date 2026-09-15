from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


def source(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


class CWLinkAuthoringBoundaryTests(unittest.TestCase):
    def test_link_gesture_is_transient_projection_overlay(self):
        gesture = source("cw_link_gesture.js")
        self.assertIn("Authoring sockets are transient view geometry only", gesture)
        self.assertIn("StructureRenderPipeline.addPass('cw-link-authoring-sockets'", gesture)
        self.assertIn("WorkspaceSources.sourceScenes()", gesture)
        self.assertNotIn("assertWorkspace", gesture)
        self.assertNotIn("workspace.", gesture)

    def test_gesture_exposes_entity_and_property_surfaces(self):
        gesture = source("cw_link_gesture.js")
        self.assertIn("entityTarget", gesture)
        self.assertIn("propertyTarget", gesture)
        self.assertIn("node.event_surfaces", gesture)
        self.assertIn("node.property_surfaces", gesture)
        self.assertIn("node.function_surfaces", gesture)

    def test_property_endpoint_serialization_is_owner_scoped(self):
        gesture = source("cw_link_gesture.js")
        body = gesture.split("function canonicalEndpoint(target)", 1)[1].split("function endpointLabel", 1)[0]
        self.assertIn("target.owner_entity_ref === gesture.owner_entity_ref", body)
        self.assertIn("return target.property_id", body)
        self.assertIn("entity_ref: target.owner_entity_ref", body)
        self.assertIn("property_ref: target.property_id", body)
        self.assertNotIn("property_index", body)

    def test_dependency_visual_endpoints_map_back_to_canonical_roles(self):
        gesture = source("cw_link_gesture.js")
        body = gesture.split("function canonicalEndpoints()", 1)[1].split("async function commitLink", 1)[0]
        self.assertIn("gesture.rule.link_type_ref === 'dependency'", body)
        self.assertIn("parent_ref: target", body)
        self.assertIn("child_ref: source", body)
        self.assertIn("parent_ref: source", body)
        self.assertIn("child_ref: target", body)

    def test_link_authoring_uses_package_ruleset_then_direct_sockets(self):
        authoring = source("cw_authoring.js")
        self.assertIn("descriptor.catalog.link_rulesets", authoring)
        self.assertIn("CWLinkGesture.begin", authoring)
        self.assertNotIn("RULESET_", authoring)
        self.assertNotIn("field('parent_ref'", authoring)
        self.assertNotIn("field('child_ref'", authoring)

    def test_link_gesture_cannot_override_canonical_endpoint_fields(self):
        gesture = source("cw_link_gesture.js")
        for field in ("link_type_ref", "parent_ref", "child_ref", "properties"):
            self.assertIn(f"'{field}'", gesture)
        self.assertIn("must not override", gesture)


if __name__ == "__main__":
    unittest.main()
