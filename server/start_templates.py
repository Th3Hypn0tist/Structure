from __future__ import annotations

import base64
import os
from pathlib import Path, PurePosixPath
from typing import Any


class StartTemplateError(ValueError):
    pass


class StartTemplateLibrary:
    """Filesystem-backed catalog of ordinary self-contained CW packages."""

    def __init__(self, root: str) -> None:
        self.root = Path(root).resolve()

    def _template_dir(self, template_id: Any) -> Path:
        if not isinstance(template_id, str) or not template_id.strip():
            raise StartTemplateError("start template id must be a non-empty string")
        value = template_id.strip()
        if "\\" in value or "/" in value or value in {".", ".."}:
            raise StartTemplateError(f"invalid start template id: {template_id!r}")
        candidate = (self.root / value).resolve()
        if os.path.commonpath([str(self.root), str(candidate)]) != str(self.root):
            raise StartTemplateError("start template path escapes StartTemplate root")
        if not candidate.is_dir():
            raise StartTemplateError(f"start template not found: {value}")
        if not (candidate / "Format" / "CW.json").is_file():
            raise StartTemplateError(f"start template is not a CW package: {value} (Format/CW.json missing)")
        if not (candidate / "Model" / "model.cw").is_file():
            raise StartTemplateError(f"start template is not a CW package: {value} (Model/model.cw missing)")
        return candidate

    def list(self) -> list[dict[str, str]]:
        if not self.root.is_dir():
            return []
        result: list[dict[str, str]] = []
        for child in sorted(self.root.iterdir(), key=lambda item: item.name.lower()):
            if not child.is_dir():
                continue
            if not (child / "Format" / "CW.json").is_file():
                continue
            if not (child / "Model" / "model.cw").is_file():
                continue
            result.append({"id": child.name, "name": child.name})
        return result

    def files(self, template_id: Any) -> list[dict[str, str]]:
        root = self._template_dir(template_id)
        files: list[dict[str, str]] = []
        for path in sorted(root.rglob("*"), key=lambda item: item.as_posix()):
            if not path.is_file():
                continue
            relative = path.relative_to(root).as_posix()
            pure = PurePosixPath(relative)
            if not pure.parts:
                continue
            if pure.parts[0] == "Assets":
                files.append({
                    "path": relative,
                    "content_base64": base64.b64encode(path.read_bytes()).decode("ascii"),
                })
                continue
            semantic = (
                (pure.parts[0] == "Format" and pure.suffix.lower() in {".json", ".cwn"})
                or (pure.parts[0] == "Model" and pure.suffix.lower() == ".cw")
            )
            if not semantic:
                continue
            try:
                content = path.read_text(encoding="utf-8")
            except UnicodeDecodeError as exc:
                raise StartTemplateError(f"CW semantic artifact must be UTF-8 text: {relative}") from exc
            files.append({"path": relative, "content": content})
        if not files:
            raise StartTemplateError(f"start template contains no CW package artifacts: {template_id}")
        return files
