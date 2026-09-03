from __future__ import annotations

import hashlib
import re
from pathlib import PurePosixPath
from typing import Any

from server.repository_projection import MAX_FILE_CHARS, RepositoryProjectionError

TARGET_LANG_BY_SUFFIX = {
    ".py": "python",
    ".js": "js", ".mjs": "js", ".cjs": "js", ".jsx": "jsx",
    ".ts": "ts", ".tsx": "tsx",
    ".html": "html", ".htm": "html", ".css": "css",
    ".c": "c", ".h": "c_header",
    ".cc": "cpp", ".cpp": "cpp", ".cxx": "cpp", ".hpp": "cpp_header", ".hh": "cpp_header",
    ".cs": "csharp",
    ".java": "java", ".kt": "kotlin", ".kts": "kotlin",
    ".go": "go", ".rs": "rust", ".php": "php", ".hgi": "hgi",
}
CODE_SUFFIXES = set(TARGET_LANG_BY_SUFFIX)
MAX_CODEBASE_FILES = 5000


def _safe_path(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("codebase file path must be a non-empty string")
    normalized = value.replace("\\", "/").strip()
    path = PurePosixPath(normalized)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise RepositoryProjectionError(f"codebase file path must be relative and normalized: {value!r}")
    return str(path)


def _safe_source_id(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise RepositoryProjectionError("codebase projection requires non-empty source_id")
    source_id = value.strip()
    if len(source_id) > 160 or not re.fullmatch(r"[A-Za-z0-9._:-]+", source_id):
        raise RepositoryProjectionError("codebase source_id contains unsupported characters")
    return source_id


def _id(source_id: str, kind: str, value: str) -> str:
    digest = hashlib.sha256(f"{kind}:{value}".encode("utf-8")).hexdigest()[:16]
    return f"source:{source_id}:code:{kind}:{digest}"


def _target_lang(path: str) -> str:
    suffix = PurePosixPath(path).suffix.lower()
    value = TARGET_LANG_BY_SUFFIX.get(suffix)
    if value is None:
        raise RepositoryProjectionError(f"unsupported code target language for {path}")
    return value


def _function_candidates(path: str, text: str) -> list[dict[str, Any]]:
    suffix = PurePosixPath(path).suffix.lower()
    patterns: list[tuple[str, re.Pattern[str]]] = []
    if suffix == ".py":
        patterns = [("python_def", re.compile(r"^\s*(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(", re.MULTILINE))]
    elif suffix in {".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"}:
        patterns = [
            ("function", re.compile(r"^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(", re.MULTILINE)),
            ("arrow", re.compile(r"^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(?:\([^\n]*?\)|[A-Za-z_$][\w$]*)\s*=>", re.MULTILINE)),
        ]
    elif suffix == ".go":
        patterns = [("go_func", re.compile(r"^\s*func\s+(?:\([^\n)]*\)\s*)?([A-Za-z_]\w*)\s*\(", re.MULTILINE))]
    elif suffix == ".rs":
        patterns = [("rust_fn", re.compile(r"^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+([A-Za-z_]\w*)\s*\(", re.MULTILINE))]
    elif suffix == ".php":
        patterns = [("php_function", re.compile(r"^\s*(?:(?:public|protected|private|static|final|abstract)\s+)*function\s+([A-Za-z_]\w*)\s*\(", re.MULTILINE | re.IGNORECASE))]
    elif suffix == ".hgi":
        patterns = [
            ("function", re.compile(r"^\s*(?:async\s+)?function\s+([A-Za-z_]\w*)\s*\(", re.MULTILINE)),
            ("python_def", re.compile(r"^\s*(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(", re.MULTILINE)),
        ]
    elif suffix not in {".html", ".htm", ".css"}:
        patterns = [("c_family_function", re.compile(
            r"^\s*(?!(?:if|for|while|switch|catch)\s*\()"
            r"(?:(?:public|protected|private|static|virtual|override|final|abstract|async|extern|inline|constexpr|synchronized)\s+)*"
            r"(?:[A-Za-z_][\w:<>,\[\].*?&]*\s+)+([A-Za-z_]\w*)\s*\([^;\n]*\)\s*(?:\{|=>)",
            re.MULTILINE,
        ))]

    candidates: list[dict[str, Any]] = []
    seen: set[tuple[str, int]] = set()
    for syntax, pattern in patterns:
        for match in pattern.finditer(text):
            name = match.group(1)
            line = text.count("\n", 0, match.start()) + 1
            key = (name, line)
            if key in seen:
                continue
            seen.add(key)
            candidates.append({
                "label": name,
                "line": line,
                "syntax": syntax,
                "target_lang": _target_lang(path),
                "provenance": path,
                "evidence_kind": "implementation_function_declaration",
                "semantic_status": "evidence_only",
            })
    candidates.sort(key=lambda item: (item["line"], item["label"]))
    return candidates


def _import_specs(path: str, text: str) -> list[tuple[str, str, int]]:
    suffix = PurePosixPath(path).suffix.lower()
    specs: list[tuple[str, str, int]] = []

    def collect(kind: str, pattern: re.Pattern[str]) -> None:
        for match in pattern.finditer(text):
            specs.append((kind, match.group(1), text.count("\n", 0, match.start()) + 1))

    if suffix in {".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"}:
        collect("js_import", re.compile(r"(?:^|\n)\s*import(?:[^\n]*?\sfrom\s*)?[\"']([^\"']+)[\"']"))
        collect("js_require", re.compile(r"\brequire\s*\(\s*[\"']([^\"']+)[\"']\s*\)"))
        collect("js_dynamic_import", re.compile(r"\bimport\s*\(\s*[\"']([^\"']+)[\"']\s*\)"))
    elif suffix == ".py":
        collect("py_from", re.compile(r"^\s*from\s+([\.A-Za-z_]\w*(?:\.\w+)*)\s+import\s+", re.MULTILINE))
        collect("py_import", re.compile(r"^\s*import\s+([A-Za-z_]\w*(?:\.\w+)*)", re.MULTILINE))
    elif suffix in {".c", ".h", ".cc", ".cpp", ".cxx", ".hpp", ".hh"}:
        collect("c_include", re.compile(r"^\s*#\s*include\s*\"([^\"]+)\"", re.MULTILINE))
    elif suffix in {".java", ".kt", ".kts"}:
        collect("package_import", re.compile(r"^\s*import\s+([A-Za-z_]\w*(?:\.\w+)+)", re.MULTILINE))
    elif suffix == ".go":
        collect("go_import", re.compile(r"^\s*import\s+[\"`]([^\"`]+)[\"`]", re.MULTILINE))
    elif suffix == ".php":
        collect("php_include", re.compile(r"\b(?:include|include_once|require|require_once)\s*\(?\s*[\"']([^\"']+)[\"']", re.IGNORECASE))
    elif suffix in {".html", ".htm"}:
        collect("html_script_src", re.compile(r"<script[^>]+src=[\"']([^\"']+)[\"']", re.IGNORECASE))
        collect("html_stylesheet_href", re.compile(r"<link[^>]+href=[\"']([^\"']+)[\"'][^>]*>", re.IGNORECASE))
    elif suffix == ".css":
        collect("css_import", re.compile(r"@import\s+(?:url\()?\s*[\"']([^\"']+)[\"']", re.IGNORECASE))
    return specs


def _norm_parts(path: PurePosixPath) -> str | None:
    parts: list[str] = []
    for part in path.parts:
        if part in {"", "."}:
            continue
        if part == "..":
            if not parts:
                return None
            parts.pop()
        else:
            parts.append(part)
    return "/".join(parts)


def _resolve_import(importer: str, spec: str, available: set[str]) -> str | None:
    importer_path = PurePosixPath(importer)
    parent = importer_path.parent
    suffix = importer_path.suffix.lower()
    candidates: list[str] = []

    def add(base: PurePosixPath) -> None:
        normalized = _norm_parts(base)
        if normalized is None:
            return
        candidates.append(normalized)
        if PurePosixPath(normalized).suffix:
            return
        for ext in CODE_SUFFIXES:
            candidates.append(f"{normalized}{ext}")
        for ext in CODE_SUFFIXES:
            candidates.append(f"{normalized}/index{ext}")

    if suffix in {".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"}:
        if not spec.startswith("."):
            return None
        add(parent / spec)
    elif suffix == ".py":
        leading = len(spec) - len(spec.lstrip("."))
        module = spec.lstrip(".")
        if leading:
            base = parent
            for _ in range(max(0, leading - 1)):
                base = base.parent
            module_path = PurePosixPath(*[part for part in module.split(".") if part])
            add(base / module_path)
            init_path = _norm_parts(base / module_path / "__init__.py")
            if init_path:
                candidates.append(init_path)
        else:
            module_path = PurePosixPath(*[part for part in module.split(".") if part])
            add(module_path)
            candidates.append(str(module_path / "__init__.py"))
    elif suffix in {".c", ".h", ".cc", ".cpp", ".cxx", ".hpp", ".hh", ".php", ".html", ".htm", ".css"}:
        add(parent / spec)
        add(PurePosixPath(spec))
    elif suffix in {".java", ".kt", ".kts"}:
        dotted = PurePosixPath(*spec.split("."))
        for ext in (".java", ".kt", ".kts"):
            candidates.append(f"{dotted}{ext}")
    else:
        return None

    for candidate in candidates:
        if candidate in available:
            return candidate
    return None


def _directory_paths(paths: list[str]) -> list[str]:
    directories: set[str] = set()
    for path in paths:
        parent = PurePosixPath(path).parent
        while str(parent) not in {"", "."}:
            directories.add(str(parent))
            parent = parent.parent
    return sorted(directories, key=lambda value: (len(PurePosixPath(value).parts), value.lower()))


def build_codebase_projection(files: Any, *, source_id: str) -> dict[str, Any]:
    source_id = _safe_source_id(source_id)
    if not isinstance(files, list):
        raise RepositoryProjectionError("codebase projection requires files array")
    if len(files) > MAX_CODEBASE_FILES:
        raise RepositoryProjectionError(f"codebase projection supports at most {MAX_CODEBASE_FILES} files per load")

    normalized: list[tuple[str, str]] = []
    skipped: list[dict[str, str]] = []
    seen: set[str] = set()
    for item in files:
        if not isinstance(item, dict):
            raise RepositoryProjectionError("codebase file entry must be an object")
        path = _safe_path(item.get("path"))
        if path in seen:
            raise RepositoryProjectionError(f"duplicate codebase file path: {path}")
        seen.add(path)
        suffix = PurePosixPath(path).suffix.lower()
        if suffix not in CODE_SUFFIXES:
            skipped.append({"path": path, "reason": "unsupported_code_file_type"})
            continue
        content = item.get("content")
        if not isinstance(content, str):
            raise RepositoryProjectionError(f"codebase file {path} content must be text")
        if len(content) > MAX_FILE_CHARS:
            raise RepositoryProjectionError(f"codebase file exceeds {MAX_FILE_CHARS} characters: {path}")
        normalized.append((path, content))
    normalized.sort(key=lambda item: item[0].lower())
    if not normalized:
        raise RepositoryProjectionError("selected codebase contains no supported source files")

    paths = [path for path, _ in normalized]
    available = set(paths)
    directories = _directory_paths(paths)
    top_groups = {part: index for index, part in enumerate(sorted({PurePosixPath(path).parts[0] for path in paths}))}

    nodes: list[dict[str, Any]] = []
    links: list[dict[str, Any]] = []
    files_out: list[dict[str, Any]] = []
    projection_by_path: dict[str, str] = {}

    for order, directory in enumerate(directories):
        projection_id = _id(source_id, "dir", directory)
        projection_by_path[directory] = projection_id
        parts = PurePosixPath(directory).parts
        nodes.append({
            "projection_id": projection_id,
            "source_id": source_id,
            "source_path": directory,
            "source_kind": "code_directory",
            "canonical_ref": None,
            "label": parts[-1],
            "structural_kind": "directory",
            "semantic_status": "derived",
            "semantic_node": False,
            "layout_slot": {"group": top_groups[parts[0]], "depth": len(parts) - 1, "order": order},
        })

    function_count = 0
    language_counts: dict[str, int] = {}
    for order, (path, content) in enumerate(normalized):
        projection_id = _id(source_id, "file", path)
        projection_by_path[path] = projection_id
        parts = PurePosixPath(path).parts
        target_lang = _target_lang(path)
        language_counts[target_lang] = language_counts.get(target_lang, 0) + 1
        function_candidates = _function_candidates(path, content)
        function_count += len(function_candidates)
        nodes.append({
            "projection_id": projection_id,
            "source_id": source_id,
            "source_path": path,
            "source_kind": "code_file",
            "canonical_ref": path,
            "label": PurePosixPath(path).name,
            "structural_kind": "code_entity",
            "semantic_status": "code",
            "semantic_node": True,
            "target_lang": target_lang,
            "properties": {"target_lang": target_lang},
            "function_candidates": function_candidates,
            # Compatibility input for later reader passes. These are explicitly
            # behavior candidates, never Events at this stage.
            "event_surfaces": [dict(item) for item in function_candidates],
            "layout_slot": {"group": top_groups[parts[0]], "depth": len(parts), "order": order},
        })
        files_out.append({
            "path": path,
            "source_kind": "code_file",
            "canonical": False,
            "contract_format": None,
            "target_lang": target_lang,
            "unresolved_count": 0,
            "function_candidates": len(function_candidates),
        })

    for directory in directories:
        parent = str(PurePosixPath(directory).parent)
        if parent not in {"", "."} and parent in projection_by_path:
            links.append({
                "projection_id": _id(source_id, "contains", f"{parent}->{directory}"),
                "source_id": source_id,
                "source_projection_id": projection_by_path[parent],
                "target_projection_id": projection_by_path[directory],
                "link_kind": "contains",
                "semantic_status": "derived",
            })
    for path, _ in normalized:
        parent = str(PurePosixPath(path).parent)
        if parent not in {"", "."} and parent in projection_by_path:
            links.append({
                "projection_id": _id(source_id, "contains", f"{parent}->{path}"),
                "source_id": source_id,
                "source_projection_id": projection_by_path[parent],
                "target_projection_id": projection_by_path[path],
                "link_kind": "contains",
                "semantic_status": "derived",
            })

    implementation_relations: list[dict[str, Any]] = []
    unresolved_imports = 0
    for path, content in normalized:
        for import_kind, spec, line in _import_specs(path, content):
            target = _resolve_import(path, spec, available)
            resolution_status = "RESOLVED" if target is not None else "UNRESOLVED"
            if target is None:
                unresolved_imports += 1
            implementation_relations.append({
                "relation_id": _id(source_id, "implementation-import", f"{path}:{import_kind}:{spec}:{line}"),
                "relation_kind": "import",
                "source_file_ref": f"FILE::{path}",
                "target_file_ref": f"FILE::{target}" if target else None,
                "target_reference": spec,
                "resolution_status": resolution_status,
                "import_kind": import_kind,
                "line": line,
                "provenance": path,
                "evidence_kind": "implementation_import",
            })

    return {
        "kind": "repository_projection_model",
        "source_id": source_id,
        "read_only": True,
        "adapter": "pure-codebase",
        "files": files_out,
        "nodes": nodes,
        "links": links,
        "implementation_relations": implementation_relations,
        "skipped": skipped,
        "projection_policy": {
            "file_is_entity_node": True,
            "directory_is_structural_hierarchy": True,
            "function_is_event_property": False,
            "functions_are_behavior_candidates": True,
            "import_is_dependency_link": False,
            "imports_are_implementation_evidence": True,
            "target_lang_is_per_file": True,
            "mixed_language_codebases_supported": True,
            "no_domain_inference": True,
        },
        "summary": {
            "selected_files": len(files),
            "loaded_files": len(files_out),
            "skipped_files": len(skipped),
            "projected_nodes": len(nodes),
            "semantic_nodes": len(files_out),
            "structural_directory_nodes": len(directories),
            "projected_links": len(links),
            "projected_dependencies": 0,
            "implementation_relations": len(implementation_relations),
            "unresolved_imports": unresolved_imports,
            "function_candidates": function_count,
            "event_surfaces": 0,
            "declared_abstractions": 0,
            "target_languages": language_counts,
            "source_kinds": {"code_file": len(files_out), "code_directory": len(directories)},
        },
    }
