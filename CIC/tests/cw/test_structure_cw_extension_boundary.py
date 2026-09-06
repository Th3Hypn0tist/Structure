from __future__ import annotations

import json
import unittest

from server.cic_repository_projection import build_cic_repository_projection


CW_SHAPED_JSON = json.dumps({
    "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
    "identity": {"id": "SHOULD_NOT_BE_CW"},
    "specification_ref": "TEST_SPEC",
    "entities": [],
})


class StructureCWExtensionBoundaryTests(unittest.TestCase):
    def _classification(self, path: str, content: str) -> list[str]:
        model = build_cic_repository_projection(
            [{"path": path, "content": content}],
            source_id="cw-extension-boundary",
        )
        return model["files"][0]["content_classification"]

    def test_CW_EXTENSION_001_cw_extension_is_classified_as_cw(self):
        self.assertEqual(self._classification("model.cw", CW_SHAPED_JSON), ["specification", "cw"])

    def test_CW_EXTENSION_002_json_is_structured_data_even_when_content_looks_like_cw(self):
        self.assertEqual(self._classification("model.json", CW_SHAPED_JSON), ["structured_data"])

    def test_CW_EXTENSION_003_legacy_cw_json_name_is_not_cw(self):
        self.assertEqual(self._classification("model.cw.json", CW_SHAPED_JSON), ["structured_data"])


if __name__ == "__main__":
    unittest.main()
