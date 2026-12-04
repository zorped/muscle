#!/usr/bin/env python3
"""Static server for public/ plus a tiny routines persistence API.  Stdlib only.

    python3 server.py [--port 8765] [--host 0.0.0.0]

GET  /api/routines  -> stored document, or {"version":1,"routines":[]}
PUT  /api/routines  -> JSON object with a "routines" array; stored atomically in data/routines.json
"""
import argparse
import json
import mimetypes
import os
import posixpath
import tempfile
import urllib.parse
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.realpath(os.path.join(ROOT, "public"))
DATA_DIR = os.path.join(ROOT, "data")
ROUTINES = os.path.join(DATA_DIR, "routines.json")
MAX_BODY = 1024 * 1024
EMPTY = {"version": 1, "routines": []}

mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/manifest+json", ".webmanifest")

IMMUTABLE_EXT = {".webp", ".jpg", ".jpeg", ".png", ".gif", ".svg", ".ico", ".woff", ".woff2"}


class Handler(SimpleHTTPRequestHandler):
    server_version = "MuscleGym/1.0"
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map}

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=PUBLIC, **kw)

    # ---- static -----------------------------------------------------
    def translate_path(self, path):
        path = urllib.parse.urlsplit(path).path
        path = posixpath.normpath(urllib.parse.unquote(path))
        parts = [p for p in path.split("/") if p and p not in (".", "..")]
        full = os.path.realpath(os.path.join(PUBLIC, *parts))
        if full != PUBLIC and not full.startswith(PUBLIC + os.sep):
            return os.path.join(PUBLIC, "__forbidden__")  # symlink escape -> 404
        return full

    def end_headers(self):
        ext = os.path.splitext(urllib.parse.urlsplit(self.path).path)[1].lower()
        if self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store")
        elif ext in IMMUTABLE_EXT:
            self.send_header("Cache-Control", "public, max-age=604800")
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        if self.path.split("?", 1)[0] == "/api/routines":
            return self.api_get()
        return super().do_GET()

    def do_HEAD(self):
        if self.path.split("?", 1)[0] == "/api/routines":
            return self.api_get(head=True)
        return super().do_HEAD()

    # ---- api ---------------------------------------------------------
    def send_json(self, obj, status=200, head=False):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if not head:
            self.wfile.write(body)

    def api_get(self, head=False):
        try:
            with open(ROUTINES, "rb") as f:
                body = f.read()
            json.loads(body)  # don't serve a corrupt file
        except (FileNotFoundError, ValueError):
            return self.send_json(EMPTY, head=head)
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if not head:
            self.wfile.write(body)

    def do_PUT(self):
        if self.path.split("?", 1)[0] != "/api/routines":
            return self.send_json({"ok": False, "error": "not found"}, 404)
        cl = self.headers.get("Content-Length")
        if cl is None or not cl.isdigit():
            return self.send_json({"ok": False, "error": "Content-Length required"}, 411)
        n = int(cl)
        if n > MAX_BODY:
            self.close_connection = True
            return self.send_json({"ok": False, "error": "body too large (max 1 MB)"}, 413)
        raw = self.rfile.read(n)
        try:
            doc = json.loads(raw.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return self.send_json({"ok": False, "error": "invalid JSON"}, 400)
        if not isinstance(doc, dict) or not isinstance(doc.get("routines"), list):
            return self.send_json({"ok": False, "error": 'body must be an object with a "routines" array'}, 400)
        os.makedirs(DATA_DIR, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=DATA_DIR, prefix=".routines-", suffix=".tmp")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(raw)
                f.flush()
                os.fsync(f.fileno())
            os.chmod(tmp, 0o644)
            os.replace(tmp, ROUTINES)
        except OSError as e:
            try:
                os.unlink(tmp)
            except OSError:
                pass
            return self.send_json({"ok": False, "error": str(e)}, 500)
        self.send_json({"ok": True})

    def do_POST(self):
        self.send_json({"ok": False, "error": "method not allowed"}, 405)

    do_DELETE = do_PATCH = do_POST

    def log_message(self, fmt, *args):
        super().log_message(fmt, *args)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--host", default="0.0.0.0")
    a = ap.parse_args()
    os.makedirs(DATA_DIR, exist_ok=True)
    srv = ThreadingHTTPServer((a.host, a.port), Handler)
    srv.daemon_threads = True
    print("serving %s on http://%s:%d" % (PUBLIC, a.host, a.port), flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
