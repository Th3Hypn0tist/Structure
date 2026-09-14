from __future__ import annotations

import copy
import json
import os
import tempfile
from typing import Any

WORKSPACE_VERSION = "1.0.0"

DEFAULT_WORKSPACE: dict[str, Any] = {
    "version": WORKSPACE_VERSION,
    "sources": [],
    "projections": [],
    "camera": {
        "position": [0.0, 1.5, 16.0],
        "reference": [0.0, 0.0, 0.0],
        "yaw": 0.0,
        "pitch": 0.0,
        "fov": 60.0,
    },
    "settings": {
        "camera": {
            "movement_speed": 6.0,
            "mouse_sensitivity": 0.0025,
            "wheel_zoom_speed": 0.015,
            "drag_pan_speed": 0.01,
            "near_clip": 0.05,
            "far_clip": 1000.0,
        },
        "view": {
            "node_master_size": 1.0,
            "grid_visible": True,
            "snap_to_grid": True,
            "grid_size": 1.0,
            "property_panel_size": 1.0,
            "show_all_props": False,
        },
        "link_visualization": {
            "anchor_spacing": 0.28,
            "anchor_offset": 0.58,
            "base_flow_speed": 0.15,
            "flow_width": 0.18,
        },
        "event_playback": {
            "active_link_speed": 2.0,
            "event_activation_duration": 0.30,
            "effect_travel_duration": 1.20,
            "target_effect_duration": 0.30,
            "next_event_delay": 0.20,
            "branch_delay": 0.10,
            "completion_hold": 0.50,
            "fade_out_duration": 0.35,
            "playback_speed": 1.00,
        },
    },
}


def starting_workspace() -> dict[str, Any]:
    return copy.deepcopy(DEFAULT_WORKSPACE)


def _require_object(parent: dict[str, Any], field: str, context: str) -> dict[str, Any]:
    value = parent.get(field)
    if not isinstance(value, dict):
        raise ValueError(f"{context}.{field} must be an object")
    return value


def _require_array(parent: dict[str, Any], field: str, context: str) -> list[Any]:
    value = parent.get(field)
    if not isinstance(value, list):
        raise ValueError(f"{context}.{field} must be an array")
    return value


def _require_number(parent: dict[str, Any], field: str, context: str) -> float:
    value = parent.get(field)
    if not isinstance(value, (int, float)) or isinstance(value, bool):
        raise ValueError(f"{context}.{field} must be numeric")
    return float(value)


def _require_vector(parent: dict[str, Any], field: str, context: str) -> list[float]:
    value = parent.get(field)
    if not (
        isinstance(value, list)
        and len(value) == 3
        and all(isinstance(item, (int, float)) and not isinstance(item, bool) for item in value)
    ):
        raise ValueError(f"{context}.{field} must be [x,y,z]")
    return [float(item) for item in value]


def _validate_sources(sources: list[Any]) -> None:
    allowed_fields = {"id", "name", "transport", "origin", "read_only", "visible"}
    seen: set[str] = set()
    for source in sources:
        if not isinstance(source, dict):
            raise ValueError("workspace.sources entries must be objects")
        missing = allowed_fields - set(source)
        if missing:
            raise ValueError(f"workspace source missing required fields: {sorted(missing)}")
        extra = set(source) - allowed_fields
        if extra:
            raise ValueError(f"workspace source has unsupported fields: {sorted(extra)}")
        source_id = source["id"]
        if not isinstance(source_id, str) or not source_id:
            raise ValueError("workspace source id must be a non-empty string")
        if source_id in seen:
            raise ValueError(f"duplicate workspace source id: {source_id}")
        seen.add(source_id)
        if not isinstance(source["name"], str) or not source["name"].strip():
            raise ValueError(f"workspace source {source_id}.name must be a non-empty string")
        if source["transport"] != "cw":
            raise ValueError(f"workspace source {source_id}.transport must be 'cw'")
        if not isinstance(source["origin"], str) or not source["origin"].strip():
            raise ValueError(f"workspace source {source_id}.origin must be a non-empty string")
        if not isinstance(source["read_only"], bool):
            raise ValueError(f"workspace source {source_id}.read_only must be boolean")
        if not isinstance(source["visible"], bool):
            raise ValueError(f"workspace source {source_id}.visible must be boolean")


def _validate_transform(value: Any, context: str) -> dict[str, list[float]]:
    if not isinstance(value, dict):
        raise ValueError(f"{context} must be an object")
    allowed = {"position", "rotation_deg", "scale"}
    if set(value) != allowed:
        raise ValueError(f"{context} must contain exactly {sorted(allowed)}")
    value["position"] = _require_vector(value, "position", context)
    value["rotation_deg"] = _require_vector(value, "rotation_deg", context)
    value["scale"] = _require_vector(value, "scale", context)
    if any(component == 0 for component in value["scale"]):
        raise ValueError(f"{context}.scale components must be non-zero")
    return value


def _validate_node_positions(value: Any, context: str) -> dict[str, list[float]]:
    if not isinstance(value, dict):
        raise ValueError(f"{context} must be an object")
    for ref, position in list(value.items()):
        if not isinstance(ref, str) or not ref:
            raise ValueError(f"{context} keys must be non-empty projection node refs")
        holder = {"position": position}
        value[ref] = _require_vector(holder, "position", context)
    return value


def _validate_hierarchy_states(value: Any, context: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{context} must be an object")
    for hierarchy_ref, state in value.items():
        if not isinstance(hierarchy_ref, str) or not hierarchy_ref:
            raise ValueError(f"{context} keys must be non-empty hierarchy refs")
        if not isinstance(state, dict):
            raise ValueError(f"{context}.{hierarchy_ref} must be an object")
        allowed = {"root_ref", "depth", "node_positions"}
        if set(state) != allowed:
            raise ValueError(f"{context}.{hierarchy_ref} must contain exactly {sorted(allowed)}")
        root_ref = state["root_ref"]
        if root_ref is not None and (not isinstance(root_ref, str) or not root_ref):
            raise ValueError(f"{context}.{hierarchy_ref}.root_ref must be null or non-empty string")
        depth = state["depth"]
        if depth is not None and (not isinstance(depth, int) or isinstance(depth, bool) or depth < 1):
            raise ValueError(f"{context}.{hierarchy_ref}.depth must be null or positive integer")
        _validate_node_positions(state["node_positions"], f"{context}.{hierarchy_ref}.node_positions")
    return value


def _validate_display(value: Any, context: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{context} must be an object")
    allowed = {"hidden_link_types", "events_visible", "vertical_sort", "collapse_equal"}
    if set(value) != allowed:
        raise ValueError(f"{context} must contain exactly {sorted(allowed)}")
    hidden = value["hidden_link_types"]
    if not isinstance(hidden, dict) or any(not isinstance(key, str) or not key or flag is not True for key, flag in hidden.items()):
        raise ValueError(f"{context}.hidden_link_types must map non-empty link refs to true")
    if not isinstance(value["events_visible"], bool):
        raise ValueError(f"{context}.events_visible must be boolean")
    if not isinstance(value["vertical_sort"], str) or not value["vertical_sort"]:
        raise ValueError(f"{context}.vertical_sort must be a non-empty string")
    if not isinstance(value["collapse_equal"], bool):
        raise ValueError(f"{context}.collapse_equal must be boolean")
    return value


def _validate_projections(projections: list[Any], source_ids: set[str]) -> None:
    allowed_fields = {
        "id", "source_id", "hierarchy_ref", "dimensionality", "view_mode",
        "transform", "hierarchy_states", "display", "visible", "order",
    }
    seen: set[str] = set()
    for projection in projections:
        if not isinstance(projection, dict):
            raise ValueError("workspace.projections entries must be objects")
        missing = allowed_fields - set(projection)
        if missing:
            raise ValueError(f"workspace projection missing required fields: {sorted(missing)}")
        extra = set(projection) - allowed_fields
        if extra:
            raise ValueError(f"workspace projection has unsupported fields: {sorted(extra)}")
        projection_id = projection["id"]
        if not isinstance(projection_id, str) or not projection_id:
            raise ValueError("workspace projection id must be a non-empty string")
        if projection_id in seen:
            raise ValueError(f"duplicate workspace projection id: {projection_id}")
        seen.add(projection_id)
        source_id = projection["source_id"]
        if source_id not in source_ids:
            raise ValueError(f"workspace projection {projection_id}.source_id does not resolve: {source_id}")
        hierarchy_ref = projection["hierarchy_ref"]
        if not isinstance(hierarchy_ref, str) or not hierarchy_ref:
            raise ValueError(f"workspace projection {projection_id}.hierarchy_ref must be non-empty string")
        if projection["dimensionality"] not in {"2d", "3d"}:
            raise ValueError(f"workspace projection {projection_id}.dimensionality must be '2d' or '3d'")
        if not isinstance(projection["view_mode"], str) or not projection["view_mode"]:
            raise ValueError(f"workspace projection {projection_id}.view_mode must be non-empty string")
        _validate_transform(projection["transform"], f"workspace projection {projection_id}.transform")
        states = _validate_hierarchy_states(projection["hierarchy_states"], f"workspace projection {projection_id}.hierarchy_states")
        if hierarchy_ref not in states:
            raise ValueError(f"workspace projection {projection_id} has no state for active hierarchy {hierarchy_ref}")
        _validate_display(projection["display"], f"workspace projection {projection_id}.display")
        if not isinstance(projection["visible"], bool):
            raise ValueError(f"workspace projection {projection_id}.visible must be boolean")
        if not isinstance(projection["order"], int) or isinstance(projection["order"], bool):
            raise ValueError(f"workspace projection {projection_id}.order must be integer")


def _validate_settings(settings: dict[str, Any]) -> None:
    allowed = {"camera", "view", "link_visualization", "event_playback"}
    if set(settings) != allowed:
        raise ValueError(f"workspace.settings must contain exactly {sorted(allowed)}")

    camera = _require_object(settings, "camera", "settings")
    for field in ("movement_speed", "mouse_sensitivity", "wheel_zoom_speed", "drag_pan_speed", "near_clip", "far_clip"):
        camera[field] = _require_number(camera, field, "settings.camera")

    view = _require_object(settings, "view", "settings")
    for field in ("node_master_size", "grid_size", "property_panel_size"):
        view[field] = _require_number(view, field, "settings.view")
    for field in ("grid_visible", "snap_to_grid", "show_all_props"):
        if not isinstance(view.get(field), bool):
            raise ValueError(f"settings.view.{field} must be boolean")

    links = _require_object(settings, "link_visualization", "settings")
    for field in ("anchor_spacing", "anchor_offset", "base_flow_speed", "flow_width"):
        links[field] = _require_number(links, field, "settings.link_visualization")

    event = _require_object(settings, "event_playback", "settings")
    event_fields = {
        "active_link_speed",
        "event_activation_duration",
        "effect_travel_duration",
        "target_effect_duration",
        "next_event_delay",
        "branch_delay",
        "completion_hold",
        "fade_out_duration",
        "playback_speed",
    }
    if set(event) != event_fields:
        raise ValueError(f"settings.event_playback must contain exactly {sorted(event_fields)}")
    for field in sorted(event_fields):
        event[field] = _require_number(event, field, "settings.event_playback")
    if event["playback_speed"] <= 0:
        raise ValueError("settings.event_playback.playback_speed must be positive")
    for field in event_fields - {"playback_speed"}:
        if event[field] < 0:
            raise ValueError(f"settings.event_playback.{field} must be non-negative")


class WorkspaceStore:
    def __init__(self, path: str):
        self.path = path

    def load(self) -> dict[str, Any]:
        if not os.path.exists(self.path):
            raise FileNotFoundError(f"workspace not found: {self.path}")
        with open(self.path, "r", encoding="utf-8") as fh:
            data = json.load(fh)
        return self._validate(data)

    def save(self, data: dict[str, Any]) -> dict[str, Any]:
        data = self._validate(data)
        directory = os.path.dirname(self.path) or "."
        fd, temp_path = tempfile.mkstemp(prefix="structure-", suffix=".json", dir=directory)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(data, fh, ensure_ascii=False, indent=2)
                fh.write("\n")
            os.replace(temp_path, self.path)
        finally:
            if os.path.exists(temp_path):
                os.unlink(temp_path)
        return data

    def _validate(self, data: dict[str, Any]) -> dict[str, Any]:
        if not isinstance(data, dict):
            raise ValueError("workspace must be an object")
        if data.get("version") != WORKSPACE_VERSION:
            raise ValueError(f"workspace.version must be exactly {WORKSPACE_VERSION}; no legacy migration is performed")

        allowed = {"version", "sources", "projections", "camera", "settings"}
        extra = set(data) - allowed
        if extra:
            raise ValueError(f"workspace has unsupported fields: {sorted(extra)}")
        missing = allowed - set(data)
        if missing:
            raise ValueError(f"workspace missing required fields: {sorted(missing)}")

        sources = _require_array(data, "sources", "workspace")
        projections = _require_array(data, "projections", "workspace")
        camera = _require_object(data, "camera", "workspace")
        settings = _require_object(data, "settings", "workspace")

        _validate_sources(sources)
        _validate_projections(projections, {source["id"] for source in sources})

        camera["position"] = _require_vector(camera, "position", "camera")
        camera["reference"] = _require_vector(camera, "reference", "camera")
        for field in ("yaw", "pitch", "fov"):
            camera[field] = _require_number(camera, field, "camera")
        if not 15.0 <= camera["fov"] <= 170.0:
            raise ValueError("camera.fov must be within 15..170 degrees")

        _validate_settings(settings)
        return data
