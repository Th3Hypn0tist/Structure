from __future__ import annotations

import copy
from dataclasses import dataclass
from typing import Any

from server.specification import PINNED_BASELINE


class CWRegistryAdapterError(ValueError):
    pass


@dataclass(frozen=True)
class AdaptedNodeTypesRegistry:
    identity: str
    version: str
    nodetypes: tuple[dict[str, Any], ...]
    source: dict[str, Any]


@dataclass(frozen=True)
class AdaptedRulesetsRegistry:
    identity: str
    version: str
    property_rulesets: tuple[dict[str, Any], ...]
    link_rulesets: tuple[dict[str, Any], ...]
    flow_patterns: tuple[dict[str, Any], ...]
    source: dict[str, Any]


def _artifact_version(field: str, identity: str) -> str:
    ref = PINNED_BASELINE[field]
    expected_prefix = f"{identity}@"
    if not isinstance(ref, str) or not ref.startswith(expected_prefix):
        raise CWRegistryAdapterError(f"invalid pinned baseline ref for {field}: {ref!r}")
    version = ref[len(expected_prefix):]
    if not version:
        raise CWRegistryAdapterError(f"pinned baseline ref for {field} has no version")
    return version


CURRENT_NODETYPES_VERSION = _artifact_version("cw_nodetypes", "CW_NODETYPES")
CURRENT_RULESETS_VERSION = _artifact_version("cw_rulesets", "CW_RULESETS")


def _require_exact_artifact(
    document: Any,
    *,
    identity: str,
    version: str,
) -> dict[str, Any]:
    if not isinstance(document, dict):
        raise CWRegistryAdapterError(f"{identity}@{version} must be a JSON object")
    if document.get("id") != identity:
        raise CWRegistryAdapterError(
            f"expected artifact id {identity!r}, got {document.get('id')!r}"
        )
    if document.get("version") != version:
        raise CWRegistryAdapterError(
            f"expected {identity}@{version}, got version {document.get('version')!r}"
        )
    return document


def _require_object_array(document: dict[str, Any], field: str, context: str) -> tuple[dict[str, Any], ...]:
    value = document.get(field)
    if not isinstance(value, list):
        raise CWRegistryAdapterError(f"{context}.{field} must be an array")
    if any(not isinstance(item, dict) for item in value):
        raise CWRegistryAdapterError(f"{context}.{field} must contain objects")
    return tuple(copy.deepcopy(value))


def adapt_cw_nodetypes(document: Any) -> AdaptedNodeTypesRegistry:
    source = _require_exact_artifact(
        document,
        identity="CW_NODETYPES",
        version=CURRENT_NODETYPES_VERSION,
    )
    nodetypes = _require_object_array(
        source,
        "nodetypes",
        f"CW_NODETYPES@{CURRENT_NODETYPES_VERSION}",
    )
    return AdaptedNodeTypesRegistry(
        identity="CW_NODETYPES",
        version=CURRENT_NODETYPES_VERSION,
        nodetypes=nodetypes,
        source=copy.deepcopy(source),
    )


def adapt_cw_rulesets(document: Any) -> AdaptedRulesetsRegistry:
    source = _require_exact_artifact(
        document,
        identity="CW_RULESETS",
        version=CURRENT_RULESETS_VERSION,
    )
    context = f"CW_RULESETS@{CURRENT_RULESETS_VERSION}"
    property_rulesets = _require_object_array(source, "property_rulesets", context)
    link_rulesets = _require_object_array(source, "link_rulesets", context)
    flow_patterns = _require_object_array(source, "flow_patterns", context)
    return AdaptedRulesetsRegistry(
        identity="CW_RULESETS",
        version=CURRENT_RULESETS_VERSION,
        property_rulesets=property_rulesets,
        link_rulesets=link_rulesets,
        flow_patterns=flow_patterns,
        source=copy.deepcopy(source),
    )


def adapt_current_cw_registry_closure(
    members: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    if not isinstance(members, dict):
        raise CWRegistryAdapterError("resolved closure members must be an object")
    expected = {"CANONICAL_CONTRACT_FORMAT", "CW_NODETYPES", "CW_RULESETS"}
    if set(members) != expected:
        raise CWRegistryAdapterError(
            f"resolved closure members must be exactly {sorted(expected)}"
        )
    return {
        "ccf": copy.deepcopy(members["CANONICAL_CONTRACT_FORMAT"]),
        "nodetypes": adapt_cw_nodetypes(members["CW_NODETYPES"]),
        "rulesets": adapt_cw_rulesets(members["CW_RULESETS"]),
    }
