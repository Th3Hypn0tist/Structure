from __future__ import annotations

import unittest

from CIC import format_filetree, filetree


def _document() -> dict:
    return {
        "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
        "identity": {"id": "FILETREE_TEST", "name": "Filetree Test", "type": "test", "version": "1.0.0"},
        "specification_ref": "TEST_SPEC@1.0.0",
        "status": "unlocked",
        "entities": [
            {"id": "FILE::app.py", "name": "app.py", "entity_type_ref": "generic", "status": "unlocked", "properties": []},
            {"id": "FILE::core/parser.py", "name": "parser.py", "entity_type_ref": "generic", "status": "unlocked", "properties": []},
            {"id": "FILE::core/resolver.py", "name": "resolver.py", "entity_type_ref": "generic", "status": "unlocked", "properties": []},
            {"id": "NON_FILE_ENTITY", "name": "Other", "entity_type_ref": "generic", "status": "unlocked", "properties": []},
        ],
        "references": [],
        "gaps": [],
    }


class CICFiletreeProjectionTests(unittest.TestCase):
    def test_CW_FILE_TREE_020_only_file_identities_enter_filetree(self):
        tree = filetree(_document())
        self.assertEqual(tree["app.py"], "FILE::app.py")
        self.assertNotIn("NON_FILE_ENTITY", tree)

    def test_CW_FILE_TREE_021_directory_is_topology_not_identity(self):
        tree = filetree(_document())
        self.assertIsInstance(tree["core"], dict)
        self.assertEqual(tree["core"]["parser.py"], "FILE::core/parser.py")
        self.assertEqual(tree["core"]["resolver.py"], "FILE::core/resolver.py")

    def test_CW_FILE_TREE_022_print_is_deterministic_and_filetree_only(self):
        self.assertEqual(
            format_filetree(_document()),
            "#FILE\n├── app.py\n└── core\n    ├── parser.py\n    └── resolver.py",
        )


if __name__ == "__main__":
    unittest.main()
