# Structure CW — current-scope CTRCT reconciliation, pass 2

**Date:** 2026-11-20  
**Branch:** `structure-cw-ctrct-v1`  
**Baseline before this change:** `df5f7dd2358484b78d2e1744a372df7481eecaa6`  
**Authority:** Source-grounded current-release **review evidence**. The accepted interpretation statements below are also recorded in the existing owner-scoped CTRCT requirement values where indicated; this review **does not create a Ruleset, requirement identity, prerequisite Link or runtime implementation**.

## Binding scope

The current release has **exactly four work stages**: `#DOC → #CTRCT → #LOGIC → Code` ([root goals.md](../../goals.md)). CIC, separate self-validation and approval stages are excluded. Whole Flowchart is deferred, so all its 26 specialized requirements and their recorded prerequisite Links remain traceable but inactive for current implementation.

Source evidence examined: `CW/Structure/Format/CCF.json` (2.5.0), `Format/CW.json` (2.1.0-reference), active CTRCT HG/NV/PR/SC/TO/BD/FI/RS/LK/NF requirements, `docs/reviews/structure-cw-ctrct-semantic-audit-pass1-2026-11-19.md`, and the CW package linter's Entity NodeType registry check. The package's entire semantic/runtime conformance was **not** executed.

## Live scoped inventory, checked before reconciliation

Read all 20 current functional CTRCT shards:

- **351** distinct owner-scoped `REQ_*` Properties; **321** `in_scope`, **27** `deferred`, **2** `ingress_compatibility_only`, **1** `historical_reference_only`.
- **160** canonical `dependency` Link Properties; all **320** endpoint addresses resolved; no duplicate owner-local requirement address and no self-link detected.
- **Zero** retained edges have a deferred provider and an active current-scope consumer.
- The previous 2026-11-19 semantic audit was run at **132** Links; its snapshot counts must not be read as the current graph size.

This is an exact address-and-scope inventory, **not** a full package validation or UI behavior test.

## Finding-by-finding disposition

| Audit | Current release classification | Decision / responsible task |
| --- | --- | --- |
| **S-01** historical keyboard directions | **Resolved by source-grounded input/action disambiguation** | **C-02 complete.** `HG-021` explicitly binds physical **ArrowUp → child** and **ArrowDown → parent**. `NV-010` names the abstract Child/down operation; `NV-009` the abstract Parent/up operation. Thus **ArrowUp → NV-010**, **ArrowDown → NV-009** when canvas navigation owns focus. Labels are not the physical mapping. `NV-015` protects text fields; `NV-013` preserves the selected route. Implementation test later. |
| **S-02** Flowchart Ruleset closure | **Deferred; not a blocker** | Feature fully deferred by user direction 2026-11-19; no Ruleset re-design or early partial Flowchart. |
| **S-03** `entity_type_ref=null` at create | **Resolved at draft/commit boundary** | **C-03 complete.** `HG-014` allows a **transient name-only draft** with `null`. The canonical Entity schema requires `entity_type_ref`; `Format/CW.json` defines NodeType lookup and the CW package linter requires a registered string for persisted Entities. No implicit/guessed NodeType; commit awaits explicit compatible type selection. This does not redefine the incomplete/unlocked lifecycle globally. |
| **S-04** multi-parent, overlapping roots | **Contract decision still required** | **C-04 open.** Identity preservation is fixed; deterministic root/path occurrence coverage and active-route behavior require an exact rule. Example A→C→D and B→C→D. Do not invent additional canonical Entities/Links or parallel copies of one hierarchy chain. |
| **S-05** Working Topology selector | **Conditional; no mandatory control** | **C-05 complete.** `TO-006` expressly says *if implemented* and the historical UI selector has not been adopted unconditionally. Its `in_scope` status does not require a new selector. Maintain semantic distinction between Primary Layout, Working Traversal and rendered Link layers. |
| **S-06** terminal writer lock | **Contract decision still required** | **C-06 open.** Open/read-only/successful source-switch semantics are already explicit; choose terminal close/shutdown/crash and failed-switch safety behavior before formalizing the state machine. No lock release of another owner. |
| **S-07** Undo/Redo across Reload | **Contract decision still required** | **C-07 open.** One visible history with distinct CW vs Session/ProjectionSpace owners is explicit. Persistence/rebase or reset behavior over Reload, and physical history storage, are not. Do not infer a permanent projection hide flag or implicit CW revision of session-only operations. |
| **S-08** opaque assets / cross-project Link | **Implementation acceptance evidence** | **K-07 / K-08**, not a reason to block `#LOGIC`. Test byte-safe opaque roundtrip and canonical owner/ID/endpoint survival across reload and two projection roots. |

## Canonical reconciliation records in this change

All original requirement IDs, historical source references, DOC mirror records, original requirement wording, `scope` classifications and existing Link Properties remain intact.

- `#CTRCT:Structure:HG / REQ_HG_021`: add a structured reconciliation clarifying the two **physical key → abstract operation** mappings. It does **not** change `NV-009`, `NV-010`, or claim historical executable code is authoritative.
- `#CTRCT:Structure:HG / REQ_HG_014`: add a structured reconciliation clarifying that a `null` Entity type is valid only for a **transient uncommitted** edit draft, not a successfully published canonical NodeType-backed Entity.
- `#CTRCT:Structure:TO / REQ_TO_006`: retain existing review context; add a conditional-release interpretation that **no additional UI selector is mandated** by that provision.

These are source-grounded reconciliations, not claims of runtime test success or user approval of a new feature.

## Minimum remaining #CTRCT questions before #LOGIC

1. **C-04:** deterministic multi-parent projection route/occurrence behavior, without changing canonical identity.
2. **C-06:** terminal writer-lock state transitions and failure recovery.
3. **C-07:** Reload boundary and combined Undo/Redo history semantics.

After those, **C-08** checks addresses/coverage/traceability and **C-09** records the `#CTRCT → #LOGIC` handoff. S-08 remains a Code-stage test.

**No deferred Flowchart scope was reopened. No CIC, self-validation or approval gate was introduced.**
