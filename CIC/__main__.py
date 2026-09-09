from __future__ import annotations

import argparse
import json
from pathlib import Path

from CIC import CWValidationError, format_filetree, format_links, import_folder, ingest_cw
from CIC.report import format_cw_report, report_cw
from CIC.scan import scan_folder


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="python -m CIC")
    sub = parser.add_subparsers(dest="command", required=True)

    scan_cmd = sub.add_parser("scan", help="scan a real code corpus through CIC without writing artifacts")
    scan_cmd.add_argument("code_folder")

    import_cmd = sub.add_parser("import", help="import a code folder into a sharded CW folder")
    import_cmd.add_argument("code_folder")
    import_cmd.add_argument("cw_folder")
    import_cmd.add_argument(
        "--force",
        action="store_true",
        help="transactionally update an existing CW folder; unchanged Node versions are preserved",
    )

    report_cmd = sub.add_parser("report", help="produce one comprehensive diagnostic report from a .cw document or CW folder")
    report_cmd.add_argument("cw_input")
    report_cmd.add_argument("--json", action="store_true", dest="as_json", help="emit machine-readable JSON report")

    test_cmd = sub.add_parser("test", help="run standalone CIC/CW checks")
    test_sub = test_cmd.add_subparsers(dest="test_kind", required=True)
    for name in ("cw", "filetree", "links"):
        item = test_sub.add_parser(name)
        item.add_argument("cw_input")

    print_cmd = sub.add_parser("print", help="print deterministic CW projections")
    print_sub = print_cmd.add_subparsers(dest="print_kind", required=True)
    for name in ("filetree", "links"):
        item = print_sub.add_parser(name)
        item.add_argument("cw_input")

    return parser


def _report_failure(path: str, error: Exception) -> dict:
    return {
        "report_version": "1.0",
        "source": path,
        "verdict": "FAIL",
        "integrity": {"status": "FAIL", "validator": "CIC.validate_cw", "error": str(error)},
        "issues": [{"kind": "CW_INTEGRITY", "severity": "FAIL", "detail": str(error)}],
    }


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)

    if args.command == "scan":
        report = scan_folder(Path(args.code_folder))
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 0 if report["cw_gate_b"]["status"] == "PASS" else 1

    if args.command == "import":
        code_input = args.code_folder
        cw_input = args.cw_folder
        try:
            result = import_folder(Path(code_input), Path(cw_input), force=bool(args.force))
        except (ValueError, OSError) as exc:
            print(json.dumps({
                "status": "ERROR",
                "code_folder_input": code_input,
                "cw_folder_input": cw_input,
                "error": str(exc),
            }, ensure_ascii=False))
            return 1
        print(json.dumps({
            "status": "OK",
            "code_folder_input": code_input,
            "cw_folder_input": cw_input,
            "code_folder": str(result.code_folder),
            "cw_folder": str(result.cw_folder),
            "cw_path": str(result.cw_path),
            "ir_path": str(result.ir_path),
            "serialization": "cw_entity_shards",
            "specification_bound": False,
            "shards": result.shard_count,
            "files_seen": result.files_seen,
            "files_imported": result.files_imported,
            "diagnostics": result.diagnostic_summary,
        }, ensure_ascii=False))
        return 0

    if args.command == "report":
        try:
            report = report_cw(Path(args.cw_input))
        except (CWValidationError, OSError) as exc:
            failure = _report_failure(args.cw_input, exc)
            if args.as_json:
                print(json.dumps(failure, ensure_ascii=False, indent=2))
            else:
                print("\n".join([
                    "CW REPORT", "=========", f"Source: {args.cw_input}", "VERDICT: FAIL", "",
                    "Integrity", "  CW: FAIL", f"  error: {exc}", "", "Issues",
                    f"  [FAIL] CW_INTEGRITY: {exc}", "", "VERDICT: FAIL",
                ]))
            return 1
        if args.as_json:
            print(json.dumps(report, ensure_ascii=False, indent=2))
        else:
            print(format_cw_report(report))
        return 0 if report["verdict"] == "PASS" else 1

    if args.command == "test":
        document = ingest_cw(args.cw_input)
        if args.test_kind == "filetree":
            format_filetree(document)
        elif args.test_kind == "links":
            format_links(document)
        print(json.dumps({"status": "PASS", "test": args.test_kind}, ensure_ascii=False))
        return 0

    if args.command == "print":
        document = ingest_cw(args.cw_input)
        if args.print_kind == "filetree":
            print(format_filetree(document))
            return 0
        if args.print_kind == "links":
            text = format_links(document)
            if text:
                print(text)
            return 0

    return 2


if __name__ == "__main__":
    raise SystemExit(main())
