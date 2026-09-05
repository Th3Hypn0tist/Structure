from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any

from .records import DiagnosticRecord, ReferenceRecord, RelationRecord, SymbolRecord


CODE_IR_SCHEMA_VERSION = "code-ir/1.0"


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

    def validate(self) -> None:
        symbol_ids = [symbol.symbol_id for symbol in self.symbols]
        if len(symbol_ids) != len(set(symbol_ids)):
            raise ValueError(f"FileIR {self.path!r} contains duplicate symbol_id values")

        for symbol in self.symbols:
            if symbol.logic is not None:
                symbol.logic.validate()

    def to_dict(self) -> dict[str, Any]:
        self.validate()
        return asdict(self)


@dataclass
class ProjectIR:
    files: list[FileIR] = field(default_factory=list)
    relations: list[RelationRecord] = field(default_factory=list)
    diagnostics: list[DiagnosticRecord] = field(default_factory=list)
    metadata: dict[str, Any] = field(default_factory=dict)
    schema_version: str = CODE_IR_SCHEMA_VERSION

    def validate(self) -> None:
        paths = [file_ir.path for file_ir in self.files]
        if len(paths) != len(set(paths)):
            raise ValueError("ProjectIR contains duplicate file paths")

        for file_ir in self.files:
            file_ir.validate()

    def to_dict(self) -> dict[str, Any]:
        self.validate()
        return asdict(self)
