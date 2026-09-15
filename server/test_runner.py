from __future__ import annotations

import subprocess
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
TEST_ROOT = PROJECT_ROOT / "tests" / "modules"


def suite_command() -> list[str]:
    return [
        sys.executable,
        "-m",
        "unittest",
        "discover",
        "-s",
        str(TEST_ROOT),
        "-p",
        "test_*.py",
    ]


def run_startup_suite() -> None:
    """Fail closed when Structure's current implementation suite is not green.

    Canonical CW semantics are validated from each package's own Format closure by
    the CW ingress/editor pipeline. Structure does not own a parallel specification
    gate.
    """
    print("[structure] implementation conformance gate")
    result = subprocess.run(suite_command(), cwd=PROJECT_ROOT, check=False)
    if result.returncode != 0:
        raise SystemExit(
            f"Structure implementation conformance gate failed ({result.returncode}); server not started"
        )
    print("[structure] implementation conformance gate passed")
