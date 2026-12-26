"""Optional FCC synthetic-public text benchmark; never a workflow agent.

No real prompts, roles, runs, provider credentials or production actions.
External invocation is disabled until an independently reviewed exact catalog
entry is added to this source. Local configuration alone cannot enable it.
"""
import argparse
import datetime as dt
import email.utils
import hashlib
import http.client
import json
import os
import re
import sys
import tempfile
import time
from pathlib import Path

ENGINE, CAPABILITY = "fcc", "text_assistance"
HOST, PORT = "127.0.0.1", 8082
PATH = "/v1/chat/completions"
TIMEOUT, MAX_RESPONSE = 15, 32768
MIN_COOLDOWN = 1800
TOKEN_ENV = "PIDAILEY_FCC_PROXY_TOKEN"
# Deliberately empty. Only a separately reviewed source update can establish
# a verified exact model, synthetic-use scope and expiry; never read this
# authorization from caller configuration, Console, or a model response.
APPROVED_MODEL_CATALOG = {}
PROVIDERS = ("nvidia_nim", "openrouter_free")
TASKS = {
    "research_ideas": ("01-research", "Suggest two hypothetical angles for a toy paper windmill. Do not claim research or facts."),
    "hook_ideas": ("02-hooks", "Draft two original short hooks about a fictional paper windmill."),
    "script_draft": ("03-script", "Write a brief original fictional description of a paper windmill on a desk."),
    "script_critique": ("04-critic", "Critique this synthetic sentence for clarity: A paper windmill turns in the breeze."),
    "package_ideas": ("10-package", "Suggest two titles for a fictional paper-windmill video."),
}
ATTESTATIONS = (
    "zero_price_verified", "terms_verified", "privacy_reviewed",
    "fallback_disabled", "auto_retry_disabled", "key_rotation_disabled",
    "proxy_auth_enabled", "synthetic_public_only",
)

class Blocked(Exception):
    """Fixed, non-sensitive validation message."""

def utcnow():
    return dt.datetime.now(dt.timezone.utc)

def timestamp(value):
    if not isinstance(value, str) or len(value) > 40:
        raise Blocked("invalid UTC timestamp")
    try:
        t = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        raise Blocked("invalid UTC timestamp") from None
    if t.utcoffset() != dt.timedelta(0):
        raise Blocked("UTC timestamp required")
    return t

def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()

def strict_json(raw):
    def pairs(items):
        value = {}
        for key, item in items:
            if key in value:
                raise ValueError("duplicate key")
            value[key] = item
        return value
    return json.loads(raw, object_pairs_hook=pairs,
                      parse_constant=lambda _: (_ for _ in ()).throw(ValueError("invalid number")))

def default_config():
    return dict(schema=1, enabled=False, provider=None, model=None,
                cost_cap_usd=0, attestation=None)

def valid_model(provider, model):
    if not isinstance(model, str) or len(model) > 180 or ".." in model:
        return False
    part = r"[A-Za-z0-9][A-Za-z0-9._-]{0,79}"
    if provider == "nvidia_nim":
        return bool(re.fullmatch(r"nvidia_nim/"+part+r"/"+part, model))
    if provider == "openrouter_free":
        match = re.fullmatch(r"open_router/("+part+r")/("+part+r"):free", model)
        return bool(match and match[1].lower() != "openrouter" and match[2].lower() not in ("auto", "free", "router"))
    return False

def validate_config(cfg):
    if (not isinstance(cfg, dict) or set(cfg) != set(default_config())
            or type(cfg["schema"]) is not int or cfg["schema"] != 1
            or type(cfg["enabled"]) is not bool
            or type(cfg["cost_cap_usd"]) is not int or cfg["cost_cap_usd"] != 0):
        raise Blocked("invalid config; exact schema and zero cost cap required")
    provider, model = cfg["provider"], cfg["model"]
    if provider is None:
        if model is not None or cfg["enabled"]:
            raise Blocked("select an exact provider and model")
    elif provider not in PROVIDERS or not valid_model(provider, model):
        raise Blocked("unsupported provider or non-exact free model")
    att = cfg["attestation"]
    if att is not None:
        if (not isinstance(att, dict) or set(att) != {"checked_at", *ATTESTATIONS}
                or any(type(att[k]) is not bool for k in ATTESTATIONS)):
            raise Blocked("invalid local configuration checklist")
        timestamp(att["checked_at"])
    return cfg

def read_config(path):
    if path is None:
        return default_config()
    p = Path(path).expanduser()
    try:
        if p.is_symlink() or not p.is_file() or p.stat().st_size > 8192:
            raise Blocked("use an explicit bounded private config file")
        if p.resolve().is_relative_to(Path(__file__).resolve().parents[1]):
            raise Blocked("keep config outside the source checkout")
        if os.name == "posix" and p.stat().st_mode & 0o077:
            raise Blocked("private config file permissions required")
        return validate_config(strict_json(p.read_bytes()))
    except (OSError, UnicodeError, ValueError, RecursionError):
        raise Blocked("local config unavailable or invalid") from None

def readiness(cfg, now=None):
    validate_config(cfg)
    if not cfg["enabled"]:
        return "disabled"
    if not cfg["provider"] or not cfg["model"]:
        return "not_configured"
    now = now or utcnow()
    att = cfg.get("attestation")
    if not att or not all(att[k] for k in ATTESTATIONS):
        return "local_checklist_incomplete"
    age = (now - timestamp(att["checked_at"])).total_seconds()
    if not 0 <= age <= 86400:
        return "local_checklist_expired"
    expiry = APPROVED_MODEL_CATALOG.get((cfg["provider"], cfg["model"]))
    if not expiry or timestamp(expiry) <= now:
        return "reviewed_model_not_enabled"
    return "synthetic_only"

def status(cfg):
    return {"engine": ENGINE, "capability": CAPABILITY,
            "configured": bool(cfg["provider"] and cfg["model"]),
            "provider": cfg["provider"], "model": cfg["model"],
            "status": readiness(cfg), "provider_available": None,
            "real_workflows_enabled": False, "purpose": "synthetic_public_only"}

def payload(task, model):
    if task not in TASKS:
        raise Blocked("unsupported synthetic task")
    return {"model": model, "stream": False, "max_tokens": 192,
            "messages": [{"role": "system", "content": "Synthetic public benchmark only. Return exactly a JSON object with nonempty string keys draft and caveat. Do not use tools, external data or claim verification."},
                         {"role": "user", "content": TASKS[task][1]}]}

def plan(cfg, task):
    result = {**status(cfg), "task": task, "workflow_step_scope": TASKS[task][0],
              "request_sha256": None, "automatic_dispatch": False}
    if cfg["model"]:
        data = payload(task, cfg["model"])
        result["request_sha256"] = hashlib.sha256(canonical({"config": cfg, "task": task, "request": data})).hexdigest()
    return result

def retry_at(header, seconds):
    # Honor a valid longer Retry-After; otherwise conservative floor.
    delay = MIN_COOLDOWN
    if isinstance(header, str):
        try:
            if re.fullmatch(r"[0-9]{1,10}", header.strip()):
                delay = max(delay, int(header.strip()))
            else:
                when = email.utils.parsedate_to_datetime(header)
                if when.tzinfo:
                    delay = max(delay, int(when.timestamp()-seconds)+1)
        except (ValueError, TypeError, OverflowError, OSError):
            pass
    return int(seconds) + delay

def cooldown_path(config_path):
    return Path(config_path).expanduser().with_suffix(".cooldown.json")

def cooldown_until(path):
    try:
        if path.is_symlink():
            raise Blocked("invalid cooldown journal")
        if not path.exists():
            return 0
        if not path.is_file() or path.stat().st_size > 256:
            raise Blocked("invalid cooldown journal")
        if os.name == "posix" and path.stat().st_mode & 0o077:
            raise Blocked("invalid cooldown journal permissions")
        data = strict_json(path.read_bytes())
        if (not isinstance(data, dict) or set(data) != {"not_before"}
                or type(data["not_before"]) is not int or data["not_before"] < 0):
            raise Blocked("invalid cooldown journal")
        return data["not_before"]
    except (OSError, UnicodeError, ValueError, RecursionError):
        raise Blocked("invalid cooldown journal") from None

def write_cooldown(path, deadline):
    fd, temporary = tempfile.mkstemp(prefix=".fcc-cooldown-", dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(canonical({"not_before": deadline}))
        if path.is_symlink():
            raise Blocked("invalid cooldown journal")
        os.replace(temporary, path)
    finally:
        Path(temporary).unlink(missing_ok=True)

def post(request, token):
    """Fixed loopback direct HTTP; no proxy environment, redirect, or retry."""
    if not isinstance(token, str) or not re.fullmatch(r"[A-Za-z0-9_-]{32,256}", token) or len(set(token)) < 12:
        raise Blocked("local proxy authentication token required")
    connection = http.client.HTTPConnection(HOST, PORT, timeout=TIMEOUT)
    started = time.monotonic()
    try:
        connection.request("POST", PATH, body=canonical(request),
                           headers={"Content-Type": "application/json", "Accept": "application/json",
                                    "Authorization": "Bearer "+token, "Connection": "close"})
        response = connection.getresponse()
        if response.status == 429:
            return 429, response.getheader("Retry-After")
        if response.status != 200:
            return response.status, None
        if response.getheader("Content-Type", "").split(";")[0].strip().lower() != "application/json":
            return 200, None
        chunks, size = [], 0
        while True:
            remaining = TIMEOUT - (time.monotonic()-started)
            if remaining <= 0:
                raise TimeoutError()
            if connection.sock is not None:
                connection.sock.settimeout(remaining)
            chunk = response.read1(min(8192, MAX_RESPONSE+1-size))
            if not chunk:
                break
            size += len(chunk)
            if size > MAX_RESPONSE:
                return 200, None
            chunks.append(chunk)
        return 200, b"".join(chunks)
    except (OSError, http.client.HTTPException, TimeoutError):
        return 0, None
    finally:
        connection.close()

def normalize(raw, expected_model):
    try:
        value = strict_json(raw)
        # FCC may echo the exact qualified model or the unqualified upstream ID.
        if value["model"] not in (expected_model, expected_model.split("/", 1)[1]):
            raise ValueError()
        choices = value["choices"]
        if not isinstance(choices, list) or len(choices) != 1 or choices[0].get("finish_reason") != "stop":
            raise ValueError()
        message = choices[0]["message"]
        if message.get("role") != "assistant" or message.get("tool_calls") or message.get("function_call"):
            raise ValueError()
        content = message["content"]
        if not isinstance(content, str) or len(content.encode()) > 8192:
            raise ValueError()
        parsed = strict_json(content)
        if (not isinstance(parsed, dict) or set(parsed) != {"draft", "caveat"}
                or any(not isinstance(x, str) or not x.strip() or len(x) > 3000 for x in parsed.values())):
            raise ValueError()
        usage = value.get("usage")
        observed = None
        if isinstance(usage, dict):
            fields = ("prompt_tokens", "completion_tokens", "total_tokens")
            if (all(type(usage.get(k)) is int and 0 <= usage[k] <= 10000000 for k in fields)
                    and usage["total_tokens"] >= usage["prompt_tokens"]+usage["completion_tokens"]):
                observed = {k: usage[k] for k in fields}
        return {"status": "synthetic_draft", "draft": parsed["draft"],
                "caveat": parsed["caveat"], "observed_usage": observed,
                "qa": "json_shape_only", "human_review_required": True,
                "production_verified": False}
    except (ValueError, KeyError, TypeError, AttributeError, UnicodeError, RecursionError):
        return {"status": "invalid_response", "retry_automatically": False}

def run(cfg, task, config_path, digest, authorized):
    planned = plan(cfg, task)
    if planned["status"] != "synthetic_only":
        raise Blocked("model or synthetic execution is not enabled")
    if not authorized or digest != planned["request_sha256"]:
        raise Blocked("exact plan digest and explicit owner authorization required")
    if config_path is None:
        raise Blocked("private configuration required")
    journal = cooldown_path(config_path)
    lock = journal.with_suffix(".lock")
    try:
        fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except OSError:
        raise Blocked("another benchmark or interrupted request requires reconciliation") from None
    retain_lock = False
    try:
        os.close(fd)
        deadline = cooldown_until(journal)
        if time.time() < deadline:
            return {"status": "cooldown", "not_before": deadline, "retry_automatically": False}
        token = os.environ.get(TOKEN_ENV)
        # Keep a private reconciliation lock for uncertain dispatch or a
        # cooldown that could not be recorded; never silently permit replay.
        retain_lock = True
        try:
            code, raw = post(payload(task, cfg["model"]), token)
        except Blocked:
            retain_lock = False  # rejected token before any HTTP dispatch
            raise
        if code == 429:
            deadline = retry_at(raw, time.time())
            write_cooldown(journal, deadline)
            retain_lock = False
            return {"status": "cooldown", "not_before": deadline, "retry_automatically": False}
        if code == 0:
            return {"status": "outcome_unverified", "retry_automatically": False}
        retain_lock = False
        if code != 200:
            return {"status": "unavailable", "http_status": code, "retry_automatically": False}
        return normalize(raw, cfg["model"])
    except OSError:
        raise Blocked("local safety journal unavailable; do not retry automatically") from None
    finally:
        if not retain_lock:
            try:
                lock.unlink(missing_ok=True)
            except OSError:
                raise Blocked("local lock reconciliation required") from None

def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--config", help="explicit private local config file, never a repository file")
    sub = p.add_subparsers(dest="command", required=True)
    sub.add_parser("status", help="offline configuration only")
    for name in ("plan", "run"):
        c = sub.add_parser(name)
        c.add_argument("--task", choices=tuple(TASKS), required=True)
        if name == "run":
            c.add_argument("--owner-authorized", action="store_true")
            c.add_argument("--confirm-sha256", required=True)
    a = p.parse_args(argv)
    try:
        cfg = read_config(a.config)
        if a.command == "status":
            result = status(cfg)
        elif a.command == "plan":
            result = plan(cfg, a.task)
        else:
            result = run(cfg, a.task, a.config, a.confirm_sha256, a.owner_authorized)
        print(json.dumps(result, ensure_ascii=False))
        return 0 if a.command != "run" or result["status"] == "synthetic_draft" else 2
    except Blocked as e:
        print(json.dumps({"status": "blocked", "reason": str(e), "retry_automatically": False}))
        return 2

if __name__ == "__main__":
    sys.exit(main())
