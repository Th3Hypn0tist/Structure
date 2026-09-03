# MASTER SPEC UPDATE — StructureTree = Repo Abstraction

Date: 2026-09-03
Status: implementation handoff; canonical specification update required
Branch context: agent/structure-cw-implementation-conformance

## Core correction

Lock the following distinction in the canonical Structure specification:

```text
Source transport != Repo semantics

Directory | GitHub | URL
          ↓
      StructureTree
          = Repo Abstraction
```

`StructureTree` is the canonical structural representation of one acquired repository/content set inside Structure. A Repo is not synonymous with GitHub, code, codebase, specification, documentation, or any file type.

A Repo may contain code, specifications, canonical contracts, documentation, configuration, assets, or mixed content.

## Required canonical vocabulary

### Source / origin

Source describes acquisition provenance only.

Required transport/origin kinds:

- `directory`
- `github`
- `url`

The source/origin must retain enough provenance to re-identify or reload the acquired content when possible, but acquisition transport MUST NOT define semantic content type.

Do not retain `repository` versus `codebase` as source semantic types.

### StructureTree

`StructureTree` = Repo Abstraction.

It owns/preserves:

- Repo identity
- source/origin provenance
- physical/logical relative paths
- directory Abstractions
- file Entity membership
- authoritative directory containment hierarchy
- content inventory/classification evidence
- mappings from derived semantic Abstractions back to physical tree members

StructureTree is the highest structural truth for imported repository content.

### Directory

A directory is an Abstraction.

```text
DIR::<normalized relative path>
```

A directory Abstraction contains:

- direct file Entity/Nodes
- direct child directory Abstractions

Directory containment is derived directly from source paths and is therefore structural evidence, not semantic guessing.

### File

A file is an Entity and one semantic Structure Node.

```text
FILE::<normalized relative path>
```

One file identity MUST instantiate once inside a StructureTree regardless of how many semantic readers/projections classify or reference it.

### Derived semantic Abstractions

Code, specification, documentation, CW, runtime, architecture, dependency and other semantic views are derived Abstractions/projections over members of the same StructureTree.

Examples:

```text
StructureTree                  structural authority
├── Code Abstraction           derived mirror
├── Specification Abstraction  derived mirror
├── Documentation Abstraction  derived mirror
├── CW Abstraction             derived mirror
├── Runtime projection         derived mirror
└── Dependency projection      derived mirror
```

Derived Abstractions MUST map back to StructureTree members and MUST NOT replace or override directory membership.

A mixed Repo may expose several of these simultaneously.

## Reader model

Reader pipeline must become:

```text
ACQUIRE
  directory | github | url
        ↓
BUILD STRUCTURETREE / REPO ABSTRACTION
        ↓
inventory paths
        ↓
instantiate DIR Abstractions
instantiate FILE Entities once
        ↓
authoritative directory containment hierarchy
        ↓
classify content by evidence
        ↓
run applicable semantic readers
        ↓
attach discovered semantics to existing FILE identities
        ↓
build derived Abstractions/projections mapped to StructureTree
```

Semantic reader applicability comes from content evidence, not from how the Repo was acquired or from a manually selected `codebase` source type.

## Code ↔ CW binding markers

Lock a generic explicit marker/binding mechanism for bot-authored code.

Purpose:

- marker says **which CW canonical identity this code surface claims to implement**
- reader independently determines **what the code actually does**
- comparison engine evaluates both

Marker evidence MUST NOT override observed code semantics.

Conceptual examples only; final marker syntax belongs to the canonical spec:

```text
@cw.entity: RUNTIME
@cw.property: RUNTIME_COMMAND_DISPATCH
@cw.event: COMMAND_RECEIVED
```

Required invariant:

```text
binding evidence != implementation evidence
```

If a marker claims an Event but the reader finds only an ordinary callable, result is conflict/incomplete evidence, never automatic MATCH.

## Abstraction comparison

Structure must support comparing derived Abstractions while preserving common StructureTree provenance.

Primary use case:

```text
CW Abstraction ↔ Code Abstraction
```

Expected comparison states should include at least:

- `BOUND`
- `MATCH`
- `PARTIAL`
- `MISSING`
- `EXTRA`
- `CONFLICT`
- `UNRESOLVED`
- `UNBOUND`

Comparison identity should use explicit canonical binding plus observed evidence; never filename similarity, label similarity, visual position or hierarchy position.

## Projection / appearance invariants

Repo/Code/CW ingestion MUST NOT create source-specific visual semantics.

Imported FILE Entities and canonical Links/Events/Properties must use the same Structure projection policy as authored Structure objects:

- same Node appearance policy
- same Event/Property side placement
- same typed IN/OUT Link socket policy
- same Ruleset + ColorSpace Link rendering
- same Link visibility/mute controls
- same selection/hover/collapse behavior

StructureTree-specific code may own:

- hierarchy layout
- hierarchy depth
- selected dependency depth
- hierarchy navigation
- projection positions

It MUST NOT own a parallel hard-coded Node/Link/Event/Property styling system.

## Hierarchy/navigation invariants

Directory containment remains the structural baseline.

UI may expose derived hierarchy/projection choices, but all derived views map back to StructureTree.

For repository navigation:

- hierarchy depth controls how many directory/abstraction generations are expanded from focus
- selection dependency depth controls how many dependency generations are shown toward dependencies
- dependent/downstream side may remain fully visible when requested by the focused projection policy
- up/down navigates parent/child in the selected structural hierarchy
- left/right navigates siblings on the same hierarchy level

Navigation/projection state MUST NOT mutate canonical identity or semantic relations.

## Contracts that need review/update

At minimum reconcile these canonical scopes:

1. Reader contract
   - replace Repo/Codebase source-type split with acquisition → StructureTree → semantic reader model
   - StructureTree = Repo Abstraction
   - directory = Abstraction
   - file = Entity/Node
   - mixed content supported
   - marker binding versus observed evidence

2. Hierarchy contract
   - authoritative structural hierarchy belongs to StructureTree directory containment
   - alternative semantic hierarchies are mappings/projections against StructureTree

3. Application architecture contract
   - source acquisition adapter separated from semantic readers
   - StructureTree owns imported Repo structural representation
   - semantic readers consume StructureTree members

4. Runtime/View contract
   - imported projections must obey shared visibility, Ruleset/ColorSpace and Node/Link/Event/Property visual policies
   - no source-specific bypass renderer semantics

5. Interaction contract
   - one Add Repo flow; source transport chosen separately
   - directory/GitHub/URL are acquisition choices
   - hierarchy/dependency surgical navigation controls apply to StructureTree views

6. Comparison contract/new scope if required
   - Abstraction ↔ Abstraction conformance comparison
   - explicit binding markers
   - observed evidence remains independent authority

## Hard invariants to add

```text
STRUCTURETREE_IS_REPO_ABSTRACTION
SOURCE_TRANSPORT_IS_NOT_CONTENT_SEMANTICS
DIRECTORY_IS_ABSTRACTION
FILE_IS_ENTITY_NODE
ONE_FILE_IDENTITY_PER_STRUCTURETREE
DIRECTORY_HIERARCHY_IS_STRUCTURAL_AUTHORITY
DERIVED_ABSTRACTIONS_MAP_TO_STRUCTURETREE
MIXED_REPO_CONTENT_SUPPORTED
CODE_MARKER_BINDS_IDENTITY_ONLY
MARKER_NEVER_OVERRIDES_OBSERVED_CODE_EVIDENCE
IMPORTED_OBJECTS_USE_SHARED_STRUCTURE_PROJECTION_POLICY
ABSTRACTION_COMPARISON_USES_BINDING_PLUS_EVIDENCE
```

## Migration stance

No legacy compatibility is required unless explicitly ordered. Prefer a clean contract break over preserving `source_type = repository|codebase` semantics.

Do not change locked CCF / NodeTypes / Rulesets semantics merely to accommodate this refactor. This is primarily a Structure reader/abstraction/source/projection boundary correction.
