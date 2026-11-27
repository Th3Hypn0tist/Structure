# Structure

**Current release sequence:** `#DOC → #CTRCT → #LOGIC → Code` — exactly four stages.

Read **[goals.md](goals.md)** for the release scope and the **official CanonicalWireframe specification authority**. Track changes in **[developement/todo.md](developement/todo.md)**.

**CW authority:** the official [Th3Hypn0tist/CW](https://github.com/Th3Hypn0tist/CW), immutable **CW Core v1.4.0** (CCF 2.6.0 / NodeTypes 1.19.0 / Rulesets 4.2.0). Its exact manifest, commit and blob hashes are recorded in `goals.md`.

**Current state:** all **63 canonical Model Entity shards** have been migrated to the **official CW Core v1.4.0 model vocabulary**. The converted model is a candidate; **official validator execution (C-13) remains pending**. Use direct Python tooling in [`scripts/validate_structure_cw.py`](scripts/validate_structure_cw.py) with an immutable official CW checkout; **GitHub Actions is not used**. Track it in [developement/todo.md](developement/todo.md) and the [iteration status log](developement/status.md). Never treat `CW/Structure/Format/` as normative authority.

Flowchart is deferred to the next version; CIC and standalone self-validation/approval are outside the release sequence. Historical observations in [docs/reviews/](docs/reviews/) are not replacement Rulesets.
