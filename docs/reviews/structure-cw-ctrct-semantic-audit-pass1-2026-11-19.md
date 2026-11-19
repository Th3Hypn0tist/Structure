# Structure CW — CTRCT semantic consistency and coverage, pass 1

**Date:** 2026-11-19  
**Branch:** `structure-cw-ctrct-v1`  
**Source HEAD at review:** `3e2a7b0d525cb46987294efc67e0c7b0691b0f70`  
**Authority:** NON-NORMATIVE review evidence. **This document is not a CW Ruleset, a contract amendment, a decision from the user, a validator certificate, or an approval.**

## Scope and methodological boundary

Read all **20** functional `Model/CTRCT/Structure/*.cw` shards, covering **351** distinct requirement Data Properties and **132** explicit `dependency` Link Properties. Re-read their **20** `Assets/DOC/%23DOC%3AStructure%3A*.json` mirrored clause catalogs and confirmed **351/351** DOC-to-CTRCT target addresses, requirement identities, recorded provenance arrays and `doc_evidence` pairs agree. No DOC or CTRCT approval flags are true. Examined package-local CCF 2.5.0 / DR 4.4.0-reference / CW 2.1.0-reference plus the CW Constitution where relevant.

The similarity screening compared **61,425** pairs of requirement summaries to locate potential repeated intent. It is an automated *candidate finder*, not proof of semantic equivalence. Historical handover originals behind the DOC mirrors and external implementation code were **not** independently verified. No runtime/self-validation has been performed.

Of 351 requirements, **141** currently participate in at least one explicitly modeled prerequisite Link and **210** have no such link. An unlinked requirement is **not** intrinsically incomplete: independent requirements are allowed, and descriptive references must not be converted automatically into dependencies.

## Findings requiring explicit design/evidence resolution

### S-01 — Historical arrow-key mapping vs abstract Parent/up and Child/down (HIGH, potential conflict)

- `HG-021` directly states **Up → child, Down → parent** (historical physical keyboard map; status includes superseded-implementation caveat).
- `NV-009` defines **Parent/up** and `NV-010` **Child/down** as abstract navigation actions. The latter two do not unambiguously bind hardware Up/Down keys in their current triggers.
- This creates a **mapping collision risk**, but is *not yet proven* to be a contradiction of two hardware key mappings. The authoring model must keep abstract traversal direction separate from input binding and explicitly reconcile the older binding before shipping keyboard behavior.
- **Do not silently rewrite `HG-021`, reverse a key map, or add causal dependencies to imply a key choice.** DOC/HG and DOC/NV preserve different historical source contexts.
- Acceptance evidence later: with active route `A→C→D`, actual Up/Down bindings execute only the selected map; the parent action returns `C` from `D` while retaining route context; editing a text field does not steal arrow keys (`NV-015`).

### S-02 — Existing Flowchart Ruleset: package reference unresolved (HIGH, integration prerequisite; corrected 2026-11-19)

- `FL-002/004/005`, `ST-003/005`, `LK-016`, and related Flowchart/port clauses require explicit `node_flow_type` / StateBind / compatible profile meaning.
- **Author correction (2026-11-19): Flowchart has its own Ruleset.** Flowchart profile, port and managed `flow` / `state_bind` compatibility semantics belong to that Ruleset. Their absence from the pinned package-local generic CW Core `Format/DR.json` does **not** imply the Flowchart Ruleset is missing or must be newly invented.
- The actual **Flowchart Ruleset artifact, immutable version and binding in the Structure package's specification closure have not yet been verified**. This is a reference/integration issue. The historical Flowchart compatibility helper is not normative authority.
- Before claiming complete authoring conformance, resolve and pin the actual existing Flowchart Ruleset without duplicating its rules in CW Core or Structure. A flowchart presentation cannot infer execution semantics from its shape. CW Constitution and the selected, pinned Flowchart Ruleset remain authoritative.
- Acceptance evidence later: an explicit compatible profile yields deterministically allowed ports/targets; without one, Structure does **not** guess a semantic type from shape, label or geometry.

### S-03 — Unbound Entity type at creation (MEDIUM, format-readiness question)

- `HG-014`: creation may begin with a name and `entity_type_ref = null`; must not guess an Entity type.
- Current CCF `contract_shape.entities.item_required` includes `entity_type_ref`; the present inspection does **not** establish whether an explicitly present null reference is acceptable as an intermediate uncommitted draft or as a committed canonical Entity in the pinned NodeType/Ruleset context.
- Reconcile **draft creation state vs committed CW identity and NodeType resolution**. The correct fix is not to force an invented NodeType merely to satisfy a UI form.
- Acceptance evidence later: begin a name-only draft, cancel without CW mutation; attempt commitment under the actual applicable specification and verify whether a still-null type is allowed, rejected or requires explicit completion.

### S-04 — Multi-parent hierarchy projection coverage (MEDIUM, algorithmic under-specification)

- `PR-001/005/022` require one projection per parentless hierarchy chain and no duplicated canonical Entities. `NV-013` preserves active path context through multi-parent traversal; `SC-011/012` allow derived occurrences without canonical duplication.
- For overlapping chains such as `A→C→D` and `B→C→D`, the precise projection-coverage/occurrence association and active route selection need deterministic acceptance evidence. Current text guarantees *identity preservation*, but not a complete partition/overlap algorithm.
- Do not solve by introducing another canonical Entity, projection copy of a complete chain, implicit parent Link, or arbitrary spanning-forest semantic authority.
- Acceptance evidence later: canonical `C` and `D` stay unique, hierarchy Links remain intact, the correct root projections exist, and `Parent/up` follows the selected path in each occurrence context.

### S-05 — Working Topology scope is conditional (MEDIUM, scope-readiness classification)

- `TO-006` is marked `in_scope` but expressly describes an historically planned separate Working Topology selector **if** that control is implemented. `NV-010` also preserves this condition.
- A requirements inventory must not transform `in_scope` into an assertion that the specific selector has been adopted or implemented.
- Acceptance evidence later: Primary Layout, Working Traversal and Rendered Link Layers remain semantically separate. If a Working Topology selector is available, it changes traversal context only; if absent, no unsupported feature is claimed.

### S-06 — Writer-lock lifecycle remains intentionally open (MEDIUM, already recorded)

- `BD-012/013/014` and `FI-011` establish acquisition on editing Open, concurrent read-only access and release on *successful* source switch.
- Close, shutdown, crash and failed-switch rollback/recovery are **not** specified to completion. They must remain explicit open questions, not silent policy inventions.
- Acceptance evidence later: successfully switching A→B releases only the user's A reservation; B locked elsewhere stays read-only. Additional terminal cases require an explicit contract decision.

### S-07 — Unified Undo/Redo across Reload is not specified (MEDIUM, already recorded)

- `RS-008/009/010` define one user-visible history for CW edits and projection-only session operations.
- History retention across Reload, physical history storage, and the scheme for mixed ownership remain unspecified. `PR-022` and `FI-006` explicitly reconstruct projections from CW; that does not prove the history must survive Reload.
- Preserve the distinction between CW revisions and ProjectionSpace/Session history; do not invent a permanent hidden projection flag or unified physical revision schema.

### S-08 — Opaque assets and cross-projection Link round-trip (MEDIUM, evidence gap)

- `FI-010` / `RS-015` preserve unknown package members; `LK-021` / `NF-007` require one canonical cross-projection Link to survive a save/reopen path.
- The contract intent is aligned. Tests are missing; this is **not** evidence that round-trip currently works.
- Acceptance evidence later: byte/identity preservation for opaque assets and stable Link owner/ID/endpoints through save/reload, including two visible hierarchy-root projections.

## Overlap screening: reviewed, not declared duplicates

| Related requirement IDs | Distinction preserved |
|---|---|
| `RS-002` ↔ `FI-013` | Atomic edit commit policy vs file/source publication behavior; an existing explicit dependency relates them. |
| `LY-001` ↔ `HG-019` | Authored Transform + geometry preview vs user gesture contract; existing explicit dependency, not a second transform authority. |
| `FL-001` ↔ `TO-014` | Flowchart projection grammar vs layout grammar selection; shared presentation concepts, no separate semantic model inferred. |
| `AN-012` ↔ `NF-005` ↔ `FL-018` | Orthogonal routing behavior, regression acceptance and Flowchart presentation respectively. Overlap is not proof of duplicate canonical objects. |
| `ST-003` ↔ `FL-004` | Noncanonical visual VALUE targets in two contexts, each ultimately resolves to the actual canonical Property/Link endpoint. |
| `EN-001/002` ↔ `LK-005` | Entity creation and Link gesture can belong to a **single** accepted atomic authoring operation; no second Entity writer. |
| `TO-001` ↔ `PR-008` | One 3D-only StructureTree rule expressed by topology ownership and projection entry. |

No requirement identity was duplicated or identified as conclusively replaceable by an unrelated property merely on text similarity.

## Evidence and authority boundaries

- **CW Constitution**: canonical semantic invariants; `#ABS` is clarifying abstraction, not a mere directory grouping convention. `#DOC` and `#CTRCT` each have their own roles and cannot become duplicate semantic truth.
- **Package-pinned CCF/DR/CW**: actual address, Link Ruleset, NodeType and interpretation semantics. No custom replacement Ruleset or extra NodeType was invented.
- **`#CTRCT`**: machine-addressable, currently `unlocked` contract Data Properties plus structural prerequisite Links. Not executable causal flow.
- **`#LOGIC`**: the later Ruleset-governed program-semantic phase, including actual dependencies and causalities; no `Function.logic` phase is substituted.
- **Final approval**: only after completed, working Structure loads and validates the actual CW that its implementation was built from; diagnostics while developing do not confer `approved`.

## Outcome and next constrained actions

**Structural addressability:** 351/351 mirrored requirements consistent; all 132 existing prerequisite Links were independently checked in the preceding slice; this pass did not mutate the dependency graph.  
**Semantic confidence:** several overlapping intents align under a single canonical authority; S-01 through S-08 remain open/conditional/evidence-pending as classified, with no unauthorized reconciliation.  
**Changes to canonical CW:** **NONE**. No new requirement, Link, approval flag, status, NodeType or Ruleset.

Continue only with evidence-based, necessary contract amendments or explicit user decisions. Before `#LOGIC` authoring, preserve these uncertainties and use the pinned CW specification to determine whether any of them are formal prerequisites. Do not hold final CW approval as an implementation-start gate.
