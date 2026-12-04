"""Frontend dev server (NOT the real server). Serves public/ on another port while server.py
is not available. Falls back to tests/fixtures/ for data/*.json when public/data is empty and to
vendor JPGs for missing img/ex/*.webp. Implements /api/routines in tests/.dev-routines.json.

    python3 tests/devserver.py [port]   (default 8790)
"""
import json, os, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, "public")
FIX = os.path.join(ROOT, "tests", "fixtures")
VEND = os.path.join(ROOT, "vendor", "free-exercise-db", "exercises")
STORE = os.path.join(ROOT, "tests", ".dev-routines.json")


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=PUB, **k)

    def translate_path(self, path):
        p = super().translate_path(path)
        rel = os.path.relpath(p, PUB)
        if not os.path.exists(p):
            if rel.startswith("data" + os.sep):
                alt = os.path.join(FIX, os.path.basename(rel))
                if os.path.exists(alt):
                    return alt
            if rel.startswith(os.path.join("img", "ex")) and rel.endswith(".webp"):
                parts = rel.split(os.sep)
                alt = os.path.join(VEND, parts[2], parts[3].replace(".webp", ".jpg"))
                if os.path.exists(alt):
                    return alt
        return p

    def _json(self, code, obj):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if self.path.startswith("/api/routines"):
            try:
                return self._json(200, json.load(open(STORE)))
            except FileNotFoundError:
                return self._json(200, {"version": 1, "routines": []})
        return super().do_GET()

    def do_PUT(self):
        if self.path.startswith("/api/routines"):
            n = int(self.headers.get("Content-Length", 0))
            doc = json.loads(self.rfile.read(n))
            json.dump(doc, open(STORE, "w"))
            return self._json(200, {"ok": True})
        self.send_error(405)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8790
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
