# CIC Test Architecture

CIC is verified by three independent gates.

Passing importer tests does **not** prove CW conformance. Passing CW conformance does **not** prove that source semantics were imported correctly. Neither claim is accepted unless the test machinery itself is proven capable of detecting known defects.

All three gates are required.

## Gate 0 — Test Suite Integrity

Purpose: prove that the CIC test harness and its rule-specific assertions actually detect the failures they claim to detect.

Each conformance rule MUST have both positive and negative controls wherever technically possible.

```text
known-good fixture  → MUST PASS
known-bad fixture   → MUST FAIL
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

## Gate B — CW output conformance

Purpose: prove that CIC output is valid CW independently of whether the source importer extracted the right semantics.

```text
CIC active import model
    ↓
CW mapper
    ↓
CW output
    ↓
CW Conformance Suite
```

The output MUST be validated against the repository's pinned/locked CW contract closure, not against CIC-specific assumptions.

This suite checks at least:

- canonical identity uniqueness
- valid Entity and Property structure
- function surfaces represented as Properties of the owning `#FILE` Entity
- valid Property type and Ruleset references
- valid Link semantics and direction
- valid Event / Effect causal semantics
- canonical references resolve or remain explicitly unresolved where the standard permits it
- no parallel semantic authority
- no invented semantics
- required provenance/specification references
- active StructureTree-compatible projection contains no archived/provenance-only payload
- CW output remains rebuildable/projectable into the thin StructureTree form

Gate B answers:

> Is the produced model actually CW?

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

The gates MUST remain independently runnable so failures identify whether the defect is in the test machinery, source interpretation or CW serialization/conformance.
