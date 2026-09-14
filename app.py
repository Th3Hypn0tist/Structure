from __future__ import annotations

import json
import mimetypes
import os
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from server.abstractions import AbstractionLibrary
from server.canonical_state import apply_canonical_state, extract_canonical_state
from server.cw_editor import CWEditorStore
from server.self_projection import build_structure_self_projection
from server.specification import load_current_structure_contracts
from server.start_templates import StartTemplateLibrary
from server.test_runner import run_startup_suite
from server.workspace import WORKSPACE_VERSION, WorkspaceStore, starting_workspace

BASE_DIR = os.path.dirname(__file__)
STATIC_DIR = os.path.realpath(os.path.join(BASE_DIR, "static"))
IMAGES_DIR = os.path.realpath(os.path.join(BASE_DIR, "images"))
HOST = os.environ.get("STRUCTURE_HOST", "0.0.0.0")
PORT = int(os.environ.get("STRUCTURE_PORT", "8765"))
DISPLAY_HOST = "127.0.0.1" if HOST in {"0.0.0.0", "::"} else HOST
STORE = WorkspaceStore(os.path.join(BASE_DIR, "workspace.json"))
ABSTRACTIONS = AbstractionLibrary(os.path.join(BASE_DIR, "library", "abstractions"))
CW_EDITOR = CWEditorStore()
START_TEMPLATES = StartTemplateLibrary(os.path.join(BASE_DIR, "StartTemplate"))


def current_contract_payload() -> dict:
    resolved = load_current_structure_contracts()
    return {
        "specification_ref": resolved["specification_ref"],
        "specification_set": resolved["specification_set"],
        "contracts": resolved["contracts"],
        "index": resolved["index"],
    }


def safe_asset_path(root: str, relative_path: str) -> str:
    decoded = urllib.parse.unquote(relative_path).replace("\\", "/")
    if decoded.startswith("/"):
        decoded = decoded[1:]
    candidate = os.path.realpath(os.path.join(root, decoded))
    if os.path.commonpath([root, candidate]) != root:
        raise ValueError("asset path escapes configured root")
    if not os.path.isfile(candidate):
        raise FileNotFoundError(relative_path)
    return candidate


def asset_content_type(path: str) -> str:
    content_type, _ = mimetypes.guess_type(path)
    if path.endswith(".js"):
        return "application/javascript; charset=utf-8"
    if path.endswith(".css"):
        return "text/css; charset=utf-8"
    if path.endswith(".html"):
        return "text/html; charset=utf-8"
    if content_type and content_type.startswith("text/"):
        return f"{content_type}; charset=utf-8"
    return content_type or "application/octet-stream"


class Handler(BaseHTTPRequestHandler):
    server_version = f"Structure/{WORKSPACE_VERSION}"

    def _body(self) -> dict:
        size = int(self.headers.get("Content-Length", "0") or 0)
        if not size:
            raise ValueError("request body is required")
        payload = json.loads(self.rfile.read(size).decode("utf-8"))
        if not isinstance(payload, dict):
            raise ValueError("JSON body must be an object")
        return payload

    def _json(self, payload: dict, status: int = 200) -> None:
        raw = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _file_path(self, path: str, content_type: str | None = None) -> None:
        with open(path, "rb") as fh:
            raw = fh.read()
        self.send_response(200)
        self.send_header("Content-Type", content_type or asset_content_type(path))
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        path = urllib.parse.urlparse(self.path).path
        try:
            if path == "/":
                return self._file_path(safe_asset_path(STATIC_DIR, "structure.html"))
            if path.startswith("/static/"):
                return self._file_path(safe_asset_path(STATIC_DIR, path.removeprefix("/static/")))
            if path.startswith("/images/"):
                return self._file_path(safe_asset_path(IMAGES_DIR, path.removeprefix("/images/")))
            if path == "/api/health":
                return self._json({"ok": True, "service": "Structure", "version": WORKSPACE_VERSION})
            if path == "/api/contracts":
                return self._json({"ok": True, **current_contract_payload()})
            if path == "/api/contracts/projection":
                return self._json({"ok": True, "projection": build_structure_self_projection()})
            if path == "/api/canonical-state":
                return self._json({"ok": True, "canonical_state": extract_canonical_state(STORE.load())})
            if path == "/api/workspace":
                return self._json({"ok": True, "workspace": STORE.load()})
            if path == "/api/starting-scene":
                return self._json({"ok": True, "workspace": STORE._validate(starting_workspace())})
            if path == "/api/start-templates":
                return self._json({"ok": True, "templates": START_TEMPLATES.list()})
            if path == "/api/abstractions":
                return self._json({"ok": True, "abstractions": ABSTRACTIONS.list()})
            if path.startswith("/api/abstractions/"):
                abstraction_id = urllib.parse.unquote(path.removeprefix("/api/abstractions/"))
                return self._json({"ok": True, "abstraction": ABSTRACTIONS.get(abstraction_id)})
            return self._json({"ok": False, "error": "not_found"}, 404)
        except FileNotFoundError as exc:
            return self._json({"ok": False, "error": str(exc)}, 404)
        except Exception as exc:
            return self._json({"ok": False, "error": str(exc)}, 400)

    def do_POST(self) -> None:
        path = urllib.parse.urlparse(self.path).path
        try:
            if path == "/api/start-templates/load":
                payload = self._body()
                template_id = payload.get("template")
                files = START_TEMPLATES.files(template_id)
                source_id = f"cw:start:{template_id}"
                projection = CW_EDITOR.project(files, source_id=source_id)
                return self._json({
                    "ok": True,
                    "source": {
                        "id": source_id,
                        "name": template_id,
                        "transport": "cw",
                        "origin": f"StartTemplate/{template_id}",
                        "read_only": False,
                        "visible": True,
                    },
                    "projection": projection,
                })
            if path == "/api/cw/projection":
                payload = self._body()
                return self._json({
                    "ok": True,
                    "projection": CW_EDITOR.project(
                        payload.get("files"),
                        source_id=payload.get("source_id"),
                    ),
                })
            if path == "/api/cw/entity":
                payload = self._body()
                return self._json({
                    "ok": True,
                    "entity": CW_EDITOR.entity(
                        source_id=payload.get("source_id"),
                        entity_ref=payload.get("entity_ref"),
                    ),
                })
            if path == "/api/cw/mutate":
                payload = self._body()
                result = CW_EDITOR.mutate(
                    source_id=payload.get("source_id"),
                    mutations=payload.get("mutations"),
                )
                return self._json({"ok": True, **result})
            if path == "/api/cw/entity/rename":
                payload = self._body()
                result = CW_EDITOR.rename_entity(
                    source_id=payload.get("source_id"),
                    entity_ref=payload.get("entity_ref"),
                    name=payload.get("name"),
                )
                return self._json({"ok": True, **result})
            if path == "/api/canonical-state":
                current = STORE.load()
                canonical_state = self._body()
                workspace = STORE.save(apply_canonical_state(current, canonical_state))
                return self._json({
                    "ok": True,
                    "canonical_state": extract_canonical_state(workspace),
                })
            if path == "/api/workspace":
                workspace = STORE.save(self._body())
                return self._json({"ok": True, "workspace": workspace})
            if path == "/api/abstractions":
                abstraction = ABSTRACTIONS.publish(self._body())
                return self._json({"ok": True, "abstraction": abstraction}, 201)
            return self._json({"ok": False, "error": "not_found"}, 404)
        except FileExistsError as exc:
            return self._json({"ok": False, "error": str(exc)}, 409)
        except Exception as exc:
            return self._json({"ok": False, "error": str(exc)}, 400)

    def log_message(self, fmt: str, *args) -> None:
        print(f"[structure] {self.address_string()} {fmt % args}")


def main() -> None:
    run_startup_suite()
    try:
        server = ThreadingHTTPServer((HOST, PORT), Handler)
    except OSError as exc:
        raise RuntimeError(f"Structure failed to bind {HOST}:{PORT}: {exc}") from exc
    print(f"Structure {WORKSPACE_VERSION} -> http://{DISPLAY_HOST}:{PORT} (bind {HOST}:{PORT})")
    try:
        server.serve_forever()
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
