from __future__ import annotations

import unittest

from CIC import format_links, links


def _document() -> dict:
    return {
        "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
        "identity": {"id": "LINK_TEST", "name": "Link Test", "type": "test", "version": "1.0.0"},
        "specification_ref": "TEST_SPEC@1.0.0",
        "status": "unlocked",
        "entities": [
            {
                "id": "FILE::a.py",
                "name": "a.py",
                "entity_type_ref": "generic",
                "status": "unlocked",
                "properties": [
                    {
                        "id": "LINK_DEP",
                        "property_type_ref": "link",
                        "ruleset_ref": "RULESET_LINK_DEPENDENCY",
                        "status": "unlocked",
                        "value": {
                            "link_type_ref": "dependency",
                            "parent_ref": "FILE::a.py",
                            "child_ref": "FILE::b.py",
                            "properties": {},
                        },
                    }
                ],
            },
            {"id": "FILE::b.py", "name": "b.py", "entity_type_ref": "generic", "status": "unlocked", "properties": []},
        ],
        "references": [],
        "gaps": [],
    }


class CICLinkProjectionTests(unittest.TestCase):
    def test_CW_LINK_020_link_projection_preserves_canonical_link_identity(self):
        records = links(_document())
        self.assertEqual(records[0]["id"], "LINK_DEP")
        self.assertEqual(records[0]["owner_ref"], "FILE::a.py")

    def test_CW_LINK_021_link_projection_preserves_direction(self):
        record = links(_document())[0]
        self.assertEqual(record["parent_ref"], "FILE::a.py")
        self.assertEqual(record["child_ref"], "FILE::b.py")
        self.assertEqual(record["link_type_ref"], "dependency")

    def test_CW_LINK_022_print_contains_only_semantic_link_fields(self):
        self.assertEqual(
            format_links(_document()),
            "LINK LINK_DEP\n  type: dependency\n  parent: FILE::a.py\n  child: FILE::b.py\n  ruleset: RULESET_LINK_DEPENDENCY",
        )


if __name__ == "__main__":
    unittest.main()
