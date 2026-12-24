#!/usr/bin/env python3
"""hookscore.py - heuristic review of a Shorts hook (first 1-3 s). Not a performance prediction.

    python3 hookscore.py hooks.txt | --hook "line" [--visual "first frame"] [--audience "words"] [--json]
"""
import argparse, json, os, re, sys

FILLER = {"basically","actually","literally","really","very","guys","hey","hello","welcome","today","video","subscribe","channel","so","um"}
HYPE = {"amazing","incredible","insane","crazy","ultimate","revolutionary","unbelievable","shocking"}
ABSOLUTE = {"guaranteed","definitely","proves","proven","confirmed","cures","everyone","nobody"}
HUMAN = {"you","your","we","our","i","my","he","she","they","someone","people","doctor","child","family","scientists","body","home","life"}
GAPWORDS = {"why","how","but","until","before","except","never","yet","still","mystery","unknown","without","vanished","missing"}
TYPES = [("question", r"\?\s*$|^(why|how|what|who)\b"), ("warning", r"^(stop|never|don't)\b|\bbefore you\b"),
         ("contrast", r"\b(but|yet|until|instead)\b"), ("mystery", r"\b(never|nobody|unknown|mystery|vanished|unexplained)\b"),
         ("story", r"\b(in \d{4}|one (day|night)|when)\b"), ("demonstration", r"^(watch|look|this is)\b")]
WEIGHTS = {"opening": 25, "curiosity": 20, "specificity": 15, "relevance": 15, "delivery": 15, "integrity": 10}

def words(t): return re.findall(r"[^\W_]+(?:['’][^\W_]+)*", t.lower())
def clamp(v): return max(0, min(100, round(v)))
def band(v): return "STRONG" if v >= 70 else "WORKABLE" if v >= 50 else "WEAK"

def score(text, visual="", audience=""):
    t = text.strip(); w = words(t)
    latin = bool(re.search(r"[A-Za-z]", t))
    archetype = next((n for n, p in TYPES if re.search(p, t, re.I)), "statement")
    flags = sorted(set(w) & (HYPE | ABSOLUTE))
    if not w:
        parts = {k: 0 for k in WEIGHTS}
    else:
        first = w[:8]
        named = any(x[:1].isupper() for x in t.split()[1:])
        number = bool(re.search(r"\d", t))
        longest = max(len(words(s)) for s in re.split(r"[.!?]+", t) if words(s))
        parts = {
            "opening": clamp(75 - 30 * bool(first[0] in FILLER) - 10 * len(set(first) & FILLER) + 15 * bool(set(first) & (GAPWORDS | HUMAN) or number)),
            "curiosity": clamp(40 + 25 * bool(set(w) & GAPWORDS) + 20 * (archetype != "statement")),
            "specificity": clamp(45 + 20 * number + 20 * named + 1.5 * min(10, len(w)) - 12 * len(set(w) & HYPE)),
            "relevance": clamp(45 + 25 * bool(set(w) & HUMAN) + 30 * bool(set(w) & set(words(audience)))),
            "delivery": clamp(100 - 5 * max(0, longest - 18) - 8 * max(0, len(w) - 30) - 10 * max(0, 4 - len(w))),
            "integrity": clamp(100 - 25 * len(flags))}
        if not latin:
            for k in ("opening", "curiosity", "specificity", "relevance"): parts[k] = None
    used = {k: v for k, v in parts.items() if v is not None}
    verdict = round(sum(v * WEIGHTS[k] for k, v in used.items()) / sum(WEIGHTS[k] for k in used)) if w else 0
    return {"hook": t, "archetype": archetype, "properties": parts, "verdict": verdict,
            "band": band(verdict) if latin or not w else "JUDGE MANUALLY", "review_flags": flags,
            "visual": visual or "not assessed: describe the opening frame", "note": "Heuristic; not factual verification."}

def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("file", nargs="?"); p.add_argument("--hook"); p.add_argument("--visual", default=""); p.add_argument("--audience", default=""); p.add_argument("--json", action="store_true")
    a = p.parse_args(argv)
    if (a.hook is None) == (not a.file): p.error("provide a file or --hook")
    lines = [a.hook] if a.hook is not None else [l for l in open(a.file, encoding="utf-8") if l.strip()]
    out = sorted((score(l, a.visual, a.audience) for l in lines), key=lambda r: -r["verdict"])
    if a.json: print(json.dumps(out, indent=1, ensure_ascii=False))
    else:
        for r in out: print(f"{r['verdict']:3d} {r['band']:<8} {r['archetype']:<13} {r['hook']}" + (f"  [review: {', '.join(r['review_flags'])}]" if r["review_flags"] else ""))
    return 0 if out and all(r["hook"] for r in out) else 1

if __name__ == "__main__": sys.exit(main())
