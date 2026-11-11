from __future__ import annotations

import base64
import io
import json
import mimetypes
import os
import re
import urllib.parse
import uuid
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from server.cw_batch import create_properties_batch
from server.cw_authoring_catalog import build_authoring_catalog
from server.cw_editor import CWEditorStore, CWRevisionConflict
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
CW_EDITOR = CWEditorStore(os.path.join(BASE_DIR, "cw-editor-sources.json"))
START_TEMPLATES = StartTemplateLibrary(os.path.join(BASE_DIR, "StartTemplate"))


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


def cw_package_zip(files: list[dict[str, str]]) -> bytes:
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for item in files:
            path = item.get("path")
            if not isinstance(path, str) or not path:
                raise ValueError("CW export artifact path missing")
            if "content" in item:
                content = item["content"]
                if not isinstance(content, str):
                    raise ValueError(f"CW export text artifact is invalid: {path}")
                raw = content.encode("utf-8")
            elif "content_base64" in item:
                content = item["content_base64"]
                if not isinstance(content, str):
                    raise ValueError(f"CW export binary artifact is invalid: {path}")
                raw = base64.b64decode(content, validate=True)
            else:
                raise ValueError(f"CW export artifact content missing: {path}")
            archive.writestr(path, raw)
    return output.getvalue()


def required_cw_revision(payload: dict) -> str:
    """Canonical write APIs require the source revision seen by the caller."""
    revision = payload.get("expected_revision")
    if not isinstance(revision, str) or re.fullmatch(r"[a-f0-9]{64}", revision) is None:
        raise ValueError("CW edit requires an accepted SHA-256 expected_revision")
    return revision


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

    def _bytes(self, raw: bytes, content_type: str, filename: str | None = None) -> None:
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        if filename:
            safe_name = filename.replace('"', "").replace("\r", "").replace("\n", "")
            self.send_header("Content-Disposition", f'attachment; filename="{safe_name}"')
        self.end_headers()
        self.wfile.write(raw)

    def _file_path(self, path: str, content_type: str | None = None) -> None:
        with open(path, "rb") as fh:
            raw = fh.read()
        self._bytes(raw, content_type or asset_content_type(path))

    def do_GET(self) -> None:
        path = urllib.parse.urlparse(self.path).path
        try:
            if path == "/":
                return self._file_path(safe_asset_path(STATIC_DIR, "structure.html"))
            if path == "/3d":
                return self._file_path(safe_asset_path(STATIC_DIR, "structure3d.html"))
            if path.startswith("/static/"):
                return self._file_path(safe_asset_path(STATIC_DIR, path.removeprefix("/static/")))
            if path.startswith("/images/"):
                return self._file_path(safe_asset_path(IMAGES_DIR, path.removeprefix("/images/")))
            if path == "/api/health":
                return self._json({"ok": True, "service": "Structure", "version": WORKSPACE_VERSION})
            if path == "/api/workspace":
                return self._json({"ok": True, "workspace": STORE.load()})
            if path == "/api/cw/source-snapshot":
                params = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                source_ids = params.get("source_id", [])
                if len(source_ids) != 1 or not source_ids[0]:
                    raise ValueError("CW snapshot requires exactly one source_id")
                return self._json({
                    "ok": True,
                    **CW_EDITOR.read_source_snapshot(source_id=source_ids[0]),
                })
            if path == "/api/cw/representation":
                params = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                source_ids = params.get("source_id", [])
                if len(source_ids) != 1 or not source_ids[0]:
                    raise ValueError("CW representation requires exactly one source_id")
                return self._json({"ok": True, "projection": CW_EDITOR.read_projection(source_id=source_ids[0])})
            if path == "/api/cw/document":
                params = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                source_ids = params.get("source_id", [])
                if len(source_ids) != 1 or not source_ids[0]:
                    raise ValueError("CW document requires exactly one source_id")
                return self._json({"ok": True, "document": CW_EDITOR.document(source_id=source_ids[0])})
            if path == "/api/cw/authoring/catalog":
                params = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                source_ids = params.get("source_id", [])
                if len(source_ids) != 1 or not source_ids[0]:
                    raise ValueError("CW authoring catalog requires exactly one source_id")
                catalog = build_authoring_catalog(CW_EDITOR.files(source_id=source_ids[0]))
                return self._json({"ok": True, "catalog": catalog})
            if path == "/api/workspace/new":
                return self._json({"ok": True, "workspace": STORE._validate(starting_workspace())})
            if path == "/api/start-templates":
                return self._json({"ok": True, "templates": START_TEMPLATES.list()})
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
                # A new template session must not overwrite a previously
                # accepted project using the same template identifier.
                source_id = f"cw:start:{template_id}:{uuid.uuid4().hex}"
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
                source_id = payload.get("source_id")
                CW_EDITOR.project(
                    payload.get("files"),
                    source_id=source_id,
                    expected_revision=payload.get("expected_revision"),
                )
                # Both derived outputs must come from one accepted package
                # snapshot, including its revision and authoring catalog.
                return self._json({
                    "ok": True,
                    **CW_EDITOR.read_source_snapshot(source_id=source_id),
                })
            if path == "/api/cw/entity":
                payload = self._body()
                return self._json({
                    "ok": True,
                    **CW_EDITOR.read_entity_snapshot(
                        source_id=payload.get("source_id"),
                        entity_ref=payload.get("entity_ref"),
                    ),
                })
            if path == "/api/cw/model/replace":
                payload = self._body()
                result = CW_EDITOR.replace_document(
                    source_id=payload.get("source_id"),
                    document=payload.get("document"),
                    expected_revision=required_cw_revision(payload),
                )
                return self._json({"ok": True, **result})
            if path == "/api/cw/mutate":
                payload = self._body()
                result = CW_EDITOR.mutate(
                    source_id=payload.get("source_id"),
                    mutations=payload.get("mutations"),
                    expected_revision=required_cw_revision(payload),
                )
                return self._json({"ok": True, **result})
            if path == "/api/cw/entity/rename":
                payload = self._body()
                result = CW_EDITOR.rename_entity(
                    source_id=payload.get("source_id"),
                    entity_ref=payload.get("entity_ref"),
                    name=payload.get("name"),
                    expected_revision=required_cw_revision(payload),
                )
                return self._json({"ok": True, **result})
            if path == "/api/cw/entity/create":
                payload = self._body()
                result = CW_EDITOR.create_entity(
                    source_id=payload.get("source_id"),
                    entity=payload.get("entity"),
                    artifact_ref=payload.get("artifact_ref"),
                    expected_revision=required_cw_revision(payload),
                )
                return self._json({"ok": True, **result})
            if path == "/api/cw/entity/delete":
                payload = self._body()
                result = CW_EDITOR.delete_entity(
                    source_id=payload.get("source_id"),
                    entity_ref=payload.get("entity_ref"),
                    expected_revision=required_cw_revision(payload),
                )
                return self._json({"ok": True, **result})
            if path == "/api/cw/property/create":
                payload = self._body()
                result = CW_EDITOR.create_property(
                    source_id=payload.get("source_id"),
                    owner_entity_ref=payload.get("owner_entity_ref"),
                    property=payload.get("property"),
                    expected_revision=required_cw_revision(payload),
                )
                return self._json({"ok": True, **result})
            if path == "/api/cw/property/batch-create":
                payload = self._body()
                result = create_properties_batch(
                    CW_EDITOR,
                    source_id=payload.get("source_id"),
                    operations=payload.get("operations"),
                    expected_revision=required_cw_revision(payload),
                )
                return self._json({"ok": True, **result})
            if path == "/api/cw/property/delete":
                payload = self._body()
                result = CW_EDITOR.delete_property(
                    source_id=payload.get("source_id"),
                    owner_entity_ref=payload.get("owner_entity_ref"),
                    property_id=payload.get("property_id"),
                    expected_revision=required_cw_revision(payload),
                )
                return self._json({"ok": True, **result})
            if path == "/api/cw/export":
                payload = self._body()
                source_id = payload.get("source_id")
                # Export is a read-only accepted snapshot operation. Legacy
                # document payloads are checked, never implicitly committed.
                if "document" in payload:
                    files = CW_EDITOR.export_document_files(
                        source_id=source_id,
                        document=payload["document"],
                        expected_revision=payload.get("expected_revision"),
                    )
                else:
                    files = CW_EDITOR.export_current_files(
                        source_id=source_id,
                        expected_revision=payload.get("expected_revision"),
                    )
                filename = payload.get("filename")
                if not isinstance(filename, str) or not filename.strip():
                    filename = f"{str(source_id).replace(':', '-')}.cwpkg"
                if not filename.endswith(".cwpkg"):
                    filename += ".cwpkg"
                return self._bytes(cw_package_zip(files), "application/zip", filename)
            if path == "/api/workspace":
                workspace = STORE.save(self._body())
                return self._json({"ok": True, "workspace": workspace})
            return self._json({"ok": False, "error": "not_found"}, 404)
        except (FileExistsError, CWRevisionConflict) as exc:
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
