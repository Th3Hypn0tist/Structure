from __future__ import annotations

import unittest

from server.abstraction_boundary import INVALID_MODEL, READY, UNREADY, evaluate_abstraction_boundaries
from server.nodetypes import validate_node_types


def entity(entity_id, entity_type_ref, properties=None):
    return {"id": entity_id, "name": entity_id, "entity_type_ref": entity_type_ref, "properties": properties or []}


def link(prop_id, ruleset_ref, link_type_ref, parent_ref, child_ref):
    return {
        "id": prop_id,
        "property_type_ref": "link",
        "ruleset_ref": ruleset_ref,
        "value": {
            "link_type_ref": link_type_ref,
            "parent_ref": parent_ref,
            "child_ref": child_ref,
            "properties": {},
        },
    }


NODE_TYPES = validate_node_types([
    {"id": "generic", "name": "Generic", "required_property_types": [], "owned_property_types": ["link"]},
    {"id": "source", "name": "Source", "extends": ["generic"], "required_property_types": [], "owned_property_types": ["link"]},
    {"id": "binding", "name": "Binding", "extends": ["generic"], "required_property_types": [], "owned_property_types": ["link"]},
    {"id": "output", "name": "Output", "extends": ["generic"], "required_property_types": [], "owned_property_types": ["link"]},
])

RULESETS = {
    "SOURCE": {
        "id": "SOURCE",
        "property_type_ref": "link",
        "link_type_ref": "dependency",
        "semantic_roles": {"parent_ref": "source", "child_ref": "consumer"},
        "endpoint_constraints": {"child_ref": ["entity_nodetype:binding"]},
    },
    "BOUNDARY": {
        "id": "BOUNDARY",
        "property_type_ref": "link",
        "link_type_ref": "boundary_output",
        "semantic_roles": {"parent_ref": "internal_binding", "child_ref": "output_boundary"},
        "endpoint_constraints": {"child_ref": ["entity_nodetype:output"]},
    },
    "CONSUME": {
        "id": "CONSUME",
        "property_type_ref": "link",
        "link_type_ref": "binding_consume",
        "semantic_roles": {"parent_ref": "binding", "child_ref": "binding_consumer"},
        "endpoint_constraints": {
            "parent_ref": ["entity_nodetype:binding"],
            "child_ref": ["entity_nodetype:output"],
        },
    },
}


class AbstractionBoundaryTests(unittest.TestCase):
    def evaluate(self, entities, kind="abstraction"):
        return evaluate_abstraction_boundaries(entities, NODE_TYPES, RULESETS, semantic_source_kind=kind)

    def test_binding_without_source_is_unready(self):
        result = self.evaluate([entity("B", "binding")])
        self.assertEqual(result["status"], UNREADY)
        self.assertEqual(result["findings"][0]["reason"], "binding_source_unresolved")

    def test_binding_with_exactly_one_source_is_ready(self):
        source = entity("S", "source", [link("L", "SOURCE", "dependency", "S", "B")])
        result = self.evaluate([source, entity("B", "binding")])
        self.assertEqual(result["status"], READY)

    def test_binding_with_multiple_sources_is_invalid(self):
        source = entity("S", "source", [
            link("L1", "SOURCE", "dependency", "S", "B"),
            link("L2", "SOURCE", "dependency", "S", "B"),
        ])
        result = self.evaluate([source, entity("B", "binding")])
        self.assertEqual(result["status"], INVALID_MODEL)
        self.assertEqual(result["findings"][0]["reason"], "binding_multiple_sources")

    def test_output_without_source_is_unready(self):
        result = self.evaluate([entity("O", "output")])
        self.assertEqual(result["status"], UNREADY)
        self.assertEqual(result["findings"][0]["reason"], "output_source_unresolved")

    def test_output_accepts_one_direct_boundary_source(self):
        source = entity("S", "source", [link("OUT", "BOUNDARY", "boundary_output", "S", "O")])
        result = self.evaluate([source, entity("O", "output")])
        self.assertEqual(result["status"], READY)

    def test_output_accepts_one_resolved_binding_source(self):
        source = entity("S", "source", [link("IN", "SOURCE", "dependency", "S", "B")])
        binding = entity("B", "binding", [link("OUT", "CONSUME", "binding_consume", "B", "O")])
        result = self.evaluate([source, binding, entity("O", "output")])
        self.assertEqual(result["status"], READY)

    def test_output_consuming_unresolved_binding_is_unready(self):
        binding = entity("B", "binding", [link("OUT", "CONSUME", "binding_consume", "B", "O")])
        result = self.evaluate([binding, entity("O", "output")])
        self.assertEqual(result["status"], UNREADY)
        self.assertTrue(any(item["reason"] == "consumed_binding_unresolved" for item in result["findings"]))

    def test_output_with_direct_and_binding_sources_is_invalid(self):
        source = entity("S", "source", [
            link("IN", "SOURCE", "dependency", "S", "B"),
            link("DIRECT", "BOUNDARY", "boundary_output", "S", "O"),
        ])
        binding = entity("B", "binding", [link("VIA_BINDING", "CONSUME", "binding_consume", "B", "O")])
        result = self.evaluate([source, binding, entity("O", "output")])
        self.assertEqual(result["status"], INVALID_MODEL)
        self.assertTrue(any(item["reason"] == "output_multiple_sources" for item in result["findings"]))

    def test_binding_and_output_are_forbidden_at_workspace_top_level(self):
        result = self.evaluate([entity("B", "binding"), entity("O", "output")], kind="workspace")
        self.assertEqual(result["status"], INVALID_MODEL)
        self.assertEqual(
            {item["reason"] for item in result["findings"]},
            {"binding_top_level_forbidden", "output_top_level_forbidden"},
        )


if __name__ == "__main__":
    unittest.main()
