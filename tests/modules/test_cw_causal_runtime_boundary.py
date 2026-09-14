from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"
SERVER = ROOT / "server"


def source(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


class CWCausalRuntimeBoundaryTests(unittest.TestCase):
    def test_event_handler_is_a_static_forward_causal_edge(self):
        semantics = source("causal_semantics.js")
        self.assertIn("'event_handler'", semantics)
        self.assertIn("'event_effect'", semantics)
        self.assertIn("'event_cause'", semantics)
        self.assertIn("'effect_target'", semantics)

    def test_event_dispatch_is_not_a_static_forward_edge(self):
        semantics = source("causal_semantics.js")
        forward_block = semantics.split("const EVENT_FORWARD_TYPES", 1)[1].split("const EFFECT_FORWARD_TYPES", 1)[0]
        entity_block = semantics.split("const ENTITY_FORWARD_TYPES", 1)[1].split("function forwardTypesFor", 1)[0]
        self.assertNotIn("event_dispatch", forward_block)
        self.assertNotIn("event_dispatch", entity_block)

    def test_causal_runtime_derives_from_cw_projection_records_only(self):
        runtime = source("cw_causal_runtime.js")
        self.assertIn("canonical_property_records", runtime)
        self.assertIn("canonical_relation_records", runtime)
        self.assertIn("buildCausalGraph", runtime)
        self.assertIn("causalEdgeSchedules", runtime)
        for forbidden in (
            "workspace.entities",
            "workspace.rulesets",
            "workspace.node_types",
            "function_call",
        ):
            self.assertNotIn(forbidden, runtime)

    def test_projection_ir_contains_complete_canonical_property_index(self):
        surface = (SERVER / "cw_surface_projection.py").read_text(encoding="utf-8")
        self.assertIn('model["canonical_property_records"]', surface)
        self.assertIn('"property_ref"', surface)
        self.assertIn('"owner_entity_ref"', surface)
        self.assertIn('"property_type_ref"', surface)

    def test_event_hit_target_is_source_and_projection_scoped(self):
        renderer = source("repository_projection_renderer.js")
        runtime = source("cw_causal_runtime.js")
        self.assertIn("sourceId", renderer)
        self.assertIn("projectionInstanceId", renderer)
        self.assertIn("sourceId", runtime)
        self.assertIn("projectionInstanceId", runtime)

    def test_playback_overlay_reuses_canonical_rendered_link_geometry(self):
        overlay = source("cw_causal_playback.js")
        self.assertIn("canonical_property_ref", overlay)
        self.assertIn("link.start", overlay)
        self.assertIn("link.end", overlay)
        self.assertNotIn("parent_ref", overlay)
        self.assertNotIn("child_ref", overlay)

    def test_browser_bootstraps_one_cw_causal_runtime(self):
        bootstrap = source("bootstrap.js")
        self.assertIn("import './cw_causal_runtime.js';", bootstrap)
        self.assertIn("import './cw_causal_playback.js';", bootstrap)
        self.assertNotIn("causal_projection.js", bootstrap)


if __name__ == "__main__":
    unittest.main()
