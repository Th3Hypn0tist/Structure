# Structure — Goals and Release Scope

**Decision baseline:** 2026-11-19  
**Working branch:** `structure-cw-ctrct-v1`  
**Status:** Current release direction. This file records *what we are building now*, not a new canonical semantic Ruleset.

**Work tracking:** [todo.md](todo.md) — current tasks, completed tasks and next actions. Update the checklist in the same commit whenever a task is finished or its scope changes.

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

## The four stages

| Stage | Responsibility | Boundary |
| --- | --- | --- |
| `#DOC` | Explanation and documentation, with traceable references. | Does **not** become a second normative semantic source. |
| `#CTRCT` | Explicit machine-addressable contracts, requirements and structural prerequisite Links. | Contract dependencies are **not** runtime execution, program causality or substitutes for `#LOGIC`. |
| `#LOGIC` | Model actual program operations, data dependencies, events, effects, control/causal relations using the applicable **existing CW Rulesets**. | **Not** a separate `Function.logic` phase. Do not invent an independent LOGIC Ruleset or semantic mechanism. |
| `Code` | Implement the new Structure from the above model. | Code is the last stage in this release sequence. |

`#LOGIC` is the current CW Constitution's existing master logic family, not a
new semantic mechanism. In this alignment change, the package's unused legacy
`Format/NodeTypes/FILE/index.cwn` template is replaced by the existing CW
`LOGIC/index.cwn` template with the same READS property types. No new Ruleset,
canonical implementation Entity or source importer is introduced.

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
2. Use the **package-pinned** `CW/Structure/Format/` closure to interpret
   canonical semantics. Do **not** substitute older attached CCF/DR versions
   or a mutable current/latest Ruleset.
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
7. Use **[todo.md](todo.md)** as the operational checklist. Mark tasks `[x]`
   only when completed and record a concrete commit or evidence reference;
   do not claim completion from an old audit note or from a plan alone.

**Next engineering focus:** reconcile only material current-release
`#CTRCT` ambiguities, then author `#LOGIC` with the pinned existing CW
Rulesets, then implement `Code`.
