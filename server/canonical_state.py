from __future__ import annotations

import copy
from typing import Any

from server.provenance import validate_snapshot_specification_ref


CANONICAL_STATE_KEYS = frozenset({
    "version",
    "specification_ref",
    "entities",
    "node_types",
    "rulesets",
    "color_spaces",
})
RUNTIME_VIEW_KEYS = frozenset({
    "camera",
    "settings",
    "view",
    "runtime",
    "projection",
    "playback",
})


class CanonicalStateError(ValueError):
    pass


def extract_canonical_state(workspace: Any) -> dict[str, Any]:
    """Extract renderer-independent semantic state from the application host.

    This is a strict boundary: runtime/view data is neither copied nor promoted
    into semantic authority. The function does not infer or enrich semantics.
    """
    if not isinstance(workspace, dict):
        raise CanonicalStateError("workspace host state must be an object")
    missing = CANONICAL_STATE_KEYS - set(workspace)
    if missing:
        raise CanonicalStateError(
            f"workspace host state missing canonical fields: {sorted(missing)}"
        )
    validate_snapshot_specification_ref(workspace.get("specification_ref"))

    state = {key: copy.deepcopy(workspace[key]) for key in CANONICAL_STATE_KEYS}
    if set(state) != CANONICAL_STATE_KEYS:
        raise AssertionError("canonical state boundary emitted unexpected keys")
    if set(state) & RUNTIME_VIEW_KEYS:
        raise AssertionError("runtime/view state crossed canonical persistence boundary")
    return state


def apply_canonical_state(host_state: Any, canonical_state: Any) -> dict[str, Any]:
    """Replace only semantic source in a host state, preserving runtime/view state.

    Application state may contain a camera, filters and transient UI state, but
    importing canonical data must not overwrite those renderer/runtime fields.
    """
    if not isinstance(host_state, dict):
        raise CanonicalStateError("workspace host state must be an object")
    if not isinstance(canonical_state, dict):
        raise CanonicalStateError("canonical state must be an object")
    if set(canonical_state) != CANONICAL_STATE_KEYS:
        raise CanonicalStateError(
            f"canonical state keys must be exactly {sorted(CANONICAL_STATE_KEYS)}"
        )
    validate_snapshot_specification_ref(canonical_state.get("specification_ref"))

    result = copy.deepcopy(host_state)
    for key in CANONICAL_STATE_KEYS:
        result[key] = copy.deepcopy(canonical_state[key])
    return result
