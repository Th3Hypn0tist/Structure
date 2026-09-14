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

    def test_dependency_visual_endpoints_map_back_to_canonical_roles(self):
        gesture = source("cw_link_gesture.js")
        body = gesture.split("function canonicalEndpoints()", 1)[1].split("async function commitLink", 1)[0]
        self.assertIn("gesture.rule.link_type_ref === 'dependency'", body)
        self.assertIn("parent_ref: visualTarget", body)
        self.assertIn("child_ref: visualSource", body)
        self.assertIn("parent_ref: visualSource", body)
        self.assertIn("child_ref: visualTarget", body)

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
