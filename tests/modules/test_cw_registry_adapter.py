from __future__ import annotations

import copy
import unittest

from server.cw_registry_adapter import (
    CWRegistryAdapterError,
    adapt_current_cw_registry_closure,
    adapt_cw_nodetypes_1_15_1,
    adapt_cw_rulesets_3_7_1,
)


NODETYPES = {
    "id": "CW_NODETYPES",
    "version": "1.15.1",
    "ccf_ref": "CANONICAL_CONTRACT_FORMAT",
    "nodetypes": [
        {
            "id": "generic",
            "name": "Generic",
            "required_property_types": [],
            "owned_property_types": ["link"],
            "constraints": ["prose remains attached but is not invented by adapter"],
        }
    ],
    "api_io_contract": {"input_refs": {"allowed_nodetype_refs": ["input"]}},
}

RULESETS = {
    "id": "CW_RULESETS",
    "version": "3.7.1",
    "ccf_ref": "CANONICAL_CONTRACT_FORMAT",
    "nodetypes_ref": "CW_NODETYPES",
    "flow_patterns": [{"id": "static", "legs": []}],
    "property_rulesets": [
        {
            "id": "RULESET_FUNCTION",
            "property_type_ref": "function",
            "reference_constraints": {
                "input_refs": {"policy": "broad_by_design"},
            },
        }
    ],
    "link_rulesets": [
        {
            "id": "RULESET_LINK_BOUNDARY_OUTPUT",
            "link_type_ref": "boundary_output",
            "semantic_roles": {
                "parent_ref": "internal_binding",
                "child_ref": "output_boundary",
            },
            "endpoint_constraints": {
                "child_ref": ["entity_nodetype:output"],
            },
            "scope_constraints": ["same_abstraction_only"],
        }
    ],
}

CCF = {"name": "Canonical Contract Format", "version": "2.4.2"}


class CWRegistryAdapterTests(unittest.TestCase):
    def test_nodetype_adapter_requires_exact_identity_and_version(self):
        adapted = adapt_cw_nodetypes_1_15_1(copy.deepcopy(NODETYPES))
        self.assertEqual(adapted.identity, "CW_NODETYPES")
        self.assertEqual(adapted.version, "1.15.1")
        self.assertEqual(adapted.nodetypes[0]["id"], "generic")
        broken = copy.deepcopy(NODETYPES)
        broken["version"] = "1.15.0"
        with self.assertRaisesRegex(CWRegistryAdapterError, "1.15.1"):
            adapt_cw_nodetypes_1_15_1(broken)

    def test_ruleset_adapter_preserves_machine_significant_fields(self):
        adapted = adapt_cw_rulesets_3_7_1(copy.deepcopy(RULESETS))
        function = adapted.property_rulesets[0]
        boundary = adapted.link_rulesets[0]
        self.assertEqual(function["reference_constraints"]["input_refs"]["policy"], "broad_by_design")
        self.assertEqual(boundary["endpoint_constraints"]["child_ref"], ["entity_nodetype:output"])
        self.assertEqual(boundary["scope_constraints"], ["same_abstraction_only"])
        self.assertEqual(adapted.flow_patterns[0]["id"], "static")

    def test_adapter_returns_copies_and_cannot_mutate_provider_content(self):
        source = copy.deepcopy(RULESETS)
        adapted = adapt_cw_rulesets_3_7_1(source)
        adapted.link_rulesets[0]["semantic_roles"]["child_ref"] = "MUTATED"
        self.assertEqual(
            source["link_rulesets"][0]["semantic_roles"]["child_ref"],
            "output_boundary",
        )

    def test_adapter_does_not_accept_alternate_container_aliases(self):
        broken = copy.deepcopy(NODETYPES)
        broken["node_types"] = broken.pop("nodetypes")
        with self.assertRaisesRegex(CWRegistryAdapterError, "nodetypes must be an array"):
            adapt_cw_nodetypes_1_15_1(broken)

    def test_current_closure_requires_exact_three_member_set(self):
        result = adapt_current_cw_registry_closure({
            "CANONICAL_CONTRACT_FORMAT": copy.deepcopy(CCF),
            "CW_NODETYPES": copy.deepcopy(NODETYPES),
            "CW_RULESETS": copy.deepcopy(RULESETS),
        })
        self.assertEqual(result["nodetypes"].version, "1.15.1")
        self.assertEqual(result["rulesets"].version, "3.7.1")
        with self.assertRaisesRegex(CWRegistryAdapterError, "exactly"):
            adapt_current_cw_registry_closure({
                "CANONICAL_CONTRACT_FORMAT": copy.deepcopy(CCF),
                "CW_NODETYPES": copy.deepcopy(NODETYPES),
            })


if __name__ == "__main__":
    unittest.main()
