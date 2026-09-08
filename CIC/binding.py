from __future__ import annotations

import copy
from typing import Any


class CWBindingError(ValueError):
    pass


def bind_specification(document: dict[str, Any], specification_ref: str) -> dict[str, Any]:
    """Return a bound copy of an imported CW candidate.

    Import produces canonical CW data without selecting an interpretation bundle.
    This function is the explicit boundary between import and specification-scoped
    validation. It never rewrites Entity, Property, Link, Function, Event, or
    other canonical semantic content.
    """
    if not isinstance(document, dict):
        raise CWBindingError("CW document must be an object")
    if not isinstance(specification_ref, str) or not specification_ref.strip():
        raise CWBindingError("specification_ref must be a non-empty immutable reference")

    existing = document.get("specification_ref")
    if existing is not None:
        if not isinstance(existing, str) or not existing.strip():
            raise CWBindingError("existing specification_ref is malformed")
        if existing != specification_ref:
            raise CWBindingError(
                f"CW document is already bound to {existing!r}; rebinding would change evaluation context"
            )
        return copy.deepcopy(document)

    bound = copy.deepcopy(document)
    bound["specification_ref"] = specification_ref
    return bound


def is_specification_bound(document: Any) -> bool:
    return (
        isinstance(document, dict)
        and isinstance(document.get("specification_ref"), str)
        and bool(document["specification_ref"].strip())
    )
