from __future__ import annotations

import copy
import json
import unittest
from pathlib import Path

from server.cw_package_reader import CWPackageError, read_cw_package_files
from server.cw_projection import build_cw_projection
from server.cw_surface_projection import apply_canonical_property_surfaces

ROOT = Path(__file__).resolve().parents[2]
GOLDEN_ROOT = ROOT / "StartTemplate" / "Ultralight_CMS"


def _json(value) -> str:
    return json.dumps(value, ensure_ascii=False, indent=2) + "\n"


def package_upload() -> list[dict[str, str]]:
    """Load the repository's Ultralight_CMS CW package without re-declaring CW semantics in tests."""
    files: list[dict[str, str]] = []
    for path in sorted(item for item in GOLDEN_ROOT.rglob("*") if item.is_file()):
        relative = path.relative_to(GOLDEN_ROOT).as_posix()
        if relative == "README.md":
            continue
        content = "" if relative.startswith("Assets/") else path.read_text(encoding="utf-8")
        files.append({"path": f"Ultralight_CMS/{relative}", "content": content})
    return files


def package_entity_records(files=None):
    package = read_cw_package_files(files or package_upload())
    return package, list(package["entity_index"].values())


def editable_entity_and_property(files=None):
    package, entities = package_entity_records(files)
    for entity in entities:
        properties = entity.get("properties", [])
        if properties:
            return package, entity, properties[0]
    raise AssertionError("Ultralight_CMS Golden Reference must contain at least one Property")


class StructureCWPackageReaderTests(unittest.TestCase):
    def test_package_is_the_ultralight_cms_golden_fixture(self):
        files = package_upload()
        paths = {item["path"] for item in files}
        self.assertIn("Ultralight_CMS/Format/CW.json", paths)
        self.assertIn("Ultralight_CMS/Model/model.cw", paths)
        package = read_cw_package_files(files)
        self.assertEqual(package["kind"], "cw_package")
        self.assertEqual(package["primary_family_ref"], "#FILE")

    def test_package_discovers_open_family_registry_and_effective_reads(self):
        package = read_cw_package_files(package_upload())
        family_refs = [item["family_ref"] for item in package["families"]]
        self.assertIn("#FILE", family_refs)
        self.assertEqual(len(family_refs), len(set(family_refs)))
        universal = set(package["universal_reads"])
        for node_type in package["nodetypes"].values():
            self.assertTrue(universal.issubset(set(node_type["effective_reads"])))

    def test_projection_builds_dynamic_family_roots_from_package(self):
        files = package_upload()
        package = read_cw_package_files(files)
        model = build_cw_projection(files, source_id="package-dogfood")
        declared = {item["family_ref"] for item in package["families"]}
        projected = set(model["structure_tree"]["identity_family_roots"])
        self.assertEqual(model["adapter"], "cw-package")
        self.assertTrue(projected.issubset(declared))
        self.assertIn(package["primary_family_ref"], projected)
        self.assertEqual(model["format_context"]["primary_family_ref"], package["primary_family_ref"])

    def test_nodetype_reads_control_projection_not_validity(self):
        files = package_upload()
        package = read_cw_package_files(files)
        model = apply_canonical_property_surfaces(build_cw_projection(files, source_id="package-dogfood"), files)
        nodes = {node.get("canonical_ref"): node for node in model["nodes"] if node.get("semantic_node")}
        separate = {"link", "event", "function"}
        for entity_ref, entity in package["entity_index"].items():
            node = nodes[entity_ref]
            readable = set(package["nodetypes"][package["entity_nodetypes"][entity_ref]]["effective_reads"])
            expected_visible = {
                prop["id"] for prop in entity.get("properties", [])
                if prop.get("property_type_ref") in readable and prop.get("property_type_ref") not in separate
            }
            expected_unread = {
                prop["id"] for prop in entity.get("properties", [])
                if prop.get("property_type_ref") not in readable
            }
            self.assertEqual({item["property_ref"] for item in node["property_surfaces"]}, expected_visible)
            self.assertEqual(set(node["unread_property_refs"]), expected_unread)

    def test_unmanifested_model_shard_is_rejected(self):
        files = package_upload()
        files.append({
            "path": "Ultralight_CMS/Model/__outside.cw",
            "content": _json({
                "id": "#FILE:__outside",
                "name": "__outside",
                "entity_type_ref": "FILE",
                "status": "unlocked",
                "properties": [],
            }),
        })
        with self.assertRaisesRegex(CWPackageError, "outside manifest closure"):
            read_cw_package_files(files)

    def test_duplicate_package_global_property_identity_is_rejected(self):
        files = copy.deepcopy(package_upload())
        property_files = []
        for item in files:
            if not item["path"].endswith(".cw") or item["path"].endswith("/Model/model.cw"):
                continue
            document = json.loads(item["content"])
            if isinstance(document, dict) and document.get("properties"):
                property_files.append((item, document))
        self.assertGreaterEqual(len(property_files), 2)
        first_ref = property_files[0][1]["properties"][0]["id"]
        target, document = property_files[1]
        document["properties"][0]["id"] = first_ref
        target["content"] = _json(document)
        with self.assertRaisesRegex(ValueError, "duplicate canonical identity"):
            read_cw_package_files(files)


if __name__ == "__main__":
    unittest.main()
