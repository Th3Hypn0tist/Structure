# CIC — Core Import Core

CIC is the reusable code-import core currently developed inside the Structure repository.

It is intentionally isolated from Structure-specific runtime, UI, workspace, rendering, scene and projection concerns so it can later be extracted into an independent language-neutral package without redesigning its semantic boundaries.

## Core rule

**Maximum extraction. Zero semantic guessing. Lossless evidence. Progressive formalization.**

CIC extracts everything that can be determined from source code without making unsupported semantic claims.

The current CW primitive vocabulary must not limit the information capacity of CIC's intermediate representation.

## Canonical file identity

For code imports, one accepted source file maps to one canonical `#FILE` identity.

Different derived topologies and abstractions may reference that same identity, but they must not create duplicate canonical truth.

**One truth. Many topologies. No duplicate truth.**

## Planned core responsibilities

1. `#FILE` identity mapping and file-tree conformance.
2. Maximum per-file extraction: imports/includes, exports, symbols, variables, constants, types, classes, functions, calls, data access, control flow, annotations, source spans and other deterministic evidence.
3. Function-to-CW-primitive decomposition.
4. Differential execution of source functions and primitive representations under the same controlled inputs/environment.
5. Event/externally-triggerable surface extraction and causal evidence.
6. Required-link obligation checking with explicit `UNSOLVED` state when requirements are incomplete.
7. Rich Code IR suitable for multiple consumers and derived abstractions.
8. Explicit preservation of unresolved or not-yet-representable evidence.
9. Mapping the resolved import model into CW for downstream consumers.

## Public import boundary

CIC MUST be runnable independently of Structure as a folder-to-folder importer:

```text
code-folder
    ↓
CIC public import chain
    ↓
CW-folder
```

The command-line surface is a thin wrapper around the same public API used by embedded consumers:

```bash
python -m CIC import <code-folder> <cw-folder>
```

Programmatic consumers use the same chain conceptually as:

```python
CIC.import_folder(code_folder, cw_folder)
```

There MUST NOT be a separate Structure importer implementation with independent parsing, extraction, resolution or CW mapping logic.

The CLI, tests and Structure integration MUST exercise the same CIC import chain.

## CW creation and update version stamping

CIC owns the write/update discipline for CW artifacts it creates or updates.

A CW Node version is represented by the stable canonical Node `id` together with a content-derived `hash`. The hash is a lightweight version checksum, not a security or authenticity mechanism.

Each versioned Node carries:

```text
id        = stable canonical identity
timestamp = YYYYMMDDhhmmss
hash      = MD5 version checksum
```

The version stamp MUST be applied only after the candidate CW has passed the applicable CIC CW validity gate. For CIC import output this gate is the **unbound representation/identity closure**: valid serialization, model composition and unique canonical Entity/Property identity. It is deliberately not selected-specification semantic `READY`, because CIC does not select or bind a CCF + NodeTypes + Rulesets specification set during import.

Specification binding and semantic validation remain later, explicit stages:

```text
source
  ↓
CIC import
  ↓
unbound canonical CW candidate
  ↓
representation / identity validity gate
  ↓
Node version finalize
  ↓
explicit specification binding
  ↓
CW semantic validator
  ↓
READY / UNREADY / INVALID_MODEL
```

Creation/update order:

```text
build or update CW candidate in staging
        ↓
validate unbound CW representation / identity
        ↓
VALID ?
  no  ─────────────► reject staging; target remains unchanged
  yes
        ↓
timestamp = current YYYYMMDDhhmmss
hash = ""
        ↓
MD5 over the complete serialized Node in that state
        ↓
hash = calculated MD5
        ↓
write staged Node
        ↓
read back and verify checksum
        ↓
commit staged CW to target
```

Checksum verification MUST reproduce the generation state exactly:

```text
saved_hash = hash
hash = ""
calculated_hash = MD5(serialized Node)
valid_version = calculated_hash == saved_hash
```

The `hash` field remains present with an empty string while the checksum is calculated. It is not removed from the Node before hashing.

The timestamp is part of the hashed Node state. It provides chronological ordering between versions; the hash identifies the exact stamped version.

A versioned reference is therefore conceptually:

```text
Node id + Node hash
```

A Node update MUST stamp only Nodes whose accepted canonical content changes. Re-running an importer over unchanged canonical content MUST NOT create a new Node version merely because the import was executed again.

For a changed Node:

```text
same id + new timestamp + new hash = new version of the same canonical Node
```

For an unchanged Node:

```text
same id + same timestamp + same hash = same canonical Node version
```

Create and force-update are transactional. CIC writes a staged CW first. The visible target folder is created or replaced only after composition, validity, version finalization and reverse checksum verification have all succeeded. A failed create leaves no partial target; a failed force-update leaves the previous valid CW untouched.

This mechanism belongs to CIC's CW creation/update path. It does not make MD5 a semantic identity authority, and it does not replace the canonical Node `id`.

## Structure boundary

Structure reads **CW only**.

CIC does not expose a Structure-specific import format and Structure does not need to understand source code, parser IR or language-specific semantics.

Structure repository import therefore includes the same public CIC chain used externally:

```text
Structure repository selection
      ↓
CIC public import chain
      ↓
CW
      ↓
Structure CW reader
      ↓
StructureTree / projections
```

The external and embedded paths MUST be semantically identical:

```text
External:  code-folder ─► CIC ─► CW-folder
Structure: code-folder ─► CIC ─► CW ─► Structure
                         ^^^^^
                         same chain
```

Structure MUST NOT call CIC language parsers, resolver stages or mapper internals directly. It consumes the public CIC result through the CW boundary.

## Single CW ingestion rule

Structure MUST use one shared CW integrity/conformance and load mechanism for every CW import, regardless of origin.

```text
CIC-produced CW ─────────┐
CW file/folder ──────────┤
generated CW ────────────┤
external implementation ─┼─► shared CW integrity/conformance ─► Structure CW loader
saved/exported CW ───────┤
abstraction CW ──────────┘
```

There is no trusted-internal bypass. CW produced by CIC is validated and ingested through the same mechanism as CW received from any other source.

Structure-specific entry points MAY differ at acquisition/UI level, but after CW has been obtained they MUST converge on the same validation and ingestion function before semantic state is accepted.

Consequences:

- Structure has one CW acceptance policy.
- Standalone `cic test cw` and Structure CW import exercise the same CW integrity/conformance mechanism.
- CIC output does not receive privileged treatment merely because it was produced locally.
- Invalid CW cannot enter Structure through an alternate import path.
- A change to CW validation behavior is implemented once and affects every CW ingress consistently.

## StructureTree projection rule

StructureTree is the thin operational form of CW used by Structure.

CW may contain active semantics together with archived source, provenance, evidence and other retained material. StructureTree MUST omit archived material and other provenance-only payload that is not required for the active model or its projections.

Conceptually:

```text
CW
├── active canonical semantics ───────────────► StructureTree
├── active identities / links / events ─────► StructureTree
├── active function surfaces / logic ───────► StructureTree
├── active topology membership ─────────────► StructureTree
├── unresolved active obligations ──────────► StructureTree when operationally relevant
│
├── archived function source ────────────────X
├── archived representations ────────────────X
└── provenance-only / historical evidence ───X
```

StructureTree therefore remains derived and rebuildable from CW. It is not an independent semantic authority, not a second canonical model and not a second import format.

**CW is complete. StructureTree is intentionally thin.**

CIC MUST NOT depend on Structure-specific concepts such as:

- Structure workspace state
- browser/UI code
- scene/rendering code
- Structure projection layout
- StructureTree visualization

There is therefore no Structure-specific CIC adapter in the semantic import path. The shared boundary is CW.

## Internal pipeline

```text
Language source
      ↓
language parser
      ↓
CIC Code IR
      ↓
resolver / analyzer
      ↓
normalized semantic IR
      ↓
CW mapper
      ↓
CW
```

The rich CIC IR may also support other non-Structure consumers, but those consumers must not turn Structure into a parallel semantic authority.

## Conformance direction

The initial standard-oriented suite is expected to cover at least:

1. `#FILE` Tree
2. Function Primitive Equivalence
3. Event Logic
4. Required Link Resolution

These tests define the semantic contract of CIC rather than testing Structure-specific presentation behavior.

## Temporary location

CIC lives under `./CIC` while its contracts and execution model stabilize. It will be refactored for language freedom and extracted when the boundary is mature enough to move without changing its semantics.
