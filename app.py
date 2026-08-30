from __future__ import annotations

import json
import mimetypes
import os
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from server.abstraction_creation import analyze_abstraction_creation, compile_abstraction_creation
from server.abstractions import AbstractionLibrary
from server.derived_dependencies import evaluate_derived_dependencies
from server.readiness import evaluate_readiness
from server.test_runner import run_startup_suite
from server.workspace import WORKSPACE_VERSION, WorkspaceStore, starting_workspace

BASE_DIR = os.path.dirname(__file__)
STATIC_DIR = os.path.realpath(os.path.join(BASE_DIR, "static"))
IMAGES_DIR = os.path.realpath(os.path.join(BASE_DIR, "images"))
HOST = os.environ.get("STRUCTURE_HOST", "127.0.0.1")
PORT = int(os.environ.get("STRUCTURE_PORT", "8765"))
STORE = WorkspaceStore(os.path.join(BASE_DIR, "workspace.json"))
ABSTRACTIONS = AbstractionLibrary(os.path.join(BASE_DIR, "library", "abstractions"))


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


def workspace_payload(workspace: dict) -> dict:
    return {
        "ok": True,
        "workspace": workspace,
        "readiness": evaluate_readiness(workspace),
        "derived_dependencies": evaluate_derived_dependencies(workspace),
    }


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
            if path == "/api/workspace":
                return self._json(workspace_payload(STORE.load()))
            if path == "/api/readiness":
                workspace = STORE.load()
                return self._json({
                    "ok": True,
                    "readiness": evaluate_readiness(workspace),
                    "derived_dependencies": evaluate_derived_dependencies(workspace),
                })
            if path == "/api/starting-scene":
                workspace = STORE._validate(starting_workspace())
                return self._json(workspace_payload(workspace))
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
            if path == "/api/workspace":
                workspace = STORE.save(self._body())
                return self._json(workspace_payload(workspace))
            if path == "/api/abstractions/preview":
                body = self._body()
                workspace = body.get("workspace")
                selected_entity_ids = body.get("selected_entity_ids")
                if not isinstance(workspace, dict):
                    raise ValueError("abstraction preview requires workspace object")
                STORE._validate(workspace)
                preview = analyze_abstraction_creation(workspace, selected_entity_ids)
                return self._json({"ok": True, "preview": preview})
            if path == "/api/abstractions/compile":
                body = self._body()
                workspace = body.get("workspace")
                if not isinstance(workspace, dict):
                    raise ValueError("abstraction compile requires workspace object")
                STORE._validate(workspace)
                result = compile_abstraction_creation(
                    workspace,
                    body.get("selected_entity_ids"),
                    abstraction_id=body.get("abstraction_id"),
                    abstraction_name=body.get("abstraction_name"),
                    mount_position=body.get("mount_position"),
                    required_input_positions=body.get("required_input_positions"),
                )
                return self._json({"ok": True, "result": result})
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
    print(f"Structure {WORKSPACE_VERSION} -> http://{HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()


if __name__ == "__main__":
    main()
