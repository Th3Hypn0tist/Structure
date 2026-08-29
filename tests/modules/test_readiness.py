from __future__ import annotations

import copy
import unittest

from server.readiness import evaluate_readiness
from server.workspace import DEFAULT_WORKSPACE


def entity(entity_id: str, node_type: str, *, properties=None):
    return {
        "id": entity_id,
        "name": entity_id,
        "entity_type_ref": node_type,
        "position": [0.0, 0.0, 0.0],
        "properties": list(properties or []),
    }


def link(link_id: str, ruleset_ref: str, link_type_ref: str, parent_ref: str, child_ref: str):
    return {
        "id": link_id,
        "property_type_ref": "link",
        "ruleset_ref": ruleset_ref,
        "value": {
            "link_type_ref": link_type_ref,
            "parent_ref": parent_ref,
            "child_ref": child_ref,
            "properties": {},
        },
    }


def data(data_id: str):
    return {
        "id": data_id,
        "property_type_ref": "data",
        "ruleset_ref": "RULESET_DATA",
        "value": {"data_type_ref": "test", "properties": {}},
    }


class ReadinessTests(unittest.TestCase):
    def workspace(self):
        workspace = copy.deepcopy(DEFAULT_WORKSPACE)
        workspace["entities"] = []
        return workspace

    def test_required_link_missing_is_unresolved_not_invalid(self):
        workspace = self.workspace()
        workspace["node_types"].append({
            "id": "consumer",
            "name": "Consumer",
            "required_property_types": [],
            "owned_property_types": [],
            "required_links": [{
                "id": "needs_dependency",
                "link_type_ref": "dependency",
                "self_role": "dependent",
                "min": 1,
            }],
        })
        workspace["entities"] = [entity("B", "consumer")]

        result = evaluate_readiness(workspace)

        self.assertEqual(result["status"], "unresolved")
        self.assertEqual(result["unresolved_root_refs"], ["B"])
        finding = next(item for item in result["findings"] if item["requirement_id"] == "needs_dependency")
        self.assertEqual(finding["status"], "unresolved")
        self.assertEqual(finding["reason"], "below_minimum")
        self.assertEqual(finding["count"], 0)

    def test_unresolved_propagates_only_in_ruleset_impact_direction(self):
        workspace = self.workspace()
        workspace["node_types"].append({
            "id": "needs_data",
            "name": "Needs Data",
            "required_property_types": ["data"],
            "owned_property_types": ["data"],
        })
        workspace["entities"] = [
            entity("A", "generic", properties=[
                link("LINK_A_B", "RULESET_LINK_DEPENDENCY", "dependency", "A", "B")
            ]),
            entity("B", "needs_data", properties=[
                link("LINK_B_C", "RULESET_LINK_DEPENDENCY", "dependency", "B", "C")
            ]),
            entity("C", "generic"),
        ]

        result = evaluate_readiness(workspace)

        self.assertEqual(result["unresolved_root_refs"], ["B"])
        self.assertIn("B", result["affected_refs"])
        self.assertIn("C", result["affected_refs"])
        self.assertIn("LINK_B_C", result["affected_refs"])
        self.assertNotIn("A", result["affected_refs"])
        self.assertNotIn("LINK_A_B", result["affected_refs"])

    def test_resolving_root_clears_directional_chain(self):
        workspace = self.workspace()
        workspace["node_types"].append({
            "id": "needs_data",
            "name": "Needs Data",
            "required_property_types": ["data"],
            "owned_property_types": ["data"],
        })
        workspace["entities"] = [
            entity("A", "generic", properties=[
                link("LINK_A_B", "RULESET_LINK_DEPENDENCY", "dependency", "A", "B")
            ]),
            entity("B", "needs_data", properties=[
                data("DATA_B"),
                link("LINK_B_C", "RULESET_LINK_DEPENDENCY", "dependency", "B", "C")
            ]),
            entity("C", "generic"),
        ]

        result = evaluate_readiness(workspace)

        self.assertEqual(result["status"], "resolved")
        self.assertEqual(result["unresolved_root_refs"], [])
        self.assertEqual(result["affected_refs"], [])

    def test_relation_without_unresolved_impact_does_not_propagate(self):
        workspace = self.workspace()
        workspace["node_types"].append({
            "id": "needs_data",
            "name": "Needs Data",
            "required_property_types": ["data"],
            "owned_property_types": ["data"],
        })
        workspace["entities"] = [
            entity("B", "needs_data", properties=[
                link("LINK_B_C", "RULESET_LINK_RELATION", "relation", "B", "C")
            ]),
            entity("C", "generic"),
        ]

        result = evaluate_readiness(workspace)

        self.assertEqual(result["unresolved_root_refs"], ["B"])
        self.assertEqual(result["affected_refs"], ["B"])

    def test_required_link_endpoint_constraint_is_honored(self):
        workspace = self.workspace()
        workspace["node_types"].append({
            "id": "consumer",
            "name": "Consumer",
            "required_property_types": [],
            "owned_property_types": [],
            "required_links": [{
                "id": "needs_static_file",
                "link_type_ref": "dependency",
                "self_role": "dependent",
                "min": 1,
                "other_endpoint": {"entity_nodetype_ref": "static_file"},
            }],
        })
        workspace["entities"] = [
            entity("WRONG", "generic", properties=[
                link("LINK_WRONG_B", "RULESET_LINK_DEPENDENCY", "dependency", "WRONG", "B")
            ]),
            entity("B", "consumer"),
        ]

        unresolved = evaluate_readiness(workspace)
        finding = next(item for item in unresolved["findings"] if item["requirement_id"] == "needs_static_file")
        self.assertEqual(finding["status"], "unresolved")
        self.assertEqual(finding["count"], 0)

        workspace["entities"].append(entity("FILE", "static_file", properties=[data("DATA_FILE")]))
        workspace["entities"][2]["properties"].append(
            link("LINK_FILE_B", "RULESET_LINK_DEPENDENCY", "dependency", "FILE", "B")
        )
        resolved = evaluate_readiness(workspace)
        finding = next(item for item in resolved["findings"] if item["requirement_id"] == "needs_static_file")
        self.assertEqual(finding["status"], "resolved")
        self.assertEqual(finding["matching_link_ids"], ["LINK_FILE_B"])


if __name__ == "__main__":
    unittest.main()
