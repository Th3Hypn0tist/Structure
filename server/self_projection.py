from __future__ import annotations

import copy
from typing import Any

from server.specification import load_current_structure_contracts
from server.structure_tree import (
    canonical_contract_to_structure_tree,
    canonicalize_structure_tree,
)


PROJECTION_SCOPES = (
    "application_architecture",
    "interaction",
    "projection",
    "runtime_view",
)


def _document_identity(document: dict[str, Any]) -> str:
    identity = document.get("identity")
    if not isinstance(identity, dict):
        raise ValueError("current Structure contract requires identity")
    identity_id = identity.get("id")
    if not isinstance(identity_id, str) or not identity_id:
        raise ValueError("current Structure contract requires identity.id")
    return identity_id


def _canonical_ref(document_ref: str, local_ref: str) -> dict[str, str]:
    return {"contract_ref": document_ref, "local_ref": local_ref}


def _projection_id(scope: str, kind: str, local_ref: str) -> str:
    return f"structure-self:{scope}:{kind}:{local_ref}"


def _property_projection_kind(prop: dict[str, Any]) -> str:
    property_type_ref = prop.get("property_type_ref")
    if property_type_ref == "event":
        return "event_side_item"
    if property_type_ref == "link":
        return "canonical_link"
    return "property_side_item"


def _canonical_projection_source(document: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    """Pass a canonical contract through the shared StructureTree boundary.

    Structure's self-view intentionally uses the same canonical-source adapter
    and canonicalizer boundary as other canonical inputs. StructureTree is
    disposable derived IR; projection never reads around that boundary.
    """
    tree = canonical_contract_to_structure_tree(document)
    canonical = canonicalize_structure_tree(tree)
    if canonical != document:
        raise AssertionError("StructureTree canonical round trip changed self-view contract")
    return canonical, tree


def build_structure_self_projection() -> dict[str, Any]:
    """Create a renderer-neutral derived view of Structure's own CW contracts.

    The source contracts are never augmented with layout, selection or renderer
    fields. Local canonical ids are qualified by contract identity in the
    projection because each canonical document owns its own identity namespace.
    """
    resolved = load_current_structure_contracts()
    source_contracts = resolved["contracts"]
    before = copy.deepcopy(source_contracts)

    documents: list[dict[str, Any]] = []
    nodes: list[dict[str, Any]] = []
    properties: list[dict[str, Any]] = []
    links: list[dict[str, Any]] = []

    for scope_index, scope in enumerate(PROJECTION_SCOPES):
        source_document = source_contracts[scope]
        document, structure_tree = _canonical_projection_source(source_document)
        document_ref = _document_identity(document)
        documents.append({
            "scope": scope,
            "contract_ref": document_ref,
            "contract_version": document["identity"].get("version"),
            "specification_ref": document.get("specification_ref"),
            "source_kind": structure_tree["source_kind"],
            "source_digest": structure_tree["source_digest"],
        })

        entities = document.get("entities")
        if not isinstance(entities, list):
            raise ValueError(f"Structure {scope} contract entities must be an array")
        entity_ids = {
            entity.get("id")
            for entity in entities
            if isinstance(entity, dict) and isinstance(entity.get("id"), str)
        }

        for entity_index, entity in enumerate(entities):
            if not isinstance(entity, dict):
                raise ValueError(f"Structure {scope} Entity must be an object")
            entity_id = entity.get("id")
            if not isinstance(entity_id, str) or not entity_id:
                raise ValueError(f"Structure {scope} Entity requires id")
            node_projection_id = _projection_id(scope, "entity", entity_id)
            nodes.append({
                "projection_id": node_projection_id,
                "canonical_ref": _canonical_ref(document_ref, entity_id),
                "scope": scope,
                "name": entity.get("name", entity_id),
                "entity_type_ref": entity.get("entity_type_ref"),
                "layout_slot": {
                    "group": scope_index,
                    "order": entity_index,
                },
            })

            entity_properties = entity.get("properties")
            if not isinstance(entity_properties, list):
                raise ValueError(f"Structure {scope} Entity {entity_id} properties must be an array")
            for property_index, prop in enumerate(entity_properties):
                if not isinstance(prop, dict):
                    raise ValueError(f"Structure {scope} Entity {entity_id} Property must be an object")
                prop_id = prop.get("id")
                if not isinstance(prop_id, str) or not prop_id:
                    raise ValueError(f"Structure {scope} Entity {entity_id} Property requires id")
                kind = _property_projection_kind(prop)
                base = {
                    "projection_id": _projection_id(scope, "property", prop_id),
                    "canonical_ref": _canonical_ref(document_ref, prop_id),
                    "owner_canonical_ref": _canonical_ref(document_ref, entity_id),
                    "scope": scope,
                    "property_type_ref": prop.get("property_type_ref"),
                    "ruleset_ref": prop.get("ruleset_ref"),
                    "projection_kind": kind,
                    "side": "left" if kind == "event_side_item" else ("right" if kind == "property_side_item" else None),
                    "order": property_index,
                }
                properties.append(base)

                if kind != "canonical_link":
                    continue
                value = prop.get("value")
                if not isinstance(value, dict):
                    raise ValueError(f"Structure {scope} Link {prop_id} value must be an object")
                parent_ref = value.get("parent_ref")
                child_ref = value.get("child_ref")
                if parent_ref not in entity_ids or child_ref not in entity_ids:
                    # Self-view contracts currently use Entity-to-Entity architecture/dependency
                    # links. If that changes, the adapter must explicitly support the new
                    # canonical target kind rather than guessing an owner.
                    raise ValueError(
                        f"Structure self-view Link {prop_id} endpoint is not an Entity in {document_ref}"
                    )
                links.append({
                    "projection_id": _projection_id(scope, "link", prop_id),
                    "canonical_ref": _canonical_ref(document_ref, prop_id),
                    "scope": scope,
                    "link_type_ref": value.get("link_type_ref"),
                    "source_canonical_ref": _canonical_ref(document_ref, parent_ref),
                    "target_canonical_ref": _canonical_ref(document_ref, child_ref),
                })

    if source_contracts != before:
        raise AssertionError("Structure self projection mutated canonical source contracts")

    return {
        "kind": "structure_self_projection_model",
        "specification_ref": resolved["specification_ref"],
        "documents": documents,
        "nodes": nodes,
        "properties": properties,
        "links": links,
        "runtime_state": {
            "selection": [],
            "hover": None,
            "filters": {},
            "collapse": {},
        },
    }
