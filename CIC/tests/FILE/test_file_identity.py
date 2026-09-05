from __future__ import annotations

import unittest

from server.repository_projection_dispatch import build_repository_projection


class CICFileIdentityTests(unittest.TestCase):
    def _file_refs(self, model: dict) -> list[str]:
        refs: list[str] = []
        for node in model.get("nodes", []):
            if not isinstance(node, dict):
                continue
            ref = (
                node.get("identity_ref")
                or node.get("structural_ref")
                or node.get("observed_entity_ref")
                or node.get("entity_id")
            )
            if isinstance(ref, str) and ref.startswith("FILE::"):
                refs.append(ref)
        return refs

    def test_CW_FILE_TREE_001_one_source_file_produces_one_file_identity(self):
        model = build_repository_projection(
            [{"path": "app.py", "content": "VALUE = 1\n"}],
            source_id="cic-file-one",
        )
        self.assertEqual(self._file_refs(model), ["FILE::app.py"])

    def test_CW_FILE_TREE_002_distinct_paths_do_not_collapse(self):
        model = build_repository_projection(
            [
                {"path": "a/common.py", "content": "A = 1\n"},
                {"path": "b/common.py", "content": "B = 2\n"},
            ],
            source_id="cic-file-distinct",
        )
        refs = self._file_refs(model)
        self.assertEqual(set(refs), {"FILE::a/common.py", "FILE::b/common.py"})
        self.assertEqual(len(refs), len(set(refs)))

    def test_CW_FILE_TREE_005_function_does_not_become_file_node(self):
        model = build_repository_projection(
            [{"path": "service.py", "content": "def handle(value):\n    return value + 1\n"}],
            source_id="cic-file-function",
        )
        self.assertEqual(self._file_refs(model), ["FILE::service.py"])
        self.assertFalse(any(
            isinstance(node, dict) and node.get("source_kind") == "implementation_function"
            for node in model.get("nodes", [])
        ))

    def test_CW_FILE_TREE_003_duplicate_source_path_is_rejected(self):
        with self.assertRaises(Exception):
            build_repository_projection(
                [
                    {"path": "same.py", "content": "A = 1\n"},
                    {"path": "same.py", "content": "A = 2\n"},
                ],
                source_id="cic-file-duplicate",
            )


if __name__ == "__main__":
    unittest.main()
