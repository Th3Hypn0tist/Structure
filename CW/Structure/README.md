# Structure CW — v0.1.0 (official CW Core alignment)

**Current release decisions:** [goals.md](../../goals.md) · **tasks:** [todo.md](../../todo.md)  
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

## Compatibility state: migration required

The existing Structure Model has 63 shards, 351 requirement records and 160 prerequisite Links (321 active, 27 deferred, 2 ingress compatibility only, 1 historical reference only). Its old representation has not yet been converted or validated under official Core 1.4.0, and `Model/model.cw` remains `unlocked`.

Known explicit differences:

- **NodeTypes:** existing shard values `ABS`, `CTRCT`, `DOC` must be interpreted/converted under official `abs`, `contract`, `doc`; future `#LOGIC` uses official **`code`**, not legacy template `LOGIC`.
- **Contract membership:** official `contract.members` is an Entity-level field. The legacy `MEMBERS` Property + `RULESET_MEMBERS` is **not** that field. ABS/DOC membership semantics must be reconciled instead of being silently dropped or recast as normative contract membership.
- **DOC representation:** official `RULESET_FILE` and `property_type_ref: file` govern file representations; the legacy `RULESET_ASSET` and `RULESET_REPRESENTATION` are not official Core 1.4.0 Rulesets. Preserve source documents and references.
- **Prerequisite Links:** official `RULESET_LINK_DEPENDENCY` exists and provides provider→dependent semantics, but every stored Link must still be evaluated under the official Ruleset and selected spec.
- **Specification refs:** no `LOCAL_FORMAT:Format` or mutable `latest/main` interpretation fallback.

Details and observed counts: [official source realignment](../../docs/reviews/structure-cw-official-source-alignment-2026-11-21.md).

## Four-stage implementation sequence

`#DOC → #CTRCT → #LOGIC → Code`

Converting existing DOC/CTRCT/ABS model content against the official specification is **part of #CTRCT work**, **not a new stage**. Do not begin `#LOGIC` Entities until C-12/C-13 are addressed.

Full specialized Flowchart is deferred (26 Flowchart requirements plus predeferred UI-020). CIC, CodeParser, Structure self-validation of its own CW and a separate final approval/`approved` phase are not part of this release sequence.

**Diagnostics:** use official `linter/cw_spec_lint.py`, `cw_compose.py` and `cw_validate.py` with the explicitly selected official Core v1.4.0 specification set, as applicable. The old `cw_package_validate.py CW/Structure` command selects the local example package Format and is **not official Core-conformance evidence**. Ordinary validation/testing stays inside the four stages.
