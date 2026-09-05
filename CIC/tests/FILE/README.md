# CIC `#FILE` Tests

This directory owns tests for canonical source-file identity and the StructureTree `#FILE` projection.

Scope includes:

- one accepted source file = one canonical `#FILE` identity
- path uniqueness and collision detection
- no Function/Class-to-`#FILE` promotion
- directory hierarchy as topology only
- deterministic `#FILE` tree derivation from CW
- explicit unresolved file references
- no duplicate canonical identity across projections/topologies
- `cic test filetree`
- `cic print filetree`

Tests here may exercise both importer observations and standalone CW-to-StructureTree `#FILE` projection, but each test must state which boundary it verifies.
