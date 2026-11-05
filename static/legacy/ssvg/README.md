# Retired SSVG archive format

This directory contains the inactive SSVG archive reader, writer, and SVG metadata codec, retained solely for a possible future export format.

It is NOT a Structure semantic model, runtime projection engine, persistence contract, or editor backend. No live editor code may import from this directory.

- CW owns canonical semantics; canonical package import/export uses .cwpkg.
- WebSVG is the intended 2D projection/editor surface.
- The active editor must not expose SSVG import/export.

This is not a public runtime API. Future export support must consume canonical CW and WebSVG representation data; it must not introduce a second semantic model.

Legacy files currently import active Structure modules for their old format implementation, but active runtime code must never import legacy files.
