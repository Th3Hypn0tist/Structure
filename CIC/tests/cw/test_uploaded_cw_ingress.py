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
            files.append({
                "path": item["cw_shard_path"],
                "content": json.dumps(_shard_document(bundle.cw, entities[entity_ref])),
            })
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

    def test_CW_UPLOAD_003_non_cw_artifact_is_rejected_at_ingress(self):
        files, _ = self._files()
        files.append({"path": "import.ir.json", "content": "{}"})
        with self.assertRaisesRegex(CWValidationError, "only \\.cw CW artifacts"):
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

    def test_CW_UPLOAD_006_source_suffixed_shard_path_is_rejected(self):
        files, _ = self._files()
        manifest = json.loads(files[0]["content"])
        manifest["shards"][0]["artifact_ref"] += ".py.cw"
        files[0]["content"] = json.dumps(manifest)
        with self.assertRaisesRegex(CWValidationError, "must match canonical #FILE identity exactly"):
            ingest_cw_files(files)


if __name__ == "__main__":
    unittest.main()
