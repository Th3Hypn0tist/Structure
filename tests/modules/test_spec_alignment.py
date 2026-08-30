from __future__ import annotations

import json
import unittest
from pathlib import Path

from server.abstractions import ABSTRACTION_VERSION
from server.nodetypes import DEFAULT_NODE_TYPES
from server.semantics import DEFAULT_RULESETS
from server.workspace import WORKSPACE_VERSION

ROOT = Path(__file__).resolve().parents[2]
SPEC = ROOT / "spec"


def load(path: str):
    return json.loads((SPEC / path).read_text(encoding="utf-8"))


class SpecAlignmentTests(unittest.TestCase):
    def test_master_spec_tracks_current_versions_and_semantic_source(self):
        master = load("canonical/json/00_Structure_Master.json")
        self.assertEqual(master["aligned_to"]["workspace_version"], WORKSPACE_VERSION)
        self.assertEqual(master["aligned_to"]["abstraction_version"], ABSTRACTION_VERSION)
        self.assertEqual(master["canonical_model"]["semantic_source"], ["entities", "node_types", "rulesets", "color_spaces"])
        self.assertEqual(master["canonical_model"]["property"]["supported_types"], ["mount", "link", "event", "effect", "data", "function"])

    def test_nodetype_spec_tracks_runtime_catalog(self):
        spec = load("canonical/json/01_Ruleset.json")
        documented_ids = (
            spec["node_types"]["default_ids"]
            + spec["node_types"]["boundary_ids"]
            + spec["node_types"].get("special_ids", [])
        )
        self.assertEqual(documented_ids, [item["id"] for item in DEFAULT_NODE_TYPES])
        self.assertEqual(set(spec["rulesets"]["property_types"]), {item["property_type_ref"] for item in DEFAULT_RULESETS})

    def test_ruleset_catalog_is_exact_runtime_catalog(self):
        catalog = load("rulesets/Structure_Ruleset_v2.0.0.json")
        documented = catalog["link_rulesets"] + catalog["property_rulesets"]
        self.assertEqual(documented, DEFAULT_RULESETS)

    def test_abstraction_spec_matches_current_boundary(self):
        abstraction = load("canonical/json/07_Abstraction.json")
        self.assertEqual(abstraction["aligned_to"]["abstraction_version"], ABSTRACTION_VERSION)
        self.assertEqual(abstraction["abstraction_shape"]["semantic_source"], ["entities", "node_types", "rulesets", "color_spaces"])
        self.assertIn("settings", abstraction["abstraction_shape"]["excluded_runtime_view"])

    def test_refreshed_specs_do_not_reintroduce_removed_legacy_model(self):
        text = "\n".join(path.read_text(encoding="utf-8") for path in SPEC.rglob("*.json"))
        for legacy in ('"structure_semantics"', '"hard_gates"', '"hard_fail"', '"RULESET_MINDMAP"', '"RULESET_CW"'):
            self.assertNotIn(legacy, text)


if __name__ == "__main__":
    unittest.main()
