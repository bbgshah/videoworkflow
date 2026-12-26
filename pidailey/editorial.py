"""Local editorial signals. Text similarity and citations are triage, never truth scores."""

import math
import re
from statistics import mean

STOP = set(
    "a an the this it in is are for from at with as to of you i on and or what why did how does that was do".split()
)


def words(text):
    return re.findall(r"\w+(?:['.]\w+)*", text.casefold())


def terms(text):
    return set(words(text)) - STOP


def overlap(a, b):
    sa, sb = terms(a), terms(b)
    return round(len(sa & sb) / max(1, len(sa | sb)), 3)


def claims(lines, evidence):
    """Check coverage against supplied primary source text. Preserve exact quote for reviewers."""
    results = []
    for n, line in enumerate(lines, 1):
        citations = []
        for e in evidence:
            if e["line"] != n:
                continue
            quote = e["quote"].strip()
            if not quote or quote not in e["source_text"] or not e["url"].startswith("https://"):
                citations.append({"flag": "missing source excerpt"})
                continue
            missing = sorted(
                set(re.findall(r"\d+(?:\.\d+)?", line)) - set(re.findall(r"\d+(?:\.\d+)?", quote))
            )
            similar = overlap(line, quote)
            mismatch = bool(terms(line) & {"not", "never", "no"}) != bool(
                terms(quote) & {"not", "never", "no"}
            )
            citations.append(
                dict(
                    url=e["url"],
                    quote=quote,
                    missing_numbers=missing,
                    overlap=similar,
                    flag="check wording"
                    if missing or mismatch or similar < 0.2
                    else "excerpt matched",
                )
            )
        results.append(
            dict(
                line=n,
                text=line,
                citations=citations,
                status="review evidence" if citations else "uncited",
            )
        )
    return results


def calibrate(kind, score, observations):
    if not 0 <= score <= 100:
        raise ValueError("invalid score")
    rows = [
        r
        for r in observations
        if r["kind"] == kind and r["sample"] >= 100 and abs(r["score"] - score) <= 15
    ]
    result = dict(heuristic=score, comparable_videos=len(rows), calibrated=None)
    if len(rows) >= 5:
        # Shrink the channel-specific residual toward zero with five prior examples.
        delta = sum(r["outcome"] - r["score"] for r in rows) / (len(rows) + 5)
        result["calibrated"] = round(min(100, max(0, score + delta)), 1)
    return result


def timing(scenes, transcript):
    """Scenes anchor to zero-based word indices. No changes to audio."""
    if not transcript or not scenes or scenes[0]["word"] != 0:
        raise ValueError("first scene must start on word 0")
    last = 0
    for w in transcript:
        if not 0 <= last <= w["start"] < w["end"] or not math.isfinite(w["end"]):
            raise ValueError("ordered word times required")
        last = w["end"]
    starts = [s["word"] for s in scenes]
    if starts != sorted(set(starts)) or starts[-1] >= len(transcript):
        raise ValueError("invalid scene anchors")
    out = []
    for s, next_index in zip(scenes, starts[1:] + [len(transcript)]):
        start = transcript[s["word"]]["start"] if s["word"] else 0
        end = transcript[next_index]["start"] if next_index < len(transcript) else last
        out.append(
            dict(
                s,
                start=start,
                end=end,
                seconds=round(end - start, 6),
                spoken=" ".join(w["word"] for w in transcript[s["word"] : next_index]),
            )
        )
    return out


def continuity(scenes):
    canonical, issues = {}, []
    for i, s in enumerate(scenes):
        for obj in s.get("objects", []):
            name = obj["id"]
            variants = canonical.setdefault(name, {})
            for k in ("palette", "rig", "proportions", "environment", "style", "asset"):
                if k not in obj:
                    continue
                if k in variants and variants[k] != obj[k] and k not in obj.get("intentional", []):
                    issues.append(
                        dict(scene=i, object=name, field=k, expected=variants[k], actual=obj[k])
                    )
                else:
                    variants[k] = obj[k]
    return issues


def forecast(scenes, history):
    curves = [
        r["curve"]
        for r in history
        if r.get("curve") and r["sample"] >= 100 and r["kind"] == "retention"
    ]
    risks = []
    for s in scenes:
        rates = []
        for curve in curves:
            points = sorted(
                (p["position"], p["pct"])
                for p in curve
                if s["start"] <= p["position"] * scenes[-1]["end"] <= s["end"]
            )
            if len(points) > 1:
                rates.append(points[0][1] - points[-1][1])
        risks.append(
            dict(
                start=s["start"],
                end=s["end"],
                examples=len(rates),
                expected_drop_points=round(mean(rates), 2) if len(rates) >= 5 else None,
                rapid_speech=len(words(s["spoken"])) / s["seconds"] > 3.5,
                long_hold=s["seconds"] > 5 and not s.get("change"),
            )
        )
    return risks


def evaluate(d, history, publications):
    scenes = timing(d["scenes"], d["words"])
    hook = d["hook"]
    payoff = d["payoff"]
    opening = " ".join(w["word"] for w in d["words"] if w["start"] < 3)
    script = " ".join(d["lines"])
    missing = sorted(terms(hook) - terms(payoff))
    past = [
        dict(
            video=p["video"],
            **{k: overlap(d.get(k, script), p[k]) for k in ("topic", "hook", "script") if p.get(k)},
        )
        for p in publications
    ]
    return dict(
        label="Editorial screening only. Verify meaning, facts and creative choices manually.",
        citations=claims(d["lines"], d.get("evidence", [])),
        timeline=scenes,
        continuity=continuity(scenes),
        dropout_hypotheses=forecast(scenes, history),
        first_three_seconds=dict(
            spoken=opening,
            hook_overlap=overlap(opening, hook),
            question_or_surprise="?" in hook
            or bool(terms(hook) & {"never", "only", "secret", "until", "impossible"}),
            moving_action=bool(scenes[0].get("change")),
            short_overlay=1 <= len(words(scenes[0].get("overlay", ""))) <= 7,
        ),
        payoff=dict(
            unresolved_terms=missing,
            overlap=overlap(hook, payoff),
            present_at_end=payoff.casefold()
            in script.casefold()[-max(len(payoff), len(script) // 3) :],
            missing_promises=[
                p for p in d.get("promises", []) if p.casefold() not in payoff.casefold()
            ],
        ),
        similar=[p for p in past if max([v for k, v in p.items() if k != "video"] or [0]) >= 0.5],
        scoring={k: calibrate(k, v, history) for k, v in d.get("scores", {}).items()},
    )
