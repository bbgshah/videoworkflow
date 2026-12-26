#!/usr/bin/env python3
"""Validate a console workflow blueprint proposal against the current graph.

No state mutation or approval. A candidate is a reviewable configuration only.
"""
import argparse
import copy
import json
from pathlib import Path
import sys

def graph(config):
    overrides = config.get("creative_flow", {})
    return {s["id"]: overrides.get(s["id"], {}).get("deps", s["deps"]) for s in config["steps"]}


def validate(config, draft):
    if not isinstance(config,dict) or not isinstance(config.get("steps"),list):
        raise ValueError("invalid workflow")
    if not isinstance(draft,dict) or draft.get("type")!="pidailey-studio-draft" or draft.get("version")!=1:
        raise ValueError("not a supported Studio draft")
    proposed=draft.get("drafts",{}).get("blueprint")
    if not isinstance(proposed,dict):
        raise ValueError("draft has no blueprint")
    steps=config["steps"]; current={s["id"]:s.get("deps",[]) for s in steps}
    # Preserve the historical v4 base and lock both intake edges. Proposals
    # for other steps can be authored against either graph.
    overrides = config.get("creative_flow", {})
    if overrides and proposed.get("01-research") == ["05-reference"]:
        current = graph(config)
    if any(proposed.get(k) != current[k] for k in overrides):
        raise ValueError("reference intake order is fixed")
    if set(proposed)!=set(current):
        raise ValueError("blueprint must include every known step exactly once")
    for key,values in proposed.items():
        if not isinstance(values,list) or any(not isinstance(v,str) or v not in current or v==key for v in values) or len(values)!=len(set(values)):
            raise ValueError("invalid or duplicate dependency")
    def closure(graph):
        done={}; visiting=set()
        def visit(node):
            if node in visiting:raise ValueError("dependency cycle")
            if node in done:return done[node]
            visiting.add(node); ancestors=set()
            for dep in graph[node]:
                ancestors.add(dep);ancestors.update(visit(dep))
            visiting.remove(node);done[node]=ancestors
            return ancestors
        for node in graph:visit(node)
        return done
    before,after=closure(current),closure(proposed)
    for node,deps in before.items():
        if not deps<=after[node]:
            raise ValueError(f"proposal removes an existing prerequisite for {node}")
    # Old proposals cannot change the parallel graph. New ones keep intake first.
    if not current.get("01-research") and "05-reference" in proposed and "03-script" in proposed and "reference" in [s.get("optional") for s in steps]:
        if "03-script" in after["05-reference"] or "05-reference" in after["03-script"]:
            raise ValueError("optional reference and script branches must remain parallel")
    result=copy.deepcopy(config)
    for step in result["steps"]:
        if step["id"] not in overrides:
            step["deps"]=proposed[step["id"]].copy()
    closure(graph(result))
    changed=[{"step":node,"before":current[node],"after":proposed[node]} for node in current if current[node]!=proposed[node]]
    return {"proposal_only":True,"owner_approval":False,"changes":changed,"candidate":result}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--draft",required=True,type=Path)
    p.add_argument("--workflow",default=Path("workflow.json"),type=Path)
    args=p.parse_args()
    try:
        result=validate(json.loads(args.workflow.read_text()),json.loads(args.draft.read_text()))
        print(json.dumps(result,indent=2))
        return 0
    except (ValueError,OSError,TypeError,KeyError,AttributeError) as exc:
        print(json.dumps({"error":str(exc)}),file=sys.stderr)
        return 2
if __name__=="__main__":raise SystemExit(main())
