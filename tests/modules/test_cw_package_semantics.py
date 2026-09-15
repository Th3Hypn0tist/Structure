from __future__ import annotations

import copy
import unittest

from server.cw_package_reader import read_cw_package_files
from server.cw_package_semantics import CWPackageSemanticError, validate_package_semantics
from test_cw_package_reader import package_upload


class CWPackageSemanticGateTests(unittest.TestCase):
    def resolved(self):
        package = read_cw_package_files(package_upload())
        return package["document"], package["dr"]

    def test_ultralight_golden_passes_package_local_dr_gate(self):
        document, dr = self.resolved()
        validate_package_semantics(document, dr)

    def test_dangling_link_endpoint_is_rejected(self):
        document, dr = self.resolved()
        candidate = copy.deepcopy(document)
        link = next(
            prop
            for entity in candidate["entities"]
            for prop in entity.get("properties", [])
            if prop.get("property_type_ref") == "link"
        )
        link["value"]["child_ref"] = "#ABS:DOES_NOT_EXIST"
        with self.assertRaisesRegex(CWPackageSemanticError, "child_ref.*does not resolve"):
            validate_package_semantics(candidate, dr)

    def test_ruleset_property_type_mismatch_is_rejected(self):
        document, dr = self.resolved()
        candidate = copy.deepcopy(document)
        prop = next(
            prop
            for entity in candidate["entities"]
            for prop in entity.get("properties", [])
            if prop.get("property_type_ref") == "data"
        )
        prop["ruleset_ref"] = "RULESET_EVENT"
        with self.assertRaisesRegex(CWPackageSemanticError, "does not match Ruleset"):
            validate_package_semantics(candidate, dr)

    def test_dangling_members_reference_is_rejected(self):
        document, dr = self.resolved()
        candidate = copy.deepcopy(document)
        members = next(
            prop
            for entity in candidate["entities"]
            for prop in entity.get("properties", [])
            if prop.get("property_type_ref") == "members"
        )
        members["value"]["member_refs"].append("#FILE:DOES_NOT_EXIST")
        with self.assertRaisesRegex(CWPackageSemanticError, "member_refs.*does not resolve"):
            validate_package_semantics(candidate, dr)

    def test_function_interface_refs_are_owner_local_property_ids(self):
        document, dr = self.resolved()
        candidate = copy.deepcopy(document)
        function = next(
            prop
            for entity in candidate["entities"]
            for prop in entity.get("properties", [])
            if prop.get("property_type_ref") == "function"
        )
        function["value"]["input_refs"] = ["DOES_NOT_EXIST"]
        with self.assertRaisesRegex(CWPackageSemanticError, "input_refs.*does not resolve inside Entity"):
            validate_package_semantics(candidate, dr)

    def test_function_interface_rejects_structured_cross_entity_property_address(self):
        document, dr = self.resolved()
        candidate = copy.deepcopy(document)
        function = next(
            prop
            for entity in candidate["entities"]
            for prop in entity.get("properties", [])
            if prop.get("property_type_ref") == "function"
        )
        function["value"]["input_refs"] = [{
            "entity_ref": "#FILE:content",
            "property_ref": "DATA_CONTENT_COLLECTION",
        }]
        with self.assertRaisesRegex(CWPackageSemanticError, "must be a local Property id"):
            validate_package_semantics(candidate, dr)

    def test_cross_entity_link_property_endpoint_requires_structured_address(self):
        document, dr = self.resolved()
        candidate = copy.deepcopy(document)
        renderer = next(entity for entity in candidate["entities"] if entity.get("id") == "#FILE:renderer")
        link = next(
            prop for prop in renderer["properties"]
            if prop.get("id") == "LINK_RENDER_REQUEST_INPUT"
        )
        link["value"]["parent_ref"] = "DATA_PAGE_REQUEST"
        with self.assertRaisesRegex(CWPackageSemanticError, "does not resolve as local Property"):
            validate_package_semantics(candidate, dr)

    def test_event_condition_accepts_owner_local_link_property_data_surface(self):
        document, dr = self.resolved()
        renderer = next(entity for entity in document["entities"] if entity.get("id") == "#FILE:renderer")
        link = next(
            prop for prop in renderer["properties"]
            if prop.get("id") == "LINK_COMPOSE_STYLE_READY"
        )
        self.assertEqual(link["value"]["parent_ref"], "LINK_RENDER_STYLE_INPUT")
        validate_package_semantics(document, dr)

    def test_event_condition_rejects_entity_as_condition_surface(self):
        document, dr = self.resolved()
        candidate = copy.deepcopy(document)
        renderer = next(entity for entity in candidate["entities"] if entity.get("id") == "#FILE:renderer")
        link = next(
            prop for prop in renderer["properties"]
            if prop.get("id") == "LINK_COMPOSE_STYLE_READY"
        )
        link["value"]["parent_ref"] = "#FILE:style"
        with self.assertRaisesRegex(CWPackageSemanticError, "parent_ref must resolve to condition Property surface"):
            validate_package_semantics(candidate, dr)


if __name__ == "__main__":
    unittest.main()
