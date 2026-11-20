# Structure — TODO (current release)

**Release scope:** [goals.md](goals.md)  
**Working branch:** `structure-cw-ctrct-v1`  
**Implementation sequence:** **`#DOC → #CTRCT → #LOGIC → Code`**  
**Current work stage:** **`#CTRCT` — limited contract reconciliation before `#LOGIC`**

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

- [ ] **C-01** — Triage the earlier non-normative audit findings **S-01…S-08** against the *current* 321 in-scope requirements. Classify each as `contract decision required`, `implementation acceptance evidence`, `conditional/not required` or `deferred`. Do not reopen S-02 Flowchart for this release. Source: `docs/reviews/structure-cw-ctrct-semantic-audit-pass1-2026-11-19.md`.
- [ ] **C-02** — Resolve **physical key binding vs abstract navigation** only if keyboard bindings ship: historical HG-021 Up→child / Down→parent vs NV-009 Parent/up and NV-010 Child/down. Preserve active multi-parent route and NV-015 text-input focus; do not silently reverse old source text. (S-01)
- [ ] **C-03** — Clarify **draft vs committed Entity typing** for `HG-014` under the pinned CCF/NodeTypes: whether a `null` `entity_type_ref` may exist only in an uncommitted draft or in committed CW. No fabricated NodeType. (S-03)
- [ ] **C-04** — Specify or explicitly delimit **overlapping hierarchy projection routes** for A→C→D / B→C→D under PR-001/005/022, NV-013 and SC-011/012. One canonical C and D, correct root projections, deterministic active path; no invented ownership. (S-04)
- [ ] **C-05** — Confirm `TO-006` **Working Topology selector** is conditional, and state whether its actual control is included this release; distinguish Primary Layout, Working Traversal and rendered Link layers. No new scope inferred from `in_scope` alone. (S-05)
- [ ] **C-06** — Decide only genuinely required **writer lock terminal lifecycle** behavior beyond the already-defined open/read-only/successful source-switch cases: close/shutdown/crash and failed switch (BD-012/013/014, FI-011). Record explicit decisions rather than silently implementing a policy. (S-06)
- [ ] **C-07** — Set the necessary **Undo/Redo ownership and Reload boundary** for RS-008/009/010 and FI-006. Distinguish canonical CW revisions from projection-only session history; do not invent persistence behavior without a decision. (S-07)
- [ ] **C-08** — Recheck changed current-scope CTRCT addresses, dependencies, source traceability and Flowchart exclusion after reconciliation; keep all canonical IDs and historical evidence intact. Diagnostics only, not a new approval stage.
- [ ] **C-09** — Record the **#CTRCT → #LOGIC handoff**: settled current-scope contracts, conditional choices and explicitly deferred *implementation evidence*. No standalone `approved` status or self-validation gate.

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

**Next task: C-01.** Its output determines which of C-02…C-07 need a design decision now and which can remain conditional or be verified during Code.
