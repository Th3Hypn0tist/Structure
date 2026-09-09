from __future__ import annotations

import copy

import pytest

from CIC import import_folder
from CIC.cw import ingest_cw
from CIC.cw_version import verify_cw_versions


def _versions(document: dict) -> dict[str, tuple[str, str]]:
    return {
        entity["id"]: (entity["timestamp"], entity["hash"])
        for entity in document.get("entities", [])
        if isinstance(entity, dict)
    }


def _write_source(root, relative: str, content: str) -> None:
    path = root / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def test_force_reimport_preserves_unchanged_node_versions(tmp_path) -> None:
    source = tmp_path / "src"
    target = tmp_path / "cw"
    source.mkdir()
    _write_source(source, "a.py", "def a():\n    return 1\n")
    _write_source(source, "b.py", "def b():\n    return 2\n")

    import_folder(source, target)
    before = ingest_cw(target)
    before_versions = _versions(before)

    import_folder(source, target, force=True)
    after = ingest_cw(target)

    assert _versions(after) == before_versions
    verify_cw_versions(after)


def test_force_reimport_versions_only_changed_node(tmp_path) -> None:
    source = tmp_path / "src"
    target = tmp_path / "cw"
    source.mkdir()
    _write_source(source, "a.py", "def a():\n    return 1\n")
    _write_source(source, "b.py", "def b():\n    return 2\n")

    import_folder(source, target)
    before = ingest_cw(target)
    before_versions = _versions(before)

    _write_source(source, "b.py", "def b():\n    return 3\n")
    import_folder(source, target, force=True)
    after = ingest_cw(target)
    after_versions = _versions(after)

    assert after_versions["#FILE:a"] == before_versions["#FILE:a"]
    assert after_versions["#FILE:b"][1] != before_versions["#FILE:b"][1]
    verify_cw_versions(after)


def test_failed_force_reimport_keeps_previous_cw_unchanged(tmp_path) -> None:
    source = tmp_path / "src"
    target = tmp_path / "cw"
    source.mkdir()
    _write_source(source, "a.py", "def a():\n    return 1\n")

    import_folder(source, target)
    before = copy.deepcopy(ingest_cw(target))

    # a.py and a.js intentionally collide on canonical #FILE:a.
    _write_source(source, "a.js", "export function a() { return 1; }\n")
    with pytest.raises(Exception):
        import_folder(source, target, force=True)

    after = ingest_cw(target)
    assert after == before
    verify_cw_versions(after)
