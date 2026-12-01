"""Zero-dependency local HTTP server for PlayForge static mini-game studio."""

from __future__ import annotations

import json
import mimetypes
import urllib.parse
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playforge.engine import (
    GAME_CATALOG,
    evaluate_circle_rank,
    evaluate_office_persona,
    evaluate_reflex_rank,
    pelican_rank,
)

WEB_DIR = Path(__file__).resolve().parent.parent / "web"
mimetypes.add_type("application/manifest+json", ".webmanifest")


def create_server(host: str = "127.0.0.1", port: int = 8094) -> ThreadingHTTPServer:
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt: str, *args) -> None:
            pass

        def _send(
            self,
            body: bytes,
            ctype: str,
            status: HTTPStatus = HTTPStatus.OK,
            *,
            send_body: bool = True,
        ) -> None:
            self.send_response(status)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            if send_body:
                self.wfile.write(body)

        def _send_json(
            self,
            obj: dict,
            status: HTTPStatus = HTTPStatus.OK,
            *,
            send_body: bool = True,
        ) -> None:
            self._send(
                json.dumps(obj, ensure_ascii=False).encode("utf-8"),
                "application/json; charset=utf-8",
                status,
                send_body=send_body,
            )

        def _handle_read(self, *, send_body: bool) -> None:
            path = urllib.parse.unquote(urllib.parse.urlparse(self.path).path)
            if path == "/api/games":
                return self._send_json({"ok": True, "games": list(GAME_CATALOG)}, send_body=send_body)
            if "\x00" in path or "\\" in path or ".." in path.split("/"):
                return self._send(b"Bad Request", "text/plain", HTTPStatus.BAD_REQUEST, send_body=send_body)
            rel = "index.html" if path in {"/", "/index.html"} else path.lstrip("/")
            if "\x00" in rel or "\\" in rel or ".." in rel.split("/") or rel.startswith("/"):
                return self._send(b"Bad Request", "text/plain", HTTPStatus.BAD_REQUEST, send_body=send_body)
            web_root = WEB_DIR.resolve()
            target = (web_root / rel).resolve()
            if not target.is_relative_to(web_root) or not target.is_file():
                return self._send(b"Not Found", "text/plain", HTTPStatus.NOT_FOUND, send_body=send_body)
            ctype, _ = mimetypes.guess_type(str(target))
            suffix = (
                "; charset=utf-8"
                if (ctype or "").startswith("text/")
                or (ctype or "").endswith("javascript")
                or (ctype or "").endswith("+json")
                else ""
            )
            self._send(target.read_bytes(), (ctype or "application/octet-stream") + suffix, send_body=send_body)

        def do_GET(self) -> None:
            self._handle_read(send_body=True)

        def do_HEAD(self) -> None:
            self._handle_read(send_body=False)

        def do_POST(self) -> None:
            path = urllib.parse.urlparse(self.path).path
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if length <= 0 or length > 64 * 1024:
                    return self._send_json({"ok": False, "error": "Invalid payload"}, HTTPStatus.BAD_REQUEST)
                body = json.loads(self.rfile.read(length).decode("utf-8"))
            except Exception:
                return self._send_json({"ok": False, "error": "Invalid JSON"}, HTTPStatus.BAD_REQUEST)

            if not isinstance(body, dict):
                return self._send_json({"ok": False, "error": "JSON body must be an object"}, HTTPStatus.BAD_REQUEST)

            if path == "/api/rank/pelican":
                try:
                    rank = pelican_rank(body.get("distance_m", 0))
                except (TypeError, ValueError) as exc:
                    return self._send_json({"ok": False, "error": str(exc)}, HTTPStatus.BAD_REQUEST)
                return self._send_json({"ok": True, "rank": rank})
            if path == "/api/rank/office":
                try:
                    res = evaluate_office_persona(
                        body.get("sanity", 50),
                        body.get("slacking", 50),
                        body.get("savings", 50),
                    )
                except (TypeError, ValueError) as exc:
                    return self._send_json({"ok": False, "error": str(exc)}, HTTPStatus.BAD_REQUEST)
                return self._send_json({"ok": True, "result": res})
            if path == "/api/rank/circle":
                try:
                    rank = evaluate_circle_rank(body.get("score"))
                except (TypeError, ValueError) as exc:
                    return self._send_json({"ok": False, "error": str(exc)}, HTTPStatus.BAD_REQUEST)
                return self._send_json({"ok": True, "rank": rank})
            if path == "/api/rank/reflex":
                try:
                    rank = evaluate_reflex_rank(body.get("avg_ms"))
                except (TypeError, ValueError) as exc:
                    return self._send_json({"ok": False, "error": str(exc)}, HTTPStatus.BAD_REQUEST)
                return self._send_json({"ok": True, "rank": rank})
            return self._send_json({"ok": False, "error": "Not Found"}, HTTPStatus.NOT_FOUND)

    return ThreadingHTTPServer((host, port), Handler)
