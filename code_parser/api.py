from __future__ import annotations

from collections.abc import Iterable, Mapping

from .model import DiagnosticRecord, FileIR, ProjectIR
from .registry import get_parser, language_by_id, language_for_path


def parse_file(
    path: str,
    source: str,
    *,
    language_id: str | None = None,
) -> FileIR:
    """Parse one textual file into neutral Code IR.

    Unsupported textual suffixes remain represented as unclassified FileIR.
    Known first-class languages remain represented even when their specialized
    parser plugin is not registered yet.
    """
    if not isinstance(source, str):
        raise TypeError("source must be text")

    if language_id is None:
        language = language_for_path(path)
    else:
        language = language_by_id(language_id)
        if language is None:
            raise ValueError(f"unknown language_id {language_id!r}")

    if language is None:
        return FileIR(
            path=path,
            language_id="unclassified",
            parser_id="unclassified",
            metadata={"specialized_parser": False},
        )

    parser = get_parser(language.parser_id)
    if parser is None:
        return FileIR(
            path=path,
            language_id=language.language_id,
            parser_id=language.parser_id,
            diagnostics=[
                DiagnosticRecord(
                    severity="warning",
                    code="PARSER_UNAVAILABLE",
                    message=(
                        f"No parser plugin is registered for "
                        f"{language.language_id!r}"
                    ),
                )
            ],
            metadata={"specialized_parser": False},
        )

    if parser.language_id != language.language_id:
        raise ValueError(
            f"parser {parser.parser_id!r} declares language_id "
            f"{parser.language_id!r}, expected {language.language_id!r}"
        )

    file_ir = parser.parse(path, source)
    if file_ir.path != path:
        raise ValueError(
            f"parser {parser.parser_id!r} returned FileIR path "
            f"{file_ir.path!r}, expected {path!r}"
        )
    if file_ir.language_id != language.language_id:
        raise ValueError(
            f"parser {parser.parser_id!r} returned language_id "
            f"{file_ir.language_id!r}, expected {language.language_id!r}"
        )
    if file_ir.parser_id != language.parser_id:
        raise ValueError(
            f"parser {parser.parser_id!r} returned parser_id "
            f"{file_ir.parser_id!r}, expected {language.parser_id!r}"
        )

    file_ir.metadata.setdefault("specialized_parser", True)
    file_ir.validate()
    return file_ir


def parse_files(
    files: Mapping[str, str] | Iterable[tuple[str, str]],
) -> ProjectIR:
    """Parse a deterministic collection of textual files into ProjectIR."""
    items = files.items() if isinstance(files, Mapping) else files
    project = ProjectIR(files=[parse_file(path, source) for path, source in items])
    project.validate()
    return project
