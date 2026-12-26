"""Loopback-only review desk. GET refreshes are read-only. Drafts never grant approvals."""

from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from secrets import token_urlsafe
import json
from scripts import workflow as wf, blueprint, cards
from .operations import timeline
from codevideo.library import listing
from .store import now
from .packets import changes

ROOT = Path(__file__).resolve().parents[1]


def proposal(draft, root=ROOT):
    cfg = wf.jload(root / "workflow.json")
    result = blueprint.validate(cfg, draft)
    earlier = set()
    for step in result["candidate"]["steps"]:
        old = next(s for s in cfg["steps"] if s["id"] == step["id"])
        if not set(old["deps"]).issubset(step["deps"]) or not set(step["deps"]) <= earlier:
            raise ValueError("keep existing direct prerequisites and forward order")
        earlier.add(step["id"])
    result["digest"] = wf.digest(result["candidate"])
    return result


def activate(draft, expected, root=ROOT):
    """Explicit local activation for future runs. No implicit commit, push or data migration."""
    r = proposal(draft, root)
    if not expected or r["digest"] != expected or not r["changes"]:
        raise ValueError("review this changed blueprint and confirm its digest")
    if list(root.glob("runs/*/state.json")):
        raise ValueError("do not change the graph during active runs")
    cfg = wf.jload(root / "workflow.json")
    out = {root / "workflow.json": json.dumps(r["candidate"], ensure_ascii=False, indent=1) + "\n"}
    for name in cards.AGENTS:
        p = root / "agents" / (name + ".md")
        if p.read_text() != cards.card(cfg, name):
            raise ValueError("resolve modified cards first")
        out[p] = cards.card(r["candidate"], name)
    before = {p: p.read_text() for p in out}
    try:
        for p, s in out.items():
            wf.write(p, s)
        errors, _ = wf.validate(root)
        if errors:
            raise ValueError(errors)
    except Exception:
        for p, s in before.items():
            wf.write(p, s)
        raise
    return {"activated_local": expected, "files": [str(p.relative_to(root)) for p in out]}


def dashboard(journal, session, name):
    if name:
        with session.snapshot(name) as run:
            view = timeline(run)
            view["head"] = run.head
            view["checked"] = now().isoformat()
    else:
        view = None
    reviews = {}
    if name:
        for entry in journal.rows("review"):
            if entry["run"] == name:
                reviews.setdefault(entry["gate"], []).append(entry)
    diffs = {}
    for gate, history in reviews.items():
        if len(history) >= 2:
            old, new = history[-2:]
            diffs[gate] = dict(before=old["revision"], after=new["revision"],
                               changes=changes(old["files"], new["files"]))
    return dict(
        comparisons=diffs,
        channel=journal.channel,
        live=view,
        stats=journal.stats(),
        experiments=journal.experiments(),
        due=list(journal.due()),
        hypotheses=journal.rows("experiment"),
        decisions=journal.rows("decision")[-20:],
        styles=journal.rows("style"),
        catalog=listing(ROOT),
        library=journal.library(),
        performance=journal.style_report(),
        graph=blueprint.graph(wf.jload(ROOT / "workflow.json")),
    )


def server(journal, session, name, port=0):
    key = token_urlsafe(24)

    class HTTP(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def reply(self, status, body, mime="application/json"):
            if mime == "application/json":
                body = json.dumps(body)
            raw = body.encode()
            self.send_response(status)
            self.send_header("Cache-Control", "no-store")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header(
                "Content-Security-Policy",
                "default-src 'none'; connect-src 'self'; style-src 'unsafe-inline'; script-src 'nonce-"
                + key
                + "'; frame-ancestors 'none'; base-uri 'none'",
            )
            self.send_header("Content-Type", mime + "; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def valid(self):
            return self.headers.get(
                "Host"
            ) == f"127.0.0.1:{self.server.server_port}" and self.path.startswith("/" + key + "/")

        def do_GET(self):
            if not self.valid():
                return self.reply(404, {})
            if self.path.endswith("/data"):
                try:
                    return self.reply(200, dashboard(journal, session, name))
                except Exception:
                    return self.reply(
                        503, {"error": "Live read failed. Refresh after checking your connection."}
                    )
            if self.path == "/" + key + "/":
                page = Path(__file__).with_name("desk.html").read_text().replace("__NONCE__", key)
                script = (ROOT / "console/worker/style-library.js").read_text()
                page = page.replace("__LIBRARY__", script.replace("export function", "function"))
                return self.reply(200, page, "text/html")
            self.reply(404, {})

        def do_POST(self):
            if (
                not self.valid()
                or self.headers.get("Origin") != "http://" + self.headers["Host"]
                or self.headers.get("Content-Type") != "application/json"
            ):
                return self.reply(403, {})
            try:
                size = int(self.headers["Content-Length"])
                if not 0 < size <= 500000:
                    raise ValueError("invalid size")
                data = json.loads(self.rfile.read(size))
                if self.path.endswith("/validate"):
                    result = proposal(data)
                    return self.reply(200, {k: result[k] for k in ("digest", "changes")})
                if self.path.endswith("/library"):
                    model = data["library"]
                    versions = model["versions"]
                    if not isinstance(versions, list) or len(versions) > 60:
                        raise ValueError("Maximum 60 versions")
                    ids = set()
                    for item in versions:
                        if not item["name"].strip() or len(item["name"]) > 70 or item["id"] in ids:
                            raise ValueError("Invalid version")
                        ids.add(item["id"])
                        if not item.get("archived"):
                            wf.direction(ROOT, "saved", item["controls"])
                    if model.get("favorite") and not any(
                        v["id"] == model["favorite"] and not v.get("archived") for v in versions
                    ):
                        raise ValueError("Default must be active")
                    return self.reply(200, journal.save_library(model, data["revision"]))
                if self.path.endswith("/note"):
                    journal.add("script_review", data)
                    return self.reply(200, {"saved": True})
            except (wf.Err, ValueError, TypeError, KeyError, AttributeError) as exc:
                return self.reply(400, {"error": str(exc)})
            self.reply(404, {})

    http = HTTPServer(("127.0.0.1", port), HTTP)
    http.url = f"http://127.0.0.1:{http.server_port}/{key}/"
    return http
