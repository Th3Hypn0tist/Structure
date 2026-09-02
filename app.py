from __future__ import annotations

import json
import mimetypes
import os
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from server.abstractions import AbstractionLibrary
from server.canonical_state import apply_canonical_state, extract_canonical_state
from server.repository_projection_dispatch import build_repository_projection
from server.self_projection import build_structure_self_projection
from server.specification import load_current_structure_contracts
from server.test_runner import run_startup_suite
from server.workspace import WORKSPACE_VERSION, WorkspaceStore, starting_workspace

BASE_DIR = os.path.dirname(__file__)
STATIC_DIR = os.path.realpath(os.path.join(BASE_DIR, "static"))
IMAGES_DIR = os.path.realpath(os.path.join(BASE_DIR, "images"))
HOST = os.environ.get("STRUCTURE_HOST", "127.0.0.1")
PORT = int(os.environ.get("STRUCTURE_PORT", "8765"))
STORE = WorkspaceStore(os.path.join(BASE_DIR, "workspace.json"))
ABSTRACTIONS = AbstractionLibrary(os.path.join(BASE_DIR, "library", "abstractions"))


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

    def _error(self, exc: Exception, status: int = 400) -> None:
        self._json({"ok": False, "error": f"{type(exc).__name__}: {exc}"}, status)

    def do_GET(self) -> None:
        try:
            parsed = urllib.parse.urlsplit(self.path)
            path = parsed.path
            if path == "/":
                return self._serve_file(os.path.join(STATIC_DIR, "index.html"))
            if path == "/api/workspace":
                return self._json({"ok": True, "workspace": STORE.load()})
            if path == "/api/contracts/current":
                return self._json({"ok": True, **current_contract_payload()})
            if path == "/api/abstractions":
                return self._json({"ok": True, "abstractions": ABSTRACTIONS.list()})
            if path == "/api/self-projection":
                return self._json({"ok": True, "projection": build_structure_self_projection(current_contract_payload())})
            if path.startswith("/static/"):
                return self._serve_file(safe_asset_path(STATIC_DIR, path[len("/static/"):]))
            if path.startswith("/images/"):
                return self._serve_file(safe_asset_path(IMAGES_DIR, path[len("/images/"):]))
            return self._json({"ok": False, "error": "not found"}, 404)
        except FileNotFoundError as exc:
            self._error(exc, 404)
        except Exception as exc:
            self._error(exc)

    def do_POST(self) -> None:
        try:
            parsed = urllib.parse.urlsplit(self.path)
            path = parsed.path
            payload = self._body()
            if path == "/api/workspace":
                workspace = payload.get("workspace")
                return self._json({"ok": True, "workspace": STORE.save(workspace)})
            if path == "/api/workspace/new":
                return self._json({"ok": True, "workspace": starting_workspace()})
            if path == "/api/canonical-state/apply":
                workspace = payload.get("workspace")
                canonical_state = payload.get("canonical_state")
                return self._json({"ok": True, "workspace": apply_canonical_state(workspace, canonical_state)})
            if path == "/api/canonical-state/extract":
                workspace = payload.get("workspace")
                return self._json({"ok": True, "canonical_state": extract_canonical_state(workspace)})
            if path == "/api/repository/projection":
                files = payload.get("files")
                source_id = payload.get("source_id")
                return self._json({"ok": True, "projection": build_repository_projection(files, source_id=source_id)})
            return self._json({"ok": False, "error": "not found"}, 404)
        except FileNotFoundError as exc:
            self._error(exc, 404)
        except Exception as exc:
            self._error(exc)

    def _serve_file(self, path: str) -> None:
        with open(path, "rb") as fh:
            raw = fh.read()
        self.send_response(200)
        self.send_header("Content-Type", asset_content_type(path))
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


def main() -> int:
    if run_startup_suite() != 0:
        return 1
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Structure {WORKSPACE_VERSION} running at http://{HOST}:{PORT}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
