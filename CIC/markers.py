from __future__ import annotations

"""Explicit comment-carried canonical markers; declarations, not authority.

No marker is invented from names/paths or string-literal content. Every
declaration records an observed source location and literal marker text.
"""

import io
import re
import tokenize
from pathlib import PurePosixPath
from typing import Any, Iterable

from CIC.identity import normalize_source_path

_MARKER = re.compile(
    r"(?<![A-Za-z0-9_])#(?P<kind>"
    r"FILE|EVENT|INTERFACE|PROPERTY|SCHEMA|EFFECT|CONSTRAINT|REF"
    r"|CWREV|CWEXPORT|TARGET|CW"
    r"):(?P<identity>[^\s<>\x00-\x1f,;\)\]\}\"'\u0060]+)"
)
_JS_SUFFIXES = frozenset({".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"})
_DOC_SUFFIXES = frozenset({".md", ".markdown", ".rst", ".txt"})
_HTML_SUFFIXES = frozenset({".html", ".htm"})


def _comments(path: str, text: str) -> list[tuple[int, int, str, str]]:
    suffix = PurePosixPath(path).suffix.lower()
    results: list[tuple[int, int, str, str]] = []
    if suffix == ".py":
        try:
            for token in tokenize.generate_tokens(io.StringIO(text).readline):
                if token.type == tokenize.COMMENT:
                    results.append((
                        token.start[0],token.start[1],token.string,"python_comment",
                    ))
        except (tokenize.TokenError, IndentationError):
            # Syntactically incomplete code remains parser evidence; do not
            # incorrectly read a string as a canonical marker.
            pass
        return results
    if suffix in _HTML_SUFFIXES:
        for match in re.finditer(r"<!--[\s\S]*?-->", text):
            line = text.count("\n", 0, match.start()) + 1
            col = match.start() - (text.rfind("\n", 0, match.start()) + 1)
            results.append((line,col,match.group(0),"html_comment"))
        return results
    if suffix in _JS_SUFFIXES or suffix == ".css":
        # Full-line comments, not tokens embedded in strings. Multi-line
        # blocks must begin at leading whitespace; inline blocks are not
        # accepted without a parser proving their lexical context.
        in_block = False
        for line_number,line in enumerate(text.splitlines(),1):
            stripped = line.lstrip()
            column = len(line)-len(stripped)
            if in_block:
                results.append((line_number,column,stripped,"block_comment"))
                if "*/" in stripped:in_block=False
                continue
            if stripped.startswith("//") and suffix in _JS_SUFFIXES:
                results.append((line_number,column,stripped,"line_comment"))
            elif stripped.startswith("/*"):
                results.append((line_number,column,stripped,"block_comment"))
                in_block = "*/" not in stripped
        return results
    return []


def extract_declared_markers(
    files: Iterable[dict[str, Any]],
) -> list[dict[str, Any]]:
    declarations: list[dict[str, Any]] = []
    for file in files:
        if not isinstance(file,dict):raise TypeError("Marker source must be object")
        path = normalize_source_path(file.get("path"))
        content = file.get("content")
        if not isinstance(content,str):raise TypeError("Marker content must be text")
        if PurePosixPath(path).suffix.lower() in _DOC_SUFFIXES:continue
        for line,column,comment,comment_kind in _comments(path,content):
            for match in _MARKER.finditer(comment):
                ref = "#" + match.group("kind") + ":" + match.group("identity")
                declarations.append({
                    "marker_ref": ref,
                    "marker_type": match.group("kind"),
                    "source_path": path,
                    "span": {
                        "line":line,"column":column+match.start(),
                    },
                    "host_transport": comment_kind,
                    "evidence_kind":"declared_marker",
                    "canonical_semantic_authority":False,
                    "implementation_verified":False,
                })
    return declarations
