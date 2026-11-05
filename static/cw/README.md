# Canonical CW integration

This namespace holds Structure's CW-facing browser helpers. Canonical Entity/Property/Link semantics are owned by the CW model and server-side authoring services; this directory must not introduce a second semantic model.

`navigation.js` derives its navigation from canonical CW entities and never persists or duplicates semantic hierarchy. Any new semantic operation belongs in the canonical CW command layer, not a visual projection module.
