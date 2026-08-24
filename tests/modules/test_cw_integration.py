from __future__ import annotations

import copy
import unittest

from cw_oracle import CW_CAUSAL_LINK_TYPES, CW_GENERIC_LINK_TYPES, CW_PROPERTY_TYPES, canonical_index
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
        self.assertEqual(actual, {"link", "event", "effect"})

    def test_starting_scene_uses_nodetypes_for_entity_type(self):
        by_id = {entity["id"]: entity for entity in starting_entities()}
        self.assertEqual(by_id["CMS_ROOT"]["entity_type_ref"], "system")
        self.assertEqual(by_id["JSON_SOURCE"]["entity_type_ref"], "static_file")
        self.assertEqual(by_id["CSS_TEMPLATE"]["entity_type_ref"], "static_file")
        self.assertEqual(by_id["RENDERER"]["entity_type_ref"], "component")
        self.assertEqual(by_id["HTML_OUTPUT"]["entity_type_ref"], "derived_output")
        self.assertFalse(any(prop.get("property_type_ref") == "type" for entity in by_id.values() for prop in entity["properties"]))

    def test_starting_scene_is_ultralight_cms_fixture(self):
        entities = starting_entities()
        ids = {entity["id"] for entity in entities}
        self.assertEqual(ids, {"CMS_ROOT", "JSON_SOURCE", "RENDERER", "CSS_TEMPLATE", "HTML_OUTPUT"})
        link_types = {prop["value"]["link_type_ref"] for entity in entities for prop in entity["properties"] if prop["property_type_ref"] == "link"}
        self.assertEqual(link_types, {"containment", "dependency", "event_read", "event_effect", "event_cause", "effect_target"})
        self.assertTrue({"containment", "dependency"} <= CW_GENERIC_LINK_TYPES)
        self.assertTrue({"event_read", "event_effect", "event_cause", "effect_target"} <= CW_CAUSAL_LINK_TYPES)

    def test_starting_scene_models_user_event_then_renderer_work(self):
        index = canonical_index(starting_entities())
        cms_event = index["EVENT_CMS_GET_PAGE"][2]
        renderer_event = index["EVENT_RENDERER_GET_PAGE"][2]
        event_cause = index["LINK_CMS_GET_PAGE_TO_RENDERER_GET_PAGE"][2]["value"]
        json_read = index["LINK_JSON_TO_RENDERER_GET_PAGE"][2]["value"]
        css_read = index["LINK_CSS_TO_RENDERER_GET_PAGE"][2]["value"]
        event_effect = index["LINK_RENDERER_GET_PAGE_TO_RENDER_PAGE"][2]["value"]
        effect_target = index["LINK_RENDER_PAGE_TO_HTML_OUTPUT"][2]["value"]

        self.assertEqual(index["EVENT_CMS_GET_PAGE"][1], "CMS_ROOT")
        self.assertEqual(index["EVENT_RENDERER_GET_PAGE"][1], "RENDERER")
        self.assertEqual(cms_event["value"]["event_type_ref"], "get_page")
        self.assertEqual(renderer_event["value"]["event_type_ref"], "get_page")
        self.assertEqual((event_cause["parent_ref"], event_cause["child_ref"]), ("EVENT_CMS_GET_PAGE", "EVENT_RENDERER_GET_PAGE"))
        self.assertEqual((json_read["parent_ref"], json_read["child_ref"]), ("JSON_SOURCE", "EVENT_RENDERER_GET_PAGE"))
        self.assertEqual((css_read["parent_ref"], css_read["child_ref"]), ("CSS_TEMPLATE", "EVENT_RENDERER_GET_PAGE"))
        self.assertEqual((event_effect["parent_ref"], event_effect["child_ref"]), ("EVENT_RENDERER_GET_PAGE", "EFFECT_RENDER_PAGE"))
        self.assertEqual((effect_target["parent_ref"], effect_target["child_ref"]), ("EFFECT_RENDER_PAGE", "HTML_OUTPUT"))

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
