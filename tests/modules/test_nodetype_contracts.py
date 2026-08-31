from __future__ import annotations

import copy
import unittest

from server.nodetypes import (
    effective_property_cardinality,
    effective_required_links,
    effective_required_property_types,
    node_type_is_a,
    node_type_lineage,
    validate_node_types,
)


def node_type(
    node_type_id: str,
    *,
    extends=None,
    required=None,
    owned=None,
    cardinality=None,
    required_links=None,
):
    value = {
        "id": node_type_id,
        "name": node_type_id,
        "required_property_types": list(required or []),
        "owned_property_types": list(owned or []),
    }
    if extends is not None:
        value["extends"] = list(extends)
    if cardinality is not None:
        value["property_cardinality"] = copy.deepcopy(cardinality)
    if required_links is not None:
        value["required_links"] = copy.deepcopy(required_links)
    return value


class NodeTypeContractTests(unittest.TestCase):
    def test_extends_is_an_array_and_supports_multiple_inheritance(self):
        registry = [
            node_type("generic"),
            node_type("left", extends=["generic"], required=["data"]),
            node_type("right", extends=["generic"], required=["event"]),
            node_type("child", extends=["left", "right"]),
        ]
        index = validate_node_types(registry)
        self.assertEqual(
            [item["id"] for item in node_type_lineage("child", index)],
            ["generic", "left", "right", "child"],
        )
        self.assertEqual(
            effective_required_property_types("child", index),
            ["data", "event"],
        )

    def test_scalar_extends_is_invalid_registry(self):
        registry = [node_type("generic"), node_type("child")]
        registry[1]["extends"] = "generic"
        with self.assertRaisesRegex(ValueError, "extends must be an array"):
            validate_node_types(registry)

    def test_inheritance_cycle_is_invalid_registry(self):
        registry = [
            node_type("a", extends=["b"]),
            node_type("b", extends=["a"]),
        ]
        with self.assertRaisesRegex(ValueError, "inheritance cycle"):
            validate_node_types(registry)

    def test_missing_parent_is_invalid_registry(self):
        with self.assertRaisesRegex(ValueError, "extends does not resolve"):
            validate_node_types([node_type("child", extends=["missing"])])

    def test_nodetype_matching_accepts_inherited_type(self):
        index = validate_node_types([
            node_type("generic"),
            node_type("source", extends=["generic"]),
            node_type("special", extends=["source"]),
        ])
        self.assertTrue(node_type_is_a("special", "source", index))
        self.assertTrue(node_type_is_a("special", "generic", index))
        self.assertFalse(node_type_is_a("source", "special", index))

    def test_property_cardinality_composes_to_strictest_compatible_constraint(self):
        index = validate_node_types([
            node_type("generic", cardinality={"data": {"min": 1, "max": 5}}),
            node_type("left", extends=["generic"], cardinality={"data": {"min": 2}}),
            node_type("right", extends=["generic"], cardinality={"data": {"max": 3}}),
            node_type("child", extends=["left", "right"]),
        ])
        self.assertEqual(
            effective_property_cardinality("child", index),
            {"data": {"min": 2, "max": 3}},
        )

    def test_incompatible_inherited_cardinality_is_conflict(self):
        index = validate_node_types([
            node_type("left", cardinality={"data": {"min": 3}}),
            node_type("right", cardinality={"data": {"max": 2}}),
            node_type("child", extends=["left", "right"]),
        ])
        with self.assertRaisesRegex(ValueError, "conflicting inherited property_cardinality"):
            effective_property_cardinality("child", index)

    def test_required_links_union_by_stable_identity(self):
        requirement_a = {
            "id": "SOURCE_A",
            "link_type_ref": "dependency",
            "self_role": "dependent",
            "min": 1,
        }
        requirement_b = {
            "id": "SOURCE_B",
            "link_type_ref": "dependency",
            "self_role": "dependent",
            "min": 1,
        }
        index = validate_node_types([
            node_type("generic", required_links=[requirement_a]),
            node_type("child", extends=["generic"], required_links=[requirement_b]),
        ])
        self.assertEqual(
            [item["id"] for item in effective_required_links("child", index)],
            ["SOURCE_A", "SOURCE_B"],
        )

    def test_conflicting_same_required_link_identity_is_invalid_effective_registry(self):
        requirement_a = {
            "id": "SOURCE",
            "link_type_ref": "dependency",
            "self_role": "dependent",
            "min": 1,
        }
        requirement_b = {
            "id": "SOURCE",
            "link_type_ref": "dependency",
            "self_role": "dependent",
            "min": 2,
        }
        index = validate_node_types([
            node_type("left", required_links=[requirement_a]),
            node_type("right", required_links=[requirement_b]),
            node_type("child", extends=["left", "right"]),
        ])
        with self.assertRaisesRegex(ValueError, "conflicting inherited required_link id"):
            effective_required_links("child", index)


if __name__ == "__main__":
    unittest.main()
