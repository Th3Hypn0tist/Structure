from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"
SERVER = ROOT / "server"


def source(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


class CWCausalRuntimeBoundaryTests(unittest.TestCase):
    def test_static_forward_types_match_cw_runtime_boundary(self):
        semantics = source("causal_semantics.js")
        for link_type in (
            "'event_handler'",
            "'event_effect'",
            "'event_output'",
            "'event_cause'",
            "'effect_target'",
            "'function_call'",
        ):
            self.assertIn(link_type, semantics)
        self.assertIn("function_call is a forward edge only after the CW semantic gate has proven same-owner scope", semantics)

    def test_event_dispatch_is_dynamic_not_static_forward_edge(self):
        semantics = source("causal_semantics.js")
        forward_blocks = "\n".join(
            block for block in (
                semantics.split("const EVENT_FORWARD_TYPES", 1)[1].split("const FUNCTION_FORWARD_TYPES", 1)[0],
                semantics.split("const FUNCTION_FORWARD_TYPES", 1)[1].split("const EFFECT_FORWARD_TYPES", 1)[0],
                semantics.split("const EFFECT_FORWARD_TYPES", 1)[1].split("const EVENT_PREREQUISITE_TYPES", 1)[0],
            )
        )
        self.assertNotIn("event_dispatch", forward_blocks)

    def test_causal_runtime_derives_from_owner_scoped_cw_projection_records_only(self):
        runtime = source("cw_causal_runtime.js")
        keys = source("cw_runtime_keys.js")
        self.assertIn("canonical_property_records", runtime)
        self.assertIn("canonical_relation_records", runtime)
        self.assertIn("buildCausalGraph", runtime)
        self.assertIn("causalEdgeSchedules", runtime)
        self.assertIn("propertyRuntimeKey(ownerRef, propertyId)", runtime)
        self.assertIn("['property', ownerEntityRef, propertyId]", keys)
        for forbidden in (
            "workspace.entities",
            "workspace.rulesets",
            "workspace.node_types",
            "property_index",
        ):
            self.assertNotIn(forbidden, runtime)

    def test_projection_ir_contains_complete_owner_scoped_property_records(self):
        surface = (SERVER / "cw_surface_projection.py").read_text(encoding="utf-8")
        self.assertIn('model["canonical_property_records"]', surface)
        self.assertIn('"property_id"', surface)
        self.assertIn('"owner_entity_ref"', surface)
        self.assertIn('"property_type_ref"', surface)
        self.assertNotIn('"property_ref"', surface)

    def test_event_hit_target_uses_owner_local_property_identity(self):
        runtime = source("cw_causal_runtime.js")
        interaction = source("scene_interaction.js")
        self.assertIn("owner_entity_ref", runtime)
        self.assertIn("property_id", runtime)
        self.assertIn("propertyRuntimeKey(target.owner_entity_ref, target.property_id)", runtime)
        self.assertIn("eventTarget.owner_entity_ref", interaction)
        self.assertIn("eventTarget.property_id", interaction)
        self.assertNotIn("eventTarget.ref", interaction)

    def test_playback_overlay_reuses_canonical_rendered_relation_geometry(self):
        overlay = source("cw_causal_renderer.js")
        self.assertIn("relation_runtime_key", overlay)
        self.assertIn("link.start", overlay)
        self.assertIn("link.end", overlay)
        self.assertNotIn("parent_ref", overlay)
        self.assertNotIn("child_ref", overlay)

    def test_browser_bootstraps_one_cw_causal_runtime_and_renderer(self):
        bootstrap = source("bootstrap3d.js")
        self.assertIn("import './cw_causal_runtime.js';", bootstrap)
        self.assertIn("import './cw_causal_renderer.js';", bootstrap)
        self.assertNotIn("cw_causal_playback.js", bootstrap)
        self.assertNotIn("causal_projection.js", bootstrap)


if __name__ == "__main__":
    unittest.main()
