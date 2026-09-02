import os
import tempfile
import unittest

from server.workspace import WorkspaceStore, starting_workspace


class WorkspaceMissingFileTests(unittest.TestCase):
    def test_missing_workspace_loads_validated_starter_without_persisting(self):
        with tempfile.TemporaryDirectory() as directory:
            path = os.path.join(directory, "workspace.json")
            store = WorkspaceStore(path)

            loaded = store.load()

            self.assertEqual(loaded, store._validate(starting_workspace()))
            self.assertFalse(os.path.exists(path))


if __name__ == "__main__":
    unittest.main()
