from __future__ import annotations

import unittest

from server.repository_projection_dispatch import build_repository_projection


class CodeStructureTreeSSOTTests(unittest.TestCase):
    def test_explicit_code_authored_entities_are_members_beneath_their_file_entity(self):
        source = '''
def _property(prop_id, property_type_ref, ruleset_ref, value):
    return {"id": prop_id, "property_type_ref": property_type_ref, "ruleset_ref": ruleset_ref, "value": value}

def _event(prop_id, event_type_ref):
    return _property(prop_id, "event", "RULESET_EVENT", {"event_type_ref": event_type_ref, "properties": {}})

def _link(prop_id, ruleset_ref, link_type_ref, parent_ref, child_ref):
    return _property(prop_id, "link", ruleset_ref, {"link_type_ref": link_type_ref, "parent_ref": parent_ref, "child_ref": child_ref, "properties": {}})

def _entity(entity_id, name, entity_type_ref, properties=None):
    return {"id": entity_id, "name": name, "entity_type_ref": entity_type_ref, "properties": properties or []}

ENTITIES = [
    _entity("ROOT", "Root", "system", [_event("EVENT_ROOT", "start")]),
    _entity("WORKER", "Worker", "component", [
        _link("LINK_ROOT_WORKER", "RULESET_LINK_CONTAINMENT", "containment", "ROOT", "WORKER"),
        _link("LINK_WORKER_ROOT", "RULESET_LINK_DEPENDENCY", "dependency", "ROOT", "WORKER"),
    ]),
]
'''
        model = build_repository_projection(
            [{"path": "server/demo.py", "content": source}],
            source_id="repo:literal-entity-ssot",
        )

        file_node = next(node for node in model["nodes"] if node.get("structural_ref") == "FILE::server/demo.py")
        declared = {
            node["canonical_ref"]: node
            for node in model["nodes"]
            if node.get("source_kind") == "code_declared_entity"
        }
        self.assertEqual(set(declared), {"ROOT", "WORKER"})
        self.assertTrue(all(node["declaration_file_ref"] == "FILE::server/demo.py" for node in declared.values()))
        self.assertTrue(all(node["structure_tree_member_refs"] == ["FILE::server/demo.py"] for node in declared.values()))

        hierarchy = next(item for item in model["hierarchies"] if item["hierarchy_id"] == "repository_structure")
        memberships = {item["member_ref"]: item for item in hierarchy["memberships"]}
        self.assertEqual(memberships["ROOT"]["parent_ref"], "FILE::server/demo.py")
        self.assertEqual(memberships["WORKER"]["parent_ref"], "FILE::server/demo.py")
        self.assertEqual(file_node["identity_ref"], "FILE::server/demo.py")

        containment = next(link for link in model["links"] if link.get("declared_property_id") == "LINK_ROOT_WORKER")
        dependency = next(link for link in model["links"] if link.get("declared_property_id") == "LINK_WORKER_ROOT")
        self.assertEqual(containment["link_kind"], "containment")
        self.assertEqual(dependency["link_kind"], "dependency")
        self.assertEqual(dependency["source_projection_id"], declared["WORKER"]["projection_id"])
        self.assertEqual(dependency["target_projection_id"], declared["ROOT"]["projection_id"])

    def test_function_symbols_do_not_create_schema_inputs_outputs_or_data_flow(self):
        model = build_repository_projection(
            [{
                "path": "logic.py",
                "content": (
                    "def calculate(items, enabled):\n"
                    "    total = 0\n"
                    "    for item in items:\n"
                    "        if enabled:\n"
                    "            total += item.value\n"
                    "    return total\n"
                ),
            }],
            source_id="repo:function-ssot",
        )
        node = next(item for item in model["nodes"] if item.get("source_path") == "logic.py" and item.get("source_kind") == "code_file")
        function = node["function_surfaces"][0]
        self.assertEqual(function["label"], "calculate()")
        self.assertEqual(function["logic"]["representation_ref"], "python")
        self.assertIn("for item in items:", function["logic"]["source"])
        self.assertIn("if enabled:", function["logic"]["source"])
        self.assertIn("total += item.value", function["logic"]["source"])
        self.assertNotIn("def calculate", function["logic"]["source"])

        for forbidden in ("schemas", "inputs", "outputs", "interfaces", "interface_requirements", "data_flow"):
            self.assertNotIn(forbidden, node)
        self.assertEqual(node["event_surfaces"], [])
        self.assertEqual([item for item in model["nodes"] if item.get("source_kind") == "implementation_function"], [])
        self.assertTrue(model["projection_policy"]["function_is_file_property"])
        self.assertFalse(model["projection_policy"]["function_is_structure_tree_node"])
        self.assertTrue(model["projection_policy"]["function_signature_does_not_define_node_inputs"])
        self.assertTrue(model["projection_policy"]["function_variables_do_not_define_data_identity"])
        self.assertTrue(model["projection_policy"]["function_logic_is_implementation_representation_not_canonical_logic"])

    def test_import_is_evidence_not_canonical_dependency(self):
        model = build_repository_projection(
            [
                {"path": "a.py", "content": "def value():\n    return 1\n"},
                {"path": "b.py", "content": "from a import value\n\ndef run():\n    return value()\n"},
            ],
            source_id="repo:import-evidence",
        )
        self.assertEqual([link for link in model["links"] if link.get("link_kind") == "dependency"], [])
        evidence = model["implementation_dependency_evidence"]
        match = next(item for item in evidence if item.get("target_entity_ref") == "FILE::a.py")
        self.assertEqual(match["source_entity_ref"], "FILE::b.py")
        self.assertEqual(match["canonical_dependency_status"], "UNRESOLVED")

    def test_explicit_function_call_is_property_evidence_not_node_hierarchy(self):
        model = build_repository_projection(
            [
                {
                    "path": "worker.py",
                    "content": (
                        "def transform(value):\n"
                        "    return value * 2\n"
                    ),
                },
                {
                    "path": "app.py",
                    "content": (
                        "from worker import transform\n\n"
                        "def run(value):\n"
                        "    result = transform(value)\n"
                        "    return result\n"
                    ),
                },
            ],
            source_id="repo:function-call-evidence",
        )

        self.assertEqual([node for node in model["nodes"] if node.get("source_kind") == "implementation_function"], [])
        self.assertNotIn("implementation_function_calls", {item["hierarchy_id"] for item in model["hierarchies"]})

        file_nodes = {
            node["identity_ref"]: node
            for node in model["nodes"]
            if isinstance(node.get("identity_ref"), str) and node["identity_ref"].startswith("FILE::")
        }
        worker_function = file_nodes["FILE::worker.py"]["function_surfaces"][0]
        app_function = file_nodes["FILE::app.py"]["function_surfaces"][0]
        self.assertEqual(worker_function["label"], "transform()")
        self.assertEqual(app_function["label"], "run()")
        self.assertEqual(worker_function["logic"]["representation_ref"], "python")

        calls = model["implementation_function_call_evidence"]
        resolved = [item for item in calls if item.get("resolution_status") == "RESOLVED"]
        self.assertEqual(len(resolved), 1)
        call = resolved[0]
        self.assertEqual(call["source_function_ref"], app_function["implementation_function_ref"])
        self.assertEqual(call["target_function_ref"], worker_function["implementation_function_ref"])
        self.assertEqual(call["source_file_ref"], "FILE::app.py")
        self.assertEqual(call["target_file_ref"], "FILE::worker.py")
        self.assertEqual(call["function_property_scope"], "FILE")
        self.assertEqual(call["input_refs"], [])
        self.assertEqual(call["output_refs"], [])
        self.assertEqual(call["argument_evidence"], ["value"])
        self.assertEqual(call["output_evidence"], ["result"])
        self.assertEqual(call["canonical_function_call_status"], "UNRESOLVED")

        surface_calls = app_function["implementation_call_evidence"]
        self.assertEqual(len(surface_calls), 1)
        self.assertEqual(surface_calls[0]["evidence_id"], call["evidence_id"])
        self.assertTrue(model["projection_policy"]["implementation_function_call_is_property_evidence"])
        self.assertFalse(model["projection_policy"]["implementation_function_calls_are_separate_hierarchy"])
        self.assertTrue(model["projection_policy"]["hierarchy_navigation_targets_structure_tree_nodes_only"])


if __name__ == "__main__":
    unittest.main()
