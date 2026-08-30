from __future__ import annotations

import copy
import unittest

from server.nodetypes import DEFAULT_NODE_TYPES, validate_node_types


class NodeTypeContractTests(unittest.TestCase):
    def test_runtime_has_single_generic_input_and_output_boundary_nodetypes(self):
        by_id = {node_type["id"]: node_type for node_type in DEFAULT_NODE_TYPES}
        self.assertIn("input", by_id)
        self.assertIn("output", by_id)
        self.assertEqual(by_id["input"]["required_property_types"], [])
        self.assertEqual(by_id["output"]["required_property_types"], [])
        self.assertFalse(any(node_type_id.startswith("event_input") for node_type_id in by_id))
        self.assertFalse(any(node_type_id.startswith("event_output") for node_type_id in by_id))

    def test_runtime_has_generic_binding_nodetype(self):
        by_id = {node_type["id"]: node_type for node_type in DEFAULT_NODE_TYPES}
        self.assertIn("binding", by_id)
        self.assertEqual(by_id["binding"]["required_property_types"], [])
        self.assertEqual(by_id["binding"]["owned_property_types"], [])

    def test_required_links_accept_generic_semantic_requirement(self):
        node_types = copy.deepcopy(DEFAULT_NODE_TYPES)
        node_types.append({
            "id": "consumer",
            "name": "Consumer",
            "required_property_types": [],
            "owned_property_types": ["event"],
            "required_links": [{
                "id": "SOURCE",
                "link_type_ref": "dependency",
                "self_role": "dependent",
                "min": 1,
                "max": 1,
                "other_endpoint": {"entity_nodetype_ref": "static_file"},
            }],
        })
        index = validate_node_types(node_types)
        self.assertEqual(index["consumer"]["required_links"][0]["id"], "SOURCE")

    def test_required_link_minimum_must_be_non_negative_integer(self):
        node_types = [{
            "id": "consumer",
            "name": "Consumer",
            "required_property_types": [],
            "owned_property_types": [],
            "required_links": [{
                "id": "SOURCE",
                "link_type_ref": "dependency",
                "self_role": "dependent",
                "min": -1,
            }],
        }]
        with self.assertRaisesRegex(ValueError, "min must be a non-negative integer"):
            validate_node_types(node_types)

    def test_required_link_maximum_cannot_be_below_minimum(self):
        node_types = [{
            "id": "consumer",
            "name": "Consumer",
            "required_property_types": [],
            "owned_property_types": [],
            "required_links": [{
                "id": "SOURCE",
                "link_type_ref": "dependency",
                "self_role": "dependent",
                "min": 2,
                "max": 1,
            }],
        }]
        with self.assertRaisesRegex(ValueError, "max must be an integer >= min"):
            validate_node_types(node_types)

    def test_required_link_endpoint_constraint_is_explicit_only(self):
        node_types = [{
            "id": "consumer",
            "name": "Consumer",
            "required_property_types": [],
            "owned_property_types": [],
            "required_links": [{
                "id": "SOURCE",
                "link_type_ref": "dependency",
                "self_role": "dependent",
                "min": 1,
                "other_endpoint": {},
            }],
        }]
        with self.assertRaisesRegex(ValueError, "must constrain at least one endpoint field"):
            validate_node_types(node_types)


if __name__ == "__main__":
    unittest.main()
