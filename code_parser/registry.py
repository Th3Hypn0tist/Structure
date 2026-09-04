from __future__ import annotations

from dataclasses import dataclass
from pathlib import PurePosixPath
from typing import Mapping


@dataclass(frozen=True)
class LanguageSpec:
    language_id: str
    suffixes: tuple[str, ...]
    parser_id: str
    family: str


LANGUAGES: tuple[LanguageSpec, ...] = (
    LanguageSpec("python", (".py",), "python", "programming"),
    LanguageSpec("javascript", (".js",), "javascript", "programming"),
    LanguageSpec("html", (".html",), "html", "markup"),
    LanguageSpec("css", (".css",), "css", "stylesheet"),
    LanguageSpec("hgi", (".hgi",), "hgi", "logic"),
    LanguageSpec("template", (".tmpl",), "template", "template"),
)


_BY_SUFFIX: Mapping[str, LanguageSpec] = {
    suffix: spec
    for spec in LANGUAGES
    for suffix in spec.suffixes
}


def language_for_path(path: str) -> LanguageSpec | None:
    """Return parser language metadata without importing any consumer domain."""
    suffix = PurePosixPath(path).suffix.lower()
    return _BY_SUFFIX.get(suffix)


def supported_suffixes() -> tuple[str, ...]:
    return tuple(sorted(_BY_SUFFIX))


def supported_language_ids() -> tuple[str, ...]:
    return tuple(spec.language_id for spec in LANGUAGES)
