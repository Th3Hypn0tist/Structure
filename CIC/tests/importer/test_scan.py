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

        self.assertEqual(report["version"], "0.3.0")
        self.assertEqual(report["files"]["seen"], 3)
        self.assertEqual(report["files"]["text_imported"], 3)
        self.assertEqual(report["files"]["file_entities"], 3)
        self.assertEqual(report["languages"], {"javascript": 1, "python": 2})
        self.assertEqual(report["parsers"], {"available": 3})
        self.assertEqual(report["functions"]["properties"], 4)
        self.assertEqual(report["functions"]["nested"], 1)
        self.assertEqual(report["imports"], 1)
        self.assertEqual(report["references"]["total"], 1)
        self.assertEqual(report["references"]["by_status"], {"RESOLVED": 1})
        self.assertEqual(report["references"]["resolved_targets"], ["FILE::pkg/b.py"])
        self.assertEqual(report["references"]["resolved_canonical_targets"], ["#FILE:pkg:b"])
        self.assertEqual(report["calls"]["total"], 1)
        self.assertEqual(report["calls"]["by_status"], {"RESOLVED": 1})
        self.assertEqual(report["calls"]["by_language"], {"python": {"RESOLVED": 1}})
        self.assertEqual(report["calls"]["resolved_targets"], ["FUNCTION::#FILE:pkg:a::outer.<locals>.inner"])
        self.assertEqual(report["calls"]["resolved_canonical_targets"], ["#FILE:pkg:a"])
        self.assertEqual(report["events"], {"candidates": 0, "materialized": 0})
        self.assertEqual(report["solver"]["mode"], "off")
        self.assertEqual(report["solver"]["tokens_used"], 0)
        self.assertEqual(report["solver"]["canonical_changes"], 0)
        self.assertEqual(report["diagnostics"]["total"], 0)
        self.assertEqual(report["diagnostics"]["parser_errors"], 0)
        self.assertEqual(report["diagnostics"]["unsupported"], 0)
        self.assertEqual(report["diagnostics"]["unclassified"], 0)
        self.assertEqual(report["diagnostics"]["by_code"], {})
        self.assertEqual(report["cw_gate_b"]["status"], "PASS")
        self.assertTrue(report["policy"]["same_import_chain_as_import_folder"])
        self.assertTrue(report["policy"]["observed_identity_preserves_source_suffix"])
        self.assertTrue(report["policy"]["canonical_identity_is_language_agnostic"])
        self.assertTrue(report["policy"]["reference_and_call_resolution_are_evidence_only"])

    def test_scan_uses_standard_repository_exclusions(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "src").mkdir()
            (root / "src" / "app.py").write_text("VALUE = 1\n", encoding="utf-8")
            (root / "node_modules" / "pkg").mkdir(parents=True)
            (root / "node_modules" / "pkg" / "noise.js").write_text("export const x = 1;\n", encoding="utf-8")
            (root / ".git").write_text("gitdir: /tmp/worktree\n", encoding="utf-8")

            report = scan_folder(root)

        self.assertEqual(report["files"]["seen"], 1)
        self.assertEqual(report["files"]["file_entities"], 1)
        self.assertEqual(report["languages"], {"python": 1})
        self.assertEqual(report["calls"]["total"], 0)
        self.assertEqual(report["references"]["total"], 0)

    def test_scan_distinguishes_unclassified_coverage_from_parser_errors(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "README.md").write_text("hello\n", encoding="utf-8")
            report = scan_folder(root)

        self.assertEqual(report["diagnostics"]["total"], 1)
        self.assertEqual(report["diagnostics"]["parser_errors"], 0)
        self.assertEqual(report["diagnostics"]["unclassified"], 1)
        self.assertEqual(report["diagnostics"]["by_code"], {"LANGUAGE_UNCLASSIFIED": 1})


if __name__ == "__main__":
    unittest.main()
