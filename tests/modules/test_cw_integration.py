from __future__ import annotations

import copy
import unittest

from cw_oracle import CW_PROPERTY_TYPES, canonical_index
from server.starting_scene import starting_entities
from server.workspace import WorkspaceStore, starting_workspace


class CWIntegrationTests(unittest.TestCase):
    def test_starting_scene_is_a_valid_complete_canonical_fixture(self):
        workspace = starting_workspace()
        validated = WorkspaceStore("unused")._validate(copy.deepcopy(workspace))
        self.assertEqual(validated, workspace)

    def test_starting_scene_has_global_canonical_identity_integrity(self):
        entities = starting_entities()
        index = canonical_index(entities)
        expected_count = len(entities) + sum(len(entity["properties"]) for entity in entities)
        self.assertEqual(len(index), expected_count)

    def test_starting_scene_references_resolve_without_projection_help(self):
        entities = starting_entities()
        index = canonical_index(entities)
        for entity in entities:
            for prop in entity["properties"]:
                if prop["property_type_ref"] == "link":
                    with self.subTest(link=prop["id"]):
                        self.assertIn(prop["value"]["parent_ref"], index)
                        self.assertIn(prop["value"]["child_ref"], index)
                if prop["property_type_ref"] == "function":
                    for field in ("input_refs", "output_refs"):
                        for ref in prop["value"].get(field, []):
                            with self.subTest(function=prop["id"], field=field, ref=ref):
                                self.assertIn(ref, index)

    def test_starting_scene_uses_only_cw_property_primitives(self):
        actual = {prop["property_type_ref"] for entity in starting_entities() for prop in entity["properties"]}
        self.assertTrue(actual <= CW_PROPERTY_TYPES)
        self.assertEqual(actual, {"link", "event", "effect", "data", "function"})

    def test_starting_scene_uses_current_identity_family_nodetypes(self):
        by_id = {entity["id"]: entity for entity in starting_entities()}
        self.assertEqual(by_id["#ABS:UltralightCMS"]["entity_type_ref"], "abs")
        for ref in ("#FILE:index.html", "#FILE:renderer.js", "#FILE:content.json", "#FILE:style.css"):
            self.assertEqual(by_id[ref]["entity_type_ref"], "code")
        self.assertFalse(any(prop.get("property_type_ref") == "type" for entity in by_id.values() for prop in entity["properties"]))

    def test_starting_scene_uses_event_boundaries_not_function_call(self):
        entities = starting_entities()
        link_types = {
            prop["value"]["link_type_ref"]
            for entity in entities
            for prop in entity["properties"]
            if prop["property_type_ref"] == "link"
        }
        self.assertNotIn("function_call", link_types)
        self.assertEqual(link_types, {
            "containment",
            "dependency",
            "event_input",
            "event_handler",
            "event_cause",
            "event_effect",
            "effect_target",
        })

    def test_starting_scene_models_open_page_function_boundaries_through_events(self):
        index = canonical_index(starting_entities())

        self.assertEqual(index["EVENT_OPEN_PAGE"][1], "#FILE:index.html")
        self.assertEqual(index["FUNCTION_OPEN_PAGE"][1], "#FILE:index.html")
        self.assertEqual(index["EVENT_RENDER_PAGE"][1], "#FILE:renderer.js")
        self.assertEqual(index["FUNCTION_RENDER_PAGE"][1], "#FILE:renderer.js")
        self.assertEqual(index["EVENT_READ_CONTENT"][1], "#FILE:renderer.js")
        self.assertEqual(index["FUNCTION_READ_CONTENT"][1], "#FILE:renderer.js")
        self.assertEqual(index["EVENT_READ_STYLE"][1], "#FILE:renderer.js")
        self.assertEqual(index["FUNCTION_READ_STYLE"][1], "#FILE:renderer.js")
        self.assertEqual(index["EFFECT_RENDER_PAGE"][1], "#FILE:renderer.js")
        self.assertEqual(index["DATA_INDEX_DOCUMENT"][1], "#FILE:index.html")

        expected_links = {
            "LINK_PAGE_REQUEST_INPUT": ("DATA_PAGE_REQUEST", "EVENT_OPEN_PAGE"),
            "LINK_OPEN_PAGE_HANDLER": ("EVENT_OPEN_PAGE", "FUNCTION_OPEN_PAGE"),
            "LINK_OPEN_PAGE_CAUSES_RENDER_PAGE": ("FUNCTION_OPEN_PAGE", "EVENT_RENDER_PAGE"),
            "LINK_RENDER_PAGE_HANDLER": ("EVENT_RENDER_PAGE", "FUNCTION_RENDER_PAGE"),
            "LINK_RENDER_PAGE_CAUSES_READ_CONTENT": ("FUNCTION_RENDER_PAGE", "EVENT_READ_CONTENT"),
            "LINK_READ_CONTENT_HANDLER": ("EVENT_READ_CONTENT", "FUNCTION_READ_CONTENT"),
            "LINK_RENDER_PAGE_CAUSES_READ_STYLE": ("FUNCTION_RENDER_PAGE", "EVENT_READ_STYLE"),
            "LINK_READ_STYLE_HANDLER": ("EVENT_READ_STYLE", "FUNCTION_READ_STYLE"),
            "LINK_OPEN_PAGE_TO_RENDER_EFFECT": ("EVENT_OPEN_PAGE", "EFFECT_RENDER_PAGE"),
            "LINK_RENDER_EFFECT_TO_INDEX_DOCUMENT": ("EFFECT_RENDER_PAGE", "DATA_INDEX_DOCUMENT"),
        }
        for ref, endpoints in expected_links.items():
            with self.subTest(link=ref):
                value = index[ref][2]["value"]
                self.assertEqual((value["parent_ref"], value["child_ref"]), endpoints)

    def test_starting_scene_keeps_causality_separate_from_dependency(self):
        index = canonical_index(starting_entities())
        expected_dependencies = {
            "LINK_CONTENT_RENDERER_DEPENDENCY": ("#FILE:content.json", "#FILE:renderer.js"),
            "LINK_STYLE_RENDERER_DEPENDENCY": ("#FILE:style.css", "#FILE:renderer.js"),
            "LINK_INDEX_RENDERER_DEPENDENCY": ("#FILE:renderer.js", "#FILE:index.html"),
        }
        for ref, endpoints in expected_dependencies.items():
            with self.subTest(link=ref):
                value = index[ref][2]["value"]
                self.assertEqual(value["link_type_ref"], "dependency")
                self.assertEqual((value["parent_ref"], value["child_ref"]), endpoints)

        event_effect = index["LINK_OPEN_PAGE_TO_RENDER_EFFECT"][2]["value"]
        effect_target = index["LINK_RENDER_EFFECT_TO_INDEX_DOCUMENT"][2]["value"]
        self.assertEqual((event_effect["parent_ref"], event_effect["child_ref"]), ("EVENT_OPEN_PAGE", "EFFECT_RENDER_PAGE"))
        self.assertEqual((effect_target["parent_ref"], effect_target["child_ref"]), ("EFFECT_RENDER_PAGE", "DATA_INDEX_DOCUMENT"))

    def test_abs_root_has_no_event_effect_data_or_function_semantics(self):
        root = next(entity for entity in starting_entities() if entity["id"] == "#ABS:UltralightCMS")
        self.assertEqual(root["properties"], [])

    def test_validating_starting_scene_does_not_mutate_semantic_source(self):
        workspace = starting_workspace()
        source = copy.deepcopy(workspace)
        WorkspaceStore("unused")._validate(workspace)
        self.assertEqual(workspace["entities"], source["entities"])
        self.assertEqual(workspace["node_types"], source["node_types"])
        self.assertEqual(workspace["rulesets"], source["rulesets"])
        self.assertEqual(workspace["color_spaces"], source["color_spaces"])


if __name__ == "__main__":
    unittest.main()
