#!/usr/bin/env python3
"""Export Claude Code session transcripts (.jsonl) to clean markdown.

Keeps only what was said: user text and assistant text.
Drops tool calls, tool results, thinking, meta records, sidechains
(sub-agent threads) and <system-reminder> blocks.

Usage:
  python3 -I export_sessions.py <out_dir> <file.jsonl> [<file.jsonl> ...]
"""
import json
import os
import re
import sys

SYSTEM_BLOCK = re.compile(
    r"<(system-reminder|browser_instruction|local-command-caveat)>.*?</\1>", re.S)


def text_of(content):
    """Return the plain text parts of a message content (string or block list)."""
    if isinstance(content, str):
        return [content]
    if isinstance(content, list):
        return [b.get("text", "") for b in content
                if isinstance(b, dict) and b.get("type") == "text"]
    return []


def clean(text):
    text = SYSTEM_BLOCK.sub("", text)
    return text.strip()


SUMMARY_KEYS = ("file_path", "path", "command", "url", "channel", "page_id",
                "id", "title", "query", "pattern", "description")
MAX_FIELDS = 2
MAX_CHARS = 120


def tool_summary(block):
    """One line: tool name plus up to two short input fields."""
    inp = block.get("input") or {}
    keys = [k for k in SUMMARY_KEYS if k in inp][:MAX_FIELDS]
    if keys:
        detail = "; ".join(f"{k}={str(inp[k])[:MAX_CHARS]}" for k in keys)
    else:
        detail = str(inp)[:MAX_CHARS]
    return f"- Tool: {block.get('name')} — {detail}"


def tool_lines(content):
    if not isinstance(content, list):
        return []
    return [tool_summary(b) for b in content
            if isinstance(b, dict) and b.get("type") == "tool_use"]


def read_turns(path):
    turns = []
    first_ts = last_ts = None
    with open(path, encoding="utf-8", errors="ignore") as fh:
        for line in fh:
            try:
                rec = json.loads(line)
            except json.JSONDecodeError:
                continue
            ts = rec.get("timestamp")
            if ts:
                first_ts = first_ts or ts
                last_ts = ts
            kind = rec.get("type")
            if kind not in ("user", "assistant"):
                continue
            if rec.get("isMeta") or rec.get("isSidechain"):
                continue
            msg = rec.get("message") or {}
            content = msg.get("content")
            parts = [clean(p) for p in text_of(content)]
            parts = [p for p in parts if p]
            if kind == "assistant":
                parts += tool_lines(content)
            if not parts:
                continue  # tool-result-only user records, empty turns
            turns.append((kind, ts or "", "\n\n".join(parts)))
    return turns, first_ts, last_ts


def export(path, out_dir):
    turns, first_ts, last_ts = read_turns(path)
    session_id = os.path.splitext(os.path.basename(path))[0]
    folder = os.path.basename(os.path.dirname(path))
    out_path = os.path.join(out_dir, f"{session_id}.md")

    lines = [
        f"# Session {session_id}",
        "",
        f"- Source folder: {folder}",
        f"- Source file: {path}",
        f"- Start: {first_ts or 'unknown'}",
        f"- End: {last_ts or 'unknown'}",
        f"- Turns: {len(turns)}",
        "",
    ]
    for kind, ts, body in turns:
        label = "User" if kind == "user" else "Assistant"
        lines += [f"## {label} ({ts[:19] or 'no time'})", "", body, ""]

    with open(out_path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))
    return out_path, len(turns)


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    out_dir, files = sys.argv[1], sys.argv[2:]
    os.makedirs(out_dir, exist_ok=True)
    for f in files:
        out, n = export(f, out_dir)
        print(f"{n:5d} turns -> {out}")


if __name__ == "__main__":
    main()
