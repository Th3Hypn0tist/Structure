from __future__ import annotations

import json
import unittest

from server.repository_projection_dispatch import build_repository_projection
from server.structure_tree_identity import file_identity, marker_file_identity


def walk_dicts(value):
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from walk_dicts(child)
    elif isinstance(value, list):
        for child in value:
            yield from walk_dicts(child)


class FileIdentityCorrespondenceTests(unittest.TestCase):
    def test_file_inventory_and_marker_have_distinct_syntax_but_exact_identity(self):
        inventory_ref = file_identity("system/runtime/dispatch.py")
        self.assertEqual(inventory_ref, "FILE::system/runtime/dispatch.py")
        self.assertEqual(
            marker_file_identity("#FILE:system:runtime:dispatch.py"),
            inventory_ref,
        )

    def test_canonical_implementation_ref_resolves_exactly_to_file_inventory(self):
        cw = {
            "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
            "identity": {"id": "DISPATCH_CW", "type": "test", "version": "1.0.0"},
            "entities": [
                {
                    "id": "DISPATCH",
                    "name": "Dispatch",
                    "entity_type_ref": "component",
                    "properties": [
                        {
                            "id": "IMPLEMENTATION_DISPATCH",
                            "property_type_ref": "data",
                            "value": {
                                "data_type_ref": "implementation_ref",
                                "value": "FILE::system/runtime/dispatch.py",
                                "properties": {},
                            },
                        }
                    ],
                }
            ],
        }
        files = [
            {
                "path": "system/runtime/dispatch.py",
                "content": "#FILE:system:runtime:dispatch.py\n\ndef dispatch():\n    return None\n",
            },
            {
                "path": "spec/Dispatch_CW.json",
                "content": json.dumps(cw),
            },
        ]

        model = build_repository_projection(files, source_id="repo:test")
        self.assertEqual(
            model["file_entity_inventory"],
            ["FILE::spec/Dispatch_CW.json", "FILE::system/runtime/dispatch.py"],
        )

        canonical_nodes = [
            item for item in walk_dicts(model)
            if item.get("canonical_ref") == "DISPATCH"
            and item.get("implementation_ref") == "FILE::system/runtime/dispatch.py"
        ]
        self.assertTrue(canonical_nodes)
        self.assertTrue(all(item["implementation_ref_state"] == "RESOLVED" for item in canonical_nodes))
        self.assertTrue(all(item["implementation_ref_authority"] == "canonical_entity_property" for item in canonical_nodes))

        code_nodes = [
            item for item in walk_dicts(model)
            if item.get("source_kind") == "code_file"
            and item.get("source_path") == "system/runtime/dispatch.py"
        ]
        self.assertTrue(code_nodes)
        self.assertTrue(all(item.get("identity_ref") == "FILE::system/runtime/dispatch.py" for item in code_nodes))
        self.assertTrue(any(item.get("file_marker_identity_state") == "CONFIRMED" for item in code_nodes))

        self.assertTrue(model["projection_policy"]["physical_cw_artifact_identity_is_separate"])
        self.assertTrue(model["projection_policy"]["directory_projection_must_not_derive_implementation_ref"])
        self.assertTrue(model["projection_policy"]["directory_projection_must_not_modify_implementation_ref"])

    def test_missing_inventory_target_stays_unresolved(self):
        cw = {
            "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
            "identity": {"id": "MISSING_CW", "type": "test", "version": "1.0.0"},
            "entities": [
                {
                    "id": "MISSING",
                    "name": "Missing",
                    "entity_type_ref": "component",
                    "properties": [
                        {
                            "id": "IMPLEMENTATION_MISSING",
                            "property_type_ref": "data",
                            "value": {
                                "data_type_ref": "implementation_ref",
                                "value": "FILE::system/runtime/missing.py",
                                "properties": {},
                            },
                        }
                    ],
                }
            ],
        }
        model = build_repository_projection(
            [{"path": "spec/Missing_CW.json", "content": json.dumps(cw)}],
            source_id="repo:missing",
        )
        nodes = [
            item for item in walk_dicts(model)
            if item.get("canonical_ref") == "MISSING"
            and item.get("implementation_ref") == "FILE::system/runtime/missing.py"
        ]
        self.assertTrue(nodes)
        self.assertTrue(all(item["implementation_ref_state"] == "UNRESOLVED" for item in nodes))
        self.assertTrue(all("implementation_file_identity" not in item for item in nodes))


if __name__ == "__main__":
    unittest.main()
