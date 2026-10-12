from __future__ import annotations

import json
import os
import tempfile
from typing import Any


SSVG_STATE_VERSION = "1.0.0"


class SsvgStateStore:
    """Persist Structure 2D workspace/projection/view state.

    Canonical CW embedded in the editor document is preserved exactly. Transient
    interaction state (context menu, hover, active drags, pointer capture) is not
    part of this payload and is therefore reset on reload by construction.
    """

    def __init__(self, path: str):
        self.path = path

    def load(self) -> dict[str, Any] | None:
        if not os.path.exists(self.path):
            return None
        with open(self.path, "r", encoding="utf-8") as fh:
            return self._validate(json.load(fh))

    def save(self, state: dict[str, Any]) -> dict[str, Any]:
        state = self._validate(state)
        directory = os.path.dirname(self.path) or "."
        os.makedirs(directory, exist_ok=True)
        fd, temp_path = tempfile.mkstemp(prefix="structure-ssvg-", suffix=".json", dir=directory)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(state, fh, ensure_ascii=False, indent=2, sort_keys=True)
                fh.write("\n")
            os.replace(temp_path, self.path)
        finally:
            if os.path.exists(temp_path):
                os.unlink(temp_path)
        return state

    def reset(self) -> None:
        try:
            os.unlink(self.path)
        except FileNotFoundError:
            pass

    def _validate(self, state: dict[str, Any]) -> dict[str, Any]:
        if not isinstance(state, dict):
            raise ValueError("SSVG state must be an object")
        allowed = {
            "version",
            "document",
            "workspace_manifest",
            "workspace_frames",
            "all_view",
            "active_view_ref",
            "view",
            "projection_sequence",
            "auto_align_enabled",
        }
        extra = set(state) - allowed
        if extra:
            raise ValueError(f"SSVG state has unsupported fields: {sorted(extra)}")
        missing = allowed - set(state)
        if missing:
            raise ValueError(f"SSVG state missing required fields: {sorted(missing)}")
        if state.get("version") != SSVG_STATE_VERSION:
            raise ValueError(f"SSVG state version must be exactly {SSVG_STATE_VERSION}")

        if not isinstance(state["document"], dict):
            raise ValueError("SSVG state document must be an object")
        if not isinstance(state["workspace_manifest"], dict):
            raise ValueError("SSVG state workspace_manifest must be an object")
        if not isinstance(state["workspace_frames"], list):
            raise ValueError("SSVG state workspace_frames must be an array")
        if not isinstance(state["all_view"], dict):
            raise ValueError("SSVG state all_view must be an object")
        if not isinstance(state["active_view_ref"], str) or not state["active_view_ref"]:
            raise ValueError("SSVG state active_view_ref must be a non-empty string")
        if not isinstance(state["view"], dict):
            raise ValueError("SSVG state view must be an object")
        for field in ("x", "y", "zoom"):
            value = state["view"].get(field)
            if not isinstance(value, (int, float)) or isinstance(value, bool):
                raise ValueError(f"SSVG state view.{field} must be numeric")
        if state["view"]["zoom"] <= 0:
            raise ValueError("SSVG state view.zoom must be positive")
        if not isinstance(state["projection_sequence"], int) or isinstance(state["projection_sequence"], bool):
            raise ValueError("SSVG state projection_sequence must be integer")
        if state["projection_sequence"] < 0:
            raise ValueError("SSVG state projection_sequence must be non-negative")
        if not isinstance(state["auto_align_enabled"], bool):
            raise ValueError("SSVG state auto_align_enabled must be boolean")

        for frame in state["workspace_frames"]:
            if not isinstance(frame, dict) or not isinstance(frame.get("id"), str) or not frame["id"]:
                raise ValueError("SSVG state workspace_frames entries require non-empty id")
        return state
