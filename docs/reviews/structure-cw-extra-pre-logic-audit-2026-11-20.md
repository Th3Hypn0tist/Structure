# Structure CW — extra pre-#LOGIC audit (C-10)

**Date:** 2026-11-20  
**Branch:** `structure-cw-ctrct-v1`  
**Inspected HEAD before corrective edit:** `d82f5467003d363d860c4008aab55dd5edd2ff71`  
**Scope:** read-only semantic/structural diagnostics of current-release #DOC/#CTRCT, plus the non-semantic model-root shape normalization documented below. **Not a new release stage, CW Ruleset, normative specification change, user approval, or claim of an executed official CW package validator.**

## Evidence and checks

Authoritative source: live GitHub repository at the inspected commit, local `CW/Structure/Format/{CCF,CW,DR}.json`, `Format/NodeTypes/`, `Model/model.cw`, 63 Model shards, DOC assets, current `goals.md`, earlier reviews. Cross-checked the CW public repository's `linter/cw_package_validate.py` source and its `Examples/Ultralight_CMS/Model/model.cw` fixture for interpretation of the model manifest.

| Check | Result |
| --- | --- |
| Current release stages | **4**: #DOC → #CTRCT → #LOGIC → Code; no other stage |
| Git tree / model manifest closure | **63** declared shards, **63** actual Model .cw shards, **0** unlisted/missing |
| Entity family registry | ABS, CTRCT, DOC, LOGIC registered; 21 ABS + 21 CTRCT + 21 DOC Model Entities; LOGIC model Entities **not yet authored** |
| Current CTRCT requirements | **351 distinct identities**, **321 in scope, 27 deferred, 2 ingress-only, 1 historical-only** |
| Cross-shard requirement identity | No duplicate requirement IDs detected |
| DOC mirrors | 20 functional DOC catalogs: **351/351** matching requirement identity, canonical Entity/Property address and DOC evidence; 21 DOC shard asset references follow the required owner-encoded JSON paths |
| CTRCT links | **160** canonical prerequisite Links with **320** resolved endpoint references |
| Link direction and declarer | All **160** Links declare their consumer CTRCT Entity as owner and use provider→consumer direction |
| Link Ruleset consistency | All 20 CTRCT groups: property Ruleset resolution, Property type match, mandatory Link/Property fields and `dependency` LinkType match checked; **no mismatch detected** |
| Graph duplicate pairs / cycles | None detected in reviewed prerequisite DAG |
| Deferred provider needed by current-scope consumer | **0** |
| Flowchart activation | All 20 FL + 6 other specialist requirements correctly deferred; UI-020 separately deferred |
| Runtime/GUI/editor behavior | **Not executed**, no conformance claim |
| Official CW package validator | **Not executed**; source inspected and targeted matching checks performed, but package bytes were not available as a complete local checkout in the execution environment |

The checks above inspect the published GitHub source; they are stronger than simple ID-count comparisons, but are **not** a substitute for executing the repository's full official package validator.

## Finding X-01 — Model root vs generic CCF contract shape

The **pinned CCF 2.5.0** `contract_shape` declares:
- `scope` required, containing `owns` and `does_not_own`;
- `gaps[].{gap_id,type,status}` required, with status in `open|resolved|accepted_unknown`;
- `prose.{summary,notes}` required.

Before this audit `Model/model.cw` lacked `scope` and `prose.notes`, and its sole gap used `id` plus a descriptive status `intentional_incomplete` instead of the declared gap shape.

**Resolution in this commit:** provide explicit current-release `scope`, preserve the exact existing gap identity as `gap_id=GAP_LOGIC_STAGE`, set status `open`, retain the original descriptive status in gap metadata, and supply explanatory `prose.notes`. The update preserves all Model shard entries and does not change any Entity, Property, Link, requirement scope or format Ruleset.

**Important nuance:** The upstream `Examples/Ultralight_CMS/Model/model.cw` reference manifest likewise lacks generic `scope` and `prose.notes`; the current official package linter does not enforce all generic `CCF.contract_shape` fields. Therefore this was an internal contract-shape **consistency improvement**, **not** evidence the pre-edit package would have failed the official validator.

## Finding X-02 — Existing CCF format-version reference inconsistency (not changed)

The local CCF has `version = 2.5.0`, while `contract_shape.format.format_version = "2.1"`. The Structure Model manifest uses `format.format_version = "2.5.0"`. The public CW Ultralight_CMS reference displays the same generic contract-shape vs manifest-version distinction, and the current package linter checks the manifest version against **`ccf.version`**, not `contract_shape.format.format_version`.

Do **not** silently edit package-pinned `Format/CCF.json` or override the upstream format based on this observation. The discrepancy needs resolution in the CW specification's intended interpretation if a future strict generic CCF structural validator treats those fields as the same rule. There is no evidence here of a failing *current* package-validator check.

## Finding X-03 — Legacy model identity string retained intentionally

`Model/model.cw.identity.id` is still `STRUCTURE_DC_TEMP_CW` while the program is described as a clean Structure rebuild. This may be legacy naming but the canonical root identity may be externally referenced (including by personal ProjectionSpace). **Do not rename** it automatically; an identity change is potentially semantic. It does **not** resurrect the old dc-temp implementation as source authority.

## Finding X-04 — Historical wording vs live reconciled CTRCT statements

Historical `Assets/DOC/` catalogs preserve original source prose. Subsequent contract reconciliations live under existing owner CTRCT requirement Properties. Their wording may intentionally differ. Matching mirrored identity/provenance does not prove word-for-word textual equality with later decisions; DOC is an evidence snapshot, not parallel authority.

## Pre-#LOGIC disposition

- **No newly verified fatal current-scope graph, Ruleset, owner-address or deferred Flowchart defect** emerged in these source-level checks.
- The model-root generic CCF shape was reconciled conservatively without changing its canonical Entity/Property contents.
- The local CCF/version discrepancy and the legacy Model root ID remain **documented**, not silently fixed or reclassified as blockers.
- `#LOGIC` may proceed under `goals.md`. Do **not** claim the entire package `READY` or `approved` until an appropriate engineering validation actually provides that evidence; this does not add a self-validation or approval stage.
- The existing developer diagnostic command remains `python /path/to/CW/linter/cw_package_validate.py CW/Structure --json`, to be run in a local checkout when available, alongside ordinary tests.

**Next task:** `L-01`.
