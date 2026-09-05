from __future__ import annotations

import unittest

from server.repository_projection_dispatch import build_repository_projection


class FunctionSurfaceIdentityTests(unittest.TestCase):
    def test_functions_have_stable_observed_refs_and_events_reuse_the_function_ref(self):
        files = [
            {
                "path": "handlers.py",
                "content": "def on_select(entity_id: str) -> None:\n    return None\n",
            },
            {
                "path": "gui.py",
                "content": "from handlers import on_select\n\ngui.bind('selection_changed', on_select)\n",
            },
        ]
        first = build_repository_projection(files, source_id="repo:function-ref")
        second = build_repository_projection(files, source_id="repo:function-ref")

        def handler(model):
            return next(node for node in model["nodes"] if node.get("source_path") == "handlers.py")

        first_handler = handler(first)
        second_handler = handler(second)
        first_surface = first_handler["function_surfaces"][0]
        second_surface = second_handler["function_surfaces"][0]

        self.assertTrue(first_surface["function_ref"].startswith("FUNCTION::FILE::handlers.py::"))
        self.assertEqual(first_surface["function_ref"], second_surface["function_ref"])
        self.assertEqual(first_handler["event_surfaces"][0]["function_ref"], first_surface["function_ref"])
        self.assertEqual(first_handler["callable_surfaces"], [])

    def test_function_ref_does_not_promote_function_to_event(self):
        model = build_repository_projection(
            [{"path": "core.py", "content": "def run():\n    return True\n"}],
            source_id="repo:function-not-event",
        )
        node = next(item for item in model["nodes"] if item.get("source_path") == "core.py")
        self.assertEqual(len(node["function_surfaces"]), 1)
        self.assertIn("function_ref", node["function_surfaces"][0])
        self.assertEqual(node["event_surfaces"], [])
        self.assertNotIn("implementation_functions", node)
        self.assertTrue(model["projection_policy"]["function_is_file_property"])
        self.assertFalse(model["projection_policy"]["function_is_structure_tree_node"])


if __name__ == "__main__":
    unittest.main()
