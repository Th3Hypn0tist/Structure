from __future__ import annotations

import json
import unittest

from CIC import CWValidationError, import_files, ingest_cw_files
from CIC.api import _manifest_document, _shard_document


class CICUploadedCWIngressTests(unittest.TestCase):
    def _files(self):
        bundle = import_files([
            {"path": "foo/bar.py", "content": "def run():\n    return 1\n"},
            {"path": "core/service.js", "content": "export function execute() { return 1; }\n"},
        ])
        ir_files = bundle.ir["files"]
        manifest = _manifest_document(bundle.cw, ir_files)
        entities = {entity["id"]: entity for entity in bundle.cw["entities"]}
        files = [{"path": "model.cw", "content": json.dumps(manifest)}]
        for item in ir_files:
            entity_ref = item["canonical_file_ref"]
            shard = _shard_document(bundle.cw, entities[entity_ref])
            self.assertEqual(shard["id"], entity_ref)
            self.assertNotIn("format", shard)
            self.assertNotIn("entities", shard)
            files.append({"path": item["cw_shard_path"], "content": json.dumps(shard)})
        return files, bundle.cw

    def test_CW_UPLOAD_001_sharded_upload_assembles_one_model(self):
        files, expected = self._files()
        document = ingest_cw_files(files)
        self.assertEqual(document["entities"], expected["entities"])
        self.assertTrue(document["serialization"]["assembled_from_shards"])
        self.assertEqual({entity["id"] for entity in document["entities"]}, {"#FILE:foo:bar", "#FILE:core:service"})

    def test_CW_UPLOAD_002_outer_directory_component_is_transport_only(self):
        files, expected = self._files()
        wrapped = [{"path": f"generated-cw/{item['path']}", "content": item["content"]} for item in files]
        document = ingest_cw_files(wrapped)
        self.assertEqual(document["entities"], expected["entities"])

    def test_CW_UPLOAD_003_json_is_rejected_inside_sharded_upload(self):
        files, _ = self._files()
        files.append({"path": "import.ir.json", "content": "{}"})
        with self.assertRaisesRegex(CWValidationError, "accepts only \\.cw artifacts"):
            ingest_cw_files(files)

    def test_CW_UPLOAD_004_missing_shard_is_rejected(self):
        files, _ = self._files()
        with self.assertRaisesRegex(CWValidationError, "CW shard missing"):
            ingest_cw_files(files[:-1])

    def test_CW_UPLOAD_005_extra_cw_outside_manifest_is_rejected(self):
        files, _ = self._files()
        files.append({"path": "FILE/extra.cw", "content": files[1]["content"]})
        with self.assertRaisesRegex(CWValidationError, "outside the manifest closure"):
            ingest_cw_files(files)

    def test_CW_UPLOAD_006_contract_wrapped_shard_is_rejected(self):
        files, _ = self._files()
        direct = json.loads(files[1]["content"])
        wrapped = {
            "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
            "identity": {"id": "WRAPPER"},
            "entities": [direct],
        }
        files[1]["content"] = json.dumps(wrapped)
        with self.assertRaisesRegex(CWValidationError, "direct canonical Entity"):
            ingest_cw_files(files)

    def test_CW_UPLOAD_007_single_monolithic_json_is_accepted(self):
        bundle = import_files([{"path": "app.py", "content": "VALUE = 1\n"}])
        document = ingest_cw_files([{"path": "ai-service-output.json", "content": json.dumps(bundle.cw)}])
        self.assertEqual(document, bundle.cw)

    def test_CW_UPLOAD_008_json_manifest_is_rejected_even_when_shards_are_declared(self):
        files, _ = self._files()
        manifest = json.loads(files[0]["content"])
        with self.assertRaisesRegex(CWValidationError, "monolithic-only"):
            ingest_cw_files([{"path": "model.json", "content": json.dumps(manifest)}])


if __name__ == "__main__":
    unittest.main()
