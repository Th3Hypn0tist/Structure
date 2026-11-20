# Structure CW — current-release CTRCT resolution: C-04, C-06, C-07

**Date:** 2026-11-20  
**Baseline:** `433b9a4b0505618c1a0b3a4d21a54e621ac25b23`  
**Status:** Current-release contract engineering resolutions, not claims of implemented runtime behavior or historical user quotations.  
**Authority:** Existing CTRCT property identities and pinned CW semantics. This review is a nonnormative explanation; the reconciled current-release decisions are carried in the existing owner-scoped CTRCT Data requirement values.

## C-04 — overlapping DAG hierarchy coverage

Source: PR-001/005/022, NV-009/010/013, SC-011/012, LY-017, Q50/Q53.

Given explicit eligible parent links `A→C`, `B→C`, `C→D`:

1. Determine parentless roots solely from accepted canonical hierarchy relations. There are two roots: **A and B**.
2. Maintain exactly **one projection per distinct parentless root**, not one extra projection per possible path or visual occurrence.
3. Each root projection has a derived reachability/route coverage set. **C and D belong to both root projections' reachable coverage**, but each has only **one canonical Entity identity** and each hierarchy Link exists canonically once. A membership reference is not an Entity/Link copy.
4. Any necessary multiple visual occurrences are derived and keyed to their explicit route context. They are not independently authoritative, cannot cause a second projection of a root, and may be read-only-collapsed only on exact canonical Entity identity.
5. Selecting D along `A→C→D` records the route context: Parent/up moves D→C→A. Selecting D along `B→C→D` moves D→C→B. If selection is canonical-ID-only without an unambiguous active route, do not guess a predecessor from geometry or render order: require explicit route activation.
6. Root/projection membership changes only from accepted CW relation revisions. Nonhierarchy Link overlays do not imply parenthood. A presentation spanning forest can assist layout but is not canonical graph authority.
7. A cyclic/rootless invalid input cannot be assigned a fabricated root. Preserve canonical relations and report the unresolved projection condition; do not hide/delete entities to satisfy coverage.

**Not fixed here:** exact geometry/overlap/edge routing and render placement choices, which are presentation-only #LOGIC/Code work constrained by LY-017. This resolution defines deterministic semantic routing and projection coverage, not pixel coordinates.

## C-06 — writer-lock terminal lifecycle and failed switch

Source: BD-012/013/014, FI-011, RS-002/003, FI-004/013. Exclusive edit-open and parallel read-only access remain unchanged.

| Operation | Required observable result |
| --- | --- |
| Open for edit | Acquire own exclusive reservation before any CW write; if owned elsewhere, read-only still works. |
| Successful A→B | Atomically activate B and new projection source; if B is reserved elsewhere but readable, use read-only; invalidate stale A edit intents; release **only own** A reservation. |
| Failed A→B | Keep active source A, accepted revision, valid A edits and A reservation; rollback only this session's tentative B resources/reservation. |
| Graceful Close/shutdown | Invalidate pending intents and release only this session's owned CW reservation; accepted CW edits were already autocommitted. |
| Crash / stale reservation | No releasing another living owner's reservation. Recover only upon verified expiry/death, with fencing/atomic exclusivity so a stale writer cannot commit. |

Physical lease, OS-file lock, brokered lock and crash detection timeout are implementation choices, not new canonical semantics. Exclusive writer + expected revision guards remain mandatory on each CW commit.

## C-07 — combined Undo/Redo history on Reload and source switching

Source: RS-008/009/010, FI-006/007/011, PR-019/022, RS-003, Q48–Q52.

- **One visible ordered session action history** contains both canonical CW-revision-changing actions and session-only projection actions; these retain their distinct state owners.
- CW Undo/Redo is a **new atomic accepted CW revision** subject to the current writer reservation and expected revision; it is never a raw stale replay.
- Projection-only Remove/Undo/Redo is a session state transition only. It does not create a CW revision, permanent hidden root or copied Entity.
- **After a successful Reload/Open/source switch, discard stale Undo and Redo command entries and start a new session history epoch.** Existing accepted CW revisions are unaffected. On Reload, rebuild root projections from accepted CW; no hidden projection removal marker survives.
- **Failed/canceled Reload** leaves old CW, current projections and valid history intact. Failed source switching likewise does not install a new history epoch.
- Personal **ProjectionSpace persistence is separate** (PR-019): do not delete or treat it as a durable command history journal. Do not silently erase personalized layout settings when resetting undo actions.

This is a conservative current-release engineering resolution of formerly unspecified history persistence. Tests of actual behavior belong to the Code stage, not a new validate/self-approval phase.

## Boundaries / unchanged artifacts

- No requirement identity, owner-local Property ID, Link identity, source provenance or current/next-version scope has been removed or renamed.
- All 26 Flowchart-related requirements plus UI-020 remain deferred.
- Historical DOC mirrors are retained as source snapshots; new current-release reconciliations are recorded in owner CTRCT requirement values, not written over the historical provenance evidence.
- No self-validation/approval gate, CIC stage or new CW Ruleset is introduced.

**Next:** C-08 structure/provenance/scope checks; C-09 handoff; then #LOGIC authoring.
