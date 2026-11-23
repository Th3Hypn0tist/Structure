# Structure — direct official CW checks, no GitHub Actions

**Decision date:** 2026-11-23  
**Working branch:** `structure-cw-ctrct-v1`  
**Authority:** [goals.md](../../goals.md) and immutable official `Th3Hypn0tist/CW` Core v1.4.0.

## Decision

GitHub Actions MUST NOT be used as a project validation path. Remove `.github/workflows/structure-cw-official.yml`. GitHub is the source control location, not the project's execution harness. The two unsuccessful Actions attempts on 2026-11-22 are historical operational evidence only, and **not evidence of an invalid canonical model**.

Use direct Python execution of the official CW tooling, with no new CW semantics and no separate release stage.

## Reproducible local execution

An official CW checkout must be at the **exact immutable commit**
`a932bb947d47f90a5f6d87ad0221f9382adcdf5b`.
The Python runner refuses mutable/checkouts at other revisions.

From the Structure repository root, with the official CW repository cloned as a sibling:

```bash
git clone https://github.com/Th3Hypn0tist/CW.git ../CW
git -C ../CW checkout --detach a932bb947d47f90a5f6d87ad0221f9382adcdf5b
python scripts/validate_structure_cw.py --cw-root ../CW --report cw-check.json
```

If `../CW` already exists, do not clone again; use a separate worktree or a detached checkout and pass its path with `--cw-root`. No need to alter an existing CW developer checkout.

The runner:
1. Verifies the exact official Git commit.
2. Verifies the official immutable specification manifest and its three Git blob SHA hashes.
3. Executes the Structure-specific **source inventory** diagnostic.
4. Executes **official** `linter/cw_spec_lint.py --spec-set ... --json --coverage`.
5. Executes **official** `linter/cw_validate.py CW/Structure/Model --spec-set ... --json`; this composes sharded CW via the official `cw_compose.py`.
6. Emits a local JSON result file. `READY` and `UNREADY` are distinct: the official tool can return a process exit code of zero for both.

Only the official selected bundle determines semantics. `CW/Structure/Format/` remains legacy example content for comparison, not a fallback.

## Progress

C-12 is the committed conversion of 63 shards. **C-13 stays open** because neither the official specification linter nor the official model validator has yet produced a verified run result in this workflow. The new local orchestration script has been committed but has **not been executed against a complete local checkout here**.

Do not equate a failed third-party runner, a source inventory, or an unexecuted validation script with an official CW conformance verdict. Do not start L-01 by assuming that verdict.
