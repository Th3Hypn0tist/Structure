from __future__ import annotations

from typing import Protocol, runtime_checkable

from .model import FileIR


@runtime_checkable
class ParserPlugin(Protocol):
    """Consumer-neutral parser plugin contract.

    Implementations parse source text into Code IR only. They must not import or
    emit StructureTree, CW, S3D, AIGMos, or other consumer-domain objects.
    """

    parser_id: str
    language_id: str

    def parse(self, path: str, source: str) -> FileIR:
        """Parse one textual source file into neutral FileIR."""
        ...
