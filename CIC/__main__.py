from __future__ import annotations

import argparse
import json
from pathlib import Path

from CIC import import_folder


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="python -m CIC")
    sub = parser.add_subparsers(dest="command", required=True)

    import_cmd = sub.add_parser("import", help="import a code folder into a CW folder")
    import_cmd.add_argument("code_folder")
    import_cmd.add_argument("cw_folder")

    return parser


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)
    if args.command == "import":
        result = import_folder(Path(args.code_folder), Path(args.cw_folder))
        print(json.dumps({
            "status": "OK",
            "code_folder": str(result.code_folder),
            "cw_folder": str(result.cw_folder),
            "cw_path": str(result.cw_path),
            "ir_path": str(result.ir_path),
            "files_seen": result.files_seen,
            "files_imported": result.files_imported,
            "diagnostics": result.diagnostics,
        }, ensure_ascii=False))
        return 0
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
