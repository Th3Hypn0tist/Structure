from __future__ import annotations

import unittest

from CIC.modules.python import extract_python


class CICPythonIRPrimitiveDecompositionTests(unittest.TestCase):
    def test_complete_top_level_function_archives_source_and_keeps_evidence_noncanonical(self):
        result = extract_python(
            "service.py",
            "def identity(flag: bool):\n    return flag\n",
        )
        function = next(item for item in result["symbols"] if item.get("kind") == "function")
        primitive = function["primitive_decomposition"]

        self.assertEqual(function["decomposition_state"], "complete")
        self.assertEqual(function["source_state"], "archived")
        self.assertEqual(primitive["primitive_set_ref"], "CW_LOGIC_PRIMITIVES")
        self.assertEqual(primitive["decomposition_state"], "complete")
        self.assertEqual(primitive["body"], [{"op": "return", "value": {"local_ref": "flag"}}])
        self.assertFalse(primitive["canonical_ready"])
        self.assertEqual(primitive["authority"], "implementation_evidence")
        self.assertIn("return flag", function["source"])

    def test_unmapped_arithmetic_keeps_source_active_and_decomposition_partial_or_none(self):
        result = extract_python(
            "service.py",
            "def increment(x):\n    flag = True\n    return x + 1\n",
        )
        function = next(item for item in result["symbols"] if item.get("kind") == "function")
        primitive = function["primitive_decomposition"]

        self.assertEqual(function["decomposition_state"], "partial")
        self.assertEqual(function["source_state"], "active")
        self.assertEqual(primitive["decomposition_state"], "partial")
        self.assertTrue(primitive["unresolved"])
        self.assertFalse(primitive["canonical_ready"])
        self.assertTrue(function["logic"]["operators"])

    def test_method_uses_same_node_level_primitive_compiler(self):
        result = extract_python(
            "service.py",
            "class Service:\n"
            "    def enabled(self):\n"
            "        return True\n",
        )
        class_record = next(item for item in result["symbols"] if item.get("kind") == "class")
        method = class_record["methods"][0]
        primitive = method["primitive_decomposition"]

        self.assertEqual(method["kind"], "method")
        self.assertEqual(method["qualified_name"], "Service.enabled")
        self.assertEqual(method["decomposition_state"], "complete")
        self.assertEqual(method["source_state"], "archived")
        self.assertEqual(primitive["body"], [{"op": "return", "value": {"literal": True}}])
        self.assertFalse(primitive["canonical_ready"])

    def test_nested_function_has_own_primitive_evidence_without_becoming_entity(self):
        result = extract_python(
            "service.py",
            "def outer():\n"
            "    def inner():\n"
            "        return True\n"
            "    return True\n",
        )
        outer = next(item for item in result["symbols"] if item.get("kind") == "function")
        inner = outer["nested_functions"][0]

        self.assertEqual(inner["qualified_name"], "outer.<locals>.inner")
        self.assertEqual(inner["decomposition_state"], "complete")
        self.assertEqual(inner["source_state"], "archived")
        self.assertFalse(inner["primitive_decomposition"]["canonical_ready"])
        self.assertEqual(inner["primitive_decomposition"]["authority"], "implementation_evidence")
        self.assertNotIn(inner, result["symbols"])

        # Defining a nested function is executable behavior in the outer scope,
        # but there is no current CW logic primitive for function definition.
        self.assertEqual(outer["decomposition_state"], "partial")
        self.assertEqual(outer["source_state"], "active")


if __name__ == "__main__":
    unittest.main()
