from __future__ import annotations

import unittest

from server.cic_repository_projection import build_cic_repository_projection


class CICRepositoryProjectionTests(unittest.TestCase):
    def test_python_functions_come_from_cic_cw_and_remain_file_properties(self):
        projection = build_cic_repository_projection([
            {
                "path": "src/a.py",
                "content": (
                    "def outer(x):\n"
                    "    def inner(y):\n"
                    "        return y + 1\n"
                    "    return inner(x)\n"
                ),
            },
        ], source_id="repo:cic")

        self.assertEqual(projection["adapter"], "cic-cw")
        self.assertTrue(projection["cic_import"]["used"])
        self.assertEqual(projection["projection_policy"]["code_semantic_source"], "CIC_CW")
        self.assertEqual(projection["cic_import"]["cw_file_refs"], ["#FILE:src:a"])

        file_nodes = [
            node for node in projection["nodes"]
            if node.get("canonical_binding_ref") == "#FILE:src:a"
        ]
        self.assertEqual(len(file_nodes), 1)
        self.assertFalse(any(node.get("source_kind") == "implementation_function" for node in projection["nodes"]))

        surfaces = file_nodes[0]["function_surfaces"]
        qualified = {surface["qualified_name"] for surface in surfaces}
        self.assertEqual(qualified, {"outer", "outer.<locals>.inner"})
        self.assertTrue(all(str(surface.get("function_property_ref", "")).startswith("FUNCTION::#FILE:src:a::") for surface in surfaces))
        self.assertTrue(all(surface["owner_entity_ref"] == "#FILE:src:a" for surface in surfaces))

    def test_mixed_repo_preserves_observed_evidence_but_canonicalizes_cw_file_set(self):
        projection = build_cic_repository_projection([
            {"path": "src/a.py", "content": "VALUE = 1\n"},
            {"path": "README.md", "content": "# Repo\n"},
            {"path": "data/config.json", "content": '{"enabled": true}'},
        ], source_id="repo:mixed")

        observed_expected = {"FILE::src/a.py", "FILE::README.md", "FILE::data/config.json"}
        canonical_expected = {"#FILE:src:a", "#FILE:README", "#FILE:data:config"}
        observed = {
            node.get("identity_ref")
            for node in projection["nodes"]
            if isinstance(node.get("identity_ref"), str) and node["identity_ref"].startswith("FILE::")
        }
        self.assertEqual(observed, observed_expected)
        self.assertEqual(set(projection["structure_tree"]["file_refs"]), observed_expected)
        self.assertEqual(set(projection["cic_import"]["cw_file_refs"]), canonical_expected)
        self.assertEqual(projection["cic_import"]["files_imported"], 3)
        self.assertEqual(projection["cic_import"]["code_files"], 1)
        self.assertTrue(projection["projection_policy"]["same_text_file_set_as_public_cic_import"])

    def test_python_import_and_call_are_evidence_not_canonical_links(self):
        projection = build_cic_repository_projection([
            {"path": "pkg/a.py", "content": "import pkg.b\n\ndef run():\n    return pkg.b.value()\n"},
            {"path": "pkg/b.py", "content": "def value():\n    return 1\n"},
        ], source_id="repo:imports")

        evidence = projection["implementation_dependency_evidence"]
        self.assertEqual(len(evidence), 1)
        self.assertEqual(evidence[0]["source_entity_ref"], "FILE::pkg/a.py")
        self.assertEqual(evidence[0]["target_entity_ref"], "FILE::pkg/b.py")
        self.assertEqual(evidence[0]["source_canonical_entity_ref"], "#FILE:pkg:a")
        self.assertEqual(evidence[0]["target_canonical_entity_ref"], "#FILE:pkg:b")
        self.assertEqual(evidence[0]["resolution_status"], "RESOLVED")
        self.assertEqual(evidence[0]["resolution_reason"], "EXACT_LOCAL_MODULE")
        self.assertEqual(evidence[0]["canonical_dependency_status"], "UNRESOLVED")
        self.assertFalse(evidence[0]["canonical_semantic_authority"])

        calls = projection["implementation_function_call_evidence"]
        self.assertEqual(len(calls), 1)
        call = calls[0]
        self.assertEqual(call["source_file_ref"], "FILE::pkg/a.py")
        self.assertEqual(call["source_canonical_file_ref"], "#FILE:pkg:a")
        self.assertEqual(call["source_function_ref"], "FUNCTION::#FILE:pkg:a::run")
        self.assertEqual(call["target_file_ref"], "FILE::pkg/b.py")
        self.assertEqual(call["target_canonical_file_ref"], "#FILE:pkg:b")
        self.assertEqual(call["target_function_ref"], "FUNCTION::#FILE:pkg:b::value")
        self.assertEqual(call["resolution_status"], "RESOLVED")
        self.assertTrue(call["function_refs_are_property_refs"])
        self.assertFalse(call["canonical_semantic_authority"])
        self.assertEqual(call["canonical_link_status"], "UNRESOLVED")

        self.assertFalse(any(link.get("link_kind") == "dependency" for link in projection["links"]))
        self.assertTrue(projection["projection_policy"]["implementation_call_is_property_evidence"])
        self.assertTrue(projection["projection_policy"]["implementation_call_is_not_canonical_link"])

    def test_javascript_functions_become_file_properties_without_external_runtime(self):
        projection = build_cic_repository_projection([
            {"path": "src/app.js", "content": "export function run(value) { return value + 1; }\n"},
        ], source_id="repo:js")

        self.assertTrue(projection["cic_import"]["used"])
        self.assertEqual(projection["cic_import"]["code_files"], 1)
        self.assertEqual(projection["cic_import"]["diagnostics"], 0)
        node = next(node for node in projection["nodes"] if node.get("canonical_binding_ref") == "#FILE:src:app")
        self.assertEqual(node["target_lang"], "javascript")
        self.assertEqual(node["content_classification"], ["code"])
        self.assertEqual({surface["qualified_name"] for surface in node["function_surfaces"]}, {"run"})
        self.assertEqual(node["canonical_binding_state"], "MAPPED")

    def test_html_and_css_are_parsed_as_same_file_entities_without_function_promotion(self):
        projection = build_cic_repository_projection([
            {"path": "web/index.html", "content": '<main id="app"><link rel="stylesheet" href="./theme.css"></main>\n'},
            {"path": "web/theme.css", "content": "#app { color: red; }\n"},
        ], source_id="repo:web")

        self.assertTrue(projection["cic_import"]["used"])
        self.assertEqual(projection["cic_import"]["code_files"], 2)
        self.assertEqual(projection["cic_import"]["diagnostics"], 0)
        html_node = next(node for node in projection["nodes"] if node.get("canonical_binding_ref") == "#FILE:web:index")
        css_node = next(node for node in projection["nodes"] if node.get("canonical_binding_ref") == "#FILE:web:theme")
        self.assertEqual(html_node["target_lang"], "html")
        self.assertEqual(css_node["target_lang"], "css")
        self.assertEqual(html_node["function_surfaces"], [])
        self.assertEqual(css_node["function_surfaces"], [])
        self.assertEqual(html_node["canonical_binding_state"], "MAPPED")
        self.assertEqual(css_node["canonical_binding_state"], "MAPPED")

    def test_typescript_remains_explicit_parser_unavailable(self):
        projection = build_cic_repository_projection([
            {"path": "src/view.ts", "content": "export const value: number = 1;\n"},
        ], source_id="repo:ts")

        self.assertTrue(projection["cic_import"]["used"])
        self.assertGreater(projection["cic_import"]["diagnostics"], 0)
        node = next(node for node in projection["nodes"] if node.get("canonical_binding_ref") == "#FILE:src:view")
        self.assertEqual(node["target_lang"], "typescript")
        self.assertEqual(node["function_surfaces"], [])

    def test_directory_hierarchy_reuses_observed_file_identity_inside_cic_projection(self):
        projection = build_cic_repository_projection([
            {"path": "src/pkg/a.py", "content": "def run():\n    return 1\n"},
        ], source_id="repo:hierarchy")

        hierarchy = projection["hierarchies"][0]
        memberships = [item for item in hierarchy["memberships"] if item.get("member_ref") == "FILE::src/pkg/a.py"]
        self.assertEqual(len(memberships), 1)
        self.assertEqual(memberships[0]["parent_ref"], "DIR::src/pkg")
        file_nodes = [node for node in projection["nodes"] if node.get("identity_ref") == "FILE::src/pkg/a.py"]
        self.assertEqual(len(file_nodes), 1)
        self.assertEqual(file_nodes[0]["canonical_binding_ref"], "#FILE:src:pkg:a")


if __name__ == "__main__":
    unittest.main()
