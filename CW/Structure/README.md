# Structure CW — v0.1.0 (CW-first)

**Current release decision (2026-11-19): [root goals.md](../../goals.md).**

## Release development sequence — exactly four stages

`#DOC → #CTRCT → #LOGIC → Code`

- **#DOC** documents/explains; it does not define duplicate semantic authority.
- **#CTRCT** contains 351 unique requirements and 160 canonical structural `dependency` Links. These Links are requirement prerequisites, **not runtime call/causal flow**.
- **#LOGIC** models actual program semantics, dependencies and causalities through the package-pinned **existing CW Rulesets**. It is not a separate `Function.logic` stage; no new LOGIC Ruleset is invented.
- **Code** implements the new Structure from the above source model and ends this release sequence.

**Not in this release sequence:** CIC, CodeParser, a separate Validate stage, Structure self-validation of its own CW, and a separate final approval/`approved` stage. Normal linters, local preflights and tests are development diagnostics, not added stages or gates.

## Current package state

- **63 canonical Entities:** 21 `#ABS`, 21 `#CTRCT`, 21 `#DOC`.
- **351 once-owned requirements:** 321 in scope; 27 deferred; 2 ingress-compatibility only; 1 historical reference only.
- **160 canonical requirement prerequisite Links** (reviewed partial dependency closure; not executable semantics).
- The `#LOGIC` authoring stage is next, after necessary `#CTRCT` decisions are settled. No actual `#LOGIC` implementation Entities are invented in advance.
- Current model lifecycle status remains `unlocked`. This is a description of canonical data status, not a release self-validation gate.

## Flowchart deferred in full

Flowchart is specialized and has its own Ruleset; its exact immutable artifact/version and binding were not verified for this package. All **20 FL** requirements and **AN-012, AN-013, LK-016, ST-005, TO-014, NF-005** (26 total) are deferred together to the next Structure version. The complete feature—including Flowchart-specialized Input, Mutation, Math, Action, Decision, General, Start and historical Output nodes, ports, branches, managed flow/state_bind and routing—is **not** built in this version.

The 26 requirements and their existing prerequisite Links remain in canonical storage for historical traceability and do not activate work in this release. Generic Schema/VALUE, Link editing, Anchor features and 2D/3D projection outside Flowchart remain in scope.

## Canonical authority and Format

- **One truth; many topologies.** `#ABS` provides *clarifying abstractions*, not simply folders. Projections and scene occurrences never duplicate canonical Entities.
- `Format/` is the local self-contained package interpretation closure: **CCF 2.5.0 / DR 4.4.0-reference / CW 2.1.0-reference**, `specification_ref: LOCAL_FORMAT:Format`.
- The `#LOGIC` NodeType template is the CW Constitution/Ultralight_CMS standard template (same declared READS as the former unused FILE template). No custom semantic Ruleset was introduced.
- Unknown or undecided requirements remain explicit; do not infer semantics from visual arrangement, filenames or historical documentation.
- `docs/reviews/` records **historical nonnormative audit evidence**. Superseded recommendations about CIC/self-validation/approval are not current release requirements.

For local engineering diagnostics with the CW repository:

```bash
python /path/to/CW/linter/cw_package_validate.py CW/Structure --json
```

This command is not an additional release stage.

**Before continuing development, read the root [goals.md](../../goals.md).**
