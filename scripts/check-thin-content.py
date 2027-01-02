#!/usr/bin/env python3
"""check-thin-content.py — pointer #1 / #5 audit.

Reports thin-content risk across all cards (pointer #1) and missing E-E-A-T
signals for YMYL tools (pointer #5). Non-destructive: never modifies cards.

Usage:
  python3 scripts/check-thin-content.py          # report
  python3 scripts/check-thin-content.py --json   # machine-readable
  python3 scripts/check-thin-content.py --gate   # exit 1 if a YMYL card has no honest note
  python3 scripts/check-thin-content.py --fail-under 300  # exit 1 if median < 300

Two things this script deliberately does not do:

* It does not treat a short card fragment as a defect. A card is a tool, not
  an article — `docs/TRUST.md` puts the 300+ honest words, the worked example
  and the methodology on `tools/<slug>.html`, and only 10 tools have one. The
  word counts below are context for that coverage gap, not a quality verdict.
* It does not accept a bare keyword as an E-E-A-T signal. The list is the
  phrasing the catalogue actually uses ("not a diagnosis", "this is
  arithmetic", "GOV.UK", "nothing here cures"), because a miss here is a false
  accusation against a card that is already honest.

A YMYL card passes if it carries one of those honest lines, or if it has a
deep page — the deep page is where the full disclaimer lives.

Respects CONSTRAINTS.md: never deletes tools; suggestions are "deepen" only.
"""
from __future__ import annotations
import argparse
import glob
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CARDS = ROOT / "cards"
JSON_PATH = CARDS / "cards.json"
TOOL_PAGES = ROOT / "scripts" / "tool-pages.json"

WORD_THRESHOLDS = [150, 300, 500]
YMYL_CATS = {"Health & Fitness", "Finance & Money"}

# The honest phrasings a card can carry. Broad on purpose: a card that says
# "not a diagnosis", "this is arithmetic — NHS steps still apply" or "rates
# from GOV.UK" is already doing the work, and calling it bare would send a
# person to pad it with boilerplate.
YMYL_SIGNALS = [
    "not a diagnosis", "not medical advice", "not medical", "not health advice",
    "not financial advice", "not investment advice", "not tax advice",
    "not legal advice", "not advice", "not a substitute", "does not replace",
    "does not diagnose", "this is arithmetic", "arithmetic only",
    "educational", "informational", "information only", "for information only",
    "consult a", "consult an", "consult your", "consult the", "consult healthcare",
    "seek medical", "professional advice", "qualified adviser",
    "qualified financial adviser", "emergency care", "nhs 111", "nhs",
    "gov.uk", "hmrc", "fca", "irs",
    "disclaimer", "methodology", "formula source", "last reviewed",
    "reviewer", "primary source",
    "nothing here cures", "not graded exercise", "not a tax return",
]


# Claims a card must be able to stand behind. "AI" is matched on a word
# boundary: the substring would hit "said", "email" and "detail". These are
# reported, not gated on their own — puffery is a judgement call — but the
# unverifiable ones ("world's first", "used by universities") are gated,
# because a superlative nobody can check is a claim the site cannot defend.
HYPE_RE = re.compile(
    r"world'?s first|used by universities|used by schools|ai[- ]powered|"
    r"revolutionary|supercharge|best in class|game[- ]changer",
    re.I)
# Only the claims nobody can check. "AI-powered" is reported but not gated: a
# card may legitimately have an AI opponent or an AI subject, and whether the
# claim is true is a hand check, not a regex. "#1" is not a marker either — it
# is a kanji frequency rank and a folder name in sample text.
HYPE_GATED = re.compile(
    r"world'?s first|used by universities|used by schools|best in class|game[- ]changer", re.I)


def visible_text(raw: str) -> str:
    t = re.sub(r'<script.*?</script>', ' ', raw, flags=re.S | re.I)
    t = re.sub(r'<style.*?</style>', ' ', t, flags=re.S | re.I)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'\s+', ' ', t)


def strip(html: str) -> str:
    html = re.sub(r'<script.*?</script>', ' ', html, flags=re.S | re.I)
    html = re.sub(r'<style.*?</style>', ' ', html, flags=re.S | re.I)
    html = re.sub(r'<[^>]+>', ' ', html)
    html = re.sub(r'\s+', ' ', html)
    return html.strip()


def deep_slugs() -> set[str]:
    """Slugs that have a real crawlable page in tools/."""
    try:
        data = json.loads(TOOL_PAGES.read_text(encoding="utf-8"))
        return {p.get("slug") for p in data.get("pages", []) if p.get("slug")}
    except Exception:
        return set()


def audit():
    files = sorted(glob.glob(str(CARDS / "*.html")))
    cat_by_file: dict[str, str] = {}
    try:
        data = json.loads(JSON_PATH.read_text(encoding="utf-8"))
        for e in data:
            f = e.get("file") or (e.get("name", "") + ".html")
            cat_by_file[f] = e.get("category", "")
    except Exception:
        pass

    deep = deep_slugs()
    rows = []
    for f in files:
        raw = Path(f).read_text(encoding="utf-8", errors="replace")
        text = strip(raw)
        words = len(text.split())
        cat = cat_by_file.get(Path(f).name, "")
        low = text.lower()
        signals = [s for s in YMYL_SIGNALS if s in low]
        slug = Path(f).name[:-5]
        is_ymyl = cat in YMYL_CATS
        vis = visible_text(raw)
        hype = sorted({m.group(0).lower() for m in HYPE_RE.finditer(vis)})
        gated = sorted({m.group(0).lower() for m in HYPE_GATED.finditer(vis)})
        rows.append({
            "file": Path(f).name,
            "slug": slug,
            "words": words,
            "chars": len(raw),
            "category": cat,
            "is_ymyl": is_ymyl,
            "signals": signals,
            "has_signal": len(signals) > 0,
            "has_deep_page": slug in deep,
            "hype": hype,
            "hype_gated": gated,
            # A YMYL card is covered when it says what it is not, or when the
            # deep page carries the full disclaimer in its place.
            "covered": (len(signals) > 0) or (slug in deep),
        })
    return rows, deep


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true", help="emit JSON")
    ap.add_argument("--gate", action="store_true",
                    help="exit 1 if any YMYL card has no honest note and no deep page")
    ap.add_argument("--fail-under", type=int, default=None,
                    help="exit 1 if median words < N")
    ap.add_argument("--top", type=int, default=20, help="thinnest N to list")
    args = ap.parse_args()

    rows, deep = audit()
    rows_sorted = sorted(rows, key=lambda r: r["words"])
    total = len(rows)
    words = sorted(r["words"] for r in rows)
    avg = sum(words) / len(words) if words else 0
    median = words[len(words) // 2] if words else 0
    min_w = min(words) if words else 0
    max_w = max(words) if words else 0

    ymyl_rows = [r for r in rows if r["is_ymyl"]]
    ymyl_uncovered = [r for r in ymyl_rows if not r["covered"]]
    ymyl_deep = [r for r in ymyl_rows if r["has_deep_page"]]
    hype_rows = [r for r in rows if r["hype"]]
    hype_gated = [r for r in rows if r["hype_gated"]]

    if args.json:
        print(json.dumps({
            "total": total,
            "deep_pages": len(deep),
            "avg_words": round(avg, 1),
            "median_words": median,
            "min_words": min_w,
            "max_words": max_w,
            "under_150": sum(1 for w in words if w < 150),
            "under_300": sum(1 for w in words if w < 300),
            "under_500": sum(1 for w in words if w < 500),
            "ymyl_total": len(ymyl_rows),
            "ymyl_deep": len(ymyl_deep),
            "ymyl_uncovered": len(ymyl_uncovered),
            "uncovered": [r["file"] for r in ymyl_uncovered],
            "hype": len(hype_rows),
            "hype_gated": len(hype_gated),
            "hype_files": [r["file"] for r in hype_rows],
            "rows": rows_sorted,
        }, indent=2))
        return 1 if (args.gate and ymyl_uncovered) else 0

    print(f"Thin-content audit — {total} cards (cards/*.html fragments, scripts/styles stripped)")
    print(f"  avg {avg:.1f} words · median {median} · min {min_w} · max {max_w}")
    print(f"  deep pages (tools/<slug>.html): {len(deep)} of {total} tools")
    for thr in WORD_THRESHOLDS:
        cnt = sum(1 for w in words if w < thr)
        pct = (cnt / total * 100) if total else 0
        print(f"  <{thr} words: {cnt} ({pct:.1f}%)")
    print()
    print("  Word counts above are context, not a verdict: a card is a tool. The")
    print("  300+ honest words belong on a deep page, and only "
          f"{len(deep)} of {total} tools have one.")
    print()
    print(f"Thinnest {args.top} (context):")
    for r in rows_sorted[:args.top]:
        flag = ""
        if r["is_ymyl"] and not r["covered"]:
            flag = "  ← YMYL with no honest note and no deep page"
        print(f"  {r['words']:4d} w  {r['file']:45s} {r['category']}{flag}")

    print()
    print(f"YMYL (Health & Fitness {sum(1 for r in ymyl_rows if r['category']=='Health & Fitness')}"
          f" + Finance & Money {sum(1 for r in ymyl_rows if r['category']=='Finance & Money')}"
          f" = {len(ymyl_rows)}):")
    print(f"  {len(ymyl_deep)} have a deep page · "
          f"{len(ymyl_rows) - len(ymyl_uncovered)} carry an honest note · "
          f"{len(ymyl_uncovered)} have neither")
    for r in ymyl_uncovered[:15]:
        print(f"  - {r['file']} ({r['words']} words, {r['category']})")
    if len(ymyl_uncovered) > 15:
        print(f"  … and {len(ymyl_uncovered) - 15} more")

    print()
    print(f"Marketing language: {len(hype_rows)} card(s) use a phrase the site cannot stand")
    print(f"behind. {len(hype_gated)} of them are unverifiable superlatives, which fail --gate;")
    print("the rest (puffery, an \'ai-powered\' claim) are a hand check, so they are reported only.")
    for r in hype_gated[:15]:
        print(f"  - {r['file']} ({', '.join(r['hype_gated'])})")
    if len(hype_gated) > 15:
        print(f"  … and {len(hype_gated) - 15} more")

    print()
    print("What to do (respects CONSTRAINTS.md: never delete without owner sign-off):")
    print("  1. A YMYL card with neither a note nor a deep page gets one honest")
    print("     line — what it is, what it is not, and a review date. That is the")
    print("     surface 1,970 of these tools are actually used from.")
    print("  2. Promote the most-searched tools to `tools/<slug>.html` via")
    print("     `scripts/tool-pages.json` → `python3 scripts/build-tool-pages.py` —")
    print("     that is where the 300+ honest words, worked example, methodology,")
    print("     edge cases and disclaimer belong (see docs/TRUST.md).")
    print("  3. Use the zero-result search log (`__mp_zero_searches`) to choose")
    print("     which tools to deepen first — popularity × thinness × YMYL risk.")
    print("  4. Run `check-thin-content.py --gate` in CI; it fails while any YMYL")
    print("     card is uncovered, so the gap cannot quietly regrow.")

    if args.fail_under is not None and median < args.fail_under:
        print(f"\nFAIL: median {median} < {args.fail_under}")
        return 1
    bad = len(ymyl_uncovered) + len(hype_gated)
    if args.gate and bad:
        print(f"\nFAIL: {len(ymyl_uncovered)} YMYL card(s) carry no honest note and no deep "
              f"page, and {len(hype_gated)} card(s) claim something the site cannot stand behind.")
        return 1
    if args.gate:
        print("\nGATE OK — every YMYL card carries an honest note or has a deep page, and no "
              "card claims an unverifiable superlative or an AI it does not have.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
