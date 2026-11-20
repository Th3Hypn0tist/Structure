# Structure CW — #CTRCT → #LOGIC implementation handoff

**Date:** 2026-11-20  
**Source baseline:** `1b94667fb36a3a21b26ae9b0fc3cc0085d53b4cb`, branch `structure-cw-ctrct-v1`  
**Authority:** Current-release engineering handoff **without** a new CW Ruleset, stage, lifecycle approval, or claim of runtime conformance. Release scope: root [goals.md](../../goals.md); work: root [todo.md](../../todo.md).

## Work stages

`#DOC → #CTRCT → #LOGIC → Code`

- Existing #DOC and #CTRCT modeling enables the next stage, **#LOGIC**.
- Contract prerequisite Links in #CTRCT do **not** express function calls, execution order, runtime causality or program semantics.
- #LOGIC must use the existing package-pinned CW NodeTypes/Rulesets; no new Function.logic stage.
- Flowchart is excluded **in full** from this release: 26 specialized requirements, plus previously deferred UI-020.
- CIC, Structure self-validation and a separate final approval/approved phase are **not** release stages.

## C-08 diagnostic results — read from live branch after C-04/C-06/C-07

Checked **all 20** functional CTRCT Entity shards and their **20 exact DOC clause mirror catalogs**.

| Check | Observed result |
| --- | --- |
| Distinct owner-local requirement Properties | **351**, no repeated requirement identity |
| Current scope | **321** `in_scope`, **27** `deferred`, **2** `ingress_compatibility_only`, **1** `historical_reference_only` |
| DOC clauses | **351/351** exact requirement ID, owner Entity/Property address and `doc_evidence` pairing resolved; all 20 clause counts match |
| Dependency Link Properties | **160** in 20 CTRCT shards |
| Dependency endpoints | **160/160** source pairs and target pairs resolve (**320** endpoint references) |
| Owner-local Property address collision | None detected |
| Dependency duplicate pairs | None detected |
| Dependency cycle check | No cycle detected in reviewed **162-node** dependency subgraph |
| Deferred Flowchart requirements mistakenly marked active | None |
| Deferred-provider → active-consumer Links | None |
| Current Ruleset/NodeType semantic/runtime validation | **Not run**; these checks are targeted structural diagnostics |

**Provenance boundary:** Historical DOC mirror content remains the faithful original source snapshot; current-release decisions live in owner `#CTRCT` reconciliation fields and review records. No 351 canonical IDs or 160 Link Properties changed during C-08.

## Current-scope contract decisions now available for #LOGIC

| Topic | Requirement refs | Current-release behavior |
| --- | --- | --- |
| Physical navigation keys | HG-021 / NV-009/010/015 | ArrowUp maps to abstract Child/down, ArrowDown maps to Parent/up; only with canvas navigation focus. |
| Name-only Entity draft | HG-014 | A `null` Entity NodeType may be a transient draft, not a committed canonical Entity; select a valid pinned NodeType before commit. |
| Multi-parent projection overlap | PR-001/005/022, NV-013, LY-017 | One root projection per distinct parentless canonical root; explicit reachability coverage may overlap; route context chooses predecessor; no identity copies, hidden parent inference or extra root projection. |
| Working Topology selector | TO-006 | Conditional historical UI; no mandatory independent selector inferred for this release. |
| Writer reservations | BD-012/013/014, FI-011 | Exclusive single writer, concurrent read-only; failed source switch preserves A and rolls back tentative B; successful switch releases own A reservation; graceful close releases own lock; crash recovery requires verified expiration/death and fencing. |
| Reload/history | RS-008/009/010, FI-006/007 | Unified visible session Undo/Redo over distinct CW vs session-only operations; successful Reload or source switch starts a fresh history epoch, accepted CW revisions persist; failed Reload keeps old history; personal ProjectionSpace remains independent. |

## #LOGIC work boundaries

1. **L-01:** Add canonical #LOGIC identities and properly registered model shards with the existing `Format/NodeTypes/LOGIC/index.cwn`. Design identities must be explicit, not inferred from source file paths. Start with implementation responsibilities and refine into one accepted code-file Entity per actual implementation source file during Code if the CW Constitution requires it.
2. **L-02:** Trace current in-scope CTRCT operations to logic entities and Properties without duplicating requirements or creating a one-requirement-per-function pseudo-model.
3. **L-03…L-06:** Model real state transitions, inputs, outputs, Events, Functions, Effects and causal Links with exact pinned semantic Rulesets. Explicitly distinguish source identity, revision and lock ownership from ProjectionSpace and rendered occurrence state.
4. **L-07:** Diagnostic coverage check of LOGIC vs 321 active requirements and the canonical Model manifest. Do not invent implementation meaning for 27 deferred requirements.
5. **Code:** Real implementation plus normal engineering tests, including S-08 opaque members (FI-010/RS-015) and cross-projection Link (LK-021/NF-007) round trips. No independent self-validation/approval pipeline.

## Remaining engineering uncertainties (not blockers for #LOGIC authoring)

- Exact GPU/scene geometry and derived layout spanning-tree choices are subordinate to the explicit DAG route/identity rules; no visual path may establish semantic hierarchy.
- Physical writer-lock choice, crash liveness/fencing mechanism and bounded stale recovery are platform design within the BD/FI contracts; **never allow dual live writers**.
- Persistent ProjectionSpace file/storage encoding is separate from the ephemeral Undo/Redo command history; keep those owners distinct.
- End-to-end round trips and UI behavior must be proven in Code, not assumed complete from requirements prose.
- Any newly discovered **normative** ambiguity must be addressed at its owner CTRCT requirement; do not silently substitute helper code or historical audit suggestions.

**Handoff outcome:** scoped #CTRCT planning issues handled, structural diagnostic checks passed, move to **#LOGIC**. No claim that the entire package is formally validated, locked, `approved`, or executable.
