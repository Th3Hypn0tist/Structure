# Structure CW — CTRCT consistency review, pass 1

**Date:** 2026-11-18  
**Repository:** `Th3Hypn0tist/Structure`  
**Branch at audit:** `structure-cw-ctrct-v1`  
**Audited HEAD:** `c9238dd16ff4984e8c39d80f4ac922dffcccb695`  
**Classification:** Non-normative review evidence. **NOT** a contract approval, requirement, semantic source, validator result, or implementation assertion.

## Scope and inventory

Reviewed the existing 20 functional `Model/CTRCT/Structure/*.cw` shards against their 20 `Assets/DOC/%23DOC%3AStructure%3A*.json` mirrors, plus the root model manifest, Core architecture rules and pinned package format reference.

The package declares 63 Entities (21 ABS / 21 CTRCT / 21 DOC), CCF **2.5.0**, DR **4.4.0-reference**, CW package format **2.1.0-reference**, and `specification_ref = LOCAL_FORMAT:Format`. The older externally attached CCF 2.4.2 / DR 3.11.0 artifacts must not be substituted for this package's declared format.

| Area | Requirements | Area | Requirements |
|---|---:|---|---:|
| AN | 16 | BA | 10 |
| BD | 14 | EN | 15 |
| EV | 19 | FI | 15 |
| FL | 20 | HG | 24 |
| LK | 31 | LY | 20 |
| NF | 11 | NV | 16 |
| PP | 16 | PR | 22 |
| RS | 15 | SC | 19 |
| SE | 18 | ST | 9 |
| TO | 21 | UI | 20 |
| **Total** | **351** | | |

### Verified structural checks

- **351/351** unique requirement IDs; each property ID matches the `REQ_<GROUP>_<NNN>` form and each `doc_evidence` pair resolves to its expected group and clause ID.
- All 351 `structure_requirement` values contain the audited required fields: ID, name, scope, specification status, trigger/input, behavior/output, critical constraints, acceptance observation, functional owner, UI location/status, source references, implementation status, and DOC evidence.
- **351/351** DOC clause identities match their canonical CTRCT targets, including the group, requirement ID, source-address arrays and claimed per-group counts.
- Across the 20 functional CTRCT Entities: **351 Data Properties + 20 MEMBERS Properties + 0 canonical Link Properties**. This is an inventory finding, not by itself an assertion that the model is invalid.
- The 351 requirements contain **1,704 source-reference records**. This check counts and compares recorded provenance addresses; it does **not** independently verify the historical source files or their JSON pointers.
- Review-state split: **234** `CTRCT_DERIVATION_DRAFT`, **117** `CTRCT_RECONCILIATION_DRAFT`. There are **124** DOC clauses containing a `decision_reconciliation_review`; the extra seven are deliberately recorded as *already aligned* with existing current rules, rather than being newly reconciled.
- Those seven alignment-only cases are `EN-004`, `NV-005`, `PR-005`, `SC-004`, `SC-012`, `SC-015`, and `UI-016`. Their current CTRCT content agrees with the corresponding current DOC account; **do not** relabel them as reconciliation drafts just to make the flags identical.
- Scope split: **345 in scope**, **1 historical optional**, **2 historical reference only**, **2 ingress compatibility only**, **1 deferred**. Specifically: `FL-016`, `FL-017`, `HG-018`, `PR-009`, `TO-019`, `UI-020`.
- Every requirement presently carries `implementation_status = not_reverified_for_dc_temp`. This review makes no claim about browser/runtime conformance.

### Substantive cross-scope review and unresolved findings

**F-01 — Requirement dependencies are not canonical yet (high, modeling completeness).** The 20 functional CTRCT shards contain no canonical Link Properties between requirement Data Properties. Their `contract_decision_reconciliation.review_basis` fields include many cross-requirement references such as `LK-011`, `RS-004`, and `PR-001`, but those are documentation, not typed, resolvable dependency edges. Before asserting machine-checkable CTRCT dependency completeness, decide which cross-requirement relations actually require canonical `dependency` Links and bind them by explicit owner-scoped Property addresses. **Do not** synthesize relations from prose or create duplicate requirement Properties. DR's `dependency` Link is structural, not an execution primitive.

**F-02 — Flowchart / StateBind profile resolution is not pinned in the package format (high, dependency gap for in-scope authoring).** `FL-002`, `FL-005`–`FL-013`, `FL-004`, `ST-005`, and `LK-016` refer to explicit `node_flow_type`, branch/port profiles, or StateBind-compatible Rulesets. The local `Format/DR.json`, `Format/CCF.json` and `Format/CW.json` have no definitions named `node_flow_type` or `StateBind`; `Format/DR.json.link_types` lists only dependency and Event/Effect/Function links, with no `state_bind` or `flow` LinkType. The current wording often conditions behavior on *an applicable explicit profile/Ruleset*, so the absence is **not** a reason to invent the missing semantics or pronounce every existing CTRCT invalid. It is an explicit prerequisite/capability gap before executable or deterministic authoring claims can be accepted.

**F-03 — CW writer-lock terminal lifecycle is intentionally open (medium, implementation contract gap).** `BD-012` establishes exclusive reservation at edit-open; `BD-013` allows readers; `BD-014` requires release on successful active-source switch but expressly leaves close, shutdown, crash and failed switch unresolved. `FI-011` depends on these lifecycle boundaries. Preserve these as open design questions rather than inventing lock recovery behavior.

**F-04 — Combined Undo/Redo presentation history is not fully specified (medium, persistence boundary).** `RS-008`–`RS-010` require a single user-visible history across canonical CW commits and session projection-only operations, while explicitly leaving history persistence over Reload and the physical history/revision storage scheme undecided. `PR-002`, `PR-022`, `FI-006`, and `RS-013` consistently distinguish session-only removal from CW mutation. Do not introduce a permanent hidden-projection marker or equate ProjectionSpace revisions with CW revisions.

**F-05 — Package opaque-content round-trip remains an acceptance-evidence gap (medium, testing).** `FI-010` and `RS-015` require unknown/opaque assets to survive save/reload/round-trip; `FI-010` explicitly records round-trip proof as open. This needs test evidence, not an invented semantic rule.

**F-06 — Existing review provenance is not equivalent to an accepted contract (medium, governance).** All modeled functional CTRCT Entities and requirement Properties are `unlocked`; the 20 DOC mirrors remain `DRAFT_DOC_SOURCE_MIRROR_NOT_APPROVED` with approval flags false. Recorded phrases such as `user_confirmed`, `locked`, or `aligned_with_current_decision` describe source-decision history, not present canonical lock or package validator success. Original historical handover files were not re-fetched in this pass.

### Cross-boundary alignments retained

- `PR-001/002/005/010/022` + `FI-006/008`: one projection per parentless hierarchy chain; temporary session Remove is an explicit exception to currently visible coverage, and Open/Reload reconstructs the projection without creating canonical duplicates.
- `PR-013/019` + `FI-004/009` + `RS-012/013/014` + `LY-001/009/019`: authored Entity Transform changes produce CW revisions; presentation layout changes belong to ProjectionSpace; previews do neither.
- `BD-003/004` + `LK-011/013` + `PP-003/016` + `ST-002/004/008`: Property addresses are owner-scoped, Link declarer differs from endpoint orientation, and VALUE visual targets are not additional canonical identities.
- `TO-001/013` + `PR-007/008/009`: StructureTree remains 3D-only, while other 2D layout grammars do not redefine StructureTree.
- `SC-004/012/015` + `SE-011/012` + `PR-005`: a shared scene, explicit 3D pick priority and read-only exact-identity occurrence collapse preserve canonical identity.
- `FL-003/009/017` + `EV-019` + root `LOGIC_AUTHORITY`: Flowchart is presentation/authoring, not a new runtime. Actual program semantics, dependencies and causalities belong to the CW Ruleset-governed `#LOGIC` stage; they must not be inferred from diagram geometry.

### Gate to the next phase

1. Resolve or explicitly defer F-01 and F-02, without guessing new requirements or changing historical source intent.
2. Keep F-03/F-04 as named, testable open contract boundaries until an actual design decision exists; do not silently fill them.
3. Resolve provenance and acceptance evidence separately from structural data completeness.
4. Run available package validators and targeted checks iteratively as **development diagnostics**, not as final CW approval gates. The user clarified on 2026-11-18 that the final CW acceptance happens only **after the new Structure implementation is complete, operational, and able to validate the exact CW it was built from itself**. Keep the design CW `unlocked` until this end-to-end self-validation and explicit approval.
5. Proceed from the unlocked CTRCT into `#LOGIC`: explicitly model program semantics, dependencies and causalities with the pinned CW Rulesets, then build Structure iteratively. `Function.logic` is NOT an independent mandatory phase, nor a substitute for `#LOGIC`. Do not invent a new NodeType, Ruleset or implementation semantics. Structural preflights are useful but are not final approval.

**No requirements added, removed, renumbered, silently rewritten, or approved in this review.**

### Correction recorded 2026-11-18

The earlier report's use of `Function.logic` as the next stage or sole authority was incorrect and superseded by the author's correction: **`#DOC → #CTRCT → #LOGIC → CODE → working Structure → Structure loads/validates its source CW → final approval → approved`**. `#LOGIC` is specified by the existing CW Rulesets and contains actual program semantics, dependencies and causalities. Existing CTRCT structural dependency Links describe requirement prerequisites only. The two demonstration `Function.logic` predicates that were added under ABS/PR and ABS/RS have been removed; they were not user-authorized replacements for `#LOGIC`.
