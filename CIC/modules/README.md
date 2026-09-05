# CIC Language Modules

`CIC/modules` contains language-specific recognition frontends for Core Import Core.

The modules translate source-language syntax into CIC's shared, language-neutral Code IR. They do not own the import pipeline, CW serialization or Structure integration.

## Architecture

```text
source file
   ↓
language detection / selection
   ↓
CIC/modules/<language>
   ↓
shared Code IR
   ↓
CIC resolver / analyzer
   ↓
CW mapper
```

The importer has one core pipeline and many language recognition modules.

**One IR. Many language frontends. One CW mapper.**

## Module responsibility

A language module MAY know everything necessary about its source language, including:

- file extensions and other explicit language evidence
- lexical structure
- parser/AST mechanics
- imports/includes/requires
- exports
- scopes
- variables/constants/fields
- functions/methods/constructors
- parameters/defaults/annotations/modifiers
- classes/types/interfaces/enums/structs
- inheritance/implements
- calls and argument binding evidence
- assignments
- reads/writes
- member/property access
- literals
- operators and comparisons
- branches and loops
- return/yield
- exceptions
- async/await
- callbacks/registrations
- externally triggerable surfaces when syntactically or structurally provable
- source spans
- diagnostics
- unresolved references
- language-specific constructs that do not yet map to shared semantics

The extraction policy is always maximum deterministic extraction. Unsupported shared semantics are preserved as evidence rather than discarded or guessed.

## Module MUST NOT own

A language module MUST NOT:

- create Structure workspace/runtime objects
- create renderer/projection state
- create Structure-specific nodes
- define an independent CW mapper
- invent canonical semantics from names or similarity
- silently discard unsupported syntax
- decide that unresolved evidence is solved
- create a second language-specific semantic authority beside Code IR

## Registry

Modules are selected through a central registry rather than by hard-coded branching throughout the importer.

Conceptually:

```text
language evidence
      ↓
module registry
      ↓
selected frontend
      ↓
parse(source) -> Code IR
```

Unknown or unsupported source MUST remain explicitly unclassified/unsupported. CIC must not guess a language solely to make the import succeed.

## Planned module layout

```text
CIC/modules/
├── registry
├── python/
├── javascript/
├── typescript/
├── c_cpp/
├── csharp/
├── java/
├── kotlin/
├── go/
├── rust/
├── php/
├── hgi/
└── ...
```

The exact module set may grow without changing CIC core semantics or the public `code-folder -> CW-folder` interface.

## Testing requirement

Each language module must have its own fixtures for recognition/extraction, while shared semantic expectations are tested against the same language-neutral Code IR and CW output rules.

Where two language fixtures express equivalent behavior, their normalized semantic IR should converge to the same shared representation wherever the languages make that equivalence provable.
