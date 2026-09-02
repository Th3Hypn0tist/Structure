from __future__ import annotations

import copy
import unittest

from server.readiness import RESULT_UNREADY, evaluate_readiness
from server.semantics import DEFAULT_COLOR_SPACES, DEFAULT_RULESETS


class UnresolvedNodeTypeReadinessTests(unittest.TestCase):
    def test_null_entity_type_is_unready_not_ready(self):
        workspace = {
            "node_types": [
                {
                    "id": "generic",
                    "name": "Generic",
                    "required_property_types": [],
                    "owned_property_types": ["link"],
                }
            ],
            "rulesets": copy.deepcopy(DEFAULT_RULESETS),
            "color_spaces": copy.deepcopy(DEFAULT_COLOR_SPACES),
            "entities": [
                {
                    "id": "UNTYPED",
                    "name": "Untyped",
                    "entity_type_ref": None,
                    "properties": [],
                }
            ],
        }
        result = evaluate_readiness(workspace)
        self.assertEqual(result["status"], RESULT_UNREADY)
        self.assertTrue(
            any(
                finding.get("entity_ref") == "UNTYPED"
                and finding.get("reason") == "unresolved_nodetype"
                for finding in result["findings"]
            )
        )


if __name__ == "__main__":
    unittest.main()
