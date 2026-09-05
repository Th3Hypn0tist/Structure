from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SourcePoint:
    line: int
    column: int
    offset: int | None = None


@dataclass(frozen=True)
class SourceSpan:
    start: SourcePoint
    end: SourcePoint


@dataclass(frozen=True)
class SourceFragment:
    """Exact source retained for provenance or an opaque fallback boundary."""

    text: str
    span: SourceSpan | None = None
    language_id: str | None = None
