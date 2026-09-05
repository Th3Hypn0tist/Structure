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

**One model. Many topologies. No duplicate truth.**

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

## Structure boundary

Structure reads **CW only**.

CIC does not expose a Structure-specific import format and Structure does not need to understand source code, parser IR or language-specific semantics.

For Structure, the import path is:

```text
Source repository
      ↓
CIC
      ↓
CW
      ↓
Structure
      ↓
StructureTree / projections
```

In this architecture, StructureTree is a projection/view of the CW model, not an independent semantic authority and not a second import format.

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
