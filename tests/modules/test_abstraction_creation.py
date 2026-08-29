from __future__ import annotations

import copy
import unittest

from cw_oracle import data_property, entity_record, function_property, link_property, workspace_fixture
from server.abstraction_creation import analyze_abstraction_creation


class AbstractionCreationAnalysisTests(unittest.TestCase):
    def test_internal_subgraph_preserves_selected_identity_and_reports_minimal_closure(self):
        workspace = workspace_fixture()
        a = entity_record("A", entity_type_ref="component")
        b = entity_record("B", entity_type_ref="component")
        a["properties"].append(
            link_property("LINK_AB", "RULESET_LINK_DEPENDENCY", "dependency", "A", "B")
        )
        workspace["entities"] = [a, b]

        preview = analyze_abstraction_creation(workspace, ["A", "B"])

        self.assertEqual(preview["internal"]["entity_ids"], ["A", "B"])
        self.assertEqual(preview["internal"]["internal_link_ids"], ["LINK_AB"])
        self.assertEqual(preview["boundary"]["incoming"], [])
        self.assertEqual(preview["boundary"]["outgoing"], [])
        self.assertEqual(preview["issues"], [])
        self.assertTrue(preview["can_commit"])
        self.assertEqual(preview["semantic_closure"]["node_type_ids"], ["component"])
        self.assertEqual(preview["semantic_closure"]["ruleset_ids"], ["RULESET_LINK_DEPENDENCY"])
        self.assertEqual(preview["semantic_closure"]["color_space_ids"], ["COLORSPACE_DEPENDENCY"])

    def test_crossing_link_is_classified_without_guessing_boundary_policy(self):
        workspace = workspace_fixture()
        outside = entity_record("OUTSIDE", entity_type_ref="component")
        inside = entity_record("INSIDE", entity_type_ref="component")
        outside["properties"].append(
            link_property("LINK_IN", "RULESET_LINK_DEPENDENCY", "dependency", "OUTSIDE", "INSIDE")
        )
        workspace["entities"] = [outside, inside]

        preview = analyze_abstraction_creation(workspace, ["INSIDE"])

        self.assertEqual(len(preview["boundary"]["incoming"]), 1)
        crossing = preview["boundary"]["incoming"][0]
        self.assertEqual(crossing["property_id"], "LINK_IN")
        self.assertEqual(crossing["reference_ref"], "OUTSIDE")
        self.assertIsNone(crossing["boundary_policy"])
        self.assertFalse(preview["can_commit"])
        self.assertEqual(preview["issues"][0]["kind"], "missing_boundary_policy")
        self.assertEqual(preview["issues"][0]["status"], "blocks_commit")

    def test_function_refs_cross_boundary_explicitly(self):
        workspace = workspace_fixture()
        outside = entity_record("DATA_OWNER", entity_type_ref="component", properties=[data_property("DATA_EXTERNAL")])
        inside = entity_record(
            "FUNCTION_OWNER",
            entity_type_ref="component",
            properties=[function_property("FUNCTION_A", input_refs=["DATA_EXTERNAL"])],
        )
        workspace["entities"] = [outside, inside]

        preview = analyze_abstraction_creation(workspace, ["FUNCTION_OWNER"])

        self.assertEqual(len(preview["boundary"]["incoming"]), 1)
        crossing = preview["boundary"]["incoming"][0]
        self.assertEqual(crossing["property_id"], "FUNCTION_A")
        self.assertEqual(crossing["reference_field"], "input_refs")
        self.assertEqual(crossing["reference_ref"], "DATA_EXTERNAL")
        self.assertFalse(preview["can_commit"])

    def test_required_link_satisfied_only_outside_becomes_required_input(self):
        workspace = workspace_fixture()
        workspace["node_types"].append({
            "id": "consumer",
            "name": "Consumer",
            "required_property_types": [],
            "owned_property_types": [],
            "required_links": [{
                "id": "REQ_SOURCE",
                "link_type_ref": "dependency",
                "self_role": "dependent",
                "min": 1,
                "max": 1,
                "other_endpoint": {"entity_nodetype_ref": "component"},
            }],
        })
        source = entity_record("SOURCE", entity_type_ref="component")
        consumer = entity_record("CONSUMER", entity_type_ref="consumer")
        source["properties"].append(
            link_property("LINK_DEP", "RULESET_LINK_DEPENDENCY", "dependency", "SOURCE", "CONSUMER")
        )
        workspace["entities"] = [source, consumer]

        preview = analyze_abstraction_creation(workspace, ["CONSUMER"])

        self.assertEqual(len(preview["boundary"]["required_inputs"]), 1)
        requirement = preview["boundary"]["required_inputs"][0]
        self.assertEqual(requirement["requirement_id"], "REQ_SOURCE")
        self.assertEqual(requirement["internal_count"], 0)
        self.assertEqual(requirement["status"], "requires_input_boundary")

    def test_required_link_satisfied_inside_does_not_create_required_input(self):
        workspace = workspace_fixture()
        workspace["node_types"].append({
            "id": "consumer",
            "name": "Consumer",
            "required_property_types": [],
            "owned_property_types": [],
            "required_links": [{
                "id": "REQ_SOURCE",
                "link_type_ref": "dependency",
                "self_role": "dependent",
                "min": 1,
                "other_endpoint": {"entity_nodetype_ref": "component"},
            }],
        })
        source = entity_record("SOURCE", entity_type_ref="component")
        consumer = entity_record("CONSUMER", entity_type_ref="consumer")
        source["properties"].append(
            link_property("LINK_DEP", "RULESET_LINK_DEPENDENCY", "dependency", "SOURCE", "CONSUMER")
        )
        workspace["entities"] = [source, consumer]

        preview = analyze_abstraction_creation(workspace, ["SOURCE", "CONSUMER"])

        self.assertEqual(preview["boundary"]["required_inputs"], [])

    def test_external_coordinate_space_is_explicit_blocking_issue(self):
        workspace = workspace_fixture()
        space = entity_record("SPACE", entity_type_ref="system")
        inside = entity_record("INSIDE", entity_type_ref="component")
        inside["coordinate_space_ref"] = "SPACE"
        workspace["entities"] = [space, inside]

        preview = analyze_abstraction_creation(workspace, ["INSIDE"])

        self.assertIn(
            {
                "kind": "coordinate_space_crossing",
                "entity_id": "INSIDE",
                "coordinate_space_ref": "SPACE",
                "status": "requires_policy",
            },
            preview["issues"],
        )
        self.assertFalse(preview["can_commit"])

    def test_preview_does_not_mutate_workspace(self):
        workspace = workspace_fixture()
        workspace["entities"] = [entity_record("A", entity_type_ref="component")]
        source = copy.deepcopy(workspace)

        analyze_abstraction_creation(workspace, ["A"])

        self.assertEqual(workspace, source)


if __name__ == "__main__":
    unittest.main()
