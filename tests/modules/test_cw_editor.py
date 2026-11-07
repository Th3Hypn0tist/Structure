from __future__ import annotations

import copy
import tempfile
import unittest
from unittest import mock

from CIC.cw import CWValidationError, validate_cw
from CIC.cw_version import verify_entity_version
from server.cw_batch import create_properties_batch
from server.cw_editor import CWEditorError, CWEditorStore
from server.cw_package_reader import CWPackageError, read_cw_input
from cw_test_fixture import non_package_cw_upload
from test_cw_package_reader import editable_entity_and_property, package_upload


class StructureCWEditorTests(unittest.TestCase):
    def _package_upload(self):
        return package_upload()

    def _target(self):
        _, entity, prop = editable_entity_and_property(self._package_upload())
        return entity["id"], prop["id"]

    def test_mounted_package_survives_store_restart(self):
        with tempfile.TemporaryDirectory() as tmp:
            state_path = f"{tmp}/cw-editor-sources.json"
            first = CWEditorStore(state_path)
            files = self._package_upload()
            first.project(files, source_id="persisted")
            expected = first.files(source_id="persisted")

            restarted = CWEditorStore(state_path)

            self.assertEqual(restarted.files(source_id="persisted"), expected)
            self.assertEqual(
                restarted.document(source_id="persisted"),
                first.document(source_id="persisted"),
            )

    def test_persist_falls_back_when_atomic_replace_loses_tempfile(self):
        with tempfile.TemporaryDirectory() as tmp:
            state_path = f"{tmp}/cw-editor-sources.json"
            store = CWEditorStore(state_path)
            with mock.patch("server.cw_editor.os.replace", side_effect=FileNotFoundError(2, "missing")):
                store.project(self._package_upload(), source_id="persisted")
            restarted = CWEditorStore(state_path)
            self.assertEqual(
                restarted.document(source_id="persisted"),
                store.document(source_id="persisted"),
            )

    def test_editor_rejects_non_package_cw(self):
        store = CWEditorStore()
        with self.assertRaisesRegex(CWPackageError, "self-contained CW package"):
            store.project(non_package_cw_upload(), source_id="rejected")

    def test_entity_name_edit_is_transactional(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        ref, _ = self._target()
        result = store.rename_entity(source_id="dogfood", entity_ref=ref, name="Golden Edited Entity")
        entity = store.entity(source_id="dogfood", entity_ref=ref)
        self.assertEqual(entity["id"], ref)
        self.assertEqual(entity["name"], "Golden Edited Entity")
        verify_entity_version(entity)
        projected = next(node for node in result["projection"]["nodes"] if node.get("canonical_ref") == ref)
        self.assertEqual(projected["canonical_ref"], ref)

    def test_property_target_mutates_inside_owner_entity(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        entity_ref, property_id = self._target()
        store.mutate(
            source_id="dogfood",
            mutations=[{
                "entity_ref": entity_ref,
                "property_id": property_id,
                "op": "set",
                "path": ["value", "properties", "structure_test_marker"],
                "value": True,
            }],
        )
        after = store.entity(source_id="dogfood", entity_ref=entity_ref)
        changed = next(prop for prop in after["properties"] if prop.get("id") == property_id)
        self.assertTrue(changed["value"]["properties"]["structure_test_marker"])
        verify_entity_version(after)

    def test_same_property_id_is_valid_in_different_entities(self):
        document = {
            "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "test"},
            "identity": {"id": "OWNER_SCOPED_PROPERTY_TEST"},
            "entities": [
                {"id": "#FILE:a", "properties": [{"id": "MEMBERS"}]},
                {"id": "#FILE:b", "properties": [{"id": "MEMBERS"}]},
            ],
        }
        self.assertIs(validate_cw(document), document)

    def test_duplicate_property_id_is_invalid_inside_one_entity(self):
        document = {
            "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "test"},
            "identity": {"id": "OWNER_SCOPED_PROPERTY_TEST"},
            "entities": [
                {"id": "#FILE:a", "properties": [{"id": "MEMBERS"}, {"id": "MEMBERS"}]},
            ],
        }
        with self.assertRaisesRegex(CWValidationError, "duplicate Property id in Entity #FILE:a: MEMBERS"):
            validate_cw(document)

    def test_binary_asset_payloads_survive_transactional_mutation_unchanged(self):
        files = self._package_upload()
        expected_assets = {
            item["path"]: item["content_base64"]
            for item in files
            if "content_base64" in item
        }
        self.assertTrue(expected_assets)

        store = CWEditorStore()
        store.project(files, source_id="dogfood")
        ref, _ = self._target()
        store.rename_entity(source_id="dogfood", entity_ref=ref, name="Asset Preservation Edit")

        accepted = store._files_by_source["dogfood"]
        actual_assets = {
            item["path"]: item["content_base64"]
            for item in accepted
            if "content_base64" in item
        }
        self.assertEqual(actual_assets, expected_assets)
        self.assertTrue(all("content" not in item for item in accepted if "content_base64" in item))

    def test_atomic_dependency_batch_allows_same_local_link_id_in_each_dependent(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")

        provider = "#FILE:renderer"
        dependents = ("#FILE:content", "#FILE:style")
        property_id = "LINK_RENDERER_DEPENDENCY"
        operations = [
            {
                "owner_entity_ref": dependent,
                "property": {
                    "id": property_id,
                    "property_type_ref": "link",
                    "ruleset_ref": "RULESET_LINK_DEPENDENCY",
                    "status": "unlocked",
                    "value": {
                        "link_type_ref": "dependency",
                        "parent_ref": provider,
                        "child_ref": dependent,
                        "properties": {},
                    },
                },
            }
            for dependent in dependents
        ]

        result = create_properties_batch(store, source_id="dogfood", operations=operations)
        self.assertEqual(
            result["created_properties"],
            [
                {"owner_entity_ref": "#FILE:content", "property_id": property_id},
                {"owner_entity_ref": "#FILE:style", "property_id": property_id},
            ],
        )

        for dependent in dependents:
            entity = store.entity(source_id="dogfood", entity_ref=dependent)
            prop = next(item for item in entity["properties"] if item.get("id") == property_id)
            self.assertEqual(prop["value"]["parent_ref"], provider)
            self.assertEqual(prop["value"]["child_ref"], dependent)
            verify_entity_version(entity)

    def test_atomic_property_batch_rejects_duplicate_local_id_inside_same_owner(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        owner = "#FILE:content"
        before = copy.deepcopy(store.entity(source_id="dogfood", entity_ref=owner))
        property_id = "LINK_DUPLICATE_LOCAL"
        operation = {
            "owner_entity_ref": owner,
            "property": {
                "id": property_id,
                "property_type_ref": "link",
                "ruleset_ref": "RULESET_LINK_DEPENDENCY",
                "status": "unlocked",
                "value": {
                    "link_type_ref": "dependency",
                    "parent_ref": "#FILE:renderer",
                    "child_ref": owner,
                    "properties": {},
                },
            },
        }
        with self.assertRaisesRegex(CWEditorError, "duplicate Property id in batch owner"):
            create_properties_batch(store, source_id="dogfood", operations=[operation, copy.deepcopy(operation)])
        self.assertEqual(store.entity(source_id="dogfood", entity_ref=owner), before)

    def test_atomic_property_batch_rejects_all_when_one_owner_is_invalid(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        dependent = "#FILE:content"
        before = copy.deepcopy(store.entity(source_id="dogfood", entity_ref=dependent))

        with self.assertRaisesRegex(CWEditorError, "owner does not resolve"):
            create_properties_batch(
                store,
                source_id="dogfood",
                operations=[
                    {
                        "owner_entity_ref": dependent,
                        "property": {
                            "id": "LINK_VALID_OWNER",
                            "property_type_ref": "link",
                            "ruleset_ref": "RULESET_LINK_DEPENDENCY",
                            "status": "unlocked",
                            "value": {
                                "link_type_ref": "dependency",
                                "parent_ref": "#FILE:renderer",
                                "child_ref": dependent,
                                "properties": {},
                            },
                        },
                    },
                    {
                        "owner_entity_ref": "#FILE:does-not-exist",
                        "property": {
                            "id": "LINK_INVALID_OWNER",
                            "property_type_ref": "link",
                            "ruleset_ref": "RULESET_LINK_DEPENDENCY",
                            "status": "unlocked",
                            "value": {
                                "link_type_ref": "dependency",
                                "parent_ref": "#FILE:renderer",
                                "child_ref": "#FILE:does-not-exist",
                                "properties": {},
                            },
                        },
                    },
                ],
            )

        self.assertEqual(store.entity(source_id="dogfood", entity_ref=dependent), before)

    def test_rejected_batch_keeps_previous_authoritative_source(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        entity_ref, _ = self._target()
        before = copy.deepcopy(store.entity(source_id="dogfood", entity_ref=entity_ref))
        with self.assertRaises(CWEditorError):
            store.mutate(
                source_id="dogfood",
                mutations=[
                    {"entity_ref": entity_ref, "op": "set", "path": ["name"], "value": "Would Be Valid"},
                    {"entity_ref": entity_ref, "op": "set", "path": ["id"], "value": f"{entity_ref}:illegal-rewrite"},
                ],
            )
        self.assertEqual(store.entity(source_id="dogfood", entity_ref=entity_ref), before)

    def test_export_current_document_uses_latest_browser_snapshot(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        document = store.document(source_id="dogfood")
        selected = document["entities"][0]
        selected["name"] = "Unsaved current browser edit"

        files = store.export_document_files(source_id="dogfood", document=document)

        self.assertEqual(
            store.entity(source_id="dogfood", entity_ref=selected["id"])["name"],
            "Unsaved current browser edit",
        )
        self.assertEqual(
            read_cw_input(files)["document"]["entities"][0]["name"],
            "Unsaved current browser edit",
        )

    def test_export_rejects_invalid_current_document_without_mutating_source(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        before = store.files(source_id="dogfood")
        invalid = store.document(source_id="dogfood")
        invalid["entities"][0]["entity_type_ref"] = "missing-node-type"
        with self.assertRaises(CWPackageError):
            store.export_document_files(source_id="dogfood", document=invalid)
        self.assertEqual(store.files(source_id="dogfood"), before)

    def test_replace_document_noop_preserves_package_bytes_exactly(self):
        store = CWEditorStore()
        files = self._package_upload()
        store.project(files, source_id="dogfood")
        before = store.files(source_id="dogfood")
        document = store.document(source_id="dogfood")

        store.replace_document(source_id="dogfood", document=document)

        self.assertEqual(store.files(source_id="dogfood"), before)

    def test_replace_document_roundtrips_canonical_model_without_rewriting_format(self):
        files = self._package_upload()
        original_format = {
            item["path"]: copy.deepcopy(item)
            for item in files
            if item["path"].startswith("Format/")
        }

        store = CWEditorStore()
        store.project(files, source_id="dogfood")
        document = store.document(source_id="dogfood")
        self.assertTrue(document["entities"])

        target_ref = document["entities"][0]["id"]
        document["entities"][0]["name"] = "SSVG roundtrip edit"
        result = store.replace_document(source_id="dogfood", document=document)

        replaced = store.entity(source_id="dogfood", entity_ref=target_ref)
        self.assertEqual(replaced["name"], "SSVG roundtrip edit")
        verify_entity_version(replaced)
        self.assertEqual(result["document"]["entities"][0]["id"], target_ref)

        accepted_format = {
            item["path"]: copy.deepcopy(item)
            for item in store.files(source_id="dogfood")
            if item["path"].startswith("Format/")
        }
        self.assertEqual(accepted_format, original_format)

    def test_replace_document_rejects_invalid_candidate_transactionally(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        before = store.document(source_id="dogfood")

        candidate = copy.deepcopy(before)
        candidate["entities"][0]["entity_type_ref"] = "definitely/not/a/nodetype"
        with self.assertRaises(CWPackageError):
            store.replace_document(source_id="dogfood", document=candidate)

        self.assertEqual(store.document(source_id="dogfood"), before)

    def test_canonical_entity_identity_is_immutable(self):
        store = CWEditorStore()
        store.project(self._package_upload(), source_id="dogfood")
        entity_ref, _ = self._target()
        with self.assertRaisesRegex(CWEditorError, "canonical identity"):
            store.mutate(
                source_id="dogfood",
                mutations=[{"entity_ref": entity_ref, "op": "set", "path": ["id"], "value": f"{entity_ref}:other"}],
            )
        self.assertEqual(store.entity(source_id="dogfood", entity_ref=entity_ref)["id"], entity_ref)


if __name__ == "__main__":
    unittest.main()
