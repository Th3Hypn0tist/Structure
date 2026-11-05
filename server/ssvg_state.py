from __future__ import annotations

import json
import os
import tempfile
import time
import threading
from typing import Any


SSVG_STATE_VERSION = "1.2.0"


class SsvgStateStore:
    """Persist Structure 2D workspace/projection/view state.

    Canonical CW embedded in the editor document is preserved exactly. Transient
    interaction state (context menu, hover, active drags, pointer capture) is not
    part of this payload and is therefore reset on reload by construction.
    """

    def __init__(self, path: str):
        self.path = path
        self._lock = threading.RLock()

    def load(self) -> dict[str, Any] | None:
        with self._lock:
            if not os.path.exists(self.path):
                return None
            with open(self.path, "r", encoding="utf-8") as fh:
                state = self._validate(json.load(fh))
            # Legacy snapshots may still contain a copied CW document. The
            # mounted canonical CW source, not this cache, is authoritative.
            return self._without_bound_cw(state)

    def _direct_write(self, serialized: str, directory: str) -> None:
        last_error: FileNotFoundError | None = None
        for attempt in range(5):
            try:
                os.makedirs(directory, exist_ok=True)
                with open(self.path, "w", encoding="utf-8") as fh:
                    fh.write(serialized)
                    fh.flush()
                    os.fsync(fh.fileno())
                return
            except FileNotFoundError as exc:
                last_error = exc
                time.sleep(0.01 * (attempt + 1))
        if last_error is not None:
            raise last_error

    @staticmethod
    def _without_bound_cw(state: dict[str, Any]) -> dict[str, Any]:
        if state.get("cw_source") is None:
            return state
        # Work on a copy: callers may retain the live canonical model in the
        # editor and must not lose it when saving projection-only state.
        state = {**state, "document": dict(state["document"])}
        state["document"].pop("cw", None)
        return state

    def save(self, state: dict[str, Any]) -> dict[str, Any]:
        state = self._without_bound_cw(self._validate(state))
        directory = os.path.dirname(self.path) or "."

        # The state path may live on a mounted filesystem (for example /mnt/d).
        # Never reuse a deterministic PID temp filename: another store/process
        # writing the same state file could otherwise replace/unlink that temp
        # between close() and os.replace(). A unique sibling temp file preserves
        # the same-filesystem atomic replace guarantee without cross-writer
        # filename collisions.
        with self._lock:
            serialized = json.dumps(
                state,
                ensure_ascii=False,
                indent=2,
                sort_keys=True,
            ) + "\n"
            temp_path = None
            try:
                try:
                    os.makedirs(directory, exist_ok=True)
                    fd, temp_path = tempfile.mkstemp(
                        prefix=f".{os.path.basename(self.path)}.",
                        suffix=".tmp",
                        dir=directory,
                        text=True,
                    )
                    with os.fdopen(fd, "w", encoding="utf-8") as fh:
                        fh.write(serialized)
                        fh.flush()
                        os.fsync(fh.fileno())
                    os.replace(temp_path, self.path)
                    temp_path = None
                except FileNotFoundError:
                    # DrvFS may transiently lose either the sibling tempfile,
                    # the replace source, or even the destination parent lookup.
                    # Treat the whole atomic attempt as best-effort and fall back
                    # to a lock-serialized direct write with short backoff.
                    self._direct_write(serialized, directory)
            finally:
                if temp_path:
                    try:
                        os.unlink(temp_path)
                    except FileNotFoundError:
                        pass
        return state

    def reset(self) -> None:
        with self._lock:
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
            "cw_source",
        }
        extra = set(state) - allowed
        if extra:
            raise ValueError(f"SSVG state has unsupported fields: {sorted(extra)}")
        missing = allowed - set(state)
        if missing:
            raise ValueError(f"SSVG state missing required fields: {sorted(missing)}")
        if state.get("version") != SSVG_STATE_VERSION:
            raise ValueError(f"SSVG state version must be exactly {SSVG_STATE_VERSION}")

        cw_source = state["cw_source"]
        if cw_source is not None:
            if not isinstance(cw_source, dict):
                raise ValueError("SSVG state cw_source must be null or an object")
            if set(cw_source) != {"source_id", "name"}:
                raise ValueError("SSVG state cw_source requires exactly source_id and name")
            if not isinstance(cw_source["source_id"], str) or not cw_source["source_id"]:
                raise ValueError("SSVG state cw_source.source_id must be a non-empty string")
            if not isinstance(cw_source["name"], str):
                raise ValueError("SSVG state cw_source.name must be a string")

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
        document = state["document"]
        for projection in document.get("projections", []):
            if not isinstance(projection, dict):
                raise ValueError("SSVG state projections entries must be objects")
            if "auto_align_enabled" in projection:
                raise ValueError("SSVG state projection auto_align_enabled is obsolete")
        for item in document.get("items", []):
            if not isinstance(item, dict):
                raise ValueError("SSVG state items entries must be objects")
            if not isinstance(item.get("auto_align_enabled"), bool):
                raise ValueError(
                    f"SSVG state item requires node-local auto_align_enabled: {item.get('id')}"
                )

        for frame in state["workspace_frames"]:
            if not isinstance(frame, dict) or not isinstance(frame.get("id"), str) or not frame["id"]:
                raise ValueError("SSVG state workspace_frames entries require non-empty id")
        return state
