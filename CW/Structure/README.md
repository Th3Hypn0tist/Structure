# Structure CW — v0.1.0 (CW-first)

This is the **canonical design model** for Structure's clean rebuild, not an implementation.

- **63 canonical Entities**: 21 `#ABS`, 21 `#CTRCT`, and 21 `#DOC`.
- **351 structured operation requirements**, stored as owner-local Data Properties exactly once, in corresponding `#CTRCT` Entities.
- **160 canonical structural `dependency` Links between existing CTRCT requirements** (reviewed subset; these are requirement prerequisites, **not** executable dependencies or causalities).
- **`#LOGIC` is the next semantic stage**, governed by the existing CW Rulesets. It carries actual program semantics, dependencies and causalities; it is **not** a stage named `Function.logic`. Do not invent a separate LOGIC NodeType or Ruleset.
- `#ABS` contains **clarifying abstractions** (*selventävät abstraktiot*), not merely grouping containers. They clarify the modeled structure without duplicating canonical requirements, program semantics, or documentation.
- No invented `#FILE` implementation identities before code exists.
- `#DOC` is a documented explanation scope, never a second normative authority.
- One source of truth. Many topologies. No duplicate semantic records.

### Format

Format/ is copied from the public CW project's self-contained reference package `Examples/Ultralight_CMS` (CCF 2.5.0; DR 4.4.0-reference), with only `primary_family_ref` set to `#ABS` for this design-first model. The model's specification_ref is `LOCAL_FORMAT:Format`.

### Development sequence

`#DOC → #CTRCT → #LOGIC → Code → CIC → Structure loads and validates its own source CW → final approval → approved`.

The `#LOGIC` stage models the software's operative semantics, including dependencies and causalities, using the already-defined CW Rulesets. Contract-to-contract prerequisite relations do not substitute for this stage. Do not automatically derive runtime execution from presentation geometry or requirement-reference prose.

### Conformance status

The model is **unlocked** and has passed preliminary structural inventory checks (manifest closure, local Property uniqueness, exact member references, requirement coverage). This is a design-and-implementation source, **not** a pre-approved contract. The final acceptance gate is intentionally **self-hosted**: after Structure is implemented and works, Structure must load, interpret, project and verify the same CW package from which its implementation was derived. Only then may the canonical CW be considered for `approved` status. Preliminary external package checks and tests can be run throughout development, but **cannot** confer final approval or block proceeding to `#LOGIC` and implementation merely for lack of post-implementation self-validation. The separate operation catalog remains traceable via each requirement's source_references.

To validate with a local checkout of `Th3Hypn0tist/CW`:

```bash
python /path/to/CW/linter/cw_package_validate.py CW/Structure --json
```

**Important:** The CW remains the canonical design source during implementation. Historical dc-temp runtime/application code does not become semantic authority. The new Structure implementation is developed separately and then tested against this exact CW; `approved` is reserved for the completed, working, self-validating Structure.
