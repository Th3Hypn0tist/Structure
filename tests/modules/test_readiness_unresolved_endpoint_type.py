from __future__ import annotations

import copy
import unittest

from server.readiness import RESULT_INVALID_MODEL, RESULT_UNREADY, evaluate_readiness
from server.semantics import DEFAULT_COLOR_SPACES, DEFAULT_RULESETS


def dependency_link(prop_id: str, parent_ref: str, child_ref: str):
    return {
        "id": prop_id,
        "property_type_ref": "link",
        "ruleset_ref": "RULESET_LINK_DEPENDENCY",
        "value": {
            "link_type_ref": "dependency",
            "parent_ref": parent_ref,
            "child_ref": child_ref,
            "properties": {},
            "required_link_ref": {
                "entity_ref": child_ref,
                "required_link_id": "SOURCE_A",
            },
        },
    }


class UnresolvedRequiredLinkEndpointTypeTests(unittest.TestCase):
    def test_existing_endpoint_with_unresolved_nodetype_is_unready_not_invalid(self):
        node_types = [
            {
                "id": "generic",
                "name": "Generic",
                "required_property_types": [],
                "owned_property_types": ["link"],
            },
            {
                "id": "source",
                "name": "Source",
                "extends": ["generic"],
                "required_property_types": [],
                "owned_property_types": ["link"],
            },
            {
                "id": "consumer",
                "name": "Consumer",
                "extends": ["generic"],
                "required_property_types": [],
                "owned_property_types": ["link"],
                "required_links": [
                    {
                        "id": "SOURCE_A",
                        "link_type_ref": "dependency",
                        "self_role": "dependent",
                        "min": 1,
                        "max": 1,
                        "other_endpoint": {"entity_nodetype_ref": "source"},
                    }
                ],
            },
        ]
        entities = [
            {
                "id": "UNKNOWN_SOURCE",
                "name": "Unknown source",
                "entity_type_ref": None,
                "properties": [],
            },
            {
                "id": "CONSUMER",
                "name": "Consumer",
                "entity_type_ref": "consumer",
                "properties": [dependency_link("DEP", "UNKNOWN_SOURCE", "CONSUMER")],
            },
        ]
        workspace = {
            "node_types": copy.deepcopy(node_types),
            "rulesets": copy.deepcopy(DEFAULT_RULESETS),
            "color_spaces": copy.deepcopy(DEFAULT_COLOR_SPACES),
            "entities": copy.deepcopy(entities),
        }
        result = evaluate_readiness(workspace)
        self.assertEqual(result["status"], RESULT_UNREADY)
        self.assertFalse(any(f.get("status") == RESULT_INVALID_MODEL for f in result["findings"]))
        self.assertTrue(any(f.get("reason") == "unresolved_nodetype" for f in result["findings"]))


if __name__ == "__main__":
    unittest.main()
