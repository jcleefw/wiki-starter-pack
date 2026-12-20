#!/usr/bin/env python3
"""List every session of one project (Claude Code and Pi) as a markdown table.

Start, end, user-turn count and the first user line come from inside the
transcript, not from file times (file times were reset by resumes and copies).

Usage:
  python3 -I list_sessions.py <claude_project_folder> [--pi <pi_folder>] [--since YYYY-MM-DD]
                        [--index <session-index.md>] [--full]

--index  list only sessions whose full ID is not in that file (the unreviewed ones)
--full   print the full session ID, to paste into the index
"""
import glob
import json
import os
import re
import sys

BLOCK = re.compile(r"<(system-reminder|local-command-caveat|command-[a-z]+|"
                   r"local-command-stdout|ide_opened_file|ide_selection|"
                   r"browser_instruction|task-notification)>.*?</\1>", re.S)


def first_text(content):
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return " ".join(b.get("text", "") for b in content
                        if isinstance(b, dict) and b.get("type") == "text")
    return ""


def scan(path, harness):
    start = end = None
    turns = 0
    first = ""
    sid = os.path.basename(path)[:-6]
    with open(path, encoding="utf-8", errors="ignore") as fh:
        for line in fh:
            try:
                rec = json.loads(line)
            except json.JSONDecodeError:
                continue
            ts = rec.get("timestamp")
            if isinstance(ts, str):
                start = start or ts
                end = ts
            if harness == "claude":
                if rec.get("type") != "user" or rec.get("isMeta") or rec.get("isSidechain"):
                    continue
                text = first_text((rec.get("message") or {}).get("content"))
            else:
                msg = rec.get("message") or {}
                if rec.get("type") != "message" or msg.get("role") != "user":
                    continue
                text = first_text(msg.get("content"))
            text = BLOCK.sub("", text).strip()
            if not text:
                continue
            turns += 1
            if not first:
                first = " ".join(text.split())[:90]
    if harness == "pi":
        sid = sid.split("_")[-1]
    return dict(id=sid, harness=harness, start=start or "", end=end or "",
                turns=turns, size_kb=os.path.getsize(path) // 1024, first=first)


def main():
    args = sys.argv[1:]
    since = ""
    pi = ""
    index = ""
    full = "--full" in args
    if full:
        args.remove("--full")
    if "--index" in args:
        i = args.index("--index"); index = args[i + 1]; del args[i:i + 2]
    if "--since" in args:
        i = args.index("--since"); since = args[i + 1]; del args[i:i + 2]
    if "--pi" in args:
        i = args.index("--pi"); pi = args[i + 1]; del args[i:i + 2]
    # no project folder given: derive it from the current directory ("/" and "." become "-")
    name = args[0] if args else re.sub(r"[/.]", "-", os.getcwd())
    folder = os.path.expanduser(f"~/.claude/projects/{name}")
    rows = [scan(p, "claude") for p in glob.glob(folder + "/*.jsonl")]
    if pi:
        pdir = os.path.expanduser(f"~/.pi/agent/sessions/{pi}")
        rows += [scan(p, "pi") for p in glob.glob(pdir + "/*.jsonl")]
    rows = [r for r in rows if r["start"][:10] >= since]
    grew = []
    if index:
        ipath = os.path.expanduser(index)
        # a missing index is a first run: every session counts as new
        itext = open(ipath, encoding="utf-8").read() if os.path.exists(ipath) else ""
        seen = set(re.findall(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", itext))
        # a skipped session whose transcript ends after its skip date has grown since the skip
        skipped = {}
        for line in itext.splitlines():
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            m = re.match(r"[0-9a-f]{8}-", cells[0]) if cells else None
            if m and len(cells) > 4 and cells[3] == "skipped":
                d = re.search(r"\d{4}-\d{2}-\d{2}", cells[4])
                if d:
                    skipped[cells[0][:8]] = d.group(0)
        grew = [r for r in rows if r["id"][:8] in skipped and r["end"][:10] > skipped[r["id"][:8]]]
        rows = [r for r in rows if r["id"] not in seen]
    rows.sort(key=lambda r: r["start"])
    if grew:
        print("Grew since skip (skipped earlier, transcript ends after the skip date):")
        for r in grew:
            print(f"- {r['id'] if full else r['id'][:8]}  {r['start'][:10]} to {r['end'][:10]}  {r['turns']} user turns  {r['first'][:70]}")
        print()
    print("| Date | Start (UTC) | End | Harness | Session | User turns | KB | First user line |")
    print("|---|---|---|---|---|---|---|---|")
    for r in rows:
        print(f"| {r['start'][:10]} | {r['start'][11:16]} | {r['end'][5:16].replace('T',' ')} | "
              f"{r['harness']} | {r['id'] if full else r['id'][:8]} | {r['turns']} | {r['size_kb']} | "
              f"{r['first'].replace('|','/')} |")


main()
