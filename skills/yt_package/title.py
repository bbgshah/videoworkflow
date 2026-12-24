#!/usr/bin/env python3
"""title.py - lint a YouTube title and thumbnail pairing before you publish it.

    python3 title.py --title "..." --thumb "AI RAN IT"
    python3 title.py titles.txt            # one per line, ranked
    python3 title.py --title "..." --json

The pairing is the unit, not the title. A title that repeats the thumbnail text wastes half the
click surface, and that is the single most common mistake this checks for.

Length: YouTube truncates around 60 characters on desktop search and around 40 on a mobile home
feed. Both limits are reported because they are different failures - a desktop truncation loses the
tail, a mobile one can lose the subject.
"""
import json, re, sys, os

DESKTOP, MOBILE, HARD = 60, 40, 100
VAGUE = {"amazing","incredible","insane","crazy","huge","massive","ultimate","best","powerful",
         "secret","revolutionary","mindblowing","epic","perfect","complete","everything"}
STOP = {"the","a","an","of","for","to","in","on","and","or","is","are","with","your","you","my","i",
        "this","that","it","how","what","why"}

def words(t): return re.findall(r"[a-z0-9']+", t.lower())

def lint(title, thumb=None):
    t = title.strip()
    n = len(t)
    issues, good = [], []
    if n > HARD: issues.append(("length", f"{n} characters - YouTube's hard limit is {HARD}"))
    elif n > DESKTOP: issues.append(("length", f"{n} characters - desktop search cuts near {DESKTOP}"))
    else: good.append(f"{n} characters, inside the {DESKTOP}-character desktop cut")
    if n > MOBILE:
        head = t[:MOBILE].rsplit(" ", 1)[0]
        issues.append(("mobile", f'a mobile feed shows about "{head}..." - check the subject survives'))
    caps = [w for w in t.split() if len(w) > 2 and w.isupper()]
    if len(caps) > 2: issues.append(("shouting", f"{len(caps)} all-caps words - two is the ceiling before it reads as spam"))
    elif caps: good.append(f"{len(caps)} all-caps word for emphasis")
    v = [w for w in words(t) if w in VAGUE]
    if v: issues.append(("vague", f"{', '.join(sorted(set(v)))} - swap for a number, a name or a date"))
    nums = re.findall(r"\d[\d,.]*%?", t)
    if nums: good.append(f"carries a concrete figure ({', '.join(nums[:3])})")
    else: issues.append(("no-number", "no number, date or name - the most reliable single fix"))
    if t.endswith("?"): good.append("open question in the title")
    front = [w for w in words(t)[:3] if w not in STOP]
    if not front: issues.append(("front-load", "the first three words are all filler - move the subject forward"))
    if thumb:
        tw, hw = set(words(t)) - STOP, set(words(thumb)) - STOP
        shared = tw & hw
        if shared:
            issues.append(("duplicate", f"thumbnail repeats the title on {', '.join(sorted(shared))} - "
                                        "the thumbnail should say what the title does not"))
        else:
            good.append("thumbnail and title carry different words")
        if len(words(thumb)) > 3:
            issues.append(("thumb-length", f"{len(words(thumb))} words on the thumbnail - three is the ceiling at feed size"))
    score = max(0, 100 - 14 * len(issues))
    return {"title": t, "chars": n, "score": score, "issues": issues, "good": good}

def tokens(s): return set(words(s))-STOP
def check(title, thumb=None, topic="", evidence=""):
 title=title.strip(); thumb=thumb or ""
 t=tokens(title); h=tokens(thumb); k=tokens(topic); e=tokens(evidence)
 coverage=len(t&k)/max(1,len(k))
 concrete=len(t&e)
 question=title.endswith('?')
 gap=bool(t&{'why','mystery','unknown','unexplained','again','puzzled','answer','hidden','never','missing'})
 hype=t&{'amazing','insane','crazy','shocking','incredible','secret','unbelievable'}
 claims=t&{'confirmed','proves','proof','guaranteed','definitely','changed','cures'}
 unsupported=claims-e
 parts={
 'curiosity':min(25,7+6*question+6*gap+min(5,concrete*2)),
 'specificity':min(20,4+min(10,concrete*3)+4*bool(re.search(r'\d',title))),
 'pairing':max(0,15-5*len(t&h)) if h and h&e else (5 if h else 0),
 'clarity':max(0,15-4*(len(title)>40)-5*(len(title)>60)-3*len(hype)-3*(len(h)>3)),
 'relevance':round(15*coverage),
 'claim_caution':max(0,10-5*len(unsupported)-3*len(hype))}
 result=lint(title,thumb)
 result.update(score=sum(parts.values()) if topic and evidence else None, parts=parts if topic and evidence else None, lint_score=result['score'], review_flags=sorted(unsupported), context_required=not bool(topic and evidence))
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
 if bool(a.file)==bool(a.title): p.error("provide a file or --title")
 titles=[a.title] if a.title else open(a.file,encoding="utf-8").read().splitlines()
 rows=[check(t,a.thumb,a.topic,a.evidence) for t in titles if t.strip()]
 rows.sort(key=lambda r: -(r["score"] if r["score"] is not None else r["lint_score"]))
 if a.json: print(json.dumps(rows,indent=2))
 else:
  for r in rows:
   print(r["title"], "editorial:",r["score"],"lint:",r["lint_score"],"flags:",r["review_flags"])
   if r["context_required"]: print("Supply --topic and --evidence for editorial scoring.")
if __name__=="__main__": main()
