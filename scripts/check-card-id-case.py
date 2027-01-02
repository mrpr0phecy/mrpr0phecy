#!/usr/bin/env python3
"""check-card-id-case.py — an id a card asks for must differ from an id it
carries by more than case.

HTML ids are case-sensitive. `document.getElementById('x')` and
`querySelector('#x')` resolve the exact string, so a card that writes
`id="STATUS"` and later asks for `#status` gets `null` — and the card keeps
working, because every one of those lookups is guarded (`if (el) el.textContent
= …`). Nothing throws, nothing is announced, the visitor sees a button that
appears to do nothing. `scripts/test-card.js` checks the reverse direction (a
`for=` or `aria-*` that names an id nothing carries) but cannot see a runtime
lookup that quietly returns null.

This is not theoretical. Every card generated from the shared shell between
2026-12-23 and 2026-12-24 — 24 of them, including all ten accessibility tools
and all ten hard-times tools — declared `var STATUS = $('status')` against an
element carrying `id="STATUS"`. Every status message in those cards, and every
`role="status"` announcement, was dropped on the floor for that whole time.
The behaviour tests added the same day are what found it.

The rule is deliberately narrow. A card may ask for an id that does not exist
at all and be fine: ids are built dynamically, and a conditional lookup is a
legitimate way to write a card. Only a *case-insensitive* match is reported,
because that is the shape of a typo rather than a dynamic id.

Usage:
    python3 scripts/check-card-id-case.py            # exit 1 on any mismatch
    python3 scripts/check-card-id-case.py --verbose  # list every reference
"""
from __future__ import annotations
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARDS = os.path.join(ROOT, "cards")

SCRIPT_RE = re.compile(r"<script[^>]*>([\s\S]*?)</script>", re.I)
ID_RE = re.compile(r'id="([^"]+)"')
# getElementById('x') · querySelector('#x') · querySelectorAll('#x') · $('x')
REF_RE = re.compile(
    r"""(?:getElementById\(\s*['"]([^'"]+)['"]\s*\)"""
    r"""|querySelector(?:All)?\(\s*['"]#([A-Za-z][\w-]*)['"]\s*\)"""
    r"""|\$\(\s*['"]([A-Za-z][\w-]*)['"]\s*\))"""
)


def main() -> int:
    verbose = "--verbose" in sys.argv[1:]
    files = sorted(glob.glob(os.path.join(CARDS, "*.html")))
    if not files:
        print(f"CARD ID CASE OK — no cards in {CARDS}")
        return 0

    bad = {}
    for path in files:
        src = open(path, encoding="utf-8").read()
        slug = os.path.basename(path)[:-5]
        script = " ".join(m.group(1) for m in SCRIPT_RE.finditer(src))
        ids = set(ID_RE.findall(src))
        if not ids or not script:
            continue
        lower = {i.lower(): i for i in ids}
        # The generated cards scope every lookup through a helper that prepends
        # the slug, so `$('X')` means `#slug-X`. A card whose script mentions
        # `slug-` at all is treated as using that convention; anything else is
        # taken literally. A wrong guess here can only ever make the check
        # quieter, never louder: the case-insensitive comparison still has to
        # find a real id that differs by case.
        prefixed = (slug + "-") in script
        for m in REF_RE.finditer(script):
            if m.group(1):
                ref = m.group(1)
            elif m.group(2):
                ref = m.group(2)
            else:
                ref = (slug + "-" + m.group(3)) if prefixed else m.group(3)
            if not ref or ref in ids:
                continue
            if ref.lower() in lower:
                bad.setdefault(os.path.basename(path), []).append(
                    (ref, lower[ref.lower()]))

    if not bad:
        print(f"CARD ID CASE OK — {len(files)} cards: every id a card asks for "
              f"either exists or differs from one it carries by more than case")
        return 0

    total = sum(len(v) for v in bad.values())
    print(f"CARD ID CASE MISMATCH — {total} lookup(s) in {len(bad)} card(s) ask "
          f"for an id by the wrong case. The lookup returns null; the card "
          f"usually guards it, so nothing throws and nothing is announced.")
    for name, items in bad.items():
        print(f"  {name}")
        shown = items if verbose else items[:4]
        for ref, real in shown:
            print(f'      asked for "{ref}" but the element carries "{real}"')
        if not verbose and len(items) > 4:
            print(f"      … {len(items) - 4} more (--verbose)")
    print("\nFix: make the two spellings the same. Ids are case-sensitive, so "
          "`#status` and `#STATUS` are different elements.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
