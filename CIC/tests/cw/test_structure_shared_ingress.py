from __future__ import annotations

import copy
import unittest

from CIC.structuretree import canonical_contract_to_structure_tree as cic_to_tree
from server.structure_tree import StructureTreeError, canonical_contract_to_structure_tree as structure_to_tree


def _document() -> dict:
    return {
        "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
        "identity": {"id": "SHARED_INGRESS_TEST", "name": "Shared Ingress", "type": "test", "version": "1.0.0"},
        "specification_ref": "TEST_SPEC@1.0.0",
        "status": "unlocked",
        "entities": [
            {
                "id": "FILE::app.py",
                "name": "app.py",
                "entity_type_ref": "generic",
                "status": "unlocked",
                "properties": [
                    {
                        "id": "DATA_PATH",
                        "property_type_ref": "data",
                        "ruleset_ref": "RULESET_DATA",
                        "status": "unlocked",
                        "value": {"data_type_ref": "source_path", "value": "app.py", "properties": {}},
                    }
                ],
            }
        ],
        "references": [],
        "gaps": [],
    }


class StructureSharedCWIngressTests(unittest.TestCase):
    def test_STRUCTURE_CW_INGRESS_001_structure_wrapper_matches_cic(self):
        document = _document()
        self.assertEqual(structure_to_tree(document), cic_to_tree(document))

    def test_STRUCTURE_CW_INGRESS_002_invalid_cw_is_rejected_through_structure(self):
        document = _document()
        document["entities"].append(copy.deepcopy(document["entities"][0]))
        with self.assertRaisesRegex(StructureTreeError, "duplicate canonical identity"):
            structure_to_tree(document)

    def test_STRUCTURE_CW_INGRESS_003_structure_cannot_bypass_dangling_link_check(self):
        document = _document()
        document["entities"][0]["properties"].append({
            "id": "LINK_BAD",
            "property_type_ref": "link",
            "ruleset_ref": "RULESET_LINK_DEPENDENCY",
            "status": "unlocked",
            "value": {
                "link_type_ref": "dependency",
                "parent_ref": "FILE::missing.py",
                "child_ref": "FILE::app.py",
                "properties": {},
            },
        })
        with self.assertRaisesRegex(StructureTreeError, "dangling parent_ref"):
            structure_to_tree(document)


if __name__ == "__main__":
    unittest.main()
