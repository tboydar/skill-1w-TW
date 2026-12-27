#!/usr/bin/env python3
"""Validate the generated static site bundle in web/dist."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "web/dist"
DIM = 256
errors: list[str] = []


def fail(message: str) -> None:
    errors.append(message)


html_path = DIST / "index.html"
index_path = DIST / "search-index.json"
for path in (html_path, index_path):
    if not path.is_file() or path.stat().st_size == 0:
        fail(f"{path.relative_to(ROOT)}: missing or empty")

if not errors:
    html = html_path.read_text(encoding="utf-8")
    try:
        payload = json.loads(index_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        fail(f"search-index.json: invalid JSON: {exc}")
        payload = None

    if isinstance(payload, dict):
        if payload.get("dim") != DIM:
            fail(f"search-index.json: dim must be {DIM}, got {payload.get('dim')!r}")
        items = payload.get("items")
        vectors = payload.get("vectors")
        if not isinstance(items, list) or not isinstance(vectors, list):
            fail("search-index.json: items and vectors must be arrays")
        else:
            if len(items) != len(vectors):
                fail(f"search-index.json: {len(items)} items but {len(vectors)} vectors")
            seen: set[str] = set()
            for i, item in enumerate(items):
                if not isinstance(item, dict):
                    fail(f"search-index.json: item {i} is not an object")
                    continue
                for field in ("id", "kind", "title", "license", "url", "tags"):
                    if field not in item:
                        fail(f"search-index.json: item {i} missing {field}")
                item_id = item.get("id")
                if isinstance(item_id, str):
                    if item_id in seen:
                        fail(f"search-index.json: duplicate id {item_id}")
                    seen.add(item_id)
                url = item.get("url")
                if not isinstance(url, str) or not (url.startswith("https://") or url.startswith("http://")):
                    fail(f"search-index.json: item {i} has unsafe url {url!r}")
                if not isinstance(item.get("tags"), list):
                    fail(f"search-index.json: item {i} tags must be an array")
            for i, vec in enumerate(vectors):
                if not isinstance(vec, list) or len(vec) != DIM:
                    fail(f"search-index.json: vector {i} must have {DIM} values")
                    continue
                if any(not isinstance(x, int) or isinstance(x, bool) or not -127 <= x <= 127 for x in vec):
                    fail(f"search-index.json: vector {i} must contain int8 values in [-127, 127]")

            skills = len(list((ROOT / "skills").glob("*/SKILL.md")))
            roots = json.loads((ROOT / "index/roots.json").read_text(encoding="utf-8"))
            expected = skills + len(roots.get("roots", [])) + len(roots.get("index_only_no_license", []))
            if len(items) != expected:
                fail(f"search-index.json: expected {expected} items, got {len(items)}")
    elif payload is not None:
        fail("search-index.json: top-level value must be an object")

    for marker in (
        '<html lang="zh-Hant">',
        'id="q"',
        'id="list"',
        'fetch("search-index.json")',
        'function esc(',
        'function safeUrl(',
    ):
        if marker not in html:
            fail(f"index.html: missing expected marker {marker!r}")

if errors:
    print(f"FAIL: {len(errors)} problem(s)", file=sys.stderr)
    for message in errors:
        print(f"  - {message}", file=sys.stderr)
    raise SystemExit(1)

print(f"ok: dist has {len(payload['items'])} items, dim {payload['dim']}")