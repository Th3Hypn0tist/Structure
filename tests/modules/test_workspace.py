from __future__ import annotations

import copy
import tempfile
import unittest
from pathlib import Path

from cw_oracle import data_property, entity_record, event_property, workspace_fixture
from server.workspace import DEFAULT_WORKSPACE, WORKSPACE_VERSION, WorkspaceStore


class WorkspaceTests(unittest.TestCase):
    def validate(self, workspace):
        return WorkspaceStore("unused")._validate(workspace)

    def test_name_only_entity_is_valid_incomplete_structure(self):
        workspace = workspace_fixture()
        workspace["entities"] = [entity_record("ENTITY_A", "A")]
        self.validate(workspace)

    def test_missing_required_structural_container_is_invalid_not_incomplete(self):
        workspace = workspace_fixture()
        del workspace["entities"]
        with self.assertRaisesRegex(ValueError, "workspace.entities"):
            self.validate(workspace)

    def test_workspace_round_trip_is_source_preserving(self):
        workspace = workspace_fixture()
        workspace["entities"] = [entity_record("A", entity_type_ref="component", properties=[data_property(), event_property()])]
        original = copy.deepcopy(workspace)
        with tempfile.TemporaryDirectory() as directory:
            store = WorkspaceStore(str(Path(directory) / "workspace.json"))
            saved = store.save(workspace)
            loaded = store.load()
        self.assertEqual(saved, original)
        self.assertEqual(loaded, original)

    def test_workspace_sources_are_persisted_as_repo_transport_descriptors_only(self):
        workspace = workspace_fixture()
        workspace["sources"] = [{
            "id": "repo:aigmos-docs",
            "name": "AIGMos_docs",
            "transport": "github",
            "origin": "Th3Hypn0tist/AIGMos_docs",
            "read_only": True,
            "visible": True,
        }]
        validated = self.validate(workspace)
        self.assertEqual(validated["sources"], workspace["sources"])
        self.assertNotIn("files", validated["sources"][0])
        self.assertNotIn("projection", validated["sources"][0])
        self.assertNotIn("source_type", validated["sources"][0])
        self.assertNotIn("adapter", validated["sources"][0])

    def test_workspace_supports_multiple_repo_transports(self):
        workspace = workspace_fixture()
        workspace["sources"] = [
            {"id": "repo:a", "name": "A", "transport": "directory", "origin": "A", "read_only": True, "visible": True},
            {"id": "repo:b", "name": "B", "transport": "url", "origin": "https://example.invalid/b", "read_only": True, "visible": False},
        ]
        validated = self.validate(workspace)
        self.assertEqual([source["id"] for source in validated["sources"]], ["repo:a", "repo:b"])

    def test_workspace_source_registry_has_no_legacy_semantic_source_shapes(self):
        workspace = workspace_fixture()
        workspace["sources"] = [{"id": "repo:a", "name": "A", "transport": "directory", "origin": "A", "read_only": True, "visible": True, "source_type": "codebase"}]
        with self.assertRaisesRegex(ValueError, "unsupported fields"):
            self.validate(workspace)
        workspace = workspace_fixture()
        del workspace["sources"]
        with self.assertRaisesRegex(ValueError, "workspace.sources"):
            self.validate(workspace)

    def test_workspace_rejects_unknown_repo_transport(self):
        workspace = workspace_fixture()
        workspace["sources"] = [{"id": "repo:a", "name": "A", "transport": "codebase", "origin": "A", "read_only": True, "visible": True}]
        with self.assertRaisesRegex(ValueError, "transport is unsupported"):
            self.validate(workspace)

    def test_duplicate_workspace_source_ids_are_invalid(self):
        workspace = workspace_fixture()
        source = {"id": "repo:a", "name": "A", "transport": "directory", "origin": "A", "read_only": True, "visible": True}
        workspace["sources"] = [source, copy.deepcopy(source)]
        with self.assertRaisesRegex(ValueError, "duplicate workspace source id"):
            self.validate(workspace)

    def test_save_validation_does_not_infer_or_enrich_semantics(self):
        workspace = workspace_fixture()
        workspace["entities"] = [entity_record("ORDER_SERVICE", "Order Service")]
        original = copy.deepcopy(workspace)
        validated = self.validate(workspace)
        self.assertEqual(validated, original)
        self.assertIsNone(validated["entities"][0]["entity_type_ref"])
        self.assertEqual(validated["entities"][0]["properties"], [])

    def test_entity_type_ref_is_canonical_and_null_is_untyped(self):
        workspace = workspace_fixture()
        workspace["entities"] = [entity_record("A"), entity_record("B", entity_type_ref="component")]
        validated = self.validate(workspace)
        self.assertIsNone(validated["entities"][0]["entity_type_ref"])
        self.assertEqual(validated["entities"][1]["entity_type_ref"], "component")

    def test_missing_entity_type_ref_is_structurally_invalid(self):
        workspace = workspace_fixture()
        entity = entity_record("A")
        del entity["entity_type_ref"]
        workspace["entities"] = [entity]
        with self.assertRaisesRegex(ValueError, "requires entity_type_ref"):
            self.validate(workspace)

    def test_unresolved_explicit_nodetype_is_preserved_as_unready_not_invalid(self):
        workspace = workspace_fixture()
        workspace["entities"] = [entity_record("A", entity_type_ref="not_yet_registered")]
        validated = self.validate(workspace)
        self.assertEqual(validated["entities"][0]["entity_type_ref"], "not_yet_registered")

    def test_node_types_registry_is_required_and_duplicate_ids_are_invalid(self):
        workspace = workspace_fixture()
        del workspace["node_types"]
        with self.assertRaisesRegex(ValueError, "workspace.node_types"):
            self.validate(workspace)
        workspace = workspace_fixture()
        workspace["node_types"].append(copy.deepcopy(workspace["node_types"][0]))
        with self.assertRaisesRegex(ValueError, "duplicate NodeType id"):
            self.validate(workspace)

    def test_old_workspace_version_is_not_silently_migrated(self):
        workspace = workspace_fixture()
        workspace["version"] = "0.6.0"
        with self.assertRaisesRegex(ValueError, f"exactly {WORKSPACE_VERSION}"):
            self.validate(workspace)

    def test_removed_parallel_view_root_fails_loudly(self):
        workspace = workspace_fixture()
        workspace["view"] = {"ruleset_ref": "ALL"}
        with self.assertRaisesRegex(ValueError, "workspace.view is removed"):
            self.validate(workspace)

    def test_missing_settings_are_not_backfilled_by_compatibility_layer(self):
        workspace = workspace_fixture()
        del workspace["settings"]["view_defaults"]
        with self.assertRaisesRegex(ValueError, "settings.view_defaults"):
            self.validate(workspace)

    def test_active_projection_ruleset_must_resolve(self):
        workspace = workspace_fixture()
        workspace["settings"]["view_defaults"]["ruleset_ref"] = "MISSING"
        with self.assertRaisesRegex(ValueError, "ruleset_ref does not resolve"):
            self.validate(workspace)

    def test_switching_projection_ruleset_does_not_change_canonical_entities(self):
        workspace = workspace_fixture()
        workspace["entities"] = [entity_record("A", properties=[data_property()])]
        canonical = copy.deepcopy(workspace["entities"])
        dependency = next(item["id"] for item in workspace["rulesets"] if item.get("link_type_ref") == "dependency")
        workspace["settings"]["view_defaults"]["ruleset_ref"] = dependency
        self.validate(workspace)
        self.assertEqual(workspace["entities"], canonical)

    def test_projection_orientation_is_not_canonical_semantic_input(self):
        view = DEFAULT_WORKSPACE["settings"]["view_defaults"]
        self.assertNotIn("property_panel_direction", view)

    def test_human_machine_contract_sync_requires_same_human_revision(self):
        workspace = workspace_fixture()
        entity = entity_record("A")
        entity["contract"] = {
            "human": "A does X.",
            "human_revision": 2,
            "machine": {
                "status": "synchronized",
                "generated_from_human_revision": 1,
                "data": {},
            },
        }
        workspace["entities"] = [entity]
        with self.assertRaisesRegex(ValueError, "must match current human revision"):
            self.validate(workspace)

    def test_synchronized_machine_contract_may_match_current_human_revision(self):
        workspace = workspace_fixture()
        entity = entity_record("A")
        entity["contract"] = {
            "human": "A does X.",
            "human_revision": 2,
            "machine": {
                "status": "synchronized",
                "generated_from_human_revision": 2,
                "data": {"contract": "derived"},
            },
        }
        workspace["entities"] = [entity]
        self.validate(workspace)

    def test_missing_workspace_file_is_never_replaced_with_starter_truth(self):
        with tempfile.TemporaryDirectory() as directory:
            store = WorkspaceStore(str(Path(directory) / "workspace.json"))
            with self.assertRaises(FileNotFoundError):
                store.load()


if __name__ == "__main__":
    unittest.main()
