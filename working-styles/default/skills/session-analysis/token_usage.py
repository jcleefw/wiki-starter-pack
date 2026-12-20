#!/usr/bin/env python3
"""Exact token usage per Claude Code session, from the transcripts.

Usage:
  python3 -I token_usage.py <project_folder> [<session_id> ...] [--md] [--agents]

  <project_folder>  ~/.claude/projects/<folder> (path with / replaced by -)
  no session ids    every session in the folder
  --md              print ledger rows (markdown table) instead of plain text
  --agents          also one line per sub-agent (type, model, tokens)

Reads message.usage. A message is written once per content block, so
usage is counted once per message id (the last record wins).
Sub-agent transcripts are in <session>/subagents/*.jsonl and are
counted apart from the main thread.
"""
import json, sys, glob, os, re
from collections import defaultdict


def read_usage(path):
    """Return (per-model totals, first ts, last ts, user turns)."""
    by_id = {}
    first = last = None
    turns = 0
    for line in open(path, encoding="utf-8", errors="replace"):
        try:
            d = json.loads(line)
        except ValueError:
            continue
        ts = d.get("timestamp")
        if ts:
            first = first or ts
            last = ts
        m = d.get("message")
        if not isinstance(m, dict):
            continue
        if d.get("type") == "user" and isinstance(m.get("content"), str):
            if not m["content"].startswith("<"):
                turns += 1
        u = m.get("usage")
        if u and m.get("id"):
            by_id[m["id"]] = (m.get("model", "?"), u)
    tot = defaultdict(lambda: defaultdict(int))
    for model, u in by_id.values():
        t = tot[model]
        t["msgs"] += 1
        t["in"] += u.get("input_tokens", 0)
        t["out"] += u.get("output_tokens", 0)
        t["cache_write"] += u.get("cache_creation_input_tokens", 0)
        t["cache_read"] += u.get("cache_read_input_tokens", 0)
    return tot, first, last, turns


def add(a, b):
    for model, t in b.items():
        for k, v in t.items():
            a[model][k] += v


def total(tot):
    return {k: sum(t[k] for t in tot.values())
            for k in ("msgs", "in", "out", "cache_write", "cache_read")}


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    md, agents = "--md" in sys.argv, "--agents" in sys.argv
    if not args:
        # no project folder given: derive it from the current directory ("/" and "." become "-")
        args = [re.sub(r"[/.]", "-", os.getcwd())]
    folder = os.path.expanduser(args[0])
    if not os.path.isdir(folder):
        folder = os.path.expanduser("~/.claude/projects/" + args[0])
    ids = args[1:] or sorted(
        os.path.basename(p)[:-6] for p in glob.glob(folder + "/*.jsonl"))
    if md:
        print("| Session | Start | End | Turns | Models | Main in+out | Main cache write | Main cache read | Sub-agents | Sub in+out | Sub cache write | Sub cache read |")
        print("|---|---|---|---|---|---|---|---|---|---|---|---|")
    for sid in ids:
        main_path = f"{folder}/{sid}.jsonl"
        if not os.path.exists(main_path):
            print(f"{sid}: not found", file=sys.stderr)
            continue
        mt, first, last, turns = read_usage(main_path)
        st = defaultdict(lambda: defaultdict(int))
        subs = []
        for p in sorted(glob.glob(f"{folder}/{sid}/subagents/*.jsonl")):
            t, _, _, _ = read_usage(p)
            add(st, t)
            meta = {}
            try:
                meta = json.load(open(p[:-6] + ".meta.json"))
            except (OSError, ValueError):
                pass
            subs.append((meta.get("agentType", "?"), meta.get("description", ""), total(t), list(t)))
        m, s = total(mt), total(st)
        models = ",".join(sorted(mt))
        if md:
            print(f"| `{sid}` | {(first or '')[:16]} | {(last or '')[:16]} | {turns} | {models} "
                  f"| {m['in']+m['out']:,} | {m['cache_write']:,} | {m['cache_read']:,} "
                  f"| {len(subs)} | {s['in']+s['out']:,} | {s['cache_write']:,} | {s['cache_read']:,} |")
        else:
            print(f"{sid}  {first} -> {last}  turns={turns}  models={models}")
            print(f"  main: in={m['in']:,} out={m['out']:,} cache_write={m['cache_write']:,} cache_read={m['cache_read']:,} msgs={m['msgs']}")
            print(f"  sub-agents: {len(subs)}  in={s['in']:,} out={s['out']:,} cache_write={s['cache_write']:,} cache_read={s['cache_read']:,}")
        if agents:
            for typ, desc, t, models_ in subs:
                print(f"    - {typ} [{','.join(models_)}] {desc}: in={t['in']:,} out={t['out']:,} cw={t['cache_write']:,} cr={t['cache_read']:,}")


if __name__ == "__main__":
    main()
