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
            {"id": "#FILE:app", "name": "app", "entity_type_ref": "generic", "status": "unlocked", "properties": []},
            {"id": "#FILE:core:parser", "name": "parser", "entity_type_ref": "generic", "status": "unlocked", "properties": []},
            {"id": "#FILE:core:resolver", "name": "resolver", "entity_type_ref": "generic", "status": "unlocked", "properties": []},
            {"id": "NON_FILE_ENTITY", "name": "Other", "entity_type_ref": "generic", "status": "unlocked", "properties": []},
        ],
        "references": [],
        "gaps": [],
    }


class CICFiletreeProjectionTests(unittest.TestCase):
    def test_CW_FILE_TREE_020_only_canonical_file_identities_enter_filetree(self):
        tree = filetree(_document())
        self.assertEqual(tree["app"], "#FILE:app")
        self.assertNotIn("NON_FILE_ENTITY", tree)

    def test_CW_FILE_TREE_021_directory_is_topology_not_identity(self):
        tree = filetree(_document())
        self.assertIsInstance(tree["core"], dict)
        self.assertEqual(tree["core"]["parser"], "#FILE:core:parser")
        self.assertEqual(tree["core"]["resolver"], "#FILE:core:resolver")

    def test_CW_FILE_TREE_022_print_is_deterministic_language_agnostic_filetree(self):
        self.assertEqual(
            format_filetree(_document()),
            "#FILE\n├── app\n└── core\n    ├── parser\n    └── resolver",
        )


if __name__ == "__main__":
    unittest.main()
