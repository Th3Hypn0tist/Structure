import json
import unittest

from server.repository_projection import (
    adapt_repository_source,
    build_repository_projection,
    generic_json_to_structure_tree,
    markdown_to_structure_tree,
)


class RepositoryProjectionTests(unittest.TestCase):
    def test_generic_json_is_lossless_and_semantically_unresolved(self):
        document = {"customers": [{"name": "Acme", "tier": "B2B"}]}
        tree = generic_json_to_structure_tree(document, source_path="data/market.json")
        self.assertEqual(tree["source_kind"], "unresolved_json")
        self.assertEqual(tree["source_snapshot"], document)
        self.assertEqual(tree["unresolved"][0]["reason"], "semantic_mapping_unresolved")
        labels = [node["label"] for node in tree["nodes"]]
        self.assertIn("customers", labels)
        self.assertIn("tier", labels)
        self.assertTrue(all(node["semantic_status"] == "unresolved" for node in tree["nodes"]))

    def test_invalid_json_remains_visible_as_unresolved_source(self):
        tree = adapt_repository_source("broken.json", '{"a": 1')
        self.assertEqual(tree["source_kind"], "unresolved_json_text")
        self.assertEqual(tree["source_text"], '{"a": 1')
        self.assertEqual(tree["unresolved"][0]["reason"], "json_parse_error")

    def test_markdown_preserves_document_structure_without_domain_semantics(self):
        source = "# Root\n\nIntro text.\n\n## API\n\n- GET /thing\n\n```json\n{\"ok\": true}\n```\n"
        tree = markdown_to_structure_tree(source, source_path="README.md")
        self.assertEqual(tree["source_kind"], "markdown")
        self.assertEqual(tree["source_text"], source)
        kinds = [node["structural_kind"] for node in tree["nodes"]]
        self.assertIn("heading", kinds)
        self.assertIn("paragraph", kinds)
        self.assertIn("list_item", kinds)
        self.assertIn("code_block", kinds)
        self.assertTrue(all(node["semantic_status"] == "unresolved" for node in tree["nodes"]))

    def test_valid_canonical_contract_uses_canonical_adapter(self):
        source = {
            "format": {"contract_format": "CANONICAL_CONTRACT", "version": "2.1"},
            "identity": {"id": "EXAMPLE", "version": "1.0.0"},
            "entities": [{"id": "A", "name": "A", "entity_type_ref": None, "properties": []}],
        }
        tree = adapt_repository_source("spec/example.json", json.dumps(source))
        self.assertEqual(tree["source_kind"], "canonical_contract")
        self.assertEqual(tree["source_path"], "spec/example.json")
        self.assertEqual(tree["source_snapshot"], source)

    def test_broken_canonical_candidate_is_not_silently_downgraded_to_semantics(self):
        source = {
            "format": {"contract_format": "CANONICAL_CONTRACT", "version": "2.1"},
            "identity": {"id": "BROKEN", "version": "1.0.0"},
            "entities": "not-an-array",
        }
        tree = adapt_repository_source("spec/broken.json", json.dumps(source))
        self.assertEqual(tree["source_kind"], "unresolved_canonical_candidate")
        reasons = {item["reason"] for item in tree["unresolved"]}
        self.assertIn("canonical_structure_unresolved", reasons)
        self.assertEqual(tree["source_snapshot"], source)

    def test_repository_projection_reads_json_and_markdown_and_skips_other_files(self):
        projection = build_repository_projection([
            {"path": "README.md", "content": "# Repo\n"},
            {"path": "data/value.json", "content": '{"value": 42}'},
            {"path": "src/app.py", "content": "print('not read yet')"},
        ])
        self.assertEqual(projection["kind"], "repository_projection_model")
        self.assertTrue(projection["read_only"])
        self.assertEqual(projection["summary"]["selected_files"], 3)
        self.assertEqual(projection["summary"]["loaded_files"], 2)
        self.assertEqual(projection["summary"]["skipped_files"], 1)
        self.assertEqual(projection["skipped"][0]["path"], "src/app.py")
        self.assertGreater(projection["summary"]["projected_nodes"], 2)

    def test_repository_paths_cannot_escape_selected_root(self):
        with self.assertRaisesRegex(ValueError, "relative and normalized"):
            build_repository_projection([{"path": "../outside.json", "content": "{}"}])


if __name__ == "__main__":
    unittest.main()
