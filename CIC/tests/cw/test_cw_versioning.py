from __future__ import annotations

import copy

import pytest

from CIC.cw import CWValidationError
from CIC.cw_version import (
    calculate_entity_hash,
    finalize_cw_for_write,
    verify_cw_versions,
)


def _cw() -> dict:
    return {
        "format": {"contract_format": "CANONICAL_CONTRACT", "format_version": "2.1"},
        "identity": {"id": "TEST", "name": "Test", "type": "test", "version": "1"},
        "entities": [
            {
                "id": "#FILE:a",
                "name": "a",
                "entity_type_ref": "code",
                "status": "unlocked",
                "properties": [],
            },
            {
                "id": "#FILE:b",
                "name": "b",
                "entity_type_ref": "code",
                "status": "unlocked",
                "properties": [],
            },
        ],
    }


def test_finalize_validates_before_stamping_and_hashes_with_blank_hash() -> None:
    source = _cw()
    finalized = finalize_cw_for_write(source, timestamp="20260909070102")

    assert source["entities"][0].get("timestamp") is None
    assert source["entities"][0].get("hash") is None
    for entity in finalized["entities"]:
        assert entity["timestamp"] == "20260909070102"
        assert entity["hash"] == calculate_entity_hash(entity)
        assert len(entity["hash"]) == 32

    verify_cw_versions(finalized)


def test_invalid_cw_is_not_stamped() -> None:
    source = _cw()
    source["entities"].append(copy.deepcopy(source["entities"][0]))

    with pytest.raises(CWValidationError):
        finalize_cw_for_write(source, timestamp="20260909070102")

    assert all("timestamp" not in entity and "hash" not in entity for entity in source["entities"])


def test_tamper_is_detected_by_reverse_hash_check() -> None:
    finalized = finalize_cw_for_write(_cw(), timestamp="20260909070102")
    finalized["entities"][0]["name"] = "changed"

    with pytest.raises(CWValidationError, match="version hash mismatch"):
        verify_cw_versions(finalized)


def test_update_can_stamp_only_changed_entities() -> None:
    original = finalize_cw_for_write(_cw(), timestamp="20260909070102")
    updated = copy.deepcopy(original)
    updated["entities"][1]["name"] = "b2"

    finalized = finalize_cw_for_write(
        updated,
        changed_entity_refs={"#FILE:b"},
        timestamp="20260909070203",
    )

    assert finalized["entities"][0]["timestamp"] == "20260909070102"
    assert finalized["entities"][0]["hash"] == original["entities"][0]["hash"]
    assert finalized["entities"][1]["timestamp"] == "20260909070203"
    assert finalized["entities"][1]["hash"] != original["entities"][1]["hash"]
    verify_cw_versions(finalized)


def test_timestamp_must_use_yyyymmddhhmmss() -> None:
    with pytest.raises(CWValidationError, match="YYYYMMDDhhmmss"):
        finalize_cw_for_write(_cw(), timestamp="2026-09-09T07:01:02")
