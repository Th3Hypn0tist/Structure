from __future__ import annotations

from dataclasses import dataclass
from pathlib import PurePosixPath
from typing import Callable, Protocol


class Extractor(Protocol):
    def __call__(self, path: str, source: str) -> dict: ...


@dataclass(frozen=True)
class LanguageModule:
    language_id: str
    suffixes: tuple[str, ...]
    extractor: Extractor | None = None

    @property
    def parser_available(self) -> bool:
        return self.extractor is not None


_MODULES: list[LanguageModule] = []


def register(module: LanguageModule, *, replace: bool = False) -> None:
    global _MODULES
    if replace:
        _MODULES = [item for item in _MODULES if item.language_id != module.language_id]
    elif any(item.language_id == module.language_id for item in _MODULES):
        raise ValueError(f"language module already registered: {module.language_id}")
    _MODULES.append(module)


def modules() -> tuple[LanguageModule, ...]:
    return tuple(_MODULES)


def detect(path: str) -> LanguageModule | None:
    suffix = PurePosixPath(path).suffix.lower()
    matches = [module for module in _MODULES if suffix in module.suffixes]
    if len(matches) > 1:
        raise ValueError(f"ambiguous CIC language detection for {path}: {[item.language_id for item in matches]}")
    return matches[0] if matches else None


def extract(path: str, source: str) -> dict:
    module = detect(path)
    if module is None:
        return {
            "language_id": "unclassified",
            "parser_id": None,
            "parser_available": False,
            "diagnostics": [{"code": "LANGUAGE_UNCLASSIFIED", "message": "no registered language evidence matched this path"}],
            "symbols": [],
            "imports": [],
            "evidence": [],
        }
    if module.extractor is None:
        return {
            "language_id": module.language_id,
            "parser_id": module.language_id,
            "parser_available": False,
            "diagnostics": [{"code": "PARSER_UNAVAILABLE", "message": f"no CIC extractor is registered for {module.language_id}"}],
            "symbols": [],
            "imports": [],
            "evidence": [],
        }
    result = module.extractor(path, source)
    if not isinstance(result, dict):
        raise TypeError(f"CIC module {module.language_id} returned non-dict IR")
    result.setdefault("language_id", module.language_id)
    result.setdefault("parser_id", module.language_id)
    result.setdefault("parser_available", True)
    result.setdefault("diagnostics", [])
    result.setdefault("symbols", [])
    result.setdefault("imports", [])
    result.setdefault("evidence", [])
    return result


def install_builtin_modules(*, python_extractor: Extractor | None = None) -> None:
    if _MODULES:
        return
    builtins = [
        LanguageModule("python", (".py",), python_extractor),
        LanguageModule("javascript", (".js", ".mjs", ".cjs")),
        LanguageModule("typescript", (".ts", ".tsx")),
        LanguageModule("c_cpp", (".c", ".cc", ".cpp", ".cxx", ".h", ".hh", ".hpp", ".hxx")),
        LanguageModule("csharp", (".cs",)),
        LanguageModule("java", (".java",)),
        LanguageModule("kotlin", (".kt", ".kts")),
        LanguageModule("go", (".go",)),
        LanguageModule("rust", (".rs",)),
        LanguageModule("php", (".php",)),
        LanguageModule("hgi", (".hgi",)),
    ]
    for module in builtins:
        register(module)
