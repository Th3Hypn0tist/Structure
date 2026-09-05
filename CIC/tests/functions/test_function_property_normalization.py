from __future__ import annotations

import unittest

from server.codebase_function_property_normalization import apply_codebase_function_property_normalization


class CICFunctionPropertyTests(unittest.TestCase):
    def _model(self) -> dict:
        return {
            "kind": "repository_projection_model",
            "source_id": "function-fixture",
            "nodes": [
                {
                    "source_kind": "code_file",
                    "observed_entity_ref": "FILE::service.py",
                    "function_surfaces": [
                        {
                            "label": "handle",
                            "implementation_function_ref": "FUNCTION::service.py::handle",
                        }
                    ],
                    "implementation_functions": [{"label": "handle"}],
                },
                {
                    "source_kind": "implementation_function",
                    "observed_entity_ref": "FUNCTION::service.py::handle",
                },
            ],
            "implementation_function_call_evidence": [
                {
                    "evidence_id": "CALL::1",
                    "source_function_ref": "FUNCTION::service.py::handle",
                    "target_function_ref": "FUNCTION::service.py::handle",
                }
            ],
            "hierarchies": [
                {
                    "hierarchy_id": "implementation_function_calls",
                    "edges": [],
                }
            ],
            "summary": {},
        }

    def test_CW_FUNCTION_001_function_node_is_removed(self):
        model = apply_codebase_function_property_normalization(self._model())
        self.assertFalse(any(
            node.get("source_kind") == "implementation_function"
            for node in model["nodes"]
            if isinstance(node, dict)
        ))
        self.assertEqual(model["summary"]["implementation_function_nodes"], 0)

    def test_CW_FUNCTION_002_function_surface_remains_on_file(self):
        model = apply_codebase_function_property_normalization(self._model())
        file_node = model["nodes"][0]
        self.assertEqual(
            file_node["function_surfaces"][0]["implementation_function_ref"],
            "FUNCTION::service.py::handle",
        )
        self.assertNotIn("implementation_functions", file_node)
        self.assertTrue(model["projection_policy"]["function_is_file_property"])
        self.assertFalse(model["projection_policy"]["function_is_structure_tree_node"])

    def test_CW_FUNCTION_003_call_evidence_binds_to_file_property_scope(self):
        model = apply_codebase_function_property_normalization(self._model())
        evidence = model["implementation_function_call_evidence"][0]
        self.assertEqual(evidence["source_file_ref"], "FILE::service.py")
        self.assertEqual(evidence["target_file_ref"], "FILE::service.py")
        self.assertEqual(evidence["function_property_scope"], "FILE")
        self.assertTrue(evidence["function_refs_are_property_refs"])

    def test_CW_FUNCTION_004_function_hierarchy_is_not_exposed_as_node_hierarchy(self):
        model = apply_codebase_function_property_normalization(self._model())
        self.assertFalse(any(
            hierarchy.get("hierarchy_id") == "implementation_function_calls"
            for hierarchy in model.get("hierarchies", [])
            if isinstance(hierarchy, dict)
        ))


if __name__ == "__main__":
    unittest.main()
