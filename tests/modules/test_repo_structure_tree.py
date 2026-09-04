from __future__ import annotations

import unittest

from server.repo_structure_tree import build_repo_structure_tree
from server.structure_tree import repo_structure_tree_manifest


class RepoStructureTreeTests(unittest.TestCase):
    def test_repo_manifest_separates_transport_from_content_semantics(self):
        tree = repo_structure_tree_manifest(
            repo_id="repo:aigmos",
            name="AIGMos",
            transport="directory",
            origin="/tmp/AIGMos",
            paths=["AIGMos.py", "system/core.py", "spec/Runtime_CW.json"],
        )
        self.assertEqual(tree["kind"], "structure_tree")
        self.assertEqual(tree["abstraction_kind"], "repo")
        self.assertEqual(tree["source"]["transport"], "directory")
        self.assertEqual(
            {item["abstraction_id"] for item in tree["directory_abstractions"]},
            {"DIR::system", "DIR::spec"},
        )
        self.assertEqual(
            {item["entity_id"] for item in tree["file_entities"]},
            {"FILE::AIGMos.py", "FILE::system/core.py", "FILE::spec/Runtime_CW.json"},
        )

    def test_every_text_file_is_a_structure_tree_node_regardless_of_suffix(self):
        files = [
            {"path": "notes/readme.txt", "content": "plain text\n"},
            {"path": "config/app.yaml", "content": "enabled: true\n"},
            {"path": "config/runtime.toml", "content": "mode = \"local\"\n"},
            {"path": "misc/domain.weird", "content": "still text\n"},
        ]

        model = build_repo_structure_tree(files, source_id="repo:text-inventory")
        file_nodes = {
            node["identity_ref"]: node
            for node in model["nodes"]
            if isinstance(node, dict) and isinstance(node.get("identity_ref"), str) and node["identity_ref"].startswith("FILE::")
        }

        self.assertEqual(
            set(file_nodes),
            {
                "FILE::notes/readme.txt",
                "FILE::config/app.yaml",
                "FILE::config/runtime.toml",
                "FILE::misc/domain.weird",
            },
        )
        self.assertEqual(model["structure_tree"]["file_refs"], sorted(file_nodes))
        self.assertEqual(model["summary"]["loaded_files"], 4)
        self.assertEqual(model["summary"]["skipped_files"], 0)
        self.assertEqual(model["skipped"], [])
        self.assertTrue(model["projection_policy"]["every_text_file_is_structure_tree_node"])
        self.assertTrue(model["projection_policy"]["file_suffix_does_not_control_structure_tree_membership"])
        self.assertEqual(file_nodes["FILE::misc/domain.weird"]["content_classification"], ["unclassified"])

    def test_mixed_repo_builds_one_structure_tree_and_derived_abstractions(self):
        files = [
            {
                "path": "AIGMos.py",
                "content": "from system.core import run\n\nif __name__ == '__main__':\n    run(None)\n",
            },
            {
                "path": "system/core.py",
                "content": "def run(ctx):\n    return ctx\n",
            },
            {
                "path": "spec/Runtime_CW.json",
                "content": '{"format":{"contract_format":"CANONICAL_CONTRACT"},"identity":{"id":"RUNTIME"},"entities":[]}',
            },
            {
                "path": "README.md",
                "content": "# Documentation\nCanonical specification notes.\n",
            },
        ]
        model = build_repo_structure_tree(files, source_id="repo:aigmos")

        self.assertEqual(model["adapter"], "structure-tree")
        self.assertEqual(model["structure_tree"]["abstraction_kind"], "repo")
        self.assertEqual(model["active_hierarchy_id"], "repository_structure")
        self.assertTrue(model["projection_policy"]["structure_tree_is_repo_abstraction"])
        self.assertTrue(model["projection_policy"]["mixed_repo_content_supported"])

        semantic_nodes = [node for node in model["nodes"] if node.get("semantic_node")]
        self.assertEqual(len(semantic_nodes), 4)
        self.assertEqual(
            {node["canonical_ref"] for node in semantic_nodes},
            {
                "FILE::AIGMos.py",
                "FILE::system/core.py",
                "FILE::spec/Runtime_CW.json",
                "FILE::README.md",
            },
        )

        directories = {
            node.get("structural_ref")
            for node in model["nodes"]
            if node.get("is_abstraction") and node.get("abstraction_kind") == "directory"
        }
        self.assertEqual(directories, {"DIR::system", "DIR::spec"})

        kinds = {item["abstraction_kind"] for item in model["derived_abstractions"]}
        self.assertTrue({"code", "specification", "documentation", "cw"}.issubset(kinds))
        for abstraction in model["derived_abstractions"]:
            self.assertTrue(abstraction["maps_to_structure_tree"])
            self.assertTrue(abstraction["abstraction_id"].startswith("ABSTRACTION::repo:aigmos::"))

        # Import syntax is implementation evidence. It must not manufacture the
        # canonical dependency Property that CW owns.
        dependencies = [link for link in model["links"] if link.get("link_kind") == "dependency"]
        self.assertEqual(dependencies, [])
        evidence = model["implementation_dependency_evidence"]
        resolved = next(item for item in evidence if item.get("target_entity_ref") == "FILE::system/core.py")
        self.assertEqual(resolved["source_entity_ref"], "FILE::AIGMos.py")
        self.assertEqual(resolved["canonical_dependency_status"], "UNRESOLVED")
        self.assertTrue(model["projection_policy"]["implementation_import_is_not_canonical_dependency"])


if __name__ == "__main__":
    unittest.main()
