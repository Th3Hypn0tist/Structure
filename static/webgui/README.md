# WEB-GUI base libraries

This directory defines the reusable browser-library boundary used by Structure and intended for later reuse by AIGMos WEB-GUI.

## Public surface

Three import surfaces are available:

- `sdom.js` — SDOM only.
- `s3d.js` — S3D only.
- `index.js` — combined SDOM + S3D surface.

The two foundations are independent:

- **SDOM** — minimal DOM construction/composition primitives.
- **S3D** — scene, selection, playback, math, renderer interfaces and generic 3D objects.

The libraries are application-neutral. They must not contain Structure, CW, AIGMos, workspace, Ruleset, Entity or other host-domain semantics.

## Dependency rules

```text
SDOM  ↛ S3D
S3D   ↛ SDOM
SDOM  ↛ host application
S3D   ↛ host application
host application → SDOM / S3D
```

Neither library registers browser globals. Applications import the public surface. Transitional globals required by legacy code belong to the host bootstrap/adapter, never to the libraries.

S3D internals use named ES-module exports only. `../3d/index.js` is the sole namespace assembly point and exposes an immutable convenience `S3D` object. Internal modules never mutate that namespace. A host that still needs a mutable legacy namespace must create its own copy; Structure currently does this only in `bootstrap.js` while classic modules are being removed.

## Styling

`../ui.css` contains SDOM primitive layout only. `theme-default.css` provides replaceable default `--ui-*` visual tokens. A host may replace the theme without changing SDOM JavaScript or layout primitives.

## Extraction contract

A later standalone package can lift:

- `webgui/index.js`
- `webgui/sdom.js`
- `webgui/s3d.js`
- `webgui/theme-default.css`
- `../sdom.js`
- `../ui.css`
- the modules reachable from `../3d/index.js`

without carrying Structure application code. Structure-specific adapters, projections, editors and canonical semantics remain outside this boundary.
