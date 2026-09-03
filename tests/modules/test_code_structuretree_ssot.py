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
        self.assertIn("for item in items:", function["logic"])
        self.assertIn("if enabled:", function["logic"])
        self.assertIn("total += item.value", function["logic"])
        self.assertNotIn("def calculate", function["logic"])

        for forbidden in ("schemas", "inputs", "outputs", "interfaces", "interface_requirements", "data_flow"):
            self.assertNotIn(forbidden, node)
        self.assertEqual(node["event_surfaces"], [])
        self.assertTrue(model["projection_policy"]["function_signature_does_not_define_node_inputs"])
        self.assertTrue(model["projection_policy"]["function_variables_do_not_define_data_identity"])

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


if __name__ == "__main__":
    unittest.main()
