from __future__ import annotations

import copy
import hashlib
import json
from dataclasses import dataclass
from typing import Any, Iterable

from server.specification import load_current_structure_contracts


class SpecificationResolutionError(RuntimeError):
    pass


@dataclass(frozen=True)
class ArtifactKey:
    identity: str
    version: str

    def __post_init__(self) -> None:
        if not self.identity or not self.version:
            raise ValueError("artifact identity and version must be non-empty")

    @classmethod
    def parse(cls, value: str) -> "ArtifactKey":
        if not isinstance(value, str) or value.count("@") != 1:
            raise ValueError(f"immutable artifact ref must be identity@version: {value!r}")
        identity, version = value.split("@", 1)
        return cls(identity, version)

    def ref(self) -> str:
        return f"{self.identity}@{self.version}"


def canonical_content_digest(content: dict[str, Any]) -> str:
    if not isinstance(content, dict):
        raise TypeError("specification artifact content must be a JSON object")
    encoded = json.dumps(
        content,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


class ImmutableArtifactProvider:
    """Host-enforced same-key/same-content specification store.

    This is an implementation boundary, not canonical authority. It gives the
    Structure runtime a deterministic way to resolve the immutable artifact
    identities selected by a specification set without a CURRENT/LATEST
    fallback. Registering different content under an existing identity+version
    is rejected.
    """

    def __init__(self) -> None:
        self._content: dict[ArtifactKey, dict[str, Any]] = {}
        self._digests: dict[ArtifactKey, str] = {}

    def register(
        self,
        identity: str,
        version: str,
        content: dict[str, Any],
    ) -> None:
        key = ArtifactKey(identity, version)
        digest = canonical_content_digest(content)
        existing = self._digests.get(key)
        if existing is not None and existing != digest:
            raise SpecificationResolutionError(
                f"immutable artifact identity changed content: {key.ref()}"
            )
        if existing is None:
            self._digests[key] = digest
            self._content[key] = copy.deepcopy(content)

    def register_document(self, content: dict[str, Any]) -> ArtifactKey:
        if not isinstance(content, dict):
            raise TypeError("specification artifact content must be a JSON object")
        identity = content.get("id")
        if not isinstance(identity, str) or not identity:
            # CCF 2.4.2 uses its type/name as the format artifact surface and the
            # specification set binds the canonical identity explicitly.
            raise SpecificationResolutionError(
                "register_document requires explicit artifact id; use register for artifacts without top-level id"
            )
        version = content.get("version")
        if not isinstance(version, str) or not version:
            raise SpecificationResolutionError("specification artifact requires version")
        self.register(identity, version, content)
        return ArtifactKey(identity, version)

    def resolve(self, identity: str, version: str) -> dict[str, Any]:
        key = ArtifactKey(identity, version)
        if key not in self._content:
            raise SpecificationResolutionError(
                f"pinned specification artifact is unavailable: {key.ref()}"
            )
        return copy.deepcopy(self._content[key])

    def digest(self, identity: str, version: str) -> str:
        key = ArtifactKey(identity, version)
        if key not in self._digests:
            raise SpecificationResolutionError(
                f"pinned specification artifact is unavailable: {key.ref()}"
            )
        return self._digests[key]

    def keys(self) -> tuple[ArtifactKey, ...]:
        return tuple(self._content)


def _member_keys(specification_set: dict[str, Any]) -> tuple[ArtifactKey, ...]:
    members = specification_set.get("members")
    if not isinstance(members, list):
        raise SpecificationResolutionError("specification set members are unavailable")
    result: list[ArtifactKey] = []
    for member in members:
        if not isinstance(member, dict):
            raise SpecificationResolutionError("specification set member must be an object")
        identity = member.get("id")
        version = member.get("version")
        if not isinstance(identity, str) or not isinstance(version, str):
            raise SpecificationResolutionError("specification set member requires id and version")
        result.append(ArtifactKey(identity, version))
    return tuple(result)


def resolve_current_pinned_closure(
    provider: ImmutableArtifactProvider,
) -> dict[str, Any]:
    resolved_structure = load_current_structure_contracts()
    specification_set = resolved_structure["specification_set"]
    members: dict[str, dict[str, Any]] = {}
    digests: dict[str, str] = {}

    for key in _member_keys(specification_set):
        content = provider.resolve(key.identity, key.version)
        declared_version = content.get("version")
        if declared_version != key.version:
            raise SpecificationResolutionError(
                f"resolved {key.ref()} declares version {declared_version!r}"
            )
        if key.identity != "CANONICAL_CONTRACT_FORMAT":
            declared_identity = content.get("id")
            if declared_identity != key.identity:
                raise SpecificationResolutionError(
                    f"resolved {key.ref()} declares id {declared_identity!r}"
                )
        members[key.identity] = content
        digests[key.identity] = provider.digest(key.identity, key.version)

    expected = {member["id"] for member in specification_set["members"]}
    if set(members) != expected:
        raise SpecificationResolutionError("resolved closure does not match specification set members")

    return {
        "specification_ref": resolved_structure["specification_ref"],
        "specification_set": specification_set,
        "members": members,
        "digests": digests,
    }


def provider_from_documents(
    documents: Iterable[tuple[str, str, dict[str, Any]]],
) -> ImmutableArtifactProvider:
    provider = ImmutableArtifactProvider()
    for identity, version, content in documents:
        provider.register(identity, version, content)
    return provider
