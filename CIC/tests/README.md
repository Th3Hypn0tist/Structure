# CIC Test Architecture

CIC is verified by three independent gates.

Passing importer tests does **not** prove CW conformance. Passing CW conformance does **not** prove that source semantics were imported correctly. Neither claim is accepted unless the test machinery itself is proven capable of detecting known defects.

All three gates are required for full CIC import acceptance, but every gate MUST also be independently runnable.

## Standalone test modes

The test runner MUST expose independent modes conceptually equivalent to:

```text
cic test integrity <test-fixtures>   # Gate 0 only
cic test importer <code-folder>      # Gate A only
cic test cw <cw-or-cw-folder>        # Gate B only
cic test filetree <cw-input>         # derive and validate StructureTree #FILE tree
cic print filetree <cw-input>        # print StructureTree #FILE tree only
cic test links <cw-input>            # derive and validate StructureTree links
cic print links <cw-input>           # print StructureTree links only
cic test all <code-folder>           # Gate 0 + A + B for full CIC import acceptance
```

`cic test cw` is a first-class standalone CW integrity/conformance check. It MUST NOT require:

- a source-code folder
- CIC importer execution
- language detection
- a language module
- Code IR
- importer provenance

Its input is CW only, and its question is only:

> Is this input valid according to the selected/pinned CW standard closure?

This mode is reusable for CIC output, hand-authored CW, generated CW, Structure exports and CW produced by other implementations.

## Standalone StructureTree `#FILE` tree

One of the primary code-model integrity checks is whether the CW input can deterministically produce the StructureTree `#FILE` topology.

This is **not** a dump of the whole StructureTree. It is the file identity tree only.

```text
CW input
   ↓
shared CW integrity / conformance validation
   ↓
StructureTree active projection
   ↓
#FILE topology
   ↓
validate or print
```

`cic test filetree <cw-input>` MUST verify at least:

- every represented source file has exactly one canonical `#FILE` identity
- one source path cannot produce multiple `#FILE` identities
- different source paths cannot collapse into one `#FILE` identity
- functions, methods, classes and other file-owned surfaces do not become `#FILE` identities
- directories define hierarchy/topology but do not become duplicate file identities
- the same `#FILE` identity may participate in multiple derived topologies without duplication
- file hierarchy references resolve to existing `#FILE` identities
- unresolved file references remain explicit rather than being guessed
- archived/provenance-only payload is irrelevant to the emitted file tree
- the `#FILE` tree can be derived deterministically from the accepted CW input

`cic print filetree <cw-input>` MUST execute the exact same validation and projection logic, but stdout contains **only the StructureTree `#FILE` tree**. Diagnostics and logging must not pollute stdout so the result can be piped or diffed.

Conceptually:

```text
cic print filetree model.cw.json

#FILE
├── app.py
├── core
│   ├── parser.py
│   └── resolver.py
└── modules
    └── python.py
```

The printed hierarchy is a projection. Directory labels are structural topology; the canonical identities belong to the files.

This check answers:

> Can this CW produce one coherent StructureTree `#FILE` tree without duplicate identity or invented structure?

Structure MUST use the same `#FILE` projection logic when it builds the file-tree view from imported CW.

## Standalone StructureTree links

The next primary projection check is whether CW can deterministically produce the active StructureTree Link set over the same canonical identities and Property surfaces.

```text
CW input
   ↓
shared CW integrity / conformance validation
   ↓
StructureTree active projection
   ↓
Link projection
   ↓
validate or print
```

`cic test links <cw-input>` MUST verify at least:

- every emitted Link is backed by one canonical CW Link Property
- each Link has one canonical identity
- `link_type_ref` resolves through the applicable Ruleset closure
- the Link direction is the canonical direction defined by its Ruleset
- `parent_ref` and `child_ref` resolve to existing canonical Entity or Property identities when resolved links are required
- Property-surface endpoints remain Property references; they are not promoted into duplicate Entity nodes
- Link endpoint roles match the selected Ruleset semantics
- identical projection of one canonical Link does not create duplicate Link truth
- different canonical Links are not collapsed merely because they share endpoints or a visual route
- unresolved endpoints remain explicitly unresolved where the standard permits them
- an unresolved endpoint MUST NOT be silently substituted by name/path similarity
- archived/provenance-only relations are not emitted as active StructureTree Links
- implementation evidence such as an import/include does not automatically become canonical dependency truth unless the CW model actually contains the corresponding canonical Link
- required Link obligations are reported independently from optional/extra Links
- a required Link with wrong type, direction, role or target type does not satisfy the obligation
- the active Link projection is deterministic for the accepted CW input

`cic print links <cw-input>` MUST run the same CW validation and Link projection logic, but stdout contains **only the active StructureTree Link set**.

A stable text form should expose enough information to diff the semantic Link set without renderer data. Conceptually:

```text
cic print links model.cw.json

LINK DEP_AUTH
  type: dependency
  parent: FILE::auth.py
  child: FILE::service.py
  roles: dependency_target -> dependent

LINK CALL_VALIDATE
  type: function_call
  parent: FUNCTION::service.py::handle_request
  child: FUNCTION::auth.py::validate_user
```

The exact printable syntax may change while CIC is under development, but the semantic fields MUST remain explicit:

- Link id
- Link type
- direction
- endpoint refs
- endpoint roles
- resolution state when not fully resolved

This check answers:

> Can this CW produce the same active Link semantics Structure would draw, without inventing, dropping, reversing or duplicating Links?

Structure MUST use this same Link projection logic when rendering or otherwise consuming Links from imported CW.

## Gate 0 — Test Suite Integrity

Purpose: prove that the CIC test harness and its rule-specific assertions actually detect the failures they claim to detect.

Each conformance rule MUST have both positive and negative controls wherever technically possible.

```text
known-good fixture   → MUST PASS
known-bad fixture    → MUST FAIL
mutated valid output → MUST FAIL when the mutation violates the rule
```

Gate 0 must verify at least:

- a known-valid fixture is accepted
- a known-invalid fixture is rejected for the expected reason
- failure is attributed to the expected rule/test id rather than only producing a generic failure
- mutations of identity, ownership, Property type, Ruleset, Link direction, Event target, primitive result or other tested semantics are detected
- removing a required semantic observation causes failure
- adding unsupported guessed semantics causes failure where zero-guessing is required
- expected `UNSOLVED` states are not silently promoted to PASS
- the negative-control fixture itself is demonstrably different from its valid control

The suite should use mutation testing for critical rules: begin with a known-good artifact or importer result, alter exactly one semantic fact and require the corresponding test to fail.

Gate 0 answers:

> Do the tests actually test what they claim to test?

## Gate A — Importer correctness

Purpose: prove that CIC extracts and preserves the semantics that are actually present in source code.

```text
Source Code
    ↓
CIC Importer
    ↓
active import model
    ↓
Importer Correctness Suite
```

This suite tests the importer against source fixtures and expected semantic observations.

Initial groups:

1. `#FILE Tree`
   - one accepted source file = one `#FILE` identity
   - paths remain distinct
   - directories do not become file identities
   - functions/classes do not become file identities
   - accepted files do not disappear silently

2. `Maximum Extraction`
   - variables/constants
   - imports/includes/requires
   - exports
   - types/classes/interfaces
   - functions/methods and parameters
   - local variables
   - reads/writes/assignments
   - calls
   - operators/comparisons
   - branches/loops
   - annotations/decorators
   - source spans and deterministic evidence
   - unsupported but observable semantics remain explicit, never discarded

3. `Function Primitive Equivalence`
   - execute the original source function with controlled parameters/environment
   - execute the decomposed CW primitive representation with the same parameters/environment
   - compare normalized observable results
   - compare return value, error state, state mutation, calls and emitted effects
   - mismatch MUST fail
   - incomplete decomposition MUST remain `UNSOLVED` / partial rather than pass by approximation

4. `Event Logic`
   - externally triggerable surfaces become Events when justified by source evidence
   - internal helpers do not become Events merely because they are functions
   - every Event has a target or explicit unresolved target
   - causal routes are derived from evidence, never guessed

5. `Required Link Resolution`
   - determine all link obligations required by the applicable rules
   - verify which required links are satisfied
   - missing, invalid or unresolved required links keep the target `UNSOLVED`
   - optional links do not affect solved state

Gate A answers:

> Did CIC understand and preserve the source correctly?

## Gate B — CW integrity / conformance

Purpose: prove that arbitrary CW input is structurally and semantically valid according to its selected/pinned CW standard closure.

Gate B has no dependency on Gate A.

For CIC output it appears in the full chain as:

```text
CIC active import model
    ↓
CW mapper
    ↓
CW output
    ↓
CW Integrity / Conformance Suite
```

But the same validator MUST also support direct input:

```text
CW file or CW folder
        ↓
CW Integrity / Conformance Suite
```

The input MUST be validated against its applicable pinned/locked CW contract closure, not against CIC-specific assumptions.

This suite checks at least:

- canonical identity uniqueness
- valid Entity and Property structure
- valid NodeType references and requirements
- valid Property type and Ruleset references
- required Property cardinality
- required Link obligations and cardinality
- valid Link semantics, roles and direction
- valid Event / Effect causal semantics
- canonical references resolve or remain explicitly unresolved only where the standard permits it
- no parallel semantic authority
- no invented semantics
- required provenance/specification references
- integrity of the selected specification closure
- active StructureTree-compatible projections contain no archived/provenance-only payload when such a thin projection is being validated

Importer-specific expectations MUST NOT leak into standalone CW validation. For example, `#FILE` identities and function-as-file-property rules are checked when the input declares/uses the corresponding code-import model semantics; they are not universal assumptions imposed on unrelated CW domains.

Gate B answers:

> Is this actually valid CW under its declared standard closure?

## Combined acceptance

```text
Gate 0 PASS
AND
Gate A PASS
AND
Gate B PASS
    ↓
CIC import accepted
```

Any other combination is not an accepted import:

```text
Test integrity not proven       = TEST INVALID
Importer correct + CW invalid   = FAIL
Importer wrong + CW valid       = FAIL
Importer unresolved             = UNSOLVED
CW required obligations missing = UNSOLVED / FAIL according to the violated CW rule
```

A standalone Gate B PASS is a CW integrity/conformance result only. It makes no claim that a source importer, generator or external implementation represented its original source correctly.

The gates MUST remain independently runnable so failures identify whether the defect is in the test machinery, source interpretation or CW integrity/conformance.
