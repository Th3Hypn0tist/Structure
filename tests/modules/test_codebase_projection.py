from __future__ import annotations

import unittest

from server.repository_projection_dispatch import build_repository_projection


class CodeSemanticsInsideRepoStructureTreeTests(unittest.TestCase):
    def test_mixed_language_repo_keeps_imports_as_implementation_evidence_and_functions_as_behavior(self):
        projection = build_repository_projection(
            [
                {
                    "path": "web/index.html",
                    "content": "<!-- Browser entry -->\n<link rel=\"stylesheet\" href=\"./style.css\">\n<script src=\"./app.js\"></script>\n",
                },
                {
                    "path": "web/style.css",
                    "content": "/* Page styles */\nbody { margin: 0; }\n",
                },
                {
                    "path": "web/app.js",
                    "content": "// Browser behavior\n// Starts the UI\nfunction start() { return true; }\n",
                },
                {
                    "path": "server/main.py",
                    "content": '"""Server module."""\n\n# Starts server\ndef run():\n    """Run application."""\n    return 1\n',
                },
            ],
            source_id="repo:mixed-web",
        )

        self.assertEqual(projection["adapter"], "structure-tree")
        self.assertEqual(projection["structure_tree"]["abstraction_kind"], "repo")
        self.assertEqual(projection["active_hierarchy_id"], "repository_structure")
        self.assertEqual(projection["available_hierarchies"][0]["hierarchy_id"], "repository_structure")
        self.assertEqual(projection["summary"]["semantic_nodes"], 4)
        self.assertEqual(projection["summary"]["semantic_node_count"], 4)
        self.assertGreater(projection["summary"]["projected_nodes"], 4)
        self.assertEqual(projection["summary"]["event_surfaces"], 0)
        self.assertEqual(projection["summary"]["detected_functions"], 2)

        files = {
            node["source_path"]: node
            for node in projection["nodes"]
            if node.get("source_kind") == "code_file"
        }
        self.assertEqual(files["web/index.html"]["canonical_ref"], "FILE::web/index.html")
        self.assertEqual(files["web/style.css"]["canonical_ref"], "FILE::web/style.css")
        self.assertEqual(files["web/app.js"]["canonical_ref"], "FILE::web/app.js")
        self.assertEqual(files["server/main.py"]["canonical_ref"], "FILE::server/main.py")
        self.assertEqual(files["web/app.js"]["event_surfaces"], [])
        self.assertEqual(files["server/main.py"]["event_surfaces"], [])
        self.assertEqual([item["label"] for item in files["web/app.js"]["function_surfaces"]], ["start()"])
        self.assertEqual([item["label"] for item in files["server/main.py"]["function_surfaces"]], ["run()"])
        self.assertEqual(
            files["server/main.py"]["function_surfaces"][0]["logic"],
            {"representation_ref": "python", "source": "return 1"},
        )
        self.assertNotIn("implementation_functions", files["web/app.js"])
        self.assertNotIn("implementation_functions", files["server/main.py"])
        self.assertIn("Browser behavior", files["web/app.js"]["description"])
        self.assertIn("Server module", files["server/main.py"]["description"])

        dependencies = [link for link in projection["links"] if link.get("link_kind") == "dependency"]
        self.assertEqual(dependencies, [])
        evidence = projection["implementation_dependency_evidence"]
        specs = {item.get("import_spec") for item in evidence}
        self.assertIn("./style.css", specs)
        self.assertIn("./app.js", specs)
        self.assertTrue(all(item["canonical_dependency_status"] == "UNRESOLVED" for item in evidence))

        directories = [node for node in projection["nodes"] if node.get("is_abstraction") and node.get("abstraction_kind") == "directory"]
        self.assertTrue(directories)
        self.assertTrue(all(node.get("semantic_node") is False for node in directories))
        self.assertTrue(all(node.get("canonical_ref") is None for node in directories))
        self.assertTrue(projection["projection_policy"]["directory_is_abstraction"])
        self.assertTrue(projection["projection_policy"]["structure_tree_is_repo_abstraction"])
        self.assertFalse(projection["projection_policy"]["function_is_event_property"])
        self.assertTrue(projection["projection_policy"]["event_requires_explicit_binding_evidence"])
        self.assertTrue(projection["projection_policy"]["event_target_required"])
        self.assertTrue(projection["projection_policy"]["target_lang_is_per_file"])
        self.assertTrue(projection["projection_policy"]["comments_are_descriptive_evidence"])
        self.assertTrue(projection["projection_policy"]["hierarchy_membership_does_not_duplicate_nodes"])
        self.assertTrue(projection["projection_policy"]["implementation_import_is_not_canonical_dependency"])

        code_abstraction = next(item for item in projection["derived_abstractions"] if item["abstraction_kind"] == "code")
        self.assertEqual(len(code_abstraction["member_refs"]), 4)
        self.assertTrue(code_abstraction["maps_to_structure_tree"])

    def test_method_qualification_and_import_evidence_do_not_invent_dependency_truth(self):
        projection = build_repository_projection(
            [
                {
                    "path": "system/core/parser.py",
                    "content": "class Parser:\n    def parse(self):\n        return True\n",
                },
                {
                    "path": "system/core/event.py",
                    "content": "from system.core.parser import Parser\nimport requests\n\nclass EventRuntime:\n    def dispatch_event(self):\n        return Parser().parse()\n",
                },
            ],
            source_id="repo:reader-rules",
        )

        files = {
            node["source_path"]: node
            for node in projection["nodes"]
            if node.get("source_kind") == "code_file"
        }
        self.assertEqual(
            [item["label"] for item in files["system/core/parser.py"]["function_surfaces"]],
            ["Parser.parse()"],
        )
        self.assertEqual(
            [item["label"] for item in files["system/core/event.py"]["function_surfaces"]],
            ["EventRuntime.dispatch_event()"],
        )
        self.assertEqual(files["system/core/parser.py"]["event_surfaces"], [])
        self.assertEqual(files["system/core/event.py"]["event_surfaces"], [])

        self.assertEqual([link for link in projection["links"] if link.get("link_kind") == "dependency"], [])
        evidence = projection["implementation_dependency_evidence"]
        resolved = next(item for item in evidence if item.get("target_entity_ref") == "FILE::system/core/parser.py")
        self.assertEqual(resolved["source_entity_ref"], "FILE::system/core/event.py")
        unresolved = next(item for item in evidence if item.get("target_reference") == "requests")
        self.assertEqual(unresolved["source_entity_ref"], "FILE::system/core/event.py")
        self.assertEqual(unresolved["resolution_status"], "UNRESOLVED")
        self.assertEqual(unresolved["canonical_dependency_status"], "UNRESOLVED")

        semantic_nodes = [node for node in projection["nodes"] if node.get("semantic_node")]
        self.assertEqual(len(semantic_nodes), 2)
        self.assertEqual(projection["summary"]["semantic_node_count"], 2)
        self.assertEqual(projection["summary"]["hierarchies"], 2)
        self.assertEqual(projection["active_hierarchy_id"], "repository_structure")
        self.assertEqual(projection["available_hierarchies"][0]["hierarchy_id"], "repository_structure")

        hierarchy_by_id = {item["hierarchy_id"]: item for item in projection["hierarchies"]}
        self.assertEqual(set(hierarchy_by_id), {"repository_structure", "implementation_imports"})
        imports = hierarchy_by_id["implementation_imports"]
        self.assertEqual(imports["authority"], "implementation_evidence")
        self.assertEqual(imports["relation_type_ref"], "implementation_import")
        self.assertEqual(len(imports["edges"]), 1)
        self.assertEqual(imports["edges"][0]["source_ref"], "FILE::system/core/event.py")
        self.assertEqual(imports["edges"][0]["target_ref"], "FILE::system/core/parser.py")
        self.assertEqual(imports["edges"][0]["canonical_dependency_status"], "UNRESOLVED")

    def test_runtime_binding_can_prove_event_but_function_syntax_does_not_define_data_semantics(self):
        projection = build_repository_projection(
            [
                {
                    "path": "bootstrap.py",
                    "content": "def build_ctx() -> RuntimeContext:\n    return RuntimeContext()\n",
                },
                {
                    "path": "core.py",
                    "content": "def run(ctx: RuntimeContext) -> None:\n    local = ctx\n    return None\n",
                },
                {
                    "path": "handlers.py",
                    "content": "def on_select(entity_id: str) -> None:\n    return None\n",
                },
                {
                    "path": "gui.py",
                    "content": "from handlers import on_select\n\ngui.bind('selection_changed', on_select)\n",
                },
                {
                    "path": "main.py",
                    "content": "from bootstrap import build_ctx\nfrom core import run\n\nctx = build_ctx()\nrun(ctx)\n",
                },
            ],
            source_id="repo:semantic-reader",
        )

        files = {
            node["source_path"]: node
            for node in projection["nodes"]
            if node.get("source_kind") == "code_file"
        }

        self.assertEqual(files["bootstrap.py"]["event_surfaces"], [])
        self.assertEqual(files["core.py"]["event_surfaces"], [])
        self.assertEqual([item["label"] for item in files["bootstrap.py"]["function_surfaces"]], ["build_ctx()"])
        self.assertEqual([item["label"] for item in files["core.py"]["function_surfaces"]], ["run()"])
        self.assertEqual(
            files["core.py"]["function_surfaces"][0]["logic"],
            {"representation_ref": "python", "source": "local = ctx\nreturn None"},
        )

        for forbidden in ("schemas", "interfaces", "interface_requirements", "external_calls", "data_flow"):
            self.assertNotIn(forbidden, files["core.py"])
            self.assertNotIn(forbidden, files["main.py"])

        handler_events = files["handlers.py"]["event_surfaces"]
        self.assertEqual([item["label"] for item in handler_events], ["on_select()"])
        self.assertEqual(handler_events[0]["owner_entity_ref"], "FILE::handlers.py")
        self.assertEqual(handler_events[0]["target"]["target_reference"], "gui")
        self.assertEqual(handler_events[0]["target"]["resolution_status"], "UNRESOLVED")
        self.assertTrue(handler_events[0]["trigger_evidence"])

        self.assertNotIn("dependency_closure", projection)
        self.assertEqual(projection["summary"]["event_surfaces"], 1)
        self.assertEqual(projection["summary"]["callable_interfaces"], 0)
        self.assertEqual(projection["summary"]["data_flows"], 0)
        self.assertTrue(projection["projection_policy"]["function_signature_does_not_define_node_inputs"])
        self.assertTrue(projection["projection_policy"]["function_assignments_do_not_define_data_flow_links"])


if __name__ == "__main__":
    unittest.main()
