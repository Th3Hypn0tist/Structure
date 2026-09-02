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

    def test_unknown_canonical_family_is_preserved_as_canonical_unresolved(self):
        source = {
            "format": {"contract_format": "AIGMOS_CANONICAL_CONTRACT", "format_version": "1.2"},
            "identity": {"id": "AIGMOS_EXAMPLE", "type": "canonical_contract", "version": "1.0.0"},
            "source_role": "definition",
            "semantics": {},
        }
        tree = adapt_repository_source("canonical/example.json", json.dumps(source))
        self.assertEqual(tree["source_kind"], "unresolved_canonical_contract")
        self.assertEqual(tree["contract_format"], "AIGMOS_CANONICAL_CONTRACT")
        reasons = {item["reason"] for item in tree["unresolved"]}
        self.assertIn("canonical_adapter_unresolved", reasons)

    def test_broken_canonical_candidate_is_not_silently_downgraded(self):
        source = {
            "format": {"contract_format": "CANONICAL_CONTRACT", "version": "2.1"},
            "identity": {"id": "BROKEN", "version": "1.0.0"},
            "entities": "not-an-array",
        }
        tree = adapt_repository_source("spec/broken.json", json.dumps(source))
        self.assertEqual(tree["source_kind"], "unresolved_canonical_contract")
        reasons = {item["reason"] for item in tree["unresolved"]}
        self.assertIn("canonical_structure_unresolved", reasons)
        self.assertEqual(tree["source_snapshot"], source)

    def test_repository_projection_is_namespaced_by_workspace_source(self):
        files = [{"path": "data/value.json", "content": '{"value": 42}'}]
        first = build_repository_projection(files, source_id="repo:a")
        second = build_repository_projection(files, source_id="repo:b")
        self.assertEqual(first["source_id"], "repo:a")
        self.assertNotEqual(first["nodes"][0]["projection_id"], second["nodes"][0]["projection_id"])
        self.assertTrue(all(node["source_id"] == "repo:a" for node in first["nodes"]))

    def test_repository_projection_reads_json_and_markdown_and_skips_other_files(self):
        projection = build_repository_projection([
            {"path": "README.md", "content": "# Repo\n"},
            {"path": "data/value.json", "content": '{"value": 42}'},
            {"path": "src/app.py", "content": "print('not read yet')"},
        ], source_id="repo:test")
        self.assertEqual(projection["kind"], "repository_projection_model")
        self.assertTrue(projection["read_only"])
        self.assertEqual(projection["summary"]["selected_files"], 3)
        self.assertEqual(projection["summary"]["loaded_files"], 2)
        self.assertEqual(projection["summary"]["skipped_files"], 1)
        self.assertEqual(projection["skipped"][0]["path"], "src/app.py")
        self.assertGreater(projection["summary"]["projected_nodes"], 2)

    def test_declared_abstraction_count_uses_explicit_canonical_classification(self):
        abstraction = {
            "format": {"contract_format": "AIGMOS_CANONICAL_CONTRACT", "format_version": "1.2"},
            "identity": {"id": "STRATEGY", "type": "composition_contract", "version": "1.0.0"},
            "status": "locked",
            "source_role": "definition",
            "semantics": {"classification": "Composition MetaModule"},
        }
        ordinary = {
            "format": {"contract_format": "AIGMOS_CANONICAL_CONTRACT", "format_version": "1.2"},
            "identity": {"id": "OTHER", "type": "canonical_contract", "version": "1.0.0"},
            "status": "locked",
            "source_role": "definition",
            "semantics": {"classification": "runtime mechanism"},
        }
        projection = build_repository_projection([
            {"path": "strategy.json", "content": json.dumps(abstraction)},
            {"path": "other.json", "content": json.dumps(ordinary)},
        ], source_id="repo:aigmos")
        self.assertEqual(projection["summary"]["declared_abstractions"], 1)

    def test_repository_paths_cannot_escape_selected_root(self):
        with self.assertRaisesRegex(ValueError, "relative and normalized"):
            build_repository_projection([{"path": "../outside.json", "content": "{}"}], source_id="repo:test")

    def test_repository_source_id_is_required_and_restricted(self):
        with self.assertRaisesRegex(ValueError, "source_id"):
            build_repository_projection([], source_id="")
        with self.assertRaisesRegex(ValueError, "unsupported characters"):
            build_repository_projection([], source_id="repo/escape")


if __name__ == "__main__":
    unittest.main()
