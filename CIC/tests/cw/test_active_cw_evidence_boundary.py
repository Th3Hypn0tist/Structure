from __future__ import annotations

import json
import unittest

from CIC import import_files, validate_cw


class CICActiveCWEvidenceBoundaryTests(unittest.TestCase):
    def test_rich_function_evidence_stays_in_ir_while_active_cw_stays_thin(self):
        bundle = import_files([
            {"path": "service.py", "content": "def identity(flag: bool):\n    return flag\n"}
        ])
        validate_cw(bundle.cw)

        ir_function = next(
            symbol
            for symbol in bundle.ir["files"][0]["language_ir"]["symbols"]
            if symbol.get("kind") == "function"
        )
        self.assertEqual(ir_function["decomposition_state"], "complete")
        self.assertEqual(ir_function["source_state"], "archived")
        self.assertEqual(ir_function["primitive_decomposition"]["decomposition_state"], "complete")
        self.assertTrue(ir_function["primitive_decomposition"]["body"])
        self.assertFalse(ir_function["primitive_decomposition"]["canonical_ready"])

        file_entity = next(entity for entity in bundle.cw["entities"] if entity["id"] == "#FILE:service")
        function_property = next(prop for prop in file_entity["properties"] if prop.get("property_type_ref") == "function")
        details = function_property["value"]["properties"]

        self.assertEqual(function_property["id"], "FUNCTION::#FILE:service::identity")
        self.assertEqual(details["owner_file_ref"], "#FILE:service")
        self.assertEqual(details["source_file_ref"], "FILE::service.py")
        self.assertEqual(details["source_path"], "service.py")
        self.assertEqual(details["source_language"], "python")
        self.assertEqual(details["decomposition_state"], "none")
        self.assertEqual(details["logic"], {})
        self.assertNotIn("source", details)
        self.assertNotIn("source_state", details)
        self.assertNotIn("primitive_decomposition", details)

        serialized_cw = json.dumps(bundle.cw, sort_keys=True)
        self.assertNotIn('"source_state"', serialized_cw)
        self.assertNotIn('"primitive_decomposition"', serialized_cw)
        self.assertNotIn("return flag", serialized_cw)

    def test_complete_implementation_decomposition_cannot_silently_promote_active_cw_logic(self):
        bundle = import_files([{"path": "service.py", "content": "def enabled():\n    return True\n"}])
        function_property = next(
            prop
            for entity in bundle.cw["entities"]
            for prop in entity["properties"]
            if prop.get("property_type_ref") == "function"
        )
        details = function_property["value"]["properties"]
        self.assertEqual(details["decomposition_state"], "none")
        self.assertEqual(details["logic"], {})


if __name__ == "__main__":
    unittest.main()
