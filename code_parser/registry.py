from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from pathlib import PurePosixPath
from typing import TYPE_CHECKING, Mapping

if TYPE_CHECKING:
    from .interfaces import ParserPlugin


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
_BY_LANGUAGE_ID: Mapping[str, LanguageSpec] = {
    spec.language_id: spec
    for spec in LANGUAGES
}

ParserFactory = Callable[[], "ParserPlugin"]
_PARSER_FACTORIES: dict[str, ParserFactory] = {}


def language_for_path(path: str) -> LanguageSpec | None:
    """Return parser language metadata without importing any consumer domain."""
    suffix = PurePosixPath(path).suffix.lower()
    return _BY_SUFFIX.get(suffix)


def language_by_id(language_id: str) -> LanguageSpec | None:
    return _BY_LANGUAGE_ID.get(language_id)


def supported_suffixes() -> tuple[str, ...]:
    return tuple(sorted(_BY_SUFFIX))


def supported_language_ids() -> tuple[str, ...]:
    return tuple(spec.language_id for spec in LANGUAGES)


def register_parser(
    parser_id: str,
    factory: ParserFactory,
    *,
    replace: bool = False,
) -> None:
    """Register a parser factory without coupling the registry to its implementation."""
    if not parser_id:
        raise ValueError("parser_id must be non-empty")
    if parser_id in _PARSER_FACTORIES and not replace:
        raise ValueError(f"parser {parser_id!r} is already registered")
    _PARSER_FACTORIES[parser_id] = factory


def parser_registered(parser_id: str) -> bool:
    return parser_id in _PARSER_FACTORIES


def get_parser(parser_id: str) -> "ParserPlugin | None":
    factory = _PARSER_FACTORIES.get(parser_id)
    if factory is None:
        return None

    parser = factory()
    if parser.parser_id != parser_id:
        raise ValueError(
            f"parser factory for {parser_id!r} produced parser_id {parser.parser_id!r}"
        )
    return parser
