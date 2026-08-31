from __future__ import annotations

import copy
import unittest

from server.cw_registry_adapter import (
    adapt_cw_nodetypes_1_15_1,
    adapt_cw_rulesets_3_7_1,
)
from server.cw_spec_integrity import validate_cw_registry_integrity
from server.spec_integrity import SpecificationIntegrityError


NODETYPES = {
    "id": "CW_NODETYPES",
    "version": "1.15.1",
    "nodetypes": [
        {"id": "generic", "name": "Generic", "required_property_types": [], "owned_property_types": ["link"]},
        {"id": "input", "name": "Input", "extends": ["generic"], "required_property_types": [], "owned_property_types": []},
        {"id": "file_input", "name": "File Input", "extends": ["input"], "required_property_types": ["file"], "owned_property_types": ["file", "link"]},
        {"id": "output", "name": "Output", "extends": ["generic"], "required_property_types": [], "owned_property_types": []},
        {
            "id": "consumer",
            "name": "Consumer",
            "extends": ["generic"],
            "required_property_types": ["data"],
            "owned_property_types": ["data", "api", "link"],
            "required_links": [{
                "id": "SOURCE",
                "link_type_ref": "dependency",
                "self_role": "dependent",
                "min": 1,
                "other_endpoint": {"entity_nodetype_ref": "generic"},
            }],
        },
    ],
}

RULESETS = {
    "id": "CW_RULESETS",
    "version": "3.7.1",
    "flow_patterns": [{"id": "static", "legs": []}],
    "property_rulesets": [
        {
            "id": "RULESET_DATA",
            "property_type_ref": "data",
            "value_schema": {"required": ["data_type_ref", "value", "properties"], "fields": {"data_type_ref": "string", "value": "inert_semantic_value", "properties": "object"}},
        },
        {
            "id": "RULESET_FILE",
            "property_type_ref": "file",
            "value_schema": {"required": ["filename", "properties"], "fields": {"filename": "string", "properties": "object"}},
        },
        {
            "id": "RULESET_FUNCTION",
            "property_type_ref": "function",
            "value_schema": {"required": ["function_type_ref", "properties"], "optional": ["input_refs"], "fields": {"function_type_ref": "string", "input_refs": "array<canonical_ref>", "properties": "object"}},
            "reference_constraints": {"input_refs": {"policy": "broad_by_design", "allowed_canonical_kinds": ["Entity", "Property"]}},
        },
        {
            "id": "RULESET_API",
            "property_type_ref": "api",
            "value_schema": {"required": ["api_type_ref", "input_refs", "output_refs", "properties"], "fields": {"api_type_ref": "string", "input_refs": "array<canonical_ref>", "output_refs": "array<canonical_ref>", "properties": "object"}},
            "reference_constraints": {
                "input_refs": {"policy": "constrained", "allowed_nodetype_refs": ["input", "file_input"]},
                "output_refs": {"policy": "constrained", "allowed_nodetype_refs": ["output"]},
            },
        },
    ],
    "link_rulesets": [
        {
            "id": "RULESET_LINK_DEPENDENCY",
            "link_type_ref": "dependency",
            "semantic_roles": {"parent_ref": "dependency_target", "child_ref": "dependent"},
            "property_owner": "dependent",
            "unresolved_impact": {"from_role": "dependency_target", "to_role": "dependent"},
        },
        {
            "id": "RULESET_LINK_BOUNDARY_OUTPUT",
            "link_type_ref": "boundary_output",
            "semantic_roles": {"parent_ref": "internal_binding", "child_ref": "output_boundary"},
            "property_owner": "output_boundary",
            "endpoint_constraints": {"child_ref": ["entity_nodetype:output"]},
        },
    ],
}


def validate(node_doc=None, rules_doc=None):
    return validate_cw_registry_integrity(
        adapt_cw_nodetypes_1_15_1(copy.deepcopy(node_doc or NODETYPES)),
        adapt_cw_rulesets_3_7_1(copy.deepcopy(rules_doc or RULESETS)),
    )


class CWSpecificationIntegrityTests(unittest.TestCase):
    def test_valid_pair_cross_resolves_structured_semantics(self):
        result = validate()
        self.assertIn("consumer", result["node_types"])
        self.assertIn("api", result["property_rulesets_by_type"])
        self.assertIn("dependency", result["link_rulesets_by_type"])

    def test_nodetype_property_vocabulary_must_resolve(self):
        node_doc = copy.deepcopy(NODETYPES)
        node_doc["nodetypes"][4]["owned_property_types"].append("missing")
        with self.assertRaisesRegex(SpecificationIntegrityError, "Property type does not resolve"):
            validate(node_doc=node_doc)

    def test_required_link_type_resolves_exactly_one_link_ruleset(self):
        rules_doc = copy.deepcopy(RULESETS)
        duplicate = copy.deepcopy(rules_doc["link_rulesets"][0])
        duplicate["id"] = "RULESET_LINK_DEPENDENCY_DUPLICATE"
        rules_doc["link_rulesets"].append(duplicate)
        with self.assertRaisesRegex(SpecificationIntegrityError, "Link type dependency must resolve exactly one"):
            validate(rules_doc=rules_doc)

    def test_required_link_self_role_must_resolve(self):
        node_doc = copy.deepcopy(NODETYPES)
        node_doc["nodetypes"][4]["required_links"][0]["self_role"] = "invented"
        with self.assertRaisesRegex(SpecificationIntegrityError, "self_role does not resolve"):
            validate(node_doc=node_doc)

    def test_reference_bearing_property_field_requires_explicit_policy(self):
        rules_doc = copy.deepcopy(RULESETS)
        api = next(item for item in rules_doc["property_rulesets"] if item["id"] == "RULESET_API")
        del api["reference_constraints"]["output_refs"]
        with self.assertRaisesRegex(SpecificationIntegrityError, "output_refs lacks explicit reference compatibility policy"):
            validate(rules_doc=rules_doc)

    def test_api_allowed_nodetype_refs_must_resolve(self):
        rules_doc = copy.deepcopy(RULESETS)
        api = next(item for item in rules_doc["property_rulesets"] if item["id"] == "RULESET_API")
        api["reference_constraints"]["input_refs"]["allowed_nodetype_refs"].append("missing")
        with self.assertRaisesRegex(SpecificationIntegrityError, "allowed NodeType does not resolve: missing"):
            validate(rules_doc=rules_doc)

    def test_link_endpoint_nodetype_constraint_must_resolve(self):
        rules_doc = copy.deepcopy(RULESETS)
        boundary = next(item for item in rules_doc["link_rulesets"] if item["id"] == "RULESET_LINK_BOUNDARY_OUTPUT")
        boundary["endpoint_constraints"]["child_ref"] = ["entity_nodetype:missing"]
        with self.assertRaisesRegex(SpecificationIntegrityError, "endpoint NodeType does not resolve: missing"):
            validate(rules_doc=rules_doc)

    def test_property_owner_must_be_governing_semantic_role(self):
        rules_doc = copy.deepcopy(RULESETS)
        rules_doc["link_rulesets"][0]["property_owner"] = "magic"
        with self.assertRaisesRegex(SpecificationIntegrityError, "property_owner does not resolve"):
            validate(rules_doc=rules_doc)


if __name__ == "__main__":
    unittest.main()
