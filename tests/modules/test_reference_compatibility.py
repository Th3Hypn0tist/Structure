from __future__ import annotations

import unittest

from server.nodetypes import validate_node_types
from server.reference_compatibility import (
    ReferenceCompatibilityError,
    ReferenceResolutionError,
    canonical_reference_index,
    validate_property_reference_field,
)


NODE_TYPES = validate_node_types([
    {"id": "generic", "name": "Generic", "required_property_types": [], "owned_property_types": []},
    {"id": "input", "name": "Input", "extends": ["generic"], "required_property_types": [], "owned_property_types": []},
    {"id": "file_input", "name": "File Input", "extends": ["input"], "required_property_types": [], "owned_property_types": []},
    {"id": "output", "name": "Output", "extends": ["generic"], "required_property_types": [], "owned_property_types": []},
    {"id": "derived_output", "name": "Derived Output", "extends": ["output"], "required_property_types": [], "owned_property_types": []},
    {"id": "component", "name": "Component", "extends": ["generic"], "required_property_types": [], "owned_property_types": []},
])

API_RULESET = {
    "id": "RULESET_API",
    "property_type_ref": "api",
    "reference_constraints": {
        "input_refs": {
            "policy": "constrained",
            "allowed_canonical_kinds": ["Entity"],
            "allowed_nodetype_refs": ["input", "file_input"],
            "nodetype_matching": "exact_or_inherits_from",
            "property_refs_allowed": False,
        },
        "output_refs": {
            "policy": "constrained",
            "allowed_canonical_kinds": ["Entity"],
            "allowed_nodetype_refs": ["output", "derived_output"],
            "nodetype_matching": "exact_or_inherits_from",
            "property_refs_allowed": False,
        },
    },
}

FUNCTION_RULESET = {
    "id": "RULESET_FUNCTION",
    "property_type_ref": "function",
    "reference_constraints": {
        "input_refs": {
            "policy": "broad_by_design",
            "allowed_canonical_kinds": ["Entity", "Property"],
        },
        "output_refs": {
            "policy": "broad_by_design",
            "allowed_canonical_kinds": ["Entity", "Property"],
        },
    },
}


def entity(entity_id, node_type, properties=None):
    return {"id": entity_id, "name": entity_id, "entity_type_ref": node_type, "properties": properties or []}


def data(prop_id):
    return {"id": prop_id, "property_type_ref": "data", "ruleset_ref": "RULESET_DATA", "value": {"data_type_ref": "string", "properties": {}}}


def ref_property(prop_id, property_type, ruleset_id, field, refs):
    discriminator = "api_type_ref" if property_type == "api" else "function_type_ref"
    return {
        "id": prop_id,
        "property_type_ref": property_type,
        "ruleset_ref": ruleset_id,
        "value": {discriminator: "test", field: refs, "properties": {}},
    }


class ReferenceCompatibilityTests(unittest.TestCase):
    def test_api_input_reference_must_resolve_first(self):
        prop = ref_property("API", "api", "RULESET_API", "input_refs", ["MISSING"])
        index = canonical_reference_index([entity("API_OWNER", "component", [prop])])
        with self.assertRaisesRegex(ReferenceResolutionError, "does not resolve"):
            validate_property_reference_field(prop, API_RULESET, "input_refs", index, NODE_TYPES)

    def test_resolved_api_reference_can_still_be_incompatible(self):
        prop = ref_property("API", "api", "RULESET_API", "input_refs", ["COMPONENT"])
        entities = [entity("API_OWNER", "component", [prop]), entity("COMPONENT", "component")]
        index = canonical_reference_index(entities)
        with self.assertRaisesRegex(ReferenceCompatibilityError, "NodeType is incompatible"):
            validate_property_reference_field(prop, API_RULESET, "input_refs", index, NODE_TYPES)

    def test_api_input_accepts_inherited_input_family(self):
        prop = ref_property("API", "api", "RULESET_API", "input_refs", ["FILE_IN"])
        entities = [entity("API_OWNER", "component", [prop]), entity("FILE_IN", "file_input")]
        index = canonical_reference_index(entities)
        resolved = validate_property_reference_field(prop, API_RULESET, "input_refs", index, NODE_TYPES)
        self.assertEqual(resolved[0]["object"]["id"], "FILE_IN")

    def test_api_does_not_accept_property_only_because_property_id_resolves(self):
        prop = ref_property("API", "api", "RULESET_API", "input_refs", ["DATA"])
        entities = [entity("API_OWNER", "component", [prop, data("DATA")])]
        index = canonical_reference_index(entities)
        with self.assertRaisesRegex(ReferenceCompatibilityError, "canonical kind Property is incompatible"):
            validate_property_reference_field(prop, API_RULESET, "input_refs", index, NODE_TYPES)

    def test_function_broad_by_design_accepts_entity(self):
        prop = ref_property("FUNCTION", "function", "RULESET_FUNCTION", "input_refs", ["COMPONENT"])
        entities = [entity("OWNER", "component", [prop]), entity("COMPONENT", "component")]
        index = canonical_reference_index(entities)
        resolved = validate_property_reference_field(prop, FUNCTION_RULESET, "input_refs", index, NODE_TYPES)
        self.assertEqual(resolved[0]["kind"], "Entity")

    def test_function_broad_by_design_accepts_property(self):
        prop = ref_property("FUNCTION", "function", "RULESET_FUNCTION", "output_refs", ["DATA"])
        entities = [entity("OWNER", "component", [data("DATA"), prop])]
        index = canonical_reference_index(entities)
        resolved = validate_property_reference_field(prop, FUNCTION_RULESET, "output_refs", index, NODE_TYPES)
        self.assertEqual(resolved[0]["kind"], "Property")

    def test_reference_bearing_field_requires_explicit_policy(self):
        prop = ref_property("FUNCTION", "function", "RULESET_FUNCTION", "input_refs", [])
        index = canonical_reference_index([entity("OWNER", "component", [prop])])
        with self.assertRaisesRegex(ReferenceCompatibilityError, "lacks explicit compatibility policy"):
            validate_property_reference_field(
                prop,
                {"id": "RULESET_FUNCTION", "reference_constraints": {}},
                "input_refs",
                index,
                NODE_TYPES,
            )


if __name__ == "__main__":
    unittest.main()
