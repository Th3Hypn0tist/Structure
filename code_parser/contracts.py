from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any


CODE_IR_SCHEMA_VERSION = "code-ir/1.0"


@dataclass(frozen=True)
class SourcePoint:
    line: int
    column: int
    offset: int | None = None


@dataclass(frozen=True)
class SourceSpan:
    start: SourcePoint
    end: SourcePoint


@dataclass
class SymbolRecord:
    symbol_id: str
    kind: str
    name: str
    span: SourceSpan | None = None
    parent_symbol_id: str | None = None
    signature: str | None = None
    modifiers: list[str] = field(default_factory=list)
    parameters: list[dict[str, Any]] = field(default_factory=list)
    returns: dict[str, Any] | None = None
    attributes: dict[str, Any] = field(default_factory=dict)


@dataclass
class ReferenceRecord:
    reference_id: str
    kind: str
    text: str
    span: SourceSpan | None = None
    owner_symbol_id: str | None = None
    target_hint: str | None = None
    attributes: dict[str, Any] = field(default_factory=dict)


@dataclass
class RelationRecord:
    relation_id: str
    kind: str
    source_ref: str
    target_ref: str | None
    resolution: str = "UNRESOLVED"
    evidence_span: SourceSpan | None = None
    attributes: dict[str, Any] = field(default_factory=dict)


@dataclass
class DiagnosticRecord:
    severity: str
    code: str
    message: str
    span: SourceSpan | None = None
    attributes: dict[str, Any] = field(default_factory=dict)


@dataclass
class FileIR:
    path: str
    language_id: str
    parser_id: str
    symbols: list[SymbolRecord] = field(default_factory=list)
    references: list[ReferenceRecord] = field(default_factory=list)
    relations: list[RelationRecord] = field(default_factory=list)
    diagnostics: list[DiagnosticRecord] = field(default_factory=list)
    facts: list[dict[str, Any]] = field(default_factory=list)
    metadata: dict[str, Any] = field(default_factory=dict)
    schema_version: str = CODE_IR_SCHEMA_VERSION

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class ProjectIR:
    files: list[FileIR] = field(default_factory=list)
    relations: list[RelationRecord] = field(default_factory=list)
    diagnostics: list[DiagnosticRecord] = field(default_factory=list)
    metadata: dict[str, Any] = field(default_factory=dict)
    schema_version: str = CODE_IR_SCHEMA_VERSION

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)
