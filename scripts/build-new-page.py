#!/usr/bin/env python3
"""Keep new.html's archive in sync with explicitly dated cards.

The homepage and this archive share cards.json as their source of truth. The
existing page supplies its visual design; this script replaces only the dated
JSON-LD, hero, changelog, card grid and catalogue count. Run after
`node generate-cards-json.js` and `python3 scripts/sync-counts.py`.
"""
from __future__ import annotations

import html
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / "new.html"
CARDS = ROOT / "cards" / "cards.json"
SW = ROOT / "sw.js"
SITE = "https://www.themostusefulsiteintheworld.com"


def esc(value) -> str:
    return html.escape(str(value), quote=True)


def build(source: str, cards: list[dict]) -> str:
    sw = SW.read_text(encoding="utf-8")
    version_match = re.search(r"CACHE_VERSION\s*=\s*'v(\d+)-", sw)
    if not version_match:
        raise SystemExit("build-new-page.py: sw.js has no CACHE_VERSION = 'vN-date'")
    asset_version = version_match.group(1)
    source = re.sub(r"((?:explore\.css|toolbox\.css|toolbox\.js)\?v=)\d+", rf"\g<1>{asset_version}", source)
    dated = [c for c in cards if c.get("added")]
    dated.sort(key=lambda c: (str(c["added"]), c["name"]), reverse=True)
    if not dated:
        raise SystemExit("build-new-page.py: no dated cards")
    count = len(cards)

    items = [
        {"@type": "ListItem", "position": i, "name": c["title"],
         "url": f"{SITE}/tool/{c['name']}.html"}
        for i, c in enumerate(dated, 1)
    ]
    ld = {
        "@context": "https://schema.org", "@type": "ItemList",
        "name": "Newly Added Free Tools",
        "description": "The latest free browser tools added to the site.",
        "url": f"{SITE}/new.html", "numberOfItems": len(dated),
        "itemListElement": items,
    }
    source = re.sub(
        r'<script type="application/ld\+json">.*?</script>',
        '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>',
        source, count=1, flags=re.S,
    )

    hero = f'''<header class="hero">
  <div class="wrap">
    <div class="eyebrow">✦ Just landed · {len(dated)} new tools</div><!-- historical-count: dated archive, not sitewide total -->
    <h1>Newly added tools</h1>
    <p>Explore the newest additions, from local browser utilities and visual studios to research-led Sumerian history tools. Each listing links to its own standalone tool page.</p>
  </div>
</header>'''
    start = source.index('<header class="hero">')
    end = source.index('</header>', start) + len('</header>')
    source = source[:start] + hero + source[end:]

    changelog = f'''<div class="changelog">
    <h3>✦ What was added (December 2026)</h3>
    <p>{len(dated)} tools are dated in the catalogue, including a ten-tool Sumerian-history collection covering chronology, city contexts, cuneiform, mathematics, Ur III records, textual tradition and source evaluation.</p><!-- historical-count: dated archive, not sitewide total -->
    <p>Historical dates and interpretations are approximate and source-linked; the interactive calculations use visitor-entered assumptions where historical measures are uncertain.</p>
  </div>'''
    start = source.index('<div class="changelog">')
    end = source.index('</div>', start) + len('</div>')
    source = source[:start] + changelog + source[end:]

    grid_start = source.index('  <div class="new-grid">')
    grid_end = source.index('\n  </div>\n\n  <div class="all-cta">', grid_start)
    blocks = []
    for c in dated:
        slug = c["name"]
        blocks.append(f'''    <div class="card-wrap" data-toolbox-row="{esc(slug)}"><a class="new-card" href="tool/{esc(slug)}.html">
      <span class="icon" aria-hidden="true">✦</span>
      <span class="new-badge">Just added</span>
      <h3>{esc(c["title"])}</h3>
      <p>{esc(c["description"])}</p>
      <span class="category">{esc(c["category"])}</span>
    </a></div>''')
    grid = '  <div class="new-grid">\n\n' + '\n\n'.join(blocks) + '\n'
    source = source[:grid_start] + grid + source[grid_end:]

    source = re.sub(
        r'(<div class="all-cta">.*?<p>).*?(</p>)',
        r'\1Suggest a tool that would make this collection more useful. The most-requested ideas get built next.\2',
        source, count=1, flags=re.S,
    )
    source = re.sub(r'All [\d,]+ tools', f'All {count:,} tools', source, count=1)
    return source


def main() -> int:
    cards = json.loads(CARDS.read_text(encoding="utf-8"))
    current = PAGE.read_text(encoding="utf-8")
    expected = build(current, cards)
    if "--check" in sys.argv:
        if current != expected:
            print("new.html archive is stale — run: python3 scripts/build-new-page.py", file=sys.stderr)
            return 1
        print(f"new.html archive OK — {sum(1 for c in cards if c.get('added'))} dated tools")
        return 0
    PAGE.write_text(expected, encoding="utf-8")
    print(f"new.html archive rewritten — {sum(1 for c in cards if c.get('added'))} dated tools, {len(cards):,} total")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
