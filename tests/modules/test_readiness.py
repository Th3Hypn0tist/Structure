from __future__ import annotations

import copy
import unittest

from server.readiness import (
    RESULT_INVALID_MODEL,
    RESULT_READY,
    RESULT_UNREADY,
    evaluate_readiness,
)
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


def dependency_link(
    prop_id: str,
    parent_ref: str,
    child_ref: str,
    required_link_ref=None,
):
    value = {
        "link_type_ref": "dependency",
        "parent_ref": parent_ref,
        "child_ref": child_ref,
        "properties": {},
    }
    if required_link_ref is not None:
        value["required_link_ref"] = copy.deepcopy(required_link_ref)
    return {
        "id": prop_id,
        "property_type_ref": "link",
        "ruleset_ref": "RULESET_LINK_DEPENDENCY",
        "value": value,
    }


def workspace(node_types, entities):
    return {
        "node_types": copy.deepcopy(node_types),
        "rulesets": copy.deepcopy(DEFAULT_RULESETS),
        "color_spaces": copy.deepcopy(DEFAULT_COLOR_SPACES),
        "entities": copy.deepcopy(entities),
    }


BASE_NODE_TYPES = [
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
        "owned_property_types": ["data", "link"],
    },
    {
        "id": "special_source",
        "name": "Special Source",
        "extends": ["source"],
        "required_property_types": [],
        "owned_property_types": ["data", "link"],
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


class ReadinessTests(unittest.TestCase):
    def test_unbound_compatible_link_does_not_satisfy_required_link(self):
        entities = [
            entity("SOURCE", "source", [data_property("DATA")]),
            entity("CONSUMER", "consumer", [
                dependency_link("DEP", "SOURCE", "CONSUMER")
            ]),
        ]
        result = evaluate_readiness(workspace(BASE_NODE_TYPES, entities))
        self.assertEqual(result["status"], RESULT_UNREADY)
        required = [f for f in result["findings"] if f.get("kind") == "required_link"]
        self.assertEqual(required[0]["requirement_id"], "SOURCE_A")
        self.assertEqual(required[0]["count"], 0)

    def test_explicit_required_link_ref_satisfies_exact_requirement(self):
        entities = [
            entity("SOURCE", "source", [data_property("DATA")]),
            entity("CONSUMER", "consumer", [
                dependency_link(
                    "DEP",
                    "SOURCE",
                    "CONSUMER",
                    {"entity_ref": "CONSUMER", "required_link_id": "SOURCE_A"},
                )
            ]),
        ]
        result = evaluate_readiness(workspace(BASE_NODE_TYPES, entities))
        self.assertEqual(result["status"], RESULT_READY)

    def test_same_type_requirements_remain_distinct(self):
        node_types = copy.deepcopy(BASE_NODE_TYPES)
        consumer = next(item for item in node_types if item["id"] == "consumer")
        consumer["required_links"].append({
            "id": "SOURCE_B",
            "link_type_ref": "dependency",
            "self_role": "dependent",
            "min": 1,
            "max": 1,
            "other_endpoint": {"entity_nodetype_ref": "source"},
        })
        entities = [
            entity("SOURCE", "source", [data_property("DATA")]),
            entity("CONSUMER", "consumer", [
                dependency_link(
                    "DEP_A",
                    "SOURCE",
                    "CONSUMER",
                    {"entity_ref": "CONSUMER", "required_link_id": "SOURCE_A"},
                )
            ]),
        ]
        result = evaluate_readiness(workspace(node_types, entities))
        self.assertEqual(result["status"], RESULT_UNREADY)
        unresolved = [
            f for f in result["findings"]
            if f.get("kind") == "required_link" and f.get("status") == RESULT_UNREADY
        ]
        self.assertEqual([f["requirement_id"] for f in unresolved], ["SOURCE_B"])

    def test_distinct_links_can_satisfy_duplicate_type_requirements(self):
        node_types = copy.deepcopy(BASE_NODE_TYPES)
        consumer = next(item for item in node_types if item["id"] == "consumer")
        consumer["required_links"].append({
            "id": "SOURCE_B",
            "link_type_ref": "dependency",
            "self_role": "dependent",
            "min": 1,
            "max": 1,
            "other_endpoint": {"entity_nodetype_ref": "source"},
        })
        entities = [
            entity("SOURCE_A_ENTITY", "source", [data_property("DATA_A")]),
            entity("SOURCE_B_ENTITY", "source", [data_property("DATA_B")]),
            entity("CONSUMER", "consumer", [
                dependency_link(
                    "DEP_A",
                    "SOURCE_A_ENTITY",
                    "CONSUMER",
                    {"entity_ref": "CONSUMER", "required_link_id": "SOURCE_A"},
                ),
                dependency_link(
                    "DEP_B",
                    "SOURCE_B_ENTITY",
                    "CONSUMER",
                    {"entity_ref": "CONSUMER", "required_link_id": "SOURCE_B"},
                ),
            ]),
        ]
        result = evaluate_readiness(workspace(node_types, entities))
        self.assertEqual(result["status"], RESULT_READY)

    def test_endpoint_nodetype_constraint_accepts_inheritance(self):
        entities = [
            entity("SOURCE", "special_source", [data_property("DATA")]),
            entity("CONSUMER", "consumer", [
                dependency_link(
                    "DEP",
                    "SOURCE",
                    "CONSUMER",
                    {"entity_ref": "CONSUMER", "required_link_id": "SOURCE_A"},
                )
            ]),
        ]
        result = evaluate_readiness(workspace(BASE_NODE_TYPES, entities))
        self.assertEqual(result["status"], RESULT_READY)

    def test_bound_link_with_incompatible_endpoint_is_invalid_model(self):
        node_types = copy.deepcopy(BASE_NODE_TYPES)
        node_types.append({
            "id": "wrong_source",
            "name": "Wrong Source",
            "extends": ["generic"],
            "required_property_types": [],
            "owned_property_types": ["data", "link"],
        })
        entities = [
            entity("SOURCE", "wrong_source", [data_property("DATA")]),
            entity("CONSUMER", "consumer", [
                dependency_link(
                    "DEP",
                    "SOURCE",
                    "CONSUMER",
                    {"entity_ref": "CONSUMER", "required_link_id": "SOURCE_A"},
                )
            ]),
        ]
        result = evaluate_readiness(workspace(node_types, entities))
        self.assertEqual(result["status"], RESULT_INVALID_MODEL)
        self.assertTrue(any(
            finding.get("reason") == "opposite_endpoint_incompatible"
            for finding in result["findings"]
        ))

    def test_required_link_ref_with_unknown_entity_is_invalid_model(self):
        entities = [
            entity("SOURCE", "source", [data_property("DATA")]),
            entity("CONSUMER", "consumer", [
                dependency_link(
                    "DEP",
                    "SOURCE",
                    "CONSUMER",
                    {"entity_ref": "MISSING", "required_link_id": "SOURCE_A"},
                )
            ]),
        ]
        result = evaluate_readiness(workspace(BASE_NODE_TYPES, entities))
        self.assertEqual(result["status"], RESULT_INVALID_MODEL)
        self.assertTrue(any(
            finding.get("reason") == "required_link_entity_ref_unresolved"
            for finding in result["findings"]
        ))

    def test_required_link_ref_shape_is_exact(self):
        entities = [
            entity("SOURCE", "source", [data_property("DATA")]),
            entity("CONSUMER", "consumer", [
                dependency_link(
                    "DEP",
                    "SOURCE",
                    "CONSUMER",
                    {
                        "entity_ref": "CONSUMER",
                        "required_link_id": "SOURCE_A",
                        "legacy_extra": True,
                    },
                )
            ]),
        ]
        result = evaluate_readiness(workspace(BASE_NODE_TYPES, entities))
        self.assertEqual(result["status"], RESULT_INVALID_MODEL)
        self.assertTrue(any(
            finding.get("reason") == "required_link_ref_wrong_shape"
            for finding in result["findings"]
        ))

    def test_historical_non_effective_binding_does_not_satisfy_current_requirement(self):
        entities = [
            entity("SOURCE", "source", [data_property("DATA")]),
            entity("CONSUMER", "consumer", [
                dependency_link(
                    "OLD_DEP",
                    "SOURCE",
                    "CONSUMER",
                    {"entity_ref": "CONSUMER", "required_link_id": "REMOVED_OLD_REQUIREMENT"},
                )
            ]),
        ]
        result = evaluate_readiness(workspace(BASE_NODE_TYPES, entities))
        self.assertEqual(result["status"], RESULT_UNREADY)
        self.assertFalse(any(
            finding.get("link_ref") == "OLD_DEP" and finding.get("status") == RESULT_INVALID_MODEL
            for finding in result["findings"]
        ))


if __name__ == "__main__":
    unittest.main()
