from __future__ import annotations

import copy
import unittest

from server.readiness import RESULT_INVALID_MODEL, RESULT_UNREADY, evaluate_readiness
from server.semantics import DEFAULT_COLOR_SPACES, DEFAULT_RULESETS


def entity(entity_id: str, entity_type_ref: str, properties=None):
    return {
        "id": entity_id,
        "name": entity_id,
        "entity_type_ref": entity_type_ref,
        "properties": copy.deepcopy(properties or []),
    }


def data_property(prop_id: str):
    return {
        "id": prop_id,
        "property_type_ref": "data",
        "ruleset_ref": "RULESET_DATA",
        "value": {"data_type_ref": "string", "properties": {}},
    }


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


def workspace(node_types, entities):
    return {
        "node_types": copy.deepcopy(node_types),
        "rulesets": copy.deepcopy(DEFAULT_RULESETS),
        "color_spaces": copy.deepcopy(DEFAULT_COLOR_SPACES),
        "entities": copy.deepcopy(entities),
    }


class ReadinessCardinalitySemanticsTests(unittest.TestCase):
    def test_property_max_cardinality_violation_is_unready_not_invalid_model(self):
        node_types = [
            {
                "id": "generic",
                "name": "Generic",
                "required_property_types": [],
                "owned_property_types": ["link"],
            },
            {
                "id": "single_data",
                "name": "Single Data",
                "extends": ["generic"],
                "required_property_types": ["data"],
                "owned_property_types": ["data", "link"],
                "property_cardinality": {"data": {"min": 1, "max": 1}},
            },
        ]
        result = evaluate_readiness(
            workspace(
                node_types,
                [entity("E", "single_data", [data_property("D1"), data_property("D2")])],
            )
        )
        self.assertEqual(result["status"], RESULT_UNREADY)
        self.assertFalse(any(f.get("status") == RESULT_INVALID_MODEL for f in result["findings"]))

    def test_required_link_max_cardinality_violation_is_unready_not_invalid_model(self):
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
        result = evaluate_readiness(
            workspace(
                node_types,
                [
                    entity("S1", "source"),
                    entity("S2", "source"),
                    entity(
                        "C",
                        "consumer",
                        [
                            dependency_link("L1", "S1", "C"),
                            dependency_link("L2", "S2", "C"),
                        ],
                    ),
                ],
            )
        )
        self.assertEqual(result["status"], RESULT_UNREADY)
        self.assertFalse(any(f.get("status") == RESULT_INVALID_MODEL for f in result["findings"]))


if __name__ == "__main__":
    unittest.main()
