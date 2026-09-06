from __future__ import annotations

import json
import subprocess
from pathlib import Path
from typing import Any


_HELPER = Path(__file__).with_name("javascript_parser.mjs")


def _extract(path: str, source: str, *, language_id: str) -> dict[str, Any]:
    payload = json.dumps({"path": path, "source": source, "language_id": language_id}, ensure_ascii=False)
    try:
        process = subprocess.run(
            ["node", str(_HELPER)],
            input=payload,
            text=True,
            capture_output=True,
            check=False,
            timeout=20,
        )
    except FileNotFoundError:
        return {
            "language_id": language_id,
            "parser_id": "babel-parser-7.28.4",
            "parser_available": False,
            "diagnostics": [{"code": "NODE_RUNTIME_UNAVAILABLE", "message": "Node.js runtime is required for CIC JS/TS parsing"}],
            "symbols": [],
            "imports": [],
            "evidence": [],
        }
    except subprocess.TimeoutExpired:
        return {
            "language_id": language_id,
            "parser_id": "babel-parser-7.28.4",
            "parser_available": True,
            "diagnostics": [{"code": "PARSER_TIMEOUT", "message": f"JS/TS parser timed out for {path}"}],
            "symbols": [],
            "imports": [],
            "evidence": [],
        }

    stdout = process.stdout.strip()
    try:
        result = json.loads(stdout) if stdout else None
    except json.JSONDecodeError:
        result = None

    if not isinstance(result, dict):
        detail = process.stderr.strip() or stdout or f"exit code {process.returncode}"
        return {
            "language_id": language_id,
            "parser_id": "babel-parser-7.28.4",
            "parser_available": True,
            "diagnostics": [{"code": "PARSER_BRIDGE_ERROR", "message": detail}],
            "symbols": [],
            "imports": [],
            "evidence": [],
        }

    result.setdefault("language_id", language_id)
    result.setdefault("parser_id", "babel-parser-7.28.4")
    result.setdefault("parser_available", True)
    result.setdefault("diagnostics", [])
    result.setdefault("symbols", [])
    result.setdefault("imports", [])
    result.setdefault("evidence", [])
    if process.returncode != 0 and not result["diagnostics"]:
        result["diagnostics"].append({"code": "PARSER_BRIDGE_ERROR", "message": process.stderr.strip() or f"exit code {process.returncode}"})
    return result


def extract_javascript(path: str, source: str) -> dict[str, Any]:
    return _extract(path, source, language_id="javascript")


def extract_typescript(path: str, source: str) -> dict[str, Any]:
    return _extract(path, source, language_id="typescript")
