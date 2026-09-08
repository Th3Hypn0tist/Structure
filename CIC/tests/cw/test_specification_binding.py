from __future__ import annotations

import unittest

from CIC import CWBindingError, bind_specification, import_files, is_specification_bound


class CICSpecificationBindingTests(unittest.TestCase):
    def test_CW_BIND_001_import_is_unbound(self):
        bundle = import_files([{"path": "app.py", "content": "VALUE = 1\n"}])
        self.assertNotIn("specification_ref", bundle.cw)
        self.assertFalse(is_specification_bound(bundle.cw))

    def test_CW_BIND_002_binding_adds_only_specification_ref(self):
        bundle = import_files([{"path": "app.py", "content": "VALUE = 1\n"}])
        bound = bind_specification(bundle.cw, "CW_CORE@immutable-test")

        self.assertTrue(is_specification_bound(bound))
        self.assertEqual(bound["specification_ref"], "CW_CORE@immutable-test")
        unbound_without_ref = dict(bound)
        unbound_without_ref.pop("specification_ref")
        self.assertEqual(unbound_without_ref, bundle.cw)

    def test_CW_BIND_003_binding_does_not_mutate_imported_candidate(self):
        bundle = import_files([{"path": "app.py", "content": "VALUE = 1\n"}])
        bind_specification(bundle.cw, "CW_CORE@immutable-test")
        self.assertNotIn("specification_ref", bundle.cw)

    def test_CW_BIND_004_rebinding_to_different_context_is_rejected(self):
        bundle = import_files([{"path": "app.py", "content": "VALUE = 1\n"}])
        bound = bind_specification(bundle.cw, "CW_CORE@one")
        with self.assertRaisesRegex(CWBindingError, "already bound"):
            bind_specification(bound, "CW_CORE@two")

    def test_CW_BIND_005_same_binding_is_idempotent_copy(self):
        bundle = import_files([{"path": "app.py", "content": "VALUE = 1\n"}])
        first = bind_specification(bundle.cw, "CW_CORE@one")
        second = bind_specification(first, "CW_CORE@one")
        self.assertEqual(first, second)
        self.assertIsNot(first, second)


if __name__ == "__main__":
    unittest.main()
