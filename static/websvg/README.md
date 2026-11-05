# Structure WebSVG integration

These are Structure's extracted presentation-only helpers for the WebSVG integration. This folder is not a replacement for the independent `Th3Hypn0tist/WebSVG` runtime: that repository remains the intended reusable WebSVG library and must be consolidated with this integration during the full editor migration.

Responsibilities represented here:

- `svg.js`: SVG DOM elements.
- `geometry.js`: viewport coordinates and connector paths.
- `anchors.js`: visual attachment points.
- `box_layout.js`: deterministic visual box layout.
- `layout/`: projection topology grouping, geometry and drag positions.

These modules consume canonical CW-derived projection data but **must not mutate canonical CW semantics**. SSVG is not a supported second semantic authority.
