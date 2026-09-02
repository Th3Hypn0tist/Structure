from __future__ import annotations

import unittest

from server.repository_projection_dispatch import build_repository_projection


class CodebaseProjectionTests(unittest.TestCase):
    def test_mixed_language_codebase_projects_files_events_dependencies_and_comments(self):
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
            source_id="code:mixed-web",
        )

        self.assertEqual(projection["adapter"], "pure-codebase")
        self.assertEqual(projection["active_hierarchy_id"], "code_structure")
        self.assertEqual(projection["summary"]["semantic_nodes"], 4)
        self.assertEqual(projection["summary"]["semantic_node_count"], 4)
        self.assertEqual(projection["summary"]["projected_nodes"], 4)
        self.assertGreater(projection["summary"]["rendered_objects"], 4)
        self.assertGreaterEqual(projection["summary"]["structural_directory_nodes"], 2)
        self.assertEqual(projection["summary"]["target_languages"]["html"], 1)
        self.assertEqual(projection["summary"]["target_languages"]["css"], 1)
        self.assertEqual(projection["summary"]["target_languages"]["js"], 1)
        self.assertEqual(projection["summary"]["target_languages"]["python"], 1)

        files = {
            node["source_path"]: node
            for node in projection["nodes"]
            if node.get("source_kind") == "code_file"
        }
        self.assertEqual(files["web/index.html"]["canonical_ref"], "FILE::web/index.html")
        self.assertEqual(files["web/style.css"]["canonical_ref"], "FILE::web/style.css")
        self.assertEqual(files["web/app.js"]["canonical_ref"], "FILE::web/app.js")
        self.assertEqual(files["server/main.py"]["canonical_ref"], "FILE::server/main.py")
        self.assertEqual(files["web/index.html"]["properties"]["target_lang"], "html")
        self.assertEqual(files["web/style.css"]["properties"]["target_lang"], "css")
        self.assertEqual(files["web/app.js"]["properties"]["target_lang"], "js")
        self.assertEqual(files["server/main.py"]["properties"]["target_lang"], "python")

        self.assertEqual([event["label"] for event in files["web/app.js"]["event_surfaces"]], ["start()"])
        self.assertEqual([event["label"] for event in files["server/main.py"]["event_surfaces"]], ["run()"])
        self.assertEqual(files["web/app.js"]["event_surfaces"][0]["owner_entity_ref"], "FILE::web/app.js")
        self.assertIn("Browser behavior", files["web/app.js"]["description"])
        self.assertIn("Server module", files["server/main.py"]["description"])
        self.assertIn("Starts the UI", files["web/app.js"]["event_surfaces"][0]["description"])

        dependencies = [link for link in projection["links"] if link.get("link_kind") == "dependency"]
        specs = {link.get("import_spec") for link in dependencies}
        self.assertIn("./style.css", specs)
        self.assertIn("./app.js", specs)
        self.assertEqual(len(dependencies), 2)
        self.assertTrue(all(link["source_entity_ref"] == "FILE::web/index.html" for link in dependencies))
        self.assertEqual(
            {link["target_entity_ref"] for link in dependencies},
            {"FILE::web/style.css", "FILE::web/app.js"},
        )

        directories = [node for node in projection["nodes"] if node.get("source_kind") == "code_directory"]
        self.assertTrue(all(node.get("semantic_node") is False for node in directories))
        self.assertTrue(all(node.get("canonical_ref") is None for node in directories))
        self.assertTrue(projection["projection_policy"]["directory_is_structural_hierarchy"])
        self.assertTrue(projection["projection_policy"]["directory_is_semantic_node"] is False)
        self.assertTrue(projection["projection_policy"]["function_is_event_property"])
        self.assertTrue(projection["projection_policy"]["target_lang_is_per_file"])
        self.assertTrue(projection["projection_policy"]["comments_are_descriptive_evidence"])
        self.assertTrue(projection["projection_policy"]["hierarchy_membership_does_not_duplicate_nodes"])

    def test_method_qualification_and_external_import_are_preserved_without_inventing_nodes(self):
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
            source_id="code:reader-rules",
        )

        files = {
            node["source_path"]: node
            for node in projection["nodes"]
            if node.get("source_kind") == "code_file"
        }
        self.assertEqual(
            [event["label"] for event in files["system/core/parser.py"]["event_surfaces"]],
            ["Parser.parse()"],
        )
        self.assertEqual(
            [event["label"] for event in files["system/core/event.py"]["event_surfaces"]],
            ["EventRuntime.dispatch_event()"],
        )

        dependencies = [link for link in projection["links"] if link.get("link_kind") == "dependency"]
        self.assertEqual(len(dependencies), 1)
        self.assertEqual(dependencies[0]["source_entity_ref"], "FILE::system/core/event.py")
        self.assertEqual(dependencies[0]["target_entity_ref"], "FILE::system/core/parser.py")

        unresolved = projection["unresolved_dependencies"]
        self.assertEqual(len(unresolved), 1)
        self.assertEqual(unresolved[0]["source_entity_ref"], "FILE::system/core/event.py")
        self.assertEqual(unresolved[0]["target_reference"], "requests")
        self.assertEqual(unresolved[0]["resolution_status"], "UNRESOLVED")

        semantic_nodes = [node for node in projection["nodes"] if node.get("semantic_node")]
        self.assertEqual(len(semantic_nodes), 2)
        self.assertEqual(projection["summary"]["semantic_node_count"], 2)
        self.assertEqual(projection["summary"]["hierarchies"], 1)
        self.assertEqual(projection["active_hierarchy_id"], "code_structure")
        self.assertEqual(projection["hierarchies"][0]["hierarchy_id"], "code_structure")


if __name__ == "__main__":
    unittest.main()
