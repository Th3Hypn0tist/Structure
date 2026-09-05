"""Backward-compatible public re-export of the modular Code IR model.

New code should import from code_parser.model. This module remains stable while
the standalone parser is split into replaceable language plugins.
"""

from .model import (
    CODE_IR_SCHEMA_VERSION,
    FUNCTION_LOGIC_CONTRACT_VERSION,
    DiagnosticRecord,
    FileIR,
    FunctionLogic,
    LogicState,
    LogicTransition,
    PrimitiveRecord,
    ProjectIR,
    ReferenceRecord,
    RelationRecord,
    SourceFragment,
    SourcePoint,
    SourceSpan,
    SymbolRecord,
)

__all__ = [
    "CODE_IR_SCHEMA_VERSION",
    "FUNCTION_LOGIC_CONTRACT_VERSION",
    "DiagnosticRecord",
    "FileIR",
    "FunctionLogic",
    "LogicState",
    "LogicTransition",
    "PrimitiveRecord",
    "ProjectIR",
    "ReferenceRecord",
    "RelationRecord",
    "SourceFragment",
    "SourcePoint",
    "SourceSpan",
    "SymbolRecord",
]
