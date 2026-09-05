from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from .logic import FunctionLogic
from .source import SourceSpan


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
    logic: FunctionLogic | None = None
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
