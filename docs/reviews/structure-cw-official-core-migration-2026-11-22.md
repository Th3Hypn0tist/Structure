# Structure — official CW Core v1.4.0 migration (C-12)

**Date:** 2026-11-22  
**Branch:** `structure-cw-ctrct-v1`  
**Parent revision:** `f49bc8000b6e3f152cab5de7031a70d125a0027d`  
**Authoritative specifications:** immutable CW commit `a932bb947d47f90a5f6d87ad0221f9382adcdf5b`, `spec_sets/CW_CORE_v1.4.0.json`; CCF 2.6.0, NodeTypes 1.19.0 and Rulesets 4.2.0. No Structure-local Format interpretation.

## Canonical migration applied

Exactly **63** existing Model Entity shards changed; canonical `Entity.id` and manifest shard identity/path entries remain unchanged.

| Former example construct | New official CW Core representation | Cardinality |
| --- | --- | ---: |
| `Entity.entity_type_ref: ABS` | `abs` | 21 |
| `Entity.entity_type_ref: CTRCT` | `contract` | 21 |
| `Entity.entity_type_ref: DOC` | `doc` | 21 |
| CTRCT `MEMBERS` Property | Entity-root `members` array, retaining all original target refs exactly | 21 |
| ABS `MEMBERS` Property | Explicit canonical generic Link Properties under each ABS owner, each using `link_type_ref = owning #ABS Entity.id` and explicit parent/child refs | 62 |
| DOC `MEMBERS` Property | Generic literal `documentation_reference` Link Properties owned by the relevant DOC Entity | 42 |
| DOC `ASSET` Property | Same owner-local Property ID `ASSET`, now official `property_type_ref: file` / `RULESET_FILE`; `value.filename` points to unchanged DOC JSON Asset | 21 |
| DOC `REPRESENTATION` Property | Removed as unsupported Core Ruleset; former `representation_type_ref` retained as **nonauthoritative migration metadata** on corresponding FILE Property | 21 |
| CTRCT requirement `RULESET_DATA` | Preserved with original owner-local ID and data value | 351 |
| CTRCT `dependency` Links | Preserved with original owner-local ID, declarer and both explicit endpoint addresses | 160 |

### Relation semantics and no-double-truth policy

The official `RULESET_LINK` provides two distinct selector modes:

- A selector beginning with `#` selects an **existing canonical topology Entity**; `parent_ref → child_ref` is *hierarchy within that topology only*. Thus ABS grouping was made explicit as ABS-topology hierarchy, not hidden in filenames.
- The literal `documentation_reference` is an **open relation name**, not a new specialized Ruleset. It supplies explicit DOC→target navigation without claiming a new prescribed type, execution or Contract scope.

The existing `RULESET_LINK_DEPENDENCY` is specialized and **non-executable**: provider/dependency → dependent. Every original prerequisite Link remains distinct from the new ABS/DOC reference Links.

The old DOC Asset content remains opaque; file representation properties link to existing document payloads but do **not** derive machine semantics from their names.

## Verification performed before committing

- Confirmed via Git tree comparison that the staged migration changes **exactly 63 existing Model .cw Entity shards**; no old Entity shard deleted and no new Entity identity introduced.
- Inspected all staged Entity records directly by blob SHA in the Git object tree: `abs`, `contract`, `doc` NodeType fields present; all 21 Contract Entity-level `members` fields present.
- Inspected rule/property migrations for all staged shards: legacy `RULESET_MEMBERS`, `RULESET_ASSET`, `RULESET_REPRESENTATION` **no longer appear as active Property Rulesets**.
- Verified every DOC has one FILE representation of an unchanged JSON Asset, and all 20 functional DOC catalogs remain source evidence.
- Source-level invariant diagnostic added in `scripts/check_structure_cw_migration.py`, expected to check canonical identity uniqueness, 351 requirement IDs, 160 original dependency Links, 62 ABS topology Links, 42 DOC reference Links, 21 file refs, DOC evidence and source-scope counts.
- **The official CW Core specification lint and model validator have not yet executed at the time of writing this migration record.** They are configured by `.github/workflows/structure-cw-official.yml`, with the official repository and its immutable set/manifest blob hashes. Mark C-13 complete only upon inspecting their actual result, not from this migration.

## Remaining work

1. **C-13**: Observe the workflow execution; record actual `cw_spec_lint.py` and `cw_validate.py` findings, resolve any official incompatibilities, and document READY/UNREADY/INVALID_MODEL precisely.
2. **L-01**: After the official checks, author `#LOGIC` using the official `code` NodeType and pinned Rulesets. No extra validation/approval release stage is created.

The Model remains `unlocked` while semantics are completed. This migration changes canonical representation intentionally; it is not a claim that legacy ABS membership and new topology semantics are universally interchangeable beyond this explicitly modeled Structure use case.


## C-13 first execution attempt (2026-11-22)

- **Workflow:** [Structure CW — official Core 1.4.0, run 45005622412](https://github.com/Th3Hypn0tist/Structure/actions/runs/45005622412)
- **Commit:** `e9cd8e2c24b7d8bab0fe6f30355579e8131750a4`.
- **GitHub-reported result:** `status=completed`, `conclusion=failure`; job `cw-official` (ID `137156451191`) ended in failure.
- **Execution evidence:** job's `steps` list was `null`/empty and downloading its log returned HTTP 404. This does **not** establish that `cw_spec_lint.py`, migration script or `cw_validate.py` actually ran.
- **Interpretation:** execution infrastructure/setup failure **or other pre-step failure not diagnosable from available GitHub response**. No identified `INVALID_SPECIFICATION` or `INVALID_MODEL` finding and **no passing conformance result**.
- **Action:** C-13 remains pending. The workflow commands can be run with Python standard library in any environment with a checkout of Structure and immutable CW at `a932bb947d47f90a5f6d87ad0221f9382adcdf5b`.

No self-validation or approval release stage was introduced; this is a normal engineering diagnostic within #CTRCT.
