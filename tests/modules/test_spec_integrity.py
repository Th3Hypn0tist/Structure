from __future__ import annotations

import copy
import unittest

from server.spec_integrity import SpecificationIntegrityError, validate_specification_integrity


NODE_TYPES = [
    {"id": "generic", "name": "Generic", "required_property_types": [], "owned_property_types": ["link"]},
    {"id": "output", "name": "Output", "extends": ["generic"], "required_property_types": [], "owned_property_types": ["link"]},
    {
        "id": "consumer",
        "name": "Consumer",
        "extends": ["generic"],
        "required_property_types": ["data"],
        "owned_property_types": ["data", "link"],
        "required_links": [{
            "id": "SOURCE",
            "link_type_ref": "dependency",
            "self_role": "dependent",
            "min": 1,
            "other_endpoint": {"entity_nodetype_ref": "generic"},
        }],
    },
]

RULESETS = [
    {"id": "DATA", "property_type_ref": "data"},
    {
        "id": "DEPENDENCY",
        "property_type_ref": "link",
        "link_type_ref": "dependency",
        "semantic_roles": {"parent_ref": "dependency_target", "child_ref": "dependent"},
        "property_owner": "dependent",
        "unresolved_impact": {"from_role": "dependency_target", "to_role": "dependent"},
    },
    {
        "id": "BOUNDARY",
        "property_type_ref": "link",
        "link_type_ref": "boundary_output",
        "semantic_roles": {"parent_ref": "internal_binding", "child_ref": "output_boundary"},
        "property_owner": "output_boundary",
        "endpoint_constraints": {"child_ref": ["entity_nodetype:output"]},
    },
]


class SpecificationIntegrityTests(unittest.TestCase):
    def test_cross_registry_integrity_accepts_resolved_structured_semantics(self):
        result = validate_specification_integrity(copy.deepcopy(NODE_TYPES), copy.deepcopy(RULESETS))
        self.assertIn("consumer", result["node_types"])
        self.assertEqual(len(result["link_rulesets_by_type"]["dependency"]), 1)

    def test_required_property_type_must_resolve_ruleset(self):
        node_types = copy.deepcopy(NODE_TYPES)
        node_types[2]["required_property_types"] = ["missing"]
        with self.assertRaisesRegex(SpecificationIntegrityError, "Property type does not resolve"):
            validate_specification_integrity(node_types, copy.deepcopy(RULESETS))

    def test_required_link_type_must_resolve_exactly_one_link_ruleset(self):
        rulesets = copy.deepcopy(RULESETS)
        rulesets.append({
            "id": "DEPENDENCY_2",
            "property_type_ref": "link",
            "link_type_ref": "dependency",
            "semantic_roles": {"parent_ref": "dependency_target", "child_ref": "dependent"},
            "property_owner": "dependent",
        })
        with self.assertRaisesRegex(SpecificationIntegrityError, "exactly one Link Ruleset"):
            validate_specification_integrity(copy.deepcopy(NODE_TYPES), rulesets)

    def test_required_link_self_role_must_resolve_in_governing_ruleset(self):
        node_types = copy.deepcopy(NODE_TYPES)
        node_types[2]["required_links"][0]["self_role"] = "invented_role"
        with self.assertRaisesRegex(SpecificationIntegrityError, "self_role does not resolve"):
            validate_specification_integrity(node_types, copy.deepcopy(RULESETS))

    def test_property_owner_must_resolve_semantic_role(self):
        rulesets = copy.deepcopy(RULESETS)
        rulesets[1]["property_owner"] = "magic_owner"
        with self.assertRaisesRegex(SpecificationIntegrityError, "property_owner"):
            validate_specification_integrity(copy.deepcopy(NODE_TYPES), rulesets)

    def test_unresolved_impact_roles_must_resolve(self):
        rulesets = copy.deepcopy(RULESETS)
        rulesets[1]["unresolved_impact"]["to_role"] = "magic"
        with self.assertRaisesRegex(SpecificationIntegrityError, "unresolved_impact.to_role"):
            validate_specification_integrity(copy.deepcopy(NODE_TYPES), rulesets)

    def test_endpoint_constraint_nodetype_must_resolve(self):
        rulesets = copy.deepcopy(RULESETS)
        rulesets[2]["endpoint_constraints"]["child_ref"] = ["entity_nodetype:missing"]
        with self.assertRaisesRegex(SpecificationIntegrityError, "endpoint NodeType does not resolve"):
            validate_specification_integrity(copy.deepcopy(NODE_TYPES), rulesets)

    def test_endpoint_constraint_property_type_must_resolve(self):
        rulesets = copy.deepcopy(RULESETS)
        rulesets[2]["endpoint_constraints"]["parent_ref"] = ["property:missing"]
        with self.assertRaisesRegex(SpecificationIntegrityError, "endpoint Property type does not resolve"):
            validate_specification_integrity(copy.deepcopy(NODE_TYPES), rulesets)


if __name__ == "__main__":
    unittest.main()
