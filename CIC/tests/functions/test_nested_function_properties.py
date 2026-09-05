from __future__ import annotations

import unittest

from CIC import import_files


class CICNestedFunctionPropertyTests(unittest.TestCase):
    def test_CIC_FUNCTION_020_nested_function_is_file_property(self):
        bundle = import_files([
            {
                "path": "service.py",
                "content": "def outer(value):\n    def inner(item):\n        return item + 1\n    return inner(value)\n",
            }
        ])
        entity = bundle.cw["entities"][0]
        functions = [
            prop for prop in entity["properties"]
            if prop.get("property_type_ref") == "function"
        ]
        qualified = {
            prop["value"]["properties"]["qualified_name"]
            for prop in functions
        }
        self.assertEqual(qualified, {"outer", "outer.<locals>.inner"})
        self.assertEqual([item["id"] for item in bundle.cw["entities"]], ["FILE::service.py"])

    def test_CIC_FUNCTION_021_nested_body_does_not_leak_into_parent_logic(self):
        bundle = import_files([
            {
                "path": "service.py",
                "content": "def outer(value):\n    def inner(item):\n        hidden_call(item)\n        return item + 1\n    return inner(value)\n",
            }
        ])

        # Gate A: rich implementation call facts live in Code IR and preserve
        # lexical scope separation.
        symbols = bundle.ir["files"][0]["language_ir"]["symbols"]
        outer = next(item for item in symbols if item.get("kind") == "function" and item.get("name") == "outer")
        inner = outer["nested_functions"][0]
        outer_calls = [item.get("target") for item in outer["logic"]["calls"]]
        inner_calls = [item.get("target") for item in inner["logic"]["calls"]]
        self.assertEqual(outer_calls, ["inner"])
        self.assertEqual(inner_calls, ["hidden_call"])

        # Gate B boundary: those parser facts are not silently promoted into
        # active CW operational logic before canonical bindings are established.
        functions = {
            prop["value"]["properties"]["qualified_name"]: prop["value"]["properties"]
            for prop in bundle.cw["entities"][0]["properties"]
            if prop.get("property_type_ref") == "function"
        }
        self.assertEqual(functions["outer"]["logic"], {})
        self.assertEqual(functions["outer.<locals>.inner"]["logic"], {})


if __name__ == "__main__":
    unittest.main()
