# Structure WebSVG integration

Structure's SVG presentation and interaction primitives live here. The reusable public WebSVG library is maintained separately at `Th3Hypn0tist/WebSVG`; integration convergence remains an explicit pending task.

Responsibilities:
- `svg.js`: SVG element creation.
- `anchors.js`: geometric anchor points. Endpoint identity comes from CW.
- `geometry.js`: viewport and connector geometry.
- `box_layout.js`: deterministic generic box layout.
- `layout/tree.js`: MEMBERS-derived tree projection geometry with child-group handle.
- `layout/`: additional projection geometry helpers.

**Authority boundary:** These modules never invent, store or mutate CW Entity, Property or Link semantics. They receive explicit canonical identifiers and compute presentation only.

The active Structure 2D surface is `static/surfaces/cw2d.js` and its canonical editor is `static/cw/editor2d.js`. They use `static/cw/authoring.js` to build complete candidate CW documents, which the server validates transactionally before accepting.
