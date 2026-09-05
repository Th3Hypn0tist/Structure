from __future__ import annotations

import unittest

from CIC.function_equivalence import compare_python_fixture
from CIC.logic_runtime import LogicRuntimeError, execute_logic
from CIC.modules.python_primitives import compile_python_function


class CICFunctionPrimitiveEquivalenceTests(unittest.TestCase):
    def test_comparison_branch_fixture_is_equivalent(self):
        source = (
            "def classify(x, limit):\n"
            "    if x >= limit:\n"
            "        return True\n"
            "    return False\n"
        )
        result = compare_python_fixture(
            source,
            "classify",
            [
                {"x": 1, "limit": 2},
                {"x": 2, "limit": 2},
                {"x": 3, "limit": 2},
            ],
        )
        self.assertEqual(result.status, "EQUIVALENT")
        self.assertEqual(result.decomposition_state, "complete")
        self.assertTrue(all(item.equivalent for item in result.observations))

    def test_boolean_and_fixture_is_equivalent_only_with_proven_bool_operands(self):
        source = (
            "def both(a: bool, b: bool):\n"
            "    return a and b\n"
        )
        result = compare_python_fixture(
            source,
            "both",
            [
                {"a": False, "b": False},
                {"a": False, "b": True},
                {"a": True, "b": False},
                {"a": True, "b": True},
            ],
        )
        self.assertEqual(result.status, "EQUIVALENT")

    def test_non_boolean_python_and_is_not_claimed_equivalent(self):
        source = (
            "def choose(a, b):\n"
            "    return a and b\n"
        )
        result = compare_python_fixture(source, "choose", [{"a": 1, "b": 2}])
        self.assertEqual(result.status, "NOT_DECOMPOSED")
        self.assertTrue(any("returns operand values" in item["reason"] for item in result.unresolved))

    def test_while_fixture_is_equivalent(self):
        source = (
            "def stop(active: bool):\n"
            "    while active:\n"
            "        active = False\n"
            "    return active\n"
        )
        result = compare_python_fixture(
            source,
            "stop",
            [{"active": False}, {"active": True}],
        )
        self.assertEqual(result.status, "EQUIVALENT")
        self.assertEqual([item.primitive_result for item in result.observations], [False, False])

    def test_while_body_local_is_not_definitely_assigned_after_zero_iterations(self):
        compilation = compile_python_function(
            "def maybe(active: bool):\n"
            "    while active:\n"
            "        x = True\n"
            "        active = False\n"
            "    return x\n",
            "maybe",
        )
        self.assertEqual(compilation.decomposition_state, "partial")
        self.assertFalse(compilation.canonical_ready)
        self.assertTrue(any("name 'x' is not a proven function-local value" in item["reason"] for item in compilation.unresolved))
        self.assertEqual(compilation.body[0]["op"], "while")

    def test_locked_xor_primitive_executes_odd_boolean_parity(self):
        body = [{
            "op": "return",
            "value": {
                "op": "xor",
                "args": [
                    {"local_ref": "a"},
                    {"local_ref": "b"},
                    {"local_ref": "c"},
                ],
            },
        }]
        self.assertFalse(execute_logic(body, locals={"a": True, "b": True, "c": False}).value)
        self.assertTrue(execute_logic(body, locals={"a": True, "b": True, "c": True}).value)

    def test_arithmetic_outside_locked_primitive_set_remains_unresolved(self):
        compilation = compile_python_function(
            "def increment(x):\n    return x + 1\n",
            "increment",
        )
        self.assertEqual(compilation.decomposition_state, "none")
        self.assertFalse(compilation.canonical_ready)
        self.assertTrue(any("no semantics-preserving CW_LOGIC_PRIMITIVES mapping" in item["reason"] for item in compilation.unresolved))

    def test_proven_subset_plus_unmapped_behavior_is_partial(self):
        result = compare_python_fixture(
            "def mixed(x):\n    flag = True\n    return x + 1\n",
            "mixed",
            [{"x": 1}],
        )
        self.assertEqual(result.status, "PARTIALLY_DECOMPOSED")
        self.assertEqual(result.decomposition_state, "partial")
        self.assertEqual(result.observations, ())
        self.assertTrue(result.unresolved)

    def test_intentional_primitive_mutation_is_reported_as_mismatch(self):
        source = "def identity(flag: bool):\n    return flag\n"
        mutated = [{"op": "return", "value": {"op": "not", "arg": {"local_ref": "flag"}}}]
        result = compare_python_fixture(
            source,
            "identity",
            [{"flag": False}, {"flag": True}],
            primitive_body_override=mutated,
        )
        self.assertEqual(result.status, "MISMATCH")
        self.assertTrue(any(not item.equivalent for item in result.observations))

    def test_unbounded_loop_is_stopped_by_test_runtime_budget(self):
        with self.assertRaisesRegex(LogicRuntimeError, "max_steps"):
            execute_logic([{"op": "loop", "body": []}], max_steps=5)


if __name__ == "__main__":
    unittest.main()
