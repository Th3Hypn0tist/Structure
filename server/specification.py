from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parents[1]
CANONICAL_ROOT = PROJECT_ROOT / "spec" / "canonical"
CONTRACT_INDEX_PATH = CANONICAL_ROOT / "Structure_Contract_Index.json"

REQUIRED_CONTRACT_SCOPES = (
    "application_architecture",
    "interaction",
    "projection",
    "runtime_view",
    "reader",
    "code_import",
    "cw_sharding",
    "solver",
    "hierarchy",
    "implementation_correspondence",
    "structuretree_comparison",
    "pipeline",
)

PINNED_BASELINE = {
    "ccf": "CANONICAL_CONTRACT_FORMAT@2.4.3",
    "cw_nodetypes": "CW_NODETYPES@1.18.0",
    "cw_rulesets": "CW_RULESETS@3.14.0",
    "format_version": "2.1",
}

IMMUTABLE_GITHUB_REF = re.compile(r"^github:Th3Hypn0tist/Structure@([0-9a-f]{40}):(.+)$")
SPECIFICATION_SET_PATH = re.compile(
    r"^spec/canonical/Structure_CW_Specification_Set_v[0-9]+\.[0-9]+\.[0-9]+\.json$"
)
IMMUTABLE_BLOB_SHA = re.compile(r"^[0-9a-f]{40}$")


def _load_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as fh:
        value = json.load(fh)
    if not isinstance(value, dict):
        raise ValueError(f"{path.relative_to(PROJECT_ROOT)} must contain a JSON object")
    return value


def _indexed_file(filename: Any) -> Path:
    if not isinstance(filename, str) or not filename:
        raise ValueError("canonical authority filename must be a non-empty string")
    path = Path(filename)
    if path.name != filename or path.is_absolute():
        raise ValueError(f"canonical authority must resolve inside spec/canonical: {filename}")
    resolved = (CANONICAL_ROOT / path).resolve()
    if resolved.parent != CANONICAL_ROOT.resolve():
        raise ValueError(f"canonical authority escapes spec/canonical: {filename}")
    return resolved


def _split_artifact_ref(value: Any, field: str) -> tuple[str, str]:
    if not isinstance(value, str) or value.count("@") != 1:
        raise ValueError(f"{field} must be an immutable artifact identity@version ref")
    identity, version = value.split("@", 1)
    if not identity or not version:
        raise ValueError(f"{field} must contain identity and version")
    return identity, version


def _validate_specification_ref(value: Any, specification_filename: str | None = None) -> str:
    if not isinstance(value, str):
        raise ValueError("current Structure contract requires specification_ref")
    match = IMMUTABLE_GITHUB_REF.fullmatch(value)
    if not match:
        raise ValueError("specification_ref must pin Structure to an immutable 40-character commit SHA")
    path = match.group(2)
    if not SPECIFICATION_SET_PATH.fullmatch(path):
        raise ValueError(f"specification_ref must resolve a locked Structure specification set; got {path}")
    if specification_filename is not None:
        expected_path = f"spec/canonical/{specification_filename}"
        if path != expected_path:
            raise ValueError(f"specification_ref must resolve the indexed specification set {expected_path}; got {path}")
    return value


def load_contract_index() -> dict[str, Any]:
    index = _load_json(CONTRACT_INDEX_PATH)
    if index.get("document_type") != "structure_contract_index":
        raise ValueError("Structure_Contract_Index.json has wrong document_type")
    if index.get("status") != "locked":
        raise ValueError("Structure contract index must be locked")
    if index.get("baseline") != PINNED_BASELINE:
        raise ValueError(f"Structure contract index baseline must be exactly {PINNED_BASELINE}")

    authority = index.get("canonical_authority")
    if not isinstance(authority, dict):
        raise ValueError("Structure contract index requires canonical_authority")
    required_keys = set(REQUIRED_CONTRACT_SCOPES) | {"specification_set"}
    if set(authority) != required_keys:
        raise ValueError(f"canonical_authority must contain exactly {sorted(required_keys)}")
    for filename in authority.values():
        _indexed_file(filename)

    legacy = index.get("legacy_documents")
    if not isinstance(legacy, dict) or legacy.get("authority") is not False:
        raise ValueError("legacy canonical/json documents must explicitly be non-authoritative")

    mapping = index.get("ruleset_mapping")
    if not isinstance(mapping, dict) or mapping.get("authority") is not False:
        raise ValueError("Structure runtime ruleset mapping must explicitly be non-authoritative")
    return index


def _validate_specification_set(specification_set: dict[str, Any], index: dict[str, Any]) -> None:
    if specification_set.get("type") != "immutable_specification_set":
        raise ValueError("current Structure specification set has wrong type")
    if specification_set.get("status") != "locked":
        raise ValueError("current Structure specification set must be locked")

    resolution = specification_set.get("resolution")
    if not isinstance(resolution, dict):
        raise ValueError("current Structure specification set requires resolution policy")
    for field in (
        "same_identity_same_content",
        "mutable_aliases_forbidden",
        "moving_tags_forbidden",
        "latest_current_active_forbidden",
    ):
        if resolution.get(field) is not True:
            raise ValueError(f"specification set resolution.{field} must be true")

    expected_members: dict[str, str] = {}
    for field in ("ccf", "cw_nodetypes", "cw_rulesets"):
        identity, version = _split_artifact_ref(index["baseline"][field], f"baseline.{field}")
        expected_members[identity] = version

    members = specification_set.get("members")
    if not isinstance(members, list):
        raise ValueError("current Structure specification set requires members")
    actual_members: dict[str, str] = {}
    for member in members:
        if not isinstance(member, dict):
            raise ValueError("specification set member must be an object")
        identity = member.get("id")
        version = member.get("version")
        if not isinstance(identity, str) or not isinstance(version, str):
            raise ValueError("specification set member requires id and version")
        if identity in actual_members:
            raise ValueError(f"duplicate specification set member: {identity}")
        member_declares_immutability = member.get("same_identity_same_content") is True
        blob_sha = member.get("blob_sha")
        member_pins_blob = isinstance(blob_sha, str) and IMMUTABLE_BLOB_SHA.fullmatch(blob_sha) is not None
        if not member_declares_immutability and not member_pins_blob:
            raise ValueError(f"specification set member {identity} is not immutably pinned")
        actual_members[identity] = version
    if actual_members != expected_members:
        raise ValueError(f"specification set members {actual_members} do not match pinned baseline {expected_members}")

    dispatch = specification_set.get("validation_dispatch")
    if not isinstance(dispatch, dict):
        raise ValueError("current Structure specification set requires validation_dispatch")
    if dispatch.get("canonical_contract_format_version") != index["baseline"]["format_version"]:
        raise ValueError("validation dispatch format_version does not match pinned baseline")
    if dispatch.get("validation_contract_ref") != index["baseline"]["ccf"]:
        raise ValueError("validation dispatch CCF ref does not match pinned baseline")
    if dispatch.get("same_dispatch_identity_same_contract_content") is not True:
        raise ValueError("validation dispatch must have immutable resolution")


def _contract_migration_scopes(index: dict[str, Any]) -> tuple[set[str], set[str]]:
    migration = index.get("migration")
    contract_set = migration.get("contract_set") if isinstance(migration, dict) else None
    if not isinstance(contract_set, dict):
        return set(REQUIRED_CONTRACT_SCOPES), set()
    updated = contract_set.get("updated_scopes")
    unchanged = contract_set.get("unchanged_scopes")
    if not isinstance(updated, list) or not isinstance(unchanged, list):
        raise ValueError("Structure contract migration requires updated_scopes and unchanged_scopes arrays")

    raw_updated = {str(scope) for scope in updated}
    raw_unchanged = {str(scope) for scope in unchanged}
    allowed = set(REQUIRED_CONTRACT_SCOPES) | {"specification_set"}
    unknown = (raw_updated | raw_unchanged) - allowed
    if unknown:
        raise ValueError(f"Structure contract migration contains unknown scopes: {sorted(unknown)}")
    if raw_updated & raw_unchanged:
        raise ValueError("Structure contract migration scopes overlap")

    required = set(REQUIRED_CONTRACT_SCOPES)
    updated_set = raw_updated & required
    unchanged_set = raw_unchanged & required
    if updated_set | unchanged_set != required:
        raise ValueError("Structure contract migration scopes must partition current contract authority scopes")
    return updated_set, unchanged_set


def load_current_structure_contracts() -> dict[str, Any]:
    index = load_contract_index()
    authority = index["canonical_authority"]
    specification_filename = authority["specification_set"]
    specification_set = _load_json(_indexed_file(specification_filename))
    _validate_specification_set(specification_set, index)

    updated_scopes, _ = _contract_migration_scopes(index)
    contracts: dict[str, dict[str, Any]] = {}
    contract_specification_refs: dict[str, str] = {}
    specification_ref: str | None = None
    seen_identity_ids: set[str] = set()

    for scope in REQUIRED_CONTRACT_SCOPES:
        document = _load_json(_indexed_file(authority[scope]))
        if document.get("status") != "locked":
            raise ValueError(f"current Structure {scope} contract must be locked")
        format_block = document.get("format")
        if not isinstance(format_block, dict):
            raise ValueError(f"current Structure {scope} contract requires format")
        if format_block.get("contract_format") != "CANONICAL_CONTRACT":
            raise ValueError(f"current Structure {scope} contract has wrong contract format")
        if format_block.get("format_version") != index["baseline"]["format_version"]:
            raise ValueError(f"current Structure {scope} contract has wrong format_version")

        identity = document.get("identity")
        if not isinstance(identity, dict) or not isinstance(identity.get("id"), str):
            raise ValueError(f"current Structure {scope} contract requires identity.id")
        identity_id = identity["id"]
        if identity_id in seen_identity_ids:
            raise ValueError(f"duplicate current Structure contract identity: {identity_id}")
        seen_identity_ids.add(identity_id)

        expected_specification = specification_filename if scope in updated_scopes else None
        current_ref = _validate_specification_ref(document.get("specification_ref"), expected_specification)
        contract_specification_refs[scope] = current_ref
        if scope in updated_scopes:
            if specification_ref is None:
                specification_ref = current_ref
            elif current_ref != specification_ref:
                raise ValueError("updated Structure contracts do not share the indexed specification_ref")
        contracts[scope] = document

    if specification_ref is None:
        raise ValueError("current Structure contract set has no contract pinned to the indexed specification set")

    return {
        "index": index,
        "specification_set": specification_set,
        "specification_ref": specification_ref,
        "contract_specification_refs": contract_specification_refs,
        "contracts": contracts,
    }


def validate_current_structure_specification() -> None:
    load_current_structure_contracts()
