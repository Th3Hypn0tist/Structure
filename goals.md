# Structure — Goals and Release Scope

**Decision baseline:** 2026-11-19  
**Working branch:** `structure-cw-ctrct-v1`  
**Status:** Current release direction. This file records *what we are building now*, not a new canonical semantic Ruleset.

**Work tracking:** [developement/todo.md](developement/todo.md) — current tasks, completed tasks and next actions. Update the checklist in the same commit whenever a task is finished or its scope changes.

**Iteration log:** [developement/status.md](developement/status.md) records each work cycle and its commit/status. The `developement/` directory is the sole living task-and-status workspace.

**Tooling policy:** Do **not** use GitHub Actions in this project. CW checks use the official, immutable specification set through an explicit local or independently executed Python command: [`scripts/validate_structure_cw.py`](scripts/validate_structure_cw.py). GitHub stores source and review evidence; GitHub Actions is not the execution or release gate.

> **CURRENT IMPLEMENTATION SEQUENCE — ONLY FOUR STAGES**
>
> **`#DOC → #CTRCT → #LOGIC → Code`**
>
> No fifth stage, no CIC stage, no self-validation stage, and no separate
> final approval/approved gate belong to this release.

## Goal

Build the new Structure from its CanonicalWireframe (CW) design source.
The CW model is the semantic source of truth. The delivered application is
implemented from the explicitly modeled documentation, contracts, and logic
rather than from inherited assumptions or the old `dc-temp` implementation.

## Official CW specification authority (mandatory)

**Canonical CW standards are sourced exclusively from [Th3Hypn0tist/CW](https://github.com/Th3Hypn0tist/CW), not from Structure's former local `CW/Structure/Format/` example copy.**

The explicitly selected **immutable** official set is **CW Core v1.4.0** at CW repository commit `a932bb947d47f90a5f6d87ad0221f9382adcdf5b`:

- [Official specification-set manifest](https://github.com/Th3Hypn0tist/CW/blob/a932bb947d47f90a5f6d87ad0221f9382adcdf5b/spec_sets/CW_CORE_v1.4.0.json)
- **CCF 2.6.0** — `Canonical_Contract_Format_v2.6.0.json`; blob `e6bc90a1d06542862296ff46ec3c8dc4dacb6fa0`
- **NodeTypes 1.19.0** — `CanonicalWireframe_NodeTypes_v1.19.0.json`; blob `773db9e7bb1cfb2a9cadfe02741d077b18817e38`
- **Rulesets 4.2.0** — `CanonicalWireframe_Dependency_Rules_v4.2.0.json`; blob `e0b077f4b6c3197b65e7a0ceef9115feff5732ff`

All three blob SHAs have been checked against the official manifest. Interpret and validate the model **only under this official selected set**; an upgraded official bundle requires an explicit, separately documented selection. Do not choose a mutable latest/main ref as semantic authority.

**Current compatibility state:** the **63 existing Model shards have been migrated to official CW Core v1.4.0 vocabulary** (C-12), preserving canonical Entity IDs, requirements, and the original 160 prerequisite Links. Explicit ABS hierarchy Links, DOC reference Links and official DOC file representations replace the former example-only Property Rulesets. **C-13 official tool execution remains pending**, so the Model stays `unlocked` and full conformance is **not claimed**. The immutable specification reference is in `CW/Structure/Model/model.cw`; the former `CW/Structure/Format/` remains historical input only. See [migration record](docs/reviews/structure-cw-official-core-migration-2026-11-22.md) and [developement/todo.md](developement/todo.md).

## The four stages

| Stage | Responsibility | Boundary |
| --- | --- | --- |
| `#DOC` | Explanation and documentation, with traceable references. | Does **not** become a second normative semantic source. |
| `#CTRCT` | Explicit machine-addressable contracts, requirements and structural prerequisite Links. | Contract dependencies are **not** runtime execution, program causality or substitutes for `#LOGIC`. |
| `#LOGIC` | Model actual program operations, data dependencies, events, effects, control/causal relations using the applicable **existing CW Rulesets**. | **Not** a separate `Function.logic` phase. Do not invent an independent LOGIC Ruleset or semantic mechanism. |
| `Code` | Implement the new Structure from the above model. | Code is the last stage in this release sequence. |

`#LOGIC` is the current CW Constitution's existing master logic family, not a
new semantic mechanism. Under **official NodeTypes 1.19.0**, the `#LOGIC` identity family resolves
through the NodeType id **`code`**, not the local-example `LOGIC` template.
Likewise `#ABS → abs`, `#DOC → doc`, and `#CTRCT → contract`.
The old `Format/NodeTypes/*` templates do not establish official NodeType
semantics. Preserve canonical identities during explicit conversion; do not
invent a new Ruleset, file identity or importer.

## Current release includes

- General-purpose CW Entity, Property, Link and owner-scoped Property
  addressing/authoring.
- Structure's generic Schema and visual VALUE targeting, with no duplicate
  canonical identities.
- Generic Link creation, selection, ownership and rewiring under the applicable
  explicit Rulesets.
- General Anchor, layout and projection capabilities outside Flowchart-only
  behavior.
- Shared 2D/3D scene and camera, with StructureTree restricted to 3D.
- Canonical Entity Transform edits distinguished from presentation-only layout
  and personal ProjectionSpace state.
- Explicit navigation and derived presentations that preserve one canonical
  Entity identity across multiple visible occurrences.
- All other requirements currently classified as in scope by the CW contracts.

## Out of scope for this release

### Flowchart — deferred as one complete feature

Flowchart has its **own separate Ruleset**. Its exact immutable version and
binding into this Structure package's specification closure were not verified
for this release. **Do not** implement a partial Flowchart, recreate its
Ruleset inside generic CW Core, or infer its semantics from UI geometry.

All **26 Flowchart-related requirements** are deferred together:

- `FL-001` through `FL-020` (20)
- `AN-012`, `AN-013` (2)
- `LK-016`, `ST-005`, `TO-014`, `NF-005` (4)

This includes Flowchart's specialized Input, Mutation, Math, Action,
Decision, General, Start and historical Output nodes, ports, branch rules,
`flow`/`state_bind` compatibility and Flowchart-specific routing and authoring.

The deferred requirements and existing prerequisite Links **remain in the
canonical design for traceability**; they do **not** activate implementation
work for this version. Generic Schema, Links, Anchors and 2D/3D projection
remain in scope where not explicitly deferred.

### Other excluded stages and components

- **CIC and CodeParser**: separate/external; **not an implementation stage**
  or an embedded subsystem in this Structure release.
- **Structure self-validation of its own source CW**: **not** a milestone,
  release gate or required phase in the current implementation sequence.
- **Separate Validate / Self-validation / Approval / `approved` phases**:
  **removed from this release plan**. Do not reinstate them via old
  handovers, README text, review findings or model gaps.
- No autonomous semantic guessing, new semantic authority or second
  canonical store created to bypass CW contracts.

Normal development checks, linters and targeted tests may be used while
implementing Code. They are **engineering diagnostics**, not an additional
release stage or the previously proposed self-validation approval gate.

## Canonical and presentation invariants

- **One semantic truth:** CW Entity and Property content is authoritative;
  projections, geometry and render occurrences are derived.
- **No identity duplication:** multiple routes or views never create a
  second canonical Entity merely for presentation.
- **Link semantics are explicit:** Link is a canonical Property; its
  Ruleset and owner-scoped address determine meaning and placement, not
  appearance or drag direction.
- **CW vs ProjectionSpace:** canonical Entity Transform changes commit CW;
  layout/Auto Align presentation edits do not.
- **`#ABS` means clarifying abstractions**, not merely grouping folders.
- **No guessing:** missing, conditional or undecided requirements remain
  explicit; do not silently convert historical review observations into new
  authorizations.

## Scope snapshot (2026-11-19)

The current package contains **351** canonical requirement identities and
**160** structural `dependency` Links between requirements.

| Requirement scope | Count |
| --- | ---: |
| In current release | 321 |
| Deferred (including 26 Flowchart requirements and previously deferred `UI-020`) | 27 |
| Ingress compatibility only | 2 |
| Historical reference only | 1 |
| **Total** | **351** |

These counts describe the 2026-11-19 decision snapshot. Requirements
preserved in the package are not automatically active implementation scope.

## Working rules for future sessions and bots

1. **Read this file before proposing a roadmap, branch task or release gate.**
   Treat the four-stage sequence and the explicit exclusions above as the
   current release decisions.
2. Interpret CW exclusively through the **immutable official CW Core v1.4.0**
   bundle specified above, using its complete official CCF/NodeTypes/Rulesets.
   The former Structure-local `Format/` copy is **not** a normative
   authority or fallback. Do not replace the pinned set with mutable
   `main`/`latest` discovery.
3. `README.md`, `CW/Structure/README.md` and the active CW model release notes
   are aligned with this file. `docs/reviews/` is preserved historical audit
   evidence; old release-gate recommendations there are superseded and are
   **not** instructions to reintroduce excluded phases. This file governs
   release scope, not canonical Property/Link value semantics.
4. Do not silently mutate, remove, renumber, lock or approve existing CW
   requirements or rewrite historical review evidence merely to match this
   roadmap. Reconcile normative model text separately, explicitly, and only
   as needed.
5. Before starting `#LOGIC`, finish the genuinely necessary `#CTRCT`
   decisions; do not treat every audit observation as a blocker or invent
   unspecified behavior.
6. If a future user decision changes this release scope, **update this root
   file in the same change** so the next session does not resurrect
   superseded plans.
7. Use **[developement/todo.md](developement/todo.md)** as the operational checklist. Mark tasks `[x]`
   only when completed and record a concrete commit or evidence reference;
   do not claim completion from an old audit note or from a plan alone.

**Next engineering focus:** execute the **official CW Core validator and specification linter** for the converted Model (C-13), resolve any material findings, then author `#LOGIC` (L-01) and implement `Code`. These remain activities **within #CTRCT**, not additional stages.
