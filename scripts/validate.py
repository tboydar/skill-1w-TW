#!/usr/bin/env python3
"""Validate skill-1w-TW curated skills and index entries."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DANGER = [r"curl[^\n]*\|\s*(sh|bash)", r"ignore (all )?(previous|system) instructions", r"paste your (api )?key"]
errors = []

for skill_md in sorted(ROOT.glob("skills/*/SKILL.md")):
    text = skill_md.read_text(encoding="utf-8")
    folder = skill_md.parent.name
    m = re.search(r"^name:\s*(\S+)", text, re.M)
    if not m or m.group(1) != folder:
        errors.append(f"{folder}: name must match folder")
    if not re.search(r"^description:\s*.{10,}", text, re.M):
        errors.append(f"{folder}: description missing or too short")
    if len(text.splitlines()) > 500:
        errors.append(f"{folder}: over 500 lines")
    for pat in DANGER:
        if re.search(pat, text, re.I):
            errors.append(f"{folder}: dangerous pattern {pat}")

roots = json.loads((ROOT / "index/roots.json").read_text(encoding="utf-8"))
for entry in roots["roots"]:
    if not entry.get("license"):
        errors.append(f"roots: {entry['repo']} missing license")

if errors:
    print("\n".join(errors))
    sys.exit(1)
print(f"ok: {len(list(ROOT.glob('skills/*/SKILL.md')))} skills, {len(roots['roots'])} licensed roots")
