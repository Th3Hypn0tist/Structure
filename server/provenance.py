from __future__ import annotations

import re
from typing import Any

from server.specification import load_current_structure_contracts


IMMUTABLE_STRUCTURE_SPECIFICATION_REF = re.compile(
    r"^github:Th3Hypn0tist/Structure@[0-9a-f]{40}:spec/canonical/Structure_CW_Specification_Set_v[0-9]+\.[0-9]+\.[0-9]+\.json$"
)


def current_structure_specification_ref() -> str:
    value = load_current_structure_contracts()["specification_ref"]
    return validate_snapshot_specification_ref(value)


def validate_snapshot_specification_ref(value: Any) -> str:
    if not isinstance(value, str) or not value:
        raise ValueError("canonical snapshot requires root specification_ref")
    if not IMMUTABLE_STRUCTURE_SPECIFICATION_REF.fullmatch(value):
        raise ValueError(
            "snapshot specification_ref must resolve an immutable Structure specification-set revision"
        )
    return value
