#!/usr/bin/env python3
"""title.py - score editorial quality and validate a YouTube Shorts title.

    python3 title.py --title "..." --thumb "AI RAN IT"
    python3 title.py titles.txt            # one per line, ranked
    python3 title.py --title "..." --json

The pairing is the unit, not the title. A title that repeats the thumbnail text wastes half the
click surface, and that is the single most common mistake this checks for.

Length: YouTube truncates around 60 characters on desktop search and around 40 on a mobile home
feed. Both limits are reported because they are different failures - a desktop truncation loses the
tail, a mobile one can lose the subject.
"""
import json, re, sys, os, unicodedata

MOBILE, HARD, SHORT = 40, 100, 12
STOP = {"the","a","an","of","for","to","in","on","and","or","is","are","with","your","you","my","i",
        "this","that","it","how","what","why"}
NEGATORS = {"not","no","never","without","nor","neither","unproven","unconfirmed","disproved","debunked","false"}
CLAIMS = {"confirmed","proves","proof","guaranteed","definitely","changed","cures"}
HYPE = {"amazing","insane","crazy","shocking","incredible","secret","unbelievable"}
GAP = {"why","mystery","unknown","unexplained","again","puzzled","answer","hidden","never","missing"}

def words(t):
    """Unicode-aware tokens: letters, combining marks and digits; CJK/kana one per character."""
    out, cur = [], ""
    for c in unicodedata.normalize("NFC", t).casefold():
        cat = unicodedata.category(c)[0]
        if "\u3040" <= c <= "\u30ff" or "\u3400" <= c <= "\u9fff":
            if cur: out.append(cur); cur = ""
            out.append(c)
        elif cat in "LMN" or (c in "'\u2019" and cur): cur += c
        elif cur: out.append(cur); cur = ""
    if cur: out.append(cur)
    return out

def tokens(s): return set(words(s)) - STOP

def lint(title, thumb=None):
    """Deterministic technical validation only."""
    t = title.strip(); checks = []
    def flag(level, code, message): checks.append(dict(level=level, code=code, message=message))
    if not t: flag("error", "EMPTY TITLE", "Title is required")
    elif len(t) > HARD: flag("error", "TOO LONG", "Exceeds the 100-character limit")
    elif len(t) > MOBILE: flag("warning", "TOO LONG", "May truncate on mobile")
    elif len(t) < SHORT: flag("warning", "TOO SHORT", "Check the subject is clear")
    if sum(len(w) > 2 and w.isupper() for w in t.split()) > 2: flag("warning", "EXCESSIVE CAPS", "Check readability")
    w = words(t)
    if any(a == b for a, b in zip(w, w[1:])): flag("warning", "REPEATED TEXT", "Repeated word in title")
    if thumb:
        if len(words(thumb)) > 3: flag("warning", "THUMBNAIL TOO LONG", "Prefer at most three words")
        if tokens(t) & tokens(thumb): flag("warning", "REPEATED TEXT", "Thumbnail repeats the title")
    return dict(title=t, chars=len(t), checks=checks)

def affirmed(word, evidence):
    """True only if the word appears in an evidence clause without a negator. Keyword match, not fact checking."""
    for clause in re.split(r"[.!?;\n]|\bbut\b", evidence.casefold()):
        w = words(clause)
        if word in w and not any(x in NEGATORS or x.endswith(("n't", "n\u2019t")) for x in w): return True
    return False

def check(title, thumb=None, topic="", evidence=""):
    title = title.strip(); thumb = thumb or ""
    every = set(words(title)); t = tokens(title); h = tokens(thumb); k = tokens(topic); e = tokens(evidence)
    result = lint(title, thumb)
    negated_title = bool(every & NEGATORS)
    claims = set() if negated_title else t & CLAIMS
    unsupported = sorted(c for c in claims if not affirmed(c, evidence))
    if unsupported:
        result["checks"].append(dict(level="error", code="CLAIM REVIEW", message="No affirmative evidence keyword for: " + ", ".join(unsupported)))
    score = parts = None
    if title and topic and evidence:
        coverage = len(t & k) / max(1, len(k)); concrete = len(t & e); hype = t & HYPE
        question = title.endswith(("?", "\uff1f", "\u061f"))
        gap = bool(every & GAP)
        relevant = bool(t & k)
        pairing = 0 if not (h and relevant) else (15 if h & e and not t & h else max(0, 8 - 4 * len(t & h)))
        parts = {
            "curiosity": min(25, 7 + 6 * question + 6 * gap + min(6, concrete * 2)),
            "specificity": min(20, 4 + min(12, concrete * 3) + 4 * bool(re.search(r"\d", title))),
            "pairing": pairing,
            "clarity": max(0, 15 - 4 * (len(title) > 40) - 5 * (len(title) > 60) - 3 * len(hype) - 3 * (len(words(thumb)) > 3)),
            "relevance": round(15 * coverage),
            "claim_caution": max(0, 10 - 5 * len(unsupported) - 3 * len(hype))}
        score = sum(parts.values())
    result.update(score=score, parts=parts, review_flags=unsupported, context_required=not (topic and evidence),
                  note="Heuristic editorial score; not factual verification or a performance prediction.")
    if not result["checks"]: result["checks"].append(dict(level="ok", code="OK", message="Technical checks passed"))
    levels = {c["level"] for c in result["checks"]}
    result["status"] = "error" if "error" in levels else "warning" if "warning" in levels else "ok"
    return result

def main():
 import argparse
 p=argparse.ArgumentParser(description="Shorts editorial scorer and technical lint")
 p.add_argument("file",nargs="?")
 p.add_argument("--title")
 p.add_argument("--thumb",default="")
 p.add_argument("--topic",default="")
 p.add_argument("--evidence",default="")
 p.add_argument("--json",action="store_true")
 a=p.parse_args()
 if bool(a.file)==(a.title is not None): p.error("provide a file or --title")
 titles=[a.title] if a.title is not None else open(a.file,encoding="utf-8").read().splitlines()
 rows=[check(t,a.thumb,a.topic,a.evidence) for t in titles if t.strip() or a.title is not None]
 rows.sort(key=lambda r: -(r["score"] if r["score"] is not None else -1))
 code = 1 if not rows or any(r["status"] == "error" for r in rows) else 0
 if a.json: print(json.dumps(rows,indent=2))
 else:
  for r in rows:
   print(r["title"], "editorial:",r["score"])
   for c in r["checks"]:
    color={"ok":32,"warning":33,"error":31}[c["level"]]
    label=c["code"]
    if sys.stdout.isatty() and "NO_COLOR" not in os.environ:
     label=f"\033[{color}m{label}\033[0m"
    print(" ",label,"-",c["message"])
   if r["context_required"]: print("Supply --topic and --evidence for editorial scoring.")
 return code
if __name__=="__main__": sys.exit(main())
