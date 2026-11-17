# Structure CW — v0.1.0 (CW-first)

This is the **canonical design model** for Structure's clean rebuild, not an implementation.

- **63 canonical Entities**: 21 `#ABS`, 21 `#CTRCT`, and 21 `#DOC`.
- **351 structured operation requirements**, stored as owner-local Data Properties exactly once, in corresponding `#CTRCT` Entities.
- **2 explicitly modeled Function.logic examples**, under `#ABS:Structure:PR` and `#ABS:Structure:RS`, interpreted by package-local `RULESET_FUNCTION` and `CW_LOGIC_PRIMITIVES`.
- **No `#LOGIC` Entity family.** Logic is the standardized Function.logic primitive Ruleset, not a topology or NodeType.
- No invented `#FILE` implementation identities before code exists.
- `#DOC` is a documented explanation scope, never a second normative authority.
- One source of truth. Many topologies. No duplicate semantic records.

### Format

Format/ is copied from the public CW project's self-contained reference package `Examples/Ultralight_CMS` (CCF 2.5.0; DR 4.4.0-reference), with only `primary_family_ref` set to `#ABS` for this design-first model. The model's specification_ref is `LOCAL_FORMAT:Format`.

### Conformance status

The model is **unlocked** and has passed a structural preflight (manifest closure, local Property uniqueness, exact member references, requirement coverage). Do not call it READY or locked until the authoritative CW package-validator succeeds. The separate operation catalog remains traceable via each requirement's source_references.

To validate with a local checkout of `Th3Hypn0tist/CW`:

```bash
python /path/to/CW/linter/cw_package_validate.py CW/Structure --json
```

**Important:** This is a new model artifact only. No dc-temp runtime/application code belongs here.
