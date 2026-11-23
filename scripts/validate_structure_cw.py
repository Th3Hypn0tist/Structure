#!/usr/bin/env python3
"""Run official pinned CW Core checks locally; never use GitHub Actions.

From the Structure repository root:
    python scripts/validate_structure_cw.py --cw-root ../CW --report cw-check.json

--cw-root must point to Th3Hypn0tist/CW at the exact pinned commit. This
tool orchestrates official validators; it defines no new CW semantics.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path

PIN = "a932bb947d47f90a5f6d87ad0221f9382adcdf5b"
SPEC = "spec_sets/CW_CORE_v1.4.0.json"
BLOBS = {
    "ccf": "e6bc90a1d06542862296ff46ec3c8dc4dacb6fa0",
    "nodetypes": "773db9e7bb1cfb2a9cadfe02741d077b18817e38",
    "rulesets": "e0b077f4b6c3197b65e7a0ceef9115feff5732ff",
}


def run(args: list[str], cwd: Path) -> subprocess.CompletedProcess[str]:
    print("+ " + " ".join(args), flush=True)
    return subprocess.run(args, cwd=cwd, capture_output=True, text=True, check=False)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cw-root", type=Path, default=Path("../CW"))
    parser.add_argument("--structure-root", type=Path,
                        default=Path(__file__).resolve().parent.parent)
    parser.add_argument("--report", type=Path)
    a = parser.parse_args()
    structure, cw = a.structure_root.resolve(), a.cw_root.resolve()
    specification = cw / SPEC
    model = structure / "CW/Structure/Model"
    result = {"authority": "official CW Core 1.4.0", "pinned_commit": PIN,
              "stages": {}, "official_verdict": None}
    exit_code = 2
    try:
        rev = run(["git", "-C", str(cw), "rev-parse", "HEAD"], structure)
        if rev.returncode != 0 or rev.stdout.strip() != PIN:
            raise ValueError(f"Official CW checkout must be at {PIN}; got {rev.stdout.strip() or rev.stderr.strip()}")
        if not (model / "model.cw").is_file() or not specification.is_file():
            raise ValueError("Structure Model or official CW Core specification-set manifest missing")
        manifest = json.loads(specification.read_text(encoding="utf-8"))
        if manifest.get("immutable") is not True or manifest.get("version") != "1.4.0":
            raise ValueError("Official specification-set identity/immutability mismatch")
        for role, expected in BLOBS.items():
            entry = manifest.get(role)
            if not isinstance(entry, dict) or entry.get("git_blob_sha") != expected:
                raise ValueError(f"{role}: expected official manifest blob SHA mismatch")
            path = (specification.parent / entry["path"]).resolve()
            if cw not in path.parents or not path.is_file():
                raise ValueError(f"{role}: specification path does not resolve inside official checkout")
            data = path.read_bytes()
            actual = hashlib.sha1(("blob " + str(len(data)) + "\0").encode() + data).hexdigest()
            if actual != expected:
                raise ValueError(f"{role}: actual content blob SHA does not match official manifest")
            print(f"PIN OK {role}: {actual}")

        stages = [
            ("migration_inventory", [sys.executable,
                str(structure / "scripts/check_structure_cw_migration.py"),
                "--package", str(structure / "CW/Structure")]),
            ("official_spec_lint", [sys.executable,
                str(cw / "linter/cw_spec_lint.py"), "--spec-set", str(specification),
                "--json", "--coverage"]),
            ("official_model_validate", [sys.executable,
                str(cw / "linter/cw_validate.py"), str(model),
                "--spec-set", str(specification), "--json"]),
        ]
        for name, command in stages:
            process = run(command, structure)
            if process.stdout:
                print(process.stdout)
            if process.stderr:
                print(process.stderr, file=sys.stderr)
            try:
                parsed = json.loads(process.stdout)
            except json.JSONDecodeError:
                parsed = {"stdout": process.stdout}
            result["stages"][name] = {
                "exit_code": process.returncode, "output": parsed,
                "stderr": process.stderr
            }
            if process.returncode != 0:
                print(f"{name} failed: exit {process.returncode}", file=sys.stderr)
                exit_code = 1
                break
        else:
            verdict = result["stages"]["official_model_validate"]["output"].get("result")
            result["official_verdict"] = verdict
            if verdict not in ("READY", "UNREADY"):
                raise ValueError(f"Unexpected validator verdict: {verdict!r}")
            print(f"OFFICIAL MODEL VERDICT: {verdict} (UNREADY is not READY)")
            exit_code = 0
    except (OSError, ValueError, KeyError) as exc:
        result["error"] = str(exc)
        print(f"Official CW check unavailable: {exc}", file=sys.stderr)
    finally:
        if a.report:
            path = a.report.resolve()
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n",
                            encoding="utf-8")
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
