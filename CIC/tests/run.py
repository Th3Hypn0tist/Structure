from __future__ import annotations

import sys
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
TEST_ROOT = Path(__file__).resolve().parent

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

GROUPS = {
    "integrity": "integrity",
    "importer": "importer",
    "FILE": "FILE",
    "file": "FILE",
    "functions": "functions",
    "events": "events",
    "links": "links",
    "cw": "cw",
    "report": "report",
    "modules": "modules",
    "solver": "solver",
}


def load_group(name: str) -> unittest.TestSuite:
    directory = TEST_ROOT / GROUPS[name]
    return unittest.defaultTestLoader.discover(
        start_dir=str(directory),
        pattern="test_*.py",
        top_level_dir=str(directory),
    )


def load_all() -> unittest.TestSuite:
    suite = unittest.TestSuite()
    for group in ("integrity", "modules", "importer", "FILE", "functions", "events", "links", "solver", "cw", "report"):
        suite.addTests(load_group(group))
    return suite


def main(argv: list[str] | None = None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    if len(argv) > 1:
        print("usage: python CIC/tests/run.py [integrity|modules|importer|FILE|functions|events|links|solver|cw|report]", file=sys.stderr)
        return 2

    if argv:
        requested = argv[0]
        if requested not in GROUPS:
            print(f"unknown CIC test group: {requested}", file=sys.stderr)
            return 2
        suite = load_group(requested)
    else:
        suite = load_all()

    result = unittest.TextTestRunner(verbosity=2).run(suite)
    return 0 if result.wasSuccessful() else 1


if __name__ == "__main__":
    raise SystemExit(main())
