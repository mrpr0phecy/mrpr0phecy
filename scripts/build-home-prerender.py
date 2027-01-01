#!/usr/bin/env python3
"""build-home-prerender.py — keep index.html's static lists in sync.

    python3 scripts/build-home-prerender.py           # rewrite every block
    python3 scripts/build-home-prerender.py --check   # fail on drift (verify.sh)

What it generates
-----------------
Four blocks in `index.html`, all derived from `cards/cards.json` (and, for the
ordering, `tools-index.json`) and all delimited by marker comments:

1. `HOME-FEATURED`  (in `#featured`) — the twelve "start here" rows.
2. `HOME-TRENDING`  (in `#trending`) — the eight most-used rows.
3. `HOME-LATEST`    (in `#latest`) — the 20 newest explicitly dated cards; the complete archive is `new.html`.
4. `HOME-CATEGORIES` (in `#categories`) — every category hub as a real link.

What it used to generate, and why that stopped (2026-09-21)
-----------------------------------------------------------
It also generated `HOME-FAST-PATH` (a `<head>` bootstrap that started two
catalogue fetches and six card-fragment fetches during parse) and
`HOME-PRERENDER` (twelve card *shells* mounted in `#dashboard`). Both existed
to get live tools onto the home page as fast as possible. The home page no
longer runs tools at all: it lists them, and a tool opens on its own page.
So the fetch bootstrap and the card shells went with the grid — and the two
generated blocks that remained were the rows and the category hubs, which are
just links.

The page those blocks serve is much smaller for it: the tools that used to be
mounted in it are gone from the HTML, nothing is fetched to draw the browse
chrome, and the list is rendered from `tools-index.json` only as far as the
visitor has scrolled. No size is quoted for it here — it changes with most
releases, and the figure this sentence used to carry was wrong within a month.

One rule this enforces
----------------------
The counts have exactly one owner. `sync-counts.py` writes the tool-number
claims (`heroToolCount`, `exploreCount`, the meta descriptions). This script
writes the *rows*, and it refuses to write them from a `tools-index.json` that
disagrees with `cards/cards.json` — two writers for one number is how this
site shipped nine different tool counts at once, and both scripts exist so
that a human never has to remember which is authoritative.

Run `node generate-cards-json.js` and `node scripts/build-tools-index.js`
first if either is stale; `scripts/verify.sh` fails when these blocks drift.
"""
from __future__ import annotations

import argparse
import datetime
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, "index.html")
CARDS_JSON = os.path.join(ROOT, "cards", "cards.json")
TOOLS_INDEX_JSON = os.path.join(ROOT, "tools-index.json")

FEATURED_N = 12
TRENDING_N = 8
LATEST_N = 20

FEATURED = ("<!--HOME-FEATURED:BEGIN", "<!--HOME-FEATURED:END-->")
TRENDING = ("<!--HOME-TRENDING:BEGIN", "<!--HOME-TRENDING:END-->")
LATEST = ("<!--HOME-LATEST:BEGIN", "<!--HOME-LATEST:END-->")
CATEGORIES = ("<!--HOME-CATEGORIES:BEGIN", "<!--HOME-CATEGORIES:END-->")


def load_catalogue() -> dict[str, dict]:
    with open(CARDS_JSON, encoding="utf-8") as fh:
        data = json.load(fh)
    if not isinstance(data, list) or not data:
        sys.exit("build-home-prerender.py: cards/cards.json is empty or not a list")
    by_name: dict[str, dict] = {}
    for item in data:
        name = item.get("name") or item.get("id") or ""
        name = re.sub(r"\.html$", "", str(name))
        if name:
            by_name[name] = item
    return by_name


def load_index() -> dict:
    if not os.path.exists(TOOLS_INDEX_JSON):
        sys.exit("build-home-prerender.py: tools-index.json is missing — run: node scripts/build-tools-index.js")
    with open(TOOLS_INDEX_JSON, encoding="utf-8") as fh:
        return json.load(fh)


def category_counts(catalogue: dict[str, dict]) -> dict[str, int]:
    counts: dict[str, int] = {}
    for card in catalogue.values():
        cat = card.get("category") or "Productivity & Lifestyle"
        counts[cat] = counts.get(cat, 0) + 1
    return counts


def display_title(title: str) -> str:
    """Avoid tofu boxes from leading pictograms in compact homepage rows."""
    return re.sub(r"^[^\w\s]+\s+", "", title, count=1, flags=re.UNICODE)


def row(name: str, title: str, category: str, description: str = "", url: str = "", compact: bool = False) -> str:
    """One list row, in the same markup explore.js renders at runtime.

    The ＋ button is added by toolbox.js, not written here: a no-JS visitor
    should never meet a button that cannot do anything. The row's URL is the
    tool's own page (tools-index.json owns the value; the fallback is the
    shape every full page has, so a row can never point at a dead URL).
    """
    safe_name = html.escape(name, quote=True)
    safe_title = html.escape(title, quote=True)
    visible_title = html.escape(display_title(title))
    safe_cat = html.escape(category or "Tools", quote=True)
    safe_url = html.escape(url or f"tool/{name}.html", quote=True)
    if compact:
        # Static shelves and Latest are link lists, not explore catalogues.
        # Keep the toolbox hook and visible title/category, but omit duplicate
        # metadata and redundant tooltips from the render-blocking HTML.
        return (f'<li class="xp-row" data-toolbox-row="{safe_name}">'
                f'<a class="xp-open" href="{safe_url}">'
                f'<span class="xp-title">{visible_title}</span>'
                f'<span class="xp-cat">{safe_cat}</span></a></li>')
    return (
        f'                    <li class="xp-row" data-slug="{safe_name}" data-toolbox-row="{safe_name}" data-cat-name="{safe_cat}">\n'
        f'                        <a class="xp-open" href="{safe_url}" title="{safe_title}">\n'
        f'                            <span class="xp-title">{visible_title}</span>\n'
        f'                            <span class="xp-cat">{safe_cat}</span>\n'
        f'                        </a>\n'
        f'                    </li>'
    )


def featured_selection(index: dict) -> list[dict]:
    tools = index.get("tools") or []
    picked = [t for t in tools if t.get("featured")]
    if len(picked) < FEATURED_N:
        # Keep the starting shelf full, but only use popularity as a fallback.
        extra = [t for t in sorted(tools, key=lambda t: -(t.get("popularity") or 0))
                 if t not in picked]
        picked = (picked + extra)[:FEATURED_N]
    return picked[:FEATURED_N]


def featured_rows(catalogue: dict[str, dict], index: dict) -> str:
    picked = featured_selection(index)
    if not picked:
        sys.exit("build-home-prerender.py: tools-index.json has no tools — run: node scripts/build-tools-index.js")
    rows = [row(t["slug"], t["title"], t.get("categoryName") or "", t.get("description") or "", t.get("url") or "", compact=True) for t in picked]
    header = f"{FEATURED[0]} — generated; do not hand-edit. Static featured links. -->"
    return header + "\n" + "\n".join(rows) + f"\n                    {FEATURED[1]}"


def trending_rows(catalogue: dict[str, dict], index: dict) -> str:
    featured_slugs = {t["slug"] for t in featured_selection(index)}
    tools = sorted((t for t in (index.get("tools") or []) if t["slug"] not in featured_slugs),
                   key=lambda t: -(t.get("popularity") or 0))
    picked = tools[:TRENDING_N]
    rows = [row(t["slug"], t["title"], t.get("categoryName") or "", "", t.get("url") or "", compact=True) for t in picked]
    header = f"{TRENDING[0]} — generated; do not hand-edit. Static popularity links. -->"
    return header + "\n" + "\n".join(rows) + f"\n                    {TRENDING[1]}"


def publish_today() -> str:
    """The date that decides whether a dated card is published yet (YYYY-MM-DD).

    SITE_TODAY pins it, so a build is reproducible and the owner's stated date
    can be used. Without it, the build machine's clock is used. A malformed
    SITE_TODAY stops the build rather than silently publishing everything.
    """
    pinned = os.environ.get("SITE_TODAY", "").strip()
    if pinned:
        datetime.date.fromisoformat(pinned)
        return pinned
    return datetime.date.today().isoformat()


def latest_rows(catalogue: dict[str, dict], index: dict) -> str:
    """The 20 newest explicitly dated cards, newest first.

    File mtimes and git history are not publication metadata. A card opts in
    with an HTML comment such as ``<!-- added: 2026-12-19 -->``; the catalogue
    generator carries that date into cards.json. The home page shows a concise
    recent shelf; ``new.html`` remains the complete, crawlable archive. This
    keeps the first response small without hiding older additions.
    """
    tools = {t["slug"]: t for t in (index.get("tools") or [])}
    dated = []
    for name, card in catalogue.items():
        if not card.get("added"):
            continue
        tool = tools.get(name)
        if not tool:
            sys.exit(f"build-home-prerender.py: dated card {name} is missing from tools-index.json")
        if str(card["added"]) > publish_today():
            continue  # dated after today: not published yet, so keep it off the shelf
        dated.append((str(card["added"]), name, tool))
    dated.sort(key=lambda item: (item[0], item[1]), reverse=True)
    rows = [row(tool["slug"], tool["title"], tool.get("categoryName") or "", "", tool.get("url") or "", compact=True)
            for _, _, tool in dated[:LATEST_N]]
    header = f"{LATEST[0]} — generated; do not hand-edit. The {LATEST_N} newest dated cards. Full archive: new.html. -->"
    if not rows:
        sys.exit("build-home-prerender.py: no dated cards found for HOME-LATEST")
    return header + "\n" + "\n".join(rows) + f"\n                    {LATEST[1]}"


def category_tiles(catalogue: dict[str, dict]) -> str:
    """The category hubs as real anchors, in the browse order the page uses.

    The home page reaches the crawlable catalogue through these links: a
    crawler (or a no-JS visitor) arriving at `/` gets every hub and, one hop
    further, a page listing every tool in each. Before this block existed the
    hub links were rendered from tools-index.json after it landed, so the home
    page's route into the catalogue existed only for browsers running scripts.
    """
    counts = category_counts(catalogue)
    index = load_index()
    categories = index.get("categories") or []
    if not categories:
        sys.exit("build-home-prerender.py: tools-index.json has no categories — run: node scripts/build-tools-index.js")

    stale = [c["name"] for c in categories if counts.get(c.get("name")) != c.get("count")]
    missing = sorted(set(counts) - {c.get("name") for c in categories})
    if stale or missing:
        detail = ", ".join(stale[:5]) or ", ".join(missing[:5])
        sys.exit(
            "build-home-prerender.py: tools-index.json disagrees with cards/cards.json "
            f"({detail}) — run: node scripts/build-tools-index.js"
        )

    tiles = []
    for cat in categories:
        name = html.escape(cat["name"], quote=True)
        slug = html.escape(cat["slug"], quote=True)
        icon_id = cat.get("iconId")
        if icon_id:
            # Category-level wayfinding is the shared line-icon set (DESIGN.md §5):
            # one sprite, one symbol per category, referenced by id. Emoji stays
            # only in machine-readable surfaces and tool titles.
            icon = (f'<svg class="cat-icon-svg" aria-hidden="true" focusable="false">'
                    f'<use href="assets/icons/categories.svg#{icon_id}"></use></svg>')
        else:
            icon = html.escape(cat.get("icon") or "\U0001F4C1", quote=True)
        # The visible heading is the link's accessible name; a duplicate title
        # tooltip is unnecessary render-blocking markup. Keep the icon, count,
        # heading and real category URL, compacted without changing content.
        tiles.append(
            f'<a class="cat-card" href="categories/{slug}.html">'
            f'<div class="cat-card-top"><span class="cat-icon">{icon}</span>'
            f'<span class="cat-count">{cat["count"]} tools</span></div>'
            f'<h3 class="cat-name">{name}</h3></a>'
        )
    header = (f"{CATEGORIES[0]} — generated by scripts/build-home-prerender.py. Do not\n"
              f"                     hand-edit. Every category hub as a real link, so the crawlable\n"
              f"                     catalogue is one click from the home page with no JavaScript. -->")
    return header + "\n" + "\n".join(tiles) + f"\n                    {CATEGORIES[1]}"


def replace_block(source: str, markers: tuple[str, str], block: str, label: str) -> str:
    start = source.find(markers[0])
    end = source.find(markers[1])
    if start == -1 or end == -1 or end < start:
        sys.exit(
            f"build-home-prerender.py: cannot find the {label} markers in index.html.\n"
            f"  expected {markers[0]} ... {markers[1]}"
        )
    return source[:start] + block + source[end + len(markers[1]):]


def block_of(source: str, markers: tuple[str, str]) -> str:
    start = source.find(markers[0])
    end = source.find(markers[1])
    if start == -1 or end == -1:
        return ""
    return source[start:end + len(markers[1])]


def compact_formatting(source: str) -> str:
    """Collapse formatting whitespace without changing rendered content.

    Pretty-printed HTML often has newlines and indentation between tags. Keep
    one space (rather than deleting it) so inline elements retain their normal
    separation, and leave raw-text and SVG blocks byte-for-byte untouched.
    This is a lossless transfer-size optimization for the render-blocking page.
    """
    protected = re.compile(r"<(script|style|pre|textarea|code|svg)\b[\s\S]*?</\1\s*>", re.I)
    output = []
    last = 0

    def compact(segment: str) -> str:
        segment = re.sub(r">\s+<", "> <", segment)
        # Do not leave indentation behind at the end of a joined line.
        return re.sub(r"[ \t]+(?=\n)", "", segment)

    for match in protected.finditer(source):
        output.append(compact(source[last:match.start()]))
        output.append(match.group(0))
        last = match.end()
    output.append(compact(source[last:]))
    return "".join(output)


def build() -> str:
    with open(INDEX, encoding="utf-8") as fh:
        source = fh.read()
    catalogue = load_catalogue()
    index = load_index()
    out = replace_block(source, FEATURED, featured_rows(catalogue, index), "HOME-FEATURED")
    out = replace_block(out, TRENDING, trending_rows(catalogue, index), "HOME-TRENDING")
    out = replace_block(out, LATEST, latest_rows(catalogue, index), "HOME-LATEST")
    out = replace_block(out, CATEGORIES, category_tiles(catalogue), "HOME-CATEGORIES")
    return compact_formatting(out)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", action="store_true",
                    help="exit 1 if index.html's generated lists are stale")
    args = ap.parse_args()

    with open(INDEX, encoding="utf-8") as fh:
        current = fh.read()
    expected = build()

    if current == expected:
        counts = category_counts(load_catalogue())
        latest_count = sum(1 for card in load_catalogue().values() if card.get("added"))
        latest_shown = min(latest_count, LATEST_N)
        print(f"HOME LISTS OK — {FEATURED_N} featured rows, {TRENDING_N} trending rows, "
              f"{latest_shown} recent rows shown / {latest_count} dated in the archive, "
              f"and {len(counts)} category hubs match the catalogue")
        return 0

    stale = [label for label, markers in (("HOME-FEATURED", FEATURED), ("HOME-TRENDING", TRENDING),
                                          ("HOME-LATEST", LATEST), ("HOME-CATEGORIES", CATEGORIES))
             if block_of(current, markers) != block_of(expected, markers)]

    if args.check:
        print("HOME LISTS STALE — index.html's generated lists do not match cards/cards.json")
        print("  fix with: python3 scripts/build-home-prerender.py")
        for label in stale:
            print(f"  stale block: {label}")
        return 1

    with open(INDEX, "w", encoding="utf-8") as fh:
        fh.write(expected)
    print("HOME LISTS REWRITTEN — " + (", ".join(stale) if stale else "whitespace only"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
