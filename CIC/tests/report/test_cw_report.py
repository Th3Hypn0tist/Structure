from __future__ import annotations

import copy
import json
import tempfile
import unittest
from pathlib import Path

from CIC.cw import CWValidationError
from CIC.report import build_cw_report, format_cw_report, report_cw


def _base_document() -> dict:
    return {
        "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
        "identity": {"id": "REPORT_TEST", "name": "Report Test", "type": "model", "version": "1.0.0"},
        "specification_ref": "spec:test",
        "status": "unlocked",
        "purpose": "report fixture",
        "entities": [
            {
                "id": "#FILE:app",
                "name": "app",
                "entity_type_ref": "generic",
                "status": "unlocked",
                "properties": [
                    {
                        "id": "FUNCTION::#FILE:app::run",
                        "property_type_ref": "function",
                        "ruleset_ref": "RULESET_FUNCTION",
                        "status": "unlocked",
                        "value": {
                            "function_type_ref": "implementation_function",
                            "properties": {"qualified_name": "run", "decomposition_state": "none"},
                        },
                    },
                    {
                        "id": "DATA::#FILE:app::SOURCE_PATH",
                        "property_type_ref": "data",
                        "ruleset_ref": "RULESET_DATA",
                        "status": "unlocked",
                        "value": {"data_type_ref": "source_path", "value": "app.py", "properties": {"provenance_only": True}},
                    },
                ],
            }
        ],
        "gaps": [],
    }


class CICCWReportTests(unittest.TestCase):
    def test_REPORT_001_valid_generic_cw_produces_pass_summary(self):
        document = _base_document()
        report = build_cw_report(document, source="fixture.cw")
        self.assertEqual(report["verdict"], "PASS")
        self.assertEqual(report["integrity"]["status"], "PASS")
        self.assertEqual(report["entities"]["total"], 1)
        self.assertEqual(report["entities"]["file_entities"], 1)
        self.assertEqual(report["properties"]["by_type"], {"data": 1, "function": 1})
        self.assertEqual(report["files"]["tree_status"], "PASS")
        self.assertEqual(report["files"]["max_depth"], 1)
        self.assertEqual(report["files"]["top_level_entries"], ["app"])
        self.assertEqual(report["functions"]["total"], 1)
        self.assertEqual(report["events"]["total"], 0)
        self.assertEqual(report["links"]["total"], 0)
        self.assertEqual(report["issues"], [])

    def test_REPORT_002_report_does_not_mutate_input(self):
        document = _base_document()
        before = copy.deepcopy(document)
        build_cw_report(document)
        self.assertEqual(document, before)

    def test_REPORT_003_code_event_without_handler_is_unsolved(self):
        document = _base_document()
        document["identity"]["type"] = "code_model"
        document["entities"][0]["properties"].append({
            "id": "EVENT::app::run",
            "property_type_ref": "event",
            "ruleset_ref": "RULESET_EVENT",
            "status": "unlocked",
            "value": {"event_type_ref": "external_trigger", "properties": {}},
        })
        report = build_cw_report(document)
        self.assertEqual(report["verdict"], "UNSOLVED")
        self.assertEqual(report["events"]["by_causality_status"], {"UNSOLVED": 1})
        self.assertEqual(report["unresolved"]["unsolved_event_refs"], ["EVENT::app::run"])
        self.assertTrue(any(item["kind"] == "EVENT_CAUSALITY" for item in report["issues"]))

    def test_REPORT_004_code_event_with_handler_is_solved(self):
        document = _base_document()
        document["identity"]["type"] = "code_model"
        document["entities"][0]["properties"].extend([
            {
                "id": "EVENT::app::run",
                "property_type_ref": "event",
                "ruleset_ref": "RULESET_EVENT",
                "status": "unlocked",
                "value": {"event_type_ref": "external_trigger", "properties": {}},
            },
            {
                "id": "LINK::EVENT_HANDLER::run",
                "property_type_ref": "link",
                "ruleset_ref": "RULESET_LINK_EVENT_HANDLER",
                "status": "unlocked",
                "value": {
                    "link_type_ref": "event_handler",
                    "parent_ref": "EVENT::app::run",
                    "child_ref": "FUNCTION::#FILE:app::run",
                    "properties": {},
                },
            },
        ])
        report = build_cw_report(document)
        self.assertEqual(report["verdict"], "PASS")
        self.assertEqual(report["events"]["by_causality_status"], {"SOLVED": 1})
        self.assertEqual(report["events"]["with_explicit_handler"], 1)
        self.assertEqual(report["links"]["by_type"], {"event_handler": 1})
        self.assertEqual(report["links"]["property_to_property"], 1)

    def test_REPORT_005_explicit_gap_makes_valid_cw_unsolved(self):
        document = _base_document()
        document["gaps"] = [{"id": "GAP::MISSING_DOC", "status": "open"}]
        report = build_cw_report(document)
        self.assertEqual(report["verdict"], "UNSOLVED")
        self.assertEqual(report["unresolved"]["explicit_gap_count"], 1)

    def test_REPORT_006_invalid_cw_is_rejected_by_shared_validator(self):
        document = _base_document()
        document["entities"][0]["properties"].append({
            "id": "LINK::BAD",
            "property_type_ref": "link",
            "ruleset_ref": "RULESET_LINK_DEPENDENCY",
            "status": "unlocked",
            "value": {
                "link_type_ref": "dependency",
                "parent_ref": "#FILE:missing",
                "child_ref": "#FILE:app",
            },
        })
        with self.assertRaisesRegex(CWValidationError, "dangling parent_ref"):
            build_cw_report(document)

    def test_REPORT_007_text_format_contains_core_sections_and_verdict(self):
        report = build_cw_report(_base_document(), source="fixture.cw")
        text = format_cw_report(report)
        for heading in ("CW REPORT", "Document", "Serialization", "Integrity", "Entities", "Properties", "#FILE topology", "Functions", "Events", "Links", "Unresolved / Gaps"):
            self.assertIn(heading, text)
        self.assertTrue(text.rstrip().endswith("VERDICT: PASS"))

    def test_REPORT_008_report_cw_requires_real_cw_extension_and_reads_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "fixture.cw"
            path.write_text(json.dumps(_base_document()), encoding="utf-8")
            report = report_cw(path)
            self.assertEqual(report["verdict"], "PASS")
            self.assertEqual(report["source"], str(path))

            bad = Path(tmp) / "fixture.json"
            bad.write_text(json.dumps(_base_document()), encoding="utf-8")
            with self.assertRaisesRegex(CWValidationError, "must use \\.cw extension"):
                report_cw(bad)


if __name__ == "__main__":
    unittest.main()
