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
        with self.assertRaisesRegex(CWPackageSemanticError, "child_ref does not resolve"):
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

    def test_function_interface_refs_are_package_global_property_refs(self):
        document, dr = self.resolved()
        candidate = copy.deepcopy(document)
        function = next(
            prop
            for entity in candidate["entities"]
            for prop in entity.get("properties", [])
            if prop.get("property_type_ref") == "function"
        )
        function["value"]["input_refs"] = ["DOES_NOT_EXIST"]
        with self.assertRaisesRegex(CWPackageSemanticError, "input_refs.*does not resolve"):
            validate_package_semantics(candidate, dr)


if __name__ == "__main__":
    unittest.main()
