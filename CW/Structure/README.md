# Structure CW — v0.1.0 (official CW Core alignment)

**Current release decisions:** [goals.md](../../goals.md) · **tasks:** [todo.md](../../developement/todo.md)  
**Official source:** [Th3Hypn0tist/CW](https://github.com/Th3Hypn0tist/CW)

## Selected canonical interpretation authority

**Immutable specification set:** [CW Core v1.4.0](https://github.com/Th3Hypn0tist/CW/blob/a932bb947d47f90a5f6d87ad0221f9382adcdf5b/spec_sets/CW_CORE_v1.4.0.json), at Git commit `a932bb947d47f90a5f6d87ad0221f9382adcdf5b`.

| Role | Official version | Git blob SHA |
| --- | --- | --- |
| CCF | 2.6.0 | `e6bc90a1d06542862296ff46ec3c8dc4dacb6fa0` |
| NodeTypes | 1.19.0 | `773db9e7bb1cfb2a9cadfe02741d077b18817e38` |
| Rulesets | 4.2.0 | `e0b077f4b6c3197b65e7a0ceef9115feff5732ff` |

`Model/model.cw.specification_ref` selects this immutable **official** source. The official CCF model serialization `format.format_version` is `2.1`, distinct from the official CCF release `2.6.0`.

**Do not use `Format/` as authority.** The old `Format/` directory is an outdated, Structure-vendored **Ultralight_CMS example Format** retained as migration evidence only. It is not the official CW Core specification, and its NodeType registry and Rulesets must never override this selection.

## Compatibility state: converted model awaiting official validation

The existing Structure Model has 63 shards, 351 requirement records and 160 prerequisite Links (321 active, 27 deferred, 2 ingress compatibility only, 1 historical reference only). Its **63 canonical Entity shards are now converted to the official Core 1.4.0 model vocabulary**, but **the official tools have not yet provided a conformance verdict**; `Model/model.cw` remains `unlocked`.

Migration map:

- **NodeTypes:** `#ABS → abs`, `#CTRCT → contract`, `#DOC → doc`; future `#LOGIC → code` (not yet authored).
- **Contract membership:** 21 Entity-level `contract.members` arrays preserve the existing explicit Contract reference sets.
- **ABS membership:** represented as 62 canonical generic Links with topology selector equal to the owning ABS Entity ID; the official Rule interprets these as hierarchy only inside the selected ABS topology, never as dependency, containment or code execution.
- **DOC associations:** represented as 42 canonical generic `documentation_reference` Links. This literal relation preserves reference/navigation; it does not invent implicit semantic authority.
- **DOC representations:** 21 FILE Properties use official `RULESET_FILE`, with paths pointing to the unchanged DOC Assets. Original example presentation-type hints remain as nonauthoritative migration metadata.
- **Prerequisite Links:** 160 original canonical `dependency` Links retain exact owner, Property ID and endpoint refs, under official `RULESET_LINK_DEPENDENCY`.
- **Official results:** The official CW Core v1.4.0 specification linter and canonical artifact validator are invoked directly with `scripts/validate_structure_cw.py`, using an immutable checkout of the official CW repository. The migration diagnostic alone is **not** conformance evidence. **Do not use GitHub Actions.**

Details: [initial mismatch report](../../docs/reviews/structure-cw-official-source-alignment-2026-11-21.md) and [migration record](../../docs/reviews/structure-cw-official-core-migration-2026-11-22.md).

## Four-stage implementation sequence

`#DOC → #CTRCT → #LOGIC → Code`

Converting DOC/CTRCT/ABS model content under official Core v1.4.0 belongs to **#CTRCT**, **not a new stage**. C-12 conversion is committed; complete C-13 official tool checks before beginning `#LOGIC` Entities.

Full specialized Flowchart is deferred (26 Flowchart requirements plus predeferred UI-020). CIC, CodeParser, Structure self-validation of its own CW and a separate final approval/`approved` phase are not part of this release sequence.

**Diagnostics (no GitHub Actions):** from the Structure repository root, using a separate official CW checkout pinned at `a932bb947d47f90a5f6d87ad0221f9382adcdf5b`:

```bash
python scripts/validate_structure_cw.py --cw-root ../CW --report cw-check.json
```

The runner verifies all three official Git blob SHAs, executes `scripts/check_structure_cw_migration.py`, official `cw_spec_lint.py` and official `cw_validate.py` (which internally uses `cw_compose.py`). The runner exits **0 for READY, 3 for UNREADY, 1 for tool failure and 2 for invalid/unavailable input**. A validator result of `UNREADY` is **not** `READY`. It does not change the Model or add a release approval phase. `CW/Structure/Format/` is historical and never authoritative. See [no-Actions tooling record](../../docs/reviews/structure-cw-no-actions-validation-2026-11-23.md).

**Per-iteration development status:** [developement/status.md](../../developement/status.md).
