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
import json, re, sys, os

MOBILE, HARD, SHORT = 40, 100, 12
STOP = {"the","a","an","of","for","to","in","on","and","or","is","are","with","your","you","my","i",
        "this","that","it","how","what","why"}

def words(t): return re.findall(r"[a-z0-9']+", t.lower())

def lint(title, thumb=None):
    t = title.strip()
    checks = []
    def flag(level, code, message):
        checks.append(dict(level=level, code=code, message=message))
    if not t:
        flag("error", "EMPTY TITLE", "Title is required")
    elif len(t)>HARD:
        flag("error", "TOO LONG", "Exceeds 100 characters")
    elif len(t)>MOBILE:
        flag("warning", "TOO LONG", "May truncate on mobile")
    elif len(t)<SHORT:
        flag("warning", "TOO SHORT", "Check whether the subject is clear")
    if sum(len(w)>2 and w.isupper() for w in t.split())>2:
        flag("warning", "EXCESSIVE CAPS", "Check readability")
    if thumb:
        if len(words(thumb))>3:
            flag("warning", "THUMBNAIL TOO LONG", "Prefer at most three words")
        if (set(words(t))-STOP)&(set(words(thumb))-STOP):
            flag("warning", "REPEATED TEXT", "Check title and thumbnail complement each other")
    return dict(title=t, chars=len(t), checks=checks)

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
 result.update(score=sum(parts.values()) if topic and evidence else None, parts=parts if topic and evidence else None, review_flags=sorted(unsupported), context_required=not bool(topic and evidence))
 if unsupported:
  result['checks'].append(dict(level='error',code='CLAIM REVIEW',message=', '.join(sorted(unsupported))))
 if not result['checks']:
  result['checks'].append(dict(level='ok',code='OK',message='Technical checks passed'))
 result['status']='error' if any(c['level']=='error' for c in result['checks']) else 'warning' if any(c['level']=='warning' for c in result['checks']) else 'ok'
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
if __name__=="__main__": main()
