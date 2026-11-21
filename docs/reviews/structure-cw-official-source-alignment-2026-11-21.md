# Structure CW — official source authority correction

**Date:** 2026-11-21  
**Structure branch:** `structure-cw-ctrct-v1`  
**Inspected Structure HEAD:** `7d9da32d03b25724836131acd826e45a1c68ca28`  
**Authority:** The official [Th3Hypn0tist/CW](https://github.com/Th3Hypn0tist/CW) repository; this is a source-alignment and migration audit, not an invented Ruleset or implementation completion claim.

## User decision

**Do not use the local Structure CW definition. Use the official CW specification.**

The local directory `CW/Structure/Format/` was copied from the Ultralight_CMS **example package**. It is not the normative CW Core specification and must not determine semantics, validation readiness or the next #LOGIC model.

## Official immutable specification selection

Repository commit: `a932bb947d47f90a5f6d87ad0221f9382adcdf5b`.

Manifest: `spec_sets/CW_CORE_v1.4.0.json`, blob `827393e8c54913a8865b283476f6ba8c598afe8e`.

| Artifact | Official version | Manifest-pinned blob SHA | Confirmed GitHub blob |
| --- | --- | --- | --- |
| `Canonical_Contract_Format_v2.6.0.json` | CCF 2.6.0 | `e6bc90a1d06542862296ff46ec3c8dc4dacb6fa0` | MATCH |
| `CanonicalWireframe_NodeTypes_v1.19.0.json` | NodeTypes 1.19.0 | `773db9e7bb1cfb2a9cadfe02741d077b18817e38` | MATCH |
| `CanonicalWireframe_Dependency_Rules_v4.2.0.json` | Rulesets 4.2.0 | `e0b077f4b6c3197b65e7a0ceef9115feff5732ff` | MATCH |

Selected provenance URI in `Model/model.cw.specification_ref`:

```text
git+https://github.com/Th3Hypn0tist/CW.git@a932bb947d47f90a5f6d87ad0221f9382adcdf5b:spec_sets/CW_CORE_v1.4.0.json
```

It identifies the immutable *official* manifest. A consumer must explicitly retrieve/resolve that manifest and its pinned closure; merely writing the URI does not magically provide a local validator with the files. No mutable branch, local example registry or inferred latest version is permitted.

Official CCF specifies `format.contract_format: CANONICAL_CONTRACT` and `format.format_version: "2.1"` as the canonical model serialization format; CCF artifact's release is **2.6.0**, a separate version axis.

## Measured current compatibility gaps

Full Structure shard inspection: **63** Entities, consisting of 21 `#ABS`, 21 `#CTRCT` and 21 `#DOC`.

| Existing local-example construct | Count in current Model | Official CW Core v1.4.0 interpretation |
| --- | ---: | --- |
| Entity `entity_type_ref: "ABS"` | 21 | Official NodeType `abs` |
| Entity `entity_type_ref: "CTRCT"` | 21 | Official NodeType `contract` |
| Entity `entity_type_ref: "DOC"` | 21 | Official NodeType `doc` |
| `MEMBERS` Property using `RULESET_MEMBERS` | 63 | Not an official Property Ruleset. Contract `members` is an **Entity-level** section; ABS/DOC relationships need deliberate modeling. |
| DOC `ASSET` Property using `RULESET_ASSET` | 21 | Not an official Core Rule; official FILE representation uses `RULESET_FILE`. |
| DOC `REPRESENTATION` Property using `RULESET_REPRESENTATION` | 21 | Not an official Core Rule; DOC representation semantics depend on official `file` Property/section interpretation. |
| **Total unsupported legacy Property instances above** | **105** | Requires explicit migration; **do not** silently drop semantic claims or original source payloads. |
| CTRCT requirement Data Properties `RULESET_DATA` | 351 | Official `RULESET_DATA` exists; current values still need official evaluation. |
| CTRCT prerequisite Links `RULESET_LINK_DEPENDENCY` | 160 | Official Rule exists with provider→dependent semantics and dependent owner; current values still need official evaluation. |
| Official `contract.members` Entity field | **21 missing** | Must provide according to official `RULESET_NODE.section_readers.members` without assuming old membership Properties are semantically identical. |

The old example package's local `LOGIC/index.cwn` is not official NodeType authority. The official **`code`** NodeType is associated with `#LOGIC` identity family. Related official values: `abs` for `#ABS`, `doc` for `#DOC`, `contract` for `#CTRCT`.

No automatic transformation was attempted: membership and document representation require careful source-preserving mapping, and an incorrect bulk replacement could alter canonical semantics. The official generic Link model must not be conflated with specialized `dependency` semantics.

## Impact on prior audits and decisions

Earlier `docs/reviews/` checks of 351 identities, 160 Links, duplicated addresses, and deferred Flowchart classification are useful **source-level inventory**. Their statements about validity under the Structure-local `Format/` do **not** establish conformance to this newly selected official CW Core set.

The extra audit dated 2026-11-20 was explicitly made against the local copy of the Ultralight_CMS Format and must not be used as official CW proof. Its discussion of `CCF 2.5.0 / DR 4.4.0-reference` and old `format_version` is historical, not current authority. No old audit file was edited or erased.

The 351 original requirement IDs, 160 Link IDs, 63 Entity IDs, DOC catalogs, and deferred scope remain untouched by this authority change. The model remains `unlocked` and explicitly carries `GAP_OFFICIAL_CW_CORE_MIGRATION` until converted.

## Precise next work (within #CTRCT)

1. **C-12:** Convert canonical shards to official Core 1.4.0 (exact NodeType ids, Contract Entity-level members, DOC file representation, explicit ABS/DOC topology semantics). Preserve canonical IDs and source documentation.
2. **C-13:** Use the official specification-set linter + composer + artifact validator on the converted model. Capture actual results, addressing incompatible/missing canonical semantics without inventing them.
3. Resume **L-01** only after the official interpretation of the existing Model is resolved. The release still contains **exactly** `#DOC → #CTRCT → #LOGIC → Code`; no CIC, self-validation or extra approval stage.

**Do not** use local `CW/Structure/Format/` for interpretation, fallback, conformance claims or new #LOGIC semantics.
