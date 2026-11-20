# Structure — TODO (current release)

**Release scope:** [goals.md](goals.md)  
**Working branch:** `structure-cw-ctrct-v1`  
**Implementation sequence:** **`#DOC → #CTRCT → #LOGIC → Code`**  
**Current work stage:** **`#LOGIC` — canonical program semantics authoring; Code follows**

## Tracking rules

- This is the living work queue for the **current release**. Check an item with `[x]` only after it is completed; append the relevant commit or evidence when closing it.
- Keep stable task IDs, even if items are reprioritized. If a requirement is intentionally unresolved or not a blocker, document that outcome rather than silently inventing behavior.
- Update this file **with the code/model change** that completes a task; update [goals.md](goals.md) as well when release scope or direction changes.
- The model snapshot contains **351** canonical requirement IDs and **160** prerequisite Links: **321 in scope**, **27 deferred**, **2 ingress compatibility only**, **1 historical reference only**. These are not automatically 351 coding tasks.
- **Do not add extra stages** (CIC, self-validation or standalone approval gate). Normal linters, test runs and review evidence belong **within** the four stages.
- Flowchart's **26 specialized requirements** (FL-001–020; AN-012/013; LK-016; ST-005; TO-014; NF-005) and predeferred UI-020 **are not tasks in this release**. Their source identities and Links remain preserved.

## Completed groundwork

- [x] **G-01** — Establish current four-stage release scope; document Flowchart and excluded stages in root `goals.md`. Evidence: commit `5fba1153` (2026-11-20).
- [x] **G-02** — Align root README, CW README, model release notes and documentation overview with those decisions. Evidence: commit `4795824e` (2026-11-20).
- [x] **G-03** — Use the CW Constitution's existing `#LOGIC` family template instead of the unused legacy `FILE` template; do not introduce a new Ruleset. Evidence: commit `4795824e`.
- [x] **D-01 · #DOC** — Assemble 20 explanatory DOC catalogs and map all 351 requirement identities back to their corresponding CTRCT Properties. Evidence: `docs/reviews/structure-cw-ctrct-consistency-2026-11-18.md` and semantic audit pass 1 (structural inventory only; not a runtime claim).
- [x] **C-00 · #CTRCT** — Create the 351 once-owned requirement records; preserve 160 explicit non-executable prerequisite Links and record current release/deferred scope. Evidence: `CW/Structure/Model/CTRCT/`, `docs/reviews/structure-cw-flowchart-next-version-deferral-2026-11-19.json`.

## Current priority — finish only necessary #CTRCT decisions

- [x] **C-01** — Triage S-01…S-08 against the current in-scope requirements, separating genuine contract questions from conditional scope, deferred features and implementation evidence. Evidence: `docs/reviews/structure-cw-ctrct-current-scope-triage-2026-11-20.md`.
- [x] **C-02** — Reconcile physical keys to separate abstract navigation operations using the only explicit current contract: **ArrowUp → NV-010 Child/down; ArrowDown → NV-009 Parent/up**. Canvas focus NV-015 and active path NV-013 remain mandatory. Evidence: `HG.cw` HG-021 `contract_decision_reconciliation` and the current-scope triage. Runtime keyboard testing remains in K-06/K-08.
- [x] **C-03** — Clarify **name-only draft vs canonical Entity**: `entity_type_ref=null` is a transient uncommitted draft; canonical commit requires a package-registered explicit NodeType and never guesses one. Evidence: `HG.cw` HG-014 `contract_decision_reconciliation`, pinned CCF/CW Format and package linter. Implementation proof remains in K-02/K-05.
- [x] **C-04** — Specify or explicitly delimit **overlapping hierarchy projection routes** for A→C→D / B→C→D under PR-001/005/022, NV-013 and SC-011/012. One canonical C and D, correct root projections, deterministic active path; no invented ownership. Evidence: PR-001/NV-013/LY-017 current release reconciliations and `docs/reviews/structure-cw-ctrct-current-resolution-2026-11-20.md`; runtime/layout verification remains in L-04/K-04.
- [x] **C-05** — Classify `TO-006` as **conditional**: no separate Working Topology selector is mandatory or approved solely by `in_scope`. Primary Layout, Working Traversal and rendered Link layers stay distinct. Evidence: `TO.cw` TO-006 `contract_decision_reconciliation` and the current-scope triage.
- [x] **C-06** — Decide only genuinely required **writer lock terminal lifecycle** behavior beyond the already-defined open/read-only/successful source-switch cases: close/shutdown/crash and failed switch (BD-012/013/014, FI-011). Record explicit decisions rather than silently implementing a policy. Evidence: BD-014/FI-011 release reconciliations and resolution review; specific lock technology and crash simulation remain for #LOGIC/Code.
- [x] **C-07** — Set the necessary **Undo/Redo ownership and Reload boundary** for RS-008/009/010 and FI-006. Distinguish canonical CW revisions from projection-only session history; do not invent persistence behavior without a decision. Evidence: RS-008/009/010/FI-006 release reconciliations and resolution review; runtime verification remains in K-03/K-06.
- [x] **C-08** — Rechecked all 20 CTRCT shards and matching 20 DOC mirrors, 351 unique requirements, 160 canonical prerequisite Links, all endpoints, acyclic graph and deferred isolation; no unsupported Flowchart activation. Evidence: `docs/reviews/structure-cw-ctrct-handoff-2026-11-20.md` (diagnostic, not package validator).
- [x] **C-09** — Recorded #CTRCT → #LOGIC handoff, current-release decisions, remaining implementation policy boundaries and tracked runtime acceptance. Evidence: `docs/reviews/structure-cw-ctrct-handoff-2026-11-20.md`; CW remains unlocked, with no extra approval phase.

- [x] **C-10 · #CTRCT diagnostic** — Extra pre-#LOGIC audit of manifest closure, NodeType families, all 20 CTRCT groups, 20 DOC mirrors, 351 requirements, 160 prerequisite Links, rule compatibility, scope isolation and root CCF contract-shape discrepancy; normalized manifest scope/gap/prose shape. Evidence: `docs/reviews/structure-cw-extra-pre-logic-audit-2026-11-20.md` (not an official CW package validator run).

## Next — #LOGIC (not started)

- [ ] **L-01** — Create canonical `#LOGIC` model shards/identities using the **existing pinned CW NodeTypes and Rulesets**; register them in the model manifest. No ad hoc semantic Ruleset or invented separate `Function.logic` stage.
- [ ] **L-02** — Map the active CTRCT obligations to the required runtime responsibilities and explicit canonical semantics; preserve exact requirement-to-logic traceability. Do **not** assume one file/Function per requirement.
- [ ] **L-03** — Model canonical **Entity/Property/Link authoring**, owner-scoped addresses, LinkType semantics, atomic mutations, revision publication and writer reservation lifecycle.
- [ ] **L-04** — Model **projection, scene and navigation** behavior: shared 2D/3D scene/camera, StructureTree 3D-only, one semantic identity across occurrences, active parent route and layout-vs-Transform boundaries.
- [ ] **L-05** — Model **source lifecycle, ProjectionSpace, Reload, Undo/Redo and opaque package-member handling** with explicit state transitions and without a second semantic store.
- [ ] **L-06** — Express actual **Events, Functions, Effects, dependencies and causal links** only with applicable Rulesets; do not promote every Function to an Event or derive execution from CTRCT prerequisite Links or visual geometry.
- [ ] **L-07** — Check #LOGIC coverage of current-scope contracts and model closure; leave all deferred Flowchart semantics excluded. Diagnostic review only, not an additional lifecycle stage.

## Then — Code (not started)

- [ ] **K-01** — Implement the new Structure skeleton from canonical `#LOGIC`, separate from the obsolete `dc-temp` implementation.
- [ ] **K-02** — Implement **CW package loading/editing** against the pinned local Format; preserve Entity/Property/Link identity, owner-scoped references and unknown package members.
- [ ] **K-03** — Implement **single-writer atomic autocommit**, concurrent read-only operation, Duplicate/source switching, revision conflict behavior and Reload.
- [ ] **K-04** — Implement **shared 2D/3D scene, StructureTree and projection generation**, including DAG/multi-parent occurrence handling and independent personal ProjectionSpace.
- [ ] **K-05** — Implement the **general editor** (Entity, Property, Link, Schema/VALUE visual targets, generic Anchors, canonical Transform vs presentation-only layout) without the deferred Flowchart adapters.
- [ ] **K-06** — Implement **navigation, selection, inspectors, input-focus rules and Undo/Redo** according to resolved contracts.
- [ ] **K-07** — Exercise **package and cross-projection Link round trips**: opaque assets FI-010/RS-015 and canonical Link owner/ID/endpoints LK-021/NF-007 survive reopen/Reload. This addresses audit S-08's *evidence gap*, not a new contract.
- [ ] **K-08** — Run targeted **normal engineering tests** for modified behavior (including locked-source failure paths, atomic operations, projection route identity and Flowchart exclusion); fix verified defects as part of Code. No separate self-validation/approval phase.

## Decisions / evidence log

| Date | Item | Decision or evidence | Commit |
| --- | --- | --- | --- |
| 2026-11-19 | Scope | Whole Flowchart deferred; 321 active / 27 deferred / 2 ingress / 1 historical. | `519ab37d` |
| 2026-11-20 | G-01 | Root `goals.md` established. | `5fba1153` |
| 2026-11-20 | G-02, G-03 | README/model/overview alignment and LOGIC family template. | `4795824e` |
| 2026-11-20 | C-01, C-02, C-03, C-05 | Scoped S-01…S-08; source-grounded key binding, draft/commit typing, conditional Working Topology. | `433b9a4b` |
| 2026-11-20 | C-04, C-06, C-07 | Explicit overlapping route membership; lock failure/recovery; Reload Undo/Redo boundary. | `1b94667f` |
| 2026-11-20 | C-08, C-09 | Completed targeted structural checks and issued #CTRCT → #LOGIC handoff. | `d82f5467` |
| 2026-11-20 | C-10 | Extra audit, CCF root manifest shape reconciliation, limitations recorded. | See `docs/reviews/structure-cw-extra-pre-logic-audit-2026-11-20.md` and this change. |

**Next task: L-01.** Start #LOGIC canonical modeling from the pinned existing NodeTypes and Rulesets. The extra audit was recorded in C-10; the upstream CCF format-version/example inconsistency and legacy model identity are documented as non-silent follow-ups, not extra release stages.
