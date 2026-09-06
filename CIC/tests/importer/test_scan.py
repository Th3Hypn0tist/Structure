from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from CIC.scan import scan_folder


class CICCorpusScanTests(unittest.TestCase):
    def test_scan_reports_file_function_language_and_gate_b_state(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "pkg").mkdir()
            (root / "pkg" / "a.py").write_text(
                "import pkg.b\n\ndef outer(x):\n    def inner(y):\n        return y + 1\n    return inner(x)\n",
                encoding="utf-8",
            )
            (root / "pkg" / "b.py").write_text("def value():\n    return 1\n", encoding="utf-8")
            (root / "web.js").write_text("export function run() { return 1; }\n", encoding="utf-8")

            report = scan_folder(root)

        self.assertEqual(report["version"], "0.2.0")
        self.assertEqual(report["files"]["seen"], 3)
        self.assertEqual(report["files"]["text_imported"], 3)
        self.assertEqual(report["files"]["file_entities"], 3)
        self.assertEqual(report["languages"], {"javascript": 1, "python": 2})
        self.assertEqual(report["parsers"], {"available": 2, "unavailable": 1})
        self.assertEqual(report["functions"]["properties"], 3)
        self.assertEqual(report["functions"]["nested"], 1)
        self.assertEqual(report["imports"], 1)
        self.assertEqual(report["references"]["total"], 1)
        self.assertEqual(report["references"]["by_status"], {"RESOLVED": 1})
        self.assertEqual(report["references"]["resolved_targets"], ["FILE::pkg/b.py"])
        self.assertEqual(report["calls"]["total"], 1)
        self.assertEqual(report["calls"]["by_status"], {"RESOLVED": 1})
        self.assertEqual(report["calls"]["by_language"], {"python": {"RESOLVED": 1}})
        self.assertEqual(report["calls"]["resolved_targets"], ["FUNCTION::pkg/a.py::outer.<locals>.inner"])
        self.assertEqual(report["events"], {"candidates": 0, "materialized": 0})
        self.assertEqual(report["solver"]["mode"], "off")
        self.assertEqual(report["solver"]["tokens_used"], 0)
        self.assertEqual(report["solver"]["canonical_changes"], 0)
        self.assertEqual(report["diagnostics"]["by_code"], {"PARSER_UNAVAILABLE": 1})
        self.assertEqual(report["cw_gate_b"]["status"], "PASS")
        self.assertTrue(report["policy"]["same_import_chain_as_import_folder"])
        self.assertTrue(report["policy"]["reference_and_call_resolution_are_evidence_only"])

    def test_scan_uses_standard_repository_exclusions(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "src").mkdir()
            (root / "src" / "app.py").write_text("VALUE = 1\n", encoding="utf-8")
            (root / "node_modules" / "pkg").mkdir(parents=True)
            (root / "node_modules" / "pkg" / "noise.js").write_text("export const x = 1;\n", encoding="utf-8")

            report = scan_folder(root)

        self.assertEqual(report["files"]["seen"], 1)
        self.assertEqual(report["files"]["file_entities"], 1)
        self.assertEqual(report["languages"], {"python": 1})
        self.assertEqual(report["calls"]["total"], 0)
        self.assertEqual(report["references"]["total"], 0)


if __name__ == "__main__":
    unittest.main()
