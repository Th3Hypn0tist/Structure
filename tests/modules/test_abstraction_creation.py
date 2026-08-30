from __future__ import annotations

import copy
import unittest

from cw_oracle import data_property, entity_record, function_property, link_property, workspace_fixture
from server.abstraction_creation import analyze_abstraction_creation, compile_abstraction_creation
from server.readiness import evaluate_readiness


class AbstractionCreationAnalysisTests(unittest.TestCase):
    def test_internal_subgraph_preserves_selected_identity_and_reports_minimal_closure(self):
        workspace = workspace_fixture()
        a = entity_record("A", entity_type_ref="component")
        b = entity_record("B", entity_type_ref="component")
        b["properties"].append(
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
        inside["properties"].append(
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

    def test_external_function_ref_into_selection_is_not_missed(self):
        workspace = workspace_fixture()
        inside = entity_record("DATA_OWNER", entity_type_ref="component", properties=[data_property("DATA_INTERNAL")])
        outside = entity_record(
            "FUNCTION_OWNER",
            entity_type_ref="component",
            properties=[function_property("FUNCTION_A", input_refs=["DATA_INTERNAL"])],
        )
        workspace["entities"] = [inside, outside]

        preview = analyze_abstraction_creation(workspace, ["DATA_OWNER"])

        self.assertEqual(len(preview["boundary"]["outgoing"]), 1)
        self.assertEqual(preview["boundary"]["outgoing"][0]["property_id"], "FUNCTION_A")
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
        consumer["properties"].append(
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
        consumer["properties"].append(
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
                "direction": "incoming",
                "entity_id": "INSIDE",
                "coordinate_space_ref": "SPACE",
                "status": "requires_policy",
            },
            preview["issues"],
        )
        self.assertFalse(preview["can_commit"])

    def test_external_entity_using_selected_coordinate_space_is_also_blocked(self):
        workspace = workspace_fixture()
        space = entity_record("SPACE", entity_type_ref="system")
        outside = entity_record("OUTSIDE", entity_type_ref="component")
        outside["coordinate_space_ref"] = "SPACE"
        workspace["entities"] = [space, outside]

        preview = analyze_abstraction_creation(workspace, ["SPACE"])

        self.assertEqual(preview["issues"][0]["direction"], "outgoing")
        self.assertFalse(preview["can_commit"])

    def test_preview_does_not_mutate_workspace(self):
        workspace = workspace_fixture()
        workspace["entities"] = [entity_record("A", entity_type_ref="component")]
        source = copy.deepcopy(workspace)

        analyze_abstraction_creation(workspace, ["A"])

        self.assertEqual(workspace, source)


class AbstractionCompilerTests(unittest.TestCase):
    def test_closed_subgraph_compiles_without_mutating_source(self):
        workspace = workspace_fixture()
        a = entity_record("A", entity_type_ref="component", position=[1, 0, 0])
        b = entity_record("B", entity_type_ref="component", position=[2, 0, 0])
        b["properties"].append(
            link_property("LINK_AB", "RULESET_LINK_DEPENDENCY", "dependency", "A", "B")
        )
        workspace["entities"] = [a, b]
        original = copy.deepcopy(workspace)

        result = compile_abstraction_creation(
            workspace,
            ["A", "B"],
            abstraction_id="PAIR",
            abstraction_name="Pair",
            mount_position=[10, 1, 0],
        )

        self.assertEqual(workspace, original)
        self.assertFalse(result["source_mutated"])
        self.assertEqual([entity["id"] for entity in result["abstraction"]["entities"]], ["A", "B"])
        self.assertEqual(result["abstraction"]["entities"][1]["properties"][0]["id"], "LINK_AB")
        parent_ids = {entity["id"] for entity in result["parent_workspace"]["entities"]}
        self.assertNotIn("A", parent_ids)
        self.assertNotIn("B", parent_ids)
        mount = next(entity for entity in result["parent_workspace"]["entities"] if entity["id"] == result["mount"]["entity_id"])
        self.assertEqual(mount["position"], [10.0, 1.0, 0.0])
        self.assertEqual(mount["properties"][0]["value"]["abstraction_ref"], "PAIR")

    def test_required_input_is_canonical_generic_input_and_does_not_satisfy_requirement(self):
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
        workspace["entities"] = [entity_record("CONSUMER", entity_type_ref="consumer")]

        result = compile_abstraction_creation(
            workspace,
            ["CONSUMER"],
            abstraction_id="CONSUMER_BLOCK",
            abstraction_name="Consumer Block",
            mount_position=[0, 0, 0],
            required_input_positions={"CONSUMER:REQ_SOURCE": [-2, 0, 0]},
        )

        abstraction = result["abstraction"]
        input_entity = next(entity for entity in abstraction["entities"] if entity["entity_type_ref"] == "input")
        consumer = next(entity for entity in abstraction["entities"] if entity["id"] == "CONSUMER")
        boundary_link = next(prop for prop in consumer["properties"] if prop["property_type_ref"] == "link")
        self.assertEqual(boundary_link["value"]["parent_ref"], input_entity["id"])
        self.assertEqual(boundary_link["value"]["child_ref"], "CONSUMER")
        self.assertIn("input", {item["id"] for item in abstraction["node_types"]})

        readiness = evaluate_readiness(abstraction)
        finding = next(item for item in readiness["findings"] if item.get("requirement_id") == "REQ_SOURCE")
        self.assertEqual(finding["status"], "unresolved")
        self.assertEqual(finding["count"], 0)
        self.assertEqual(finding["boundary_exposure_link_ids"], [boundary_link["id"]])
        self.assertIn(input_entity["id"], readiness["affected_refs"])
        self.assertIn(boundary_link["id"], readiness["affected_refs"])
        self.assertIn("CONSUMER", readiness["affected_refs"])

    def test_required_input_requires_explicit_canonical_position(self):
        workspace = workspace_fixture()
        workspace["node_types"].append({
            "id": "consumer",
            "name": "Consumer",
            "required_property_types": [],
            "owned_property_types": [],
            "required_links": [{"id": "REQ", "link_type_ref": "dependency", "self_role": "dependent", "min": 1}],
        })
        workspace["entities"] = [entity_record("CONSUMER", entity_type_ref="consumer")]

        with self.assertRaisesRegex(ValueError, "required_input_positions"):
            compile_abstraction_creation(
                workspace,
                ["CONSUMER"],
                abstraction_id="X",
                abstraction_name="X",
                mount_position=[0, 0, 0],
            )

    def test_crossing_reference_cannot_compile_without_explicit_policy_and_address_contract(self):
        workspace = workspace_fixture()
        outside = entity_record("OUTSIDE", entity_type_ref="component")
        inside = entity_record("INSIDE", entity_type_ref="component")
        inside["properties"].append(
            link_property("LINK_IN", "RULESET_LINK_DEPENDENCY", "dependency", "OUTSIDE", "INSIDE")
        )
        workspace["entities"] = [outside, inside]

        with self.assertRaisesRegex(ValueError, "blocking issues"):
            compile_abstraction_creation(
                workspace,
                ["INSIDE"],
                abstraction_id="INSIDE_ONLY",
                abstraction_name="Inside",
                mount_position=[0, 0, 0],
            )


if __name__ == "__main__":
    unittest.main()
