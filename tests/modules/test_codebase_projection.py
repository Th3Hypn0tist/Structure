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
        self.assertEqual(projection["summary"]["semantic_nodes"], 4)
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
        self.assertEqual(files["web/index.html"]["properties"]["target_lang"], "html")
        self.assertEqual(files["web/style.css"]["properties"]["target_lang"], "css")
        self.assertEqual(files["web/app.js"]["properties"]["target_lang"], "js")
        self.assertEqual(files["server/main.py"]["properties"]["target_lang"], "python")

        self.assertEqual([event["label"] for event in files["web/app.js"]["event_surfaces"]], ["start"])
        self.assertEqual([event["label"] for event in files["server/main.py"]["event_surfaces"]], ["run"])
        self.assertIn("Browser behavior", files["web/app.js"]["description"])
        self.assertIn("Server module", files["server/main.py"]["description"])
        self.assertIn("Starts the UI", files["web/app.js"]["event_surfaces"][0]["description"])

        dependencies = [link for link in projection["links"] if link.get("link_kind") == "dependency"]
        specs = {link.get("import_spec") for link in dependencies}
        self.assertIn("./style.css", specs)
        self.assertIn("./app.js", specs)
        self.assertEqual(len(dependencies), 2)

        directories = [node for node in projection["nodes"] if node.get("source_kind") == "code_directory"]
        self.assertTrue(all(node.get("semantic_node") is False for node in directories))
        self.assertTrue(projection["projection_policy"]["directory_is_structural_hierarchy"])
        self.assertTrue(projection["projection_policy"]["function_is_event_property"])
        self.assertTrue(projection["projection_policy"]["target_lang_is_per_file"])
        self.assertTrue(projection["projection_policy"]["comments_are_descriptive_evidence"])


if __name__ == "__main__":
    unittest.main()
