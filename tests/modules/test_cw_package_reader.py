from __future__ import annotations

import copy
import json
import unittest

from server.cw_package_reader import CWPackageError, read_cw_package_files
from server.cw_projection import build_cw_projection
from server.cw_surface_projection import apply_canonical_property_surfaces


def _json(value) -> str:
    return json.dumps(value, ensure_ascii=False, indent=2) + "\n"


def package_upload() -> list[dict[str, str]]:
    cw_format = {
        "id": "CW_PACKAGE_TEST",
        "version": "2.0.3-reference",
        "status": "unlocked",
        "ccf_ref": "CCF.json",
        "dr_ref": "DR.json",
        "nodetypes_ref": "NodeTypes",
        "model_root": "Model",
        "primary_family_ref": "#FILE",
        "universal_node": {"id": "CW_NODE", "reads": ["members", "link", "asset"]},
        "model_closure": {"manifest": "Model/model.cw"},
    }
    ccf = {"id": "CCF", "version": "2.4.3"}
    dr = {"id": "DR", "version": "4.3.0-reference"}
    file_type = {
        "id": "CWN::FILE",
        "name": "FILE",
        "entity_type_ref": "CW_NODE_TEMPLATE",
        "status": "unlocked",
        "properties": [{
            "id": "CWN::FILE::READS",
            "property_type_ref": "data",
            "ruleset_ref": "RULESET_NODETYPE_READS",
            "status": "unlocked",
            "value": {"data_type_ref": "nodetype_reads", "value": ["data", "event", "function"], "properties": {}},
        }],
    }
    evid_type = {
        "id": "CWN::EVID",
        "name": "EVID",
        "entity_type_ref": "CW_NODE_TEMPLATE",
        "status": "unlocked",
        "properties": [],
    }
    measurement_type = {
        "id": "CWN::EVID::measurement",
        "name": "EVID/measurement",
        "entity_type_ref": "CW_NODE_TEMPLATE",
        "status": "unlocked",
        "properties": [
            {
                "id": "CWN::EVID::measurement::READS",
                "property_type_ref": "data",
                "ruleset_ref": "RULESET_NODETYPE_READS",
                "status": "unlocked",
                "value": {"data_type_ref": "nodetype_reads", "value": ["data"], "properties": {}},
            },
            {
                "id": "CWN::EVID::measurement::EXTENDS",
                "property_type_ref": "data",
                "ruleset_ref": "RULESET_NODETYPE_EXTENDS",
                "status": "unlocked",
                "value": {"data_type_ref": "nodetype_extends", "value": ["EVID"], "properties": {}},
            },
        ],
    }
    entities = [
        {
            "id": "#FILE:service",
            "name": "service",
            "entity_type_ref": "FILE",
            "status": "unlocked",
            "properties": [{
                "id": "DATA_FILE",
                "property_type_ref": "data",
                "ruleset_ref": "RULESET_DATA",
                "status": "unlocked",
                "value": {"data_type_ref": "state", "value": None, "properties": {}},
            }],
        },
        {
            "id": "#EVID:raw",
            "name": "raw",
            "entity_type_ref": "EVID",
            "status": "unlocked",
            "properties": [{
                "id": "DATA_EVID_RAW",
                "property_type_ref": "data",
                "ruleset_ref": "RULESET_DATA",
                "status": "unlocked",
                "value": {"data_type_ref": "measurement", "value": None, "properties": {}},
            }],
        },
        {
            "id": "#EVID:measurement:one",
            "name": "one",
            "entity_type_ref": "EVID/measurement",
            "status": "unlocked",
            "properties": [{
                "id": "DATA_EVID_MEASUREMENT",
                "property_type_ref": "data",
                "ruleset_ref": "RULESET_DATA",
                "status": "unlocked",
                "value": {"data_type_ref": "measurement", "value": None, "properties": {}},
            }],
        },
    ]
    shards = [
        {"entity_ref": entities[0]["id"], "artifact_ref": "FILE/service.cw"},
        {"entity_ref": entities[1]["id"], "artifact_ref": "EVID/raw.cw"},
        {"entity_ref": entities[2]["id"], "artifact_ref": "EVID/measurement/one.cw"},
    ]
    manifest = {
        "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.4.3"},
        "identity": {"id": "TEST_PACKAGE", "name": "Test Package", "type": "test", "version": "1"},
        "specification_ref": "LOCAL_FORMAT:Format",
        "status": "unlocked",
        "entities": [],
        "shards": shards,
    }
    files = [
        {"path": "Demo/Format/CW.json", "content": _json(cw_format)},
        {"path": "Demo/Format/CCF.json", "content": _json(ccf)},
        {"path": "Demo/Format/DR.json", "content": _json(dr)},
        {"path": "Demo/Format/NodeTypes/FILE/index.cwn", "content": _json(file_type)},
        {"path": "Demo/Format/NodeTypes/EVID/index.cwn", "content": _json(evid_type)},
        {"path": "Demo/Format/NodeTypes/EVID/measurement.cwn", "content": _json(measurement_type)},
        {"path": "Demo/Model/model.cw", "content": _json(manifest)},
    ]
    for record, entity in zip(shards, entities):
        files.append({"path": f"Demo/Model/{record['artifact_ref']}", "content": _json(entity)})
    return files


class StructureCWPackageReaderTests(unittest.TestCase):
    def test_package_discovers_open_family_registry_and_inherited_reads(self):
        package = read_cw_package_files(package_upload())
        self.assertEqual([item["family_ref"] for item in package["families"]], ["#FILE", "#EVID"])
        self.assertEqual(
            package["nodetypes"]["EVID/measurement"]["effective_reads"],
            ["members", "link", "asset", "data"],
        )

    def test_projection_builds_dynamic_family_roots(self):
        model = build_cw_projection(package_upload(), source_id="package-dogfood")
        self.assertEqual(model["adapter"], "cw-package")
        self.assertEqual(set(model["structure_tree"]["identity_family_roots"]), {"#FILE", "#EVID"})
        self.assertEqual(model["format_context"]["primary_family_ref"], "#FILE")
        self.assertEqual(model["structure_tree"]["file_refs"], ["#FILE:service"])

    def test_nodetype_reads_control_projection_not_validity(self):
        files = package_upload()
        model = apply_canonical_property_surfaces(
            build_cw_projection(files, source_id="package-dogfood"),
            files,
        )
        nodes = {node.get("canonical_ref"): node for node in model["nodes"] if node.get("semantic_node")}
        self.assertEqual(nodes["#EVID:raw"]["property_surfaces"], [])
        self.assertEqual(nodes["#EVID:raw"]["unread_property_refs"], ["DATA_EVID_RAW"])
        self.assertEqual(
            [item["property_ref"] for item in nodes["#EVID:measurement:one"]["property_surfaces"]],
            ["DATA_EVID_MEASUREMENT"],
        )

    def test_unmanifested_model_shard_is_rejected(self):
        files = package_upload()
        files.append({
            "path": "Demo/Model/EVID/extra.cw",
            "content": _json({
                "id": "#EVID:extra",
                "name": "extra",
                "entity_type_ref": "EVID",
                "status": "unlocked",
                "properties": [],
            }),
        })
        with self.assertRaisesRegex(CWPackageError, "outside manifest closure"):
            read_cw_package_files(files)

    def test_duplicate_package_global_property_identity_is_rejected(self):
        files = package_upload()
        target = next(item for item in files if item["path"].endswith("EVID/measurement/one.cw"))
        entity = json.loads(target["content"])
        entity["properties"][0]["id"] = "DATA_EVID_RAW"
        target["content"] = _json(entity)
        with self.assertRaisesRegex(ValueError, "duplicate canonical identity"):
            read_cw_package_files(files)


if __name__ == "__main__":
    unittest.main()
