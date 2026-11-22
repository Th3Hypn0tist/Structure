#!/usr/bin/env python3
"""Source-level Structure CW migration checks; NOT a replacement for the official CW validator."""
from __future__ import annotations

import argparse
import json
from collections import Counter
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--package", type=Path, default=Path("CW/Structure"))
    args = parser.parse_args()
    package = args.package
    model = package / "Model"
    manifest = json.loads((model / "model.cw").read_text(encoding="utf-8"))
    errors: list[str] = []
    entities: dict[str, dict] = {}
    props: dict[tuple[str, str], dict] = {}
    links: list[tuple[str, dict]] = []
    counts = Counter()
    scope = Counter()
    doc_groups = set()
    reqs: dict[str, dict] = {}
    expected = {item["artifact_ref"] for item in manifest["shards"]}
    actual = {p.relative_to(model).as_posix() for p in model.rglob("*.cw") if p.name != "model.cw"}
    if expected != actual:
        errors.append(f"Model closure mismatch: missing={sorted(expected-actual)} unlisted={sorted(actual-expected)}")
    for item in manifest["shards"]:
        path = model / item["artifact_ref"]
        if not path.is_file():
            continue
        node = json.loads(path.read_text(encoding="utf-8"))
        eid = node.get("id")
        family = str(eid).split(":", 1)[0]
        required_type = {"#ABS": "abs", "#CTRCT": "contract", "#DOC": "doc"}.get(family)
        if eid != item["entity_ref"] or eid in entities:
            errors.append(f"Shard identity mismatch or duplicate: {path}")
            continue
        if not required_type or node.get("entity_type_ref") != required_type:
            errors.append(f"Official NodeType mismatch: {eid} {node.get('entity_type_ref')}")
        if family == "#CTRCT" and not isinstance(node.get("members"), list):
            errors.append(f"Contract missing Entity-level members: {eid}")
        if family == "#DOC":
            doc_groups.add(eid)
        counts[required_type] += 1
        entities[eid] = node
        local = set()
        for prop in node.get("properties", []):
            pid = prop.get("id")
            if not isinstance(pid, str) or pid in local:
                errors.append(f"Duplicate/missing owner-local Property ID: {eid}:{pid}")
                continue
            local.add(pid)
            props[(eid, pid)] = prop
            rs = prop.get("ruleset_ref")
            if rs in {"RULESET_MEMBERS", "RULESET_ASSET", "RULESET_REPRESENTATION"}:
                errors.append(f"Legacy Ruleset still active: {eid}:{pid}")
            if prop.get("property_type_ref") == "link":
                links.append((eid, prop))
            if pid.startswith("REQ_"):
                record = prop.get("value", {}).get("value", {})
                rid = record.get("id")
                if rid in reqs or not isinstance(rid, str):
                    errors.append(f"Duplicate/invalid requirement {rid}")
                else:
                    reqs[rid] = {"entity": eid, "property": pid, "scope": record.get("scope")}
                    scope[record.get("scope")] += 1
                    evidence = record.get("doc_evidence", {})
                    if evidence.get("doc_entity_ref") != eid.replace("#CTRCT:", "#DOC:") or evidence.get("clause_id") != rid:
                        errors.append(f"DOC evidence mismatch: {rid}")
            if family == "#DOC" and prop.get("property_type_ref") == "file":
                name = prop.get("value", {}).get("filename")
                if not isinstance(name, str) or not (package / name).is_file():
                    errors.append(f"DOC file representation missing: {eid} -> {name}")
                counts["doc_file"] += 1
        if family == "#DOC":
            if sum(p.get("property_type_ref") == "file" for p in node.get("properties", [])) != 1:
                errors.append(f"DOC file cardinality: {eid}")
    if len(manifest["shards"]) != 63 or len(entities) != 63:
        errors.append("Expected exactly 63 distinct declared Model Entity shards")
    if manifest.get("format", {}).get("format_version") != "2.1":
        errors.append("Wrong official canonical serialization format version")
    if "CW_CORE_v1.4.0.json" not in manifest.get("specification_ref", ""):
        errors.append("Official immutable CW Core selection missing")
    for eid, node in entities.items():
        if eid.startswith("#CTRCT:"):
            for member in node.get("members", []):
                if member not in entities:
                    errors.append(f"Unresolved contract member {eid} -> {member}")
    for owner, prop in links:
        value = prop.get("value", {})
        link_type = value.get("link_type_ref")
        for key in ("parent_ref", "child_ref"):
            ref = value.get(key)
            present = ref in entities if isinstance(ref, str) else (
                isinstance(ref, dict) and (ref.get("entity_ref"), ref.get("property_ref")) in props
            )
            if not present:
                errors.append(f"Unresolved Link endpoint {owner}/{prop['id']}.{key} -> {ref}")
        if link_type == "dependency":
            counts["dependency"] += 1
            if prop.get("ruleset_ref") != "RULESET_LINK_DEPENDENCY":
                errors.append(f"Wrong dependency Ruleset: {owner}/{prop['id']}")
        elif isinstance(link_type, str) and link_type.startswith("#ABS:"):
            counts["abs_topology"] += 1
            if link_type != owner or prop.get("ruleset_ref") != "RULESET_LINK":
                errors.append(f"ABS topology selector/Ruleset mismatch: {owner}/{prop['id']}")
            if value.get("parent_ref") != owner:
                errors.append(f"ABS hierarchy source mismatch: {owner}/{prop['id']}")
        elif link_type == "documentation_reference":
            counts["doc_reference"] += 1
            if prop.get("ruleset_ref") != "RULESET_LINK" or value.get("parent_ref") != owner:
                errors.append(f"Document reference authority mismatch: {owner}/{prop['id']}")
        else:
            errors.append(f"Unexpected LinkType: {owner}/{prop['id']}: {link_type}")
    for group in ("AN BA BD EN EV FI FL HG LK LY NF NV PP PR RS SC SE ST TO UI").split():
        doc_entity = f"#DOC:Structure:{group}"
        doc_file = package / "Assets" / "DOC" / f"%23DOC%3AStructure%3A{group}.json"
        doc = json.loads(doc_file.read_text(encoding="utf-8"))
        ctrct = f"#CTRCT:Structure:{group}"
        clause_ids = {c.get("requirement_id") for c in doc.get("clauses", [])}
        expected_ids = {rid for rid, info in reqs.items() if info["entity"] == ctrct}
        if clause_ids != expected_ids or len(doc.get("clauses", [])) != len(expected_ids):
            errors.append(f"DOC mirror mismatch {group}")
        if doc_entity not in doc_groups:
            errors.append(f"Missing DOC Entity for {group}")
    expected_counts = {"abs":21,"contract":21,"doc":21,"doc_file":21,"dependency":160,"abs_topology":62,"doc_reference":42}
    for key, value in expected_counts.items():
        if counts[key] != value:
            errors.append(f"Count {key}: expected {value}, actual {counts[key]}")
    expected_scope = {"in_scope":321,"deferred":27,"ingress_compatibility_only":2,"historical_reference_only":1}
    for key, value in expected_scope.items():
        if scope[key] != value:
            errors.append(f"Scope {key}: expected {value}, actual {scope[key]}")
    if len(reqs) != 351:
        errors.append(f"Requirements expected 351, actual {len(reqs)}")
    print(json.dumps({
        "result":"PASS" if not errors else "FAIL",
        "scope":"source-level migration invariants, NOT official CW conformance",
        "entities":len(entities),"requirements":len(reqs),
        "counts":dict(counts),"requirement_scope":dict(scope),"errors":errors
    },indent=2,ensure_ascii=False))
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
