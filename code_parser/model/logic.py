from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Literal

from .source import SourceFragment, SourceSpan


FUNCTION_LOGIC_CONTRACT_VERSION = "function-logic/1.0"
LogicState = Literal["LOCKED", "UNLOCKED"]


@dataclass
class PrimitiveRecord:
    primitive_id: str
    primitive_type: str
    span: SourceSpan | None = None
    inputs: list[dict[str, Any]] = field(default_factory=list)
    outputs: list[dict[str, Any]] = field(default_factory=list)
    attributes: dict[str, Any] = field(default_factory=dict)


@dataclass
class LogicTransition:
    transition_id: str
    source_primitive_ref: str | None
    target_primitive_ref: str | None
    kind: str
    condition_ref: str | None = None
    target_function_ref: str | None = None
    span: SourceSpan | None = None
    attributes: dict[str, Any] = field(default_factory=dict)


@dataclass
class FunctionLogic:
    """Language-neutral model for full-function static causal animation.

    LOCKED means the relevant function behavior is completely representable by
    the emitted primitive graph. A consumer may traverse/animate it without
    interpreting source code.

    UNLOCKED means the primitive graph is incomplete. The exact original
    function source is mandatory and remains the authoritative opaque fallback.
    Any emitted primitives are partial evidence only and must not be presented
    as a complete causal model.
    """

    state: LogicState = "UNLOCKED"
    contract_version: str = FUNCTION_LOGIC_CONTRACT_VERSION
    entry_primitive_ref: str | None = None
    primitives: list[PrimitiveRecord] = field(default_factory=list)
    transitions: list[LogicTransition] = field(default_factory=list)
    blockers: list[str] = field(default_factory=list)
    fallback_source: SourceFragment | None = None
    analyzer_ids: list[str] = field(default_factory=list)

    @property
    def causal_traceable(self) -> bool:
        return self.state == "LOCKED"

    def validate(self) -> None:
        primitive_ids = [primitive.primitive_id for primitive in self.primitives]
        if len(primitive_ids) != len(set(primitive_ids)):
            raise ValueError("FunctionLogic primitive_id values must be unique")

        transition_ids = [transition.transition_id for transition in self.transitions]
        if len(transition_ids) != len(set(transition_ids)):
            raise ValueError("FunctionLogic transition_id values must be unique")

        primitive_id_set = set(primitive_ids)
        if self.entry_primitive_ref is not None and self.entry_primitive_ref not in primitive_id_set:
            raise ValueError("FunctionLogic entry_primitive_ref must resolve to a local primitive")

        for transition in self.transitions:
            if (
                transition.source_primitive_ref is not None
                and transition.source_primitive_ref not in primitive_id_set
            ):
                raise ValueError(
                    f"FunctionLogic transition {transition.transition_id!r} has an unresolved source primitive"
                )
            if (
                transition.target_primitive_ref is not None
                and transition.target_primitive_ref not in primitive_id_set
            ):
                raise ValueError(
                    f"FunctionLogic transition {transition.transition_id!r} has an unresolved target primitive"
                )

        if self.state == "LOCKED":
            if self.fallback_source is not None:
                raise ValueError("LOCKED FunctionLogic must not contain fallback_source")
            if self.blockers:
                raise ValueError("LOCKED FunctionLogic cannot contain blockers")
            if self.primitives and not self.entry_primitive_ref:
                raise ValueError("LOCKED FunctionLogic with primitives requires entry_primitive_ref")
        else:
            if self.fallback_source is None:
                raise ValueError("UNLOCKED FunctionLogic requires exact fallback_source")
