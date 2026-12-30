#!/usr/bin/env python3
"""build-sitemap.py — regenerate sitemap.xml from what git actually tracks.

    python3 scripts/build-sitemap.py            # rewrite sitemap.xml
    python3 scripts/build-sitemap.py --check    # fail if it is out of date

Two rules this encodes, both learned the hard way:

1. **Use `git ls-files` for existing pages, plus catalogue-known tool pages.**
   Agents work in sparse checkouts where `cards/` or `images/` may be absent;
   globbing the disk silently drops tracked pages. Catalogue-listed tool pages
   are added from `cards.json` so a fresh generated tool appears immediately.

2. **Never list a `noindex` page.** Submitting a page you have told robots to
   ignore is a contradictory signal. `404.html` is excluded automatically by
   reading its robots meta — not by a hardcoded list that would rot the moment
   a page changed. The scratch pages this paragraph used to cite (hokidea.html
   and indexbeta.html) were themselves deleted on 2026-09-20.

3. **`git add` new files before running the build.** Because of rule 1, a file
   that exists on disk but is not yet tracked is invisible here. This bites in
   two places that look unrelated: a brand-new `cards/<slug>.html`, and a
   brand-new `categories/<slug>.html` created by a category that did not exist
   before. `npm run build` writes the category page and then the sitemap in the
   same run, so the first build under-counts by one and `verify.sh` fails with
   `MISSING from sitemap`. Stage, then build again.

4. **`lastmod` is the page's own last commit, not the build date.** It used to
   be `today` for all 2,975 URLs, rewritten on every build. A `lastmod` that
   changes without the page changing is the one signal Google's documentation
   says it will stop believing — and on a site this size it is the lever that
   gets the pages that matter recrawled after an edit. So each URL now carries
   the date of the last commit that touched it (`git log` is newest-first, so
   one pass builds the whole map), except for files that are dirty in the
   working tree: those are about to be committed, so they get `today`.

   Two consequences worth knowing. `--check` still compares the URL set only:
   `lastmod` is derived from local history, and CI checks out with
   `fetch-depth: 1`, where nothing but the tip commit exists — comparing it
   there would fail every night. Build the sitemap in a full clone before
   deploying; a shallow clone says so on stdout and falls back to `today` for
   files with no history in it.

This replaces a copy-paste heredoc that lived in ARCHITECTURE.md §6. That
snippet had no noindex filter, so anyone who followed the documented procedure
would have silently added the three noindex pages back to the sitemap.
"""
from __future__ import annotations

import argparse
import datetime
import json
import os
import re
import subprocess
import sys
from typing import Dict, Set

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://www.themostusefulsiteintheworld.com"
SITEMAP = os.path.join(ROOT, "sitemap.xml")

# Hand-tuned priorities for the pages that matter most.
PRIORITY = {
    "listen.html": ("1.0", "weekly"),
    "music.html": ("0.9", "weekly"),
    "index.html": ("0.9", "daily"),
    "youtubepromo2.html": ("0.7", "monthly"),
    # The licence-funnel landing page: commercial intent, follows the catalogue.
    "embed-finance.html": ("0.6", "weekly"),
}

NOINDEX = re.compile(
    r"""(?is)<meta[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex""")


def tracked_html() -> list[str]:
    out = subprocess.run(
        ["git", "ls-files", "*.html"],
        cwd=ROOT, capture_output=True, text=True, check=True,
    ).stdout.split("\n")
    paths = {f for f in out if f.endswith(".html")}
    # Include newly generated catalogue pages before they have been staged or
    # committed; sitemap generation runs during the normal build pipeline.
    cards_path = os.path.join(ROOT, "cards", "cards.json")
    if os.path.exists(cards_path):
        with open(cards_path, encoding="utf-8") as fh:
            for card in json.load(fh):
                slug = card.get("name")
                if slug and os.path.exists(os.path.join(ROOT, "tool", slug + ".html")):
                    paths.add("tool/" + slug + ".html")
    return sorted(paths)


def is_noindex(rel: str) -> bool:
    """Read the file from git, so this works in a sparse checkout too."""
    path = os.path.join(ROOT, rel)
    if os.path.exists(path):
        with open(path, encoding="utf-8", errors="replace") as fh:
            return bool(NOINDEX.search(fh.read(4096)))
    blob = subprocess.run(
        ["git", "show", f"HEAD:{rel}"],
        cwd=ROOT, capture_output=True, text=True,
    )
    return bool(NOINDEX.search(blob.stdout[:4096]))


CANONICAL_TAG = re.compile(r"""(?is)<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>""")
HEAD_BLOCK = re.compile(r"(?is)<head\b.*?</head>")
DOCUMENT_START = re.compile(r"(?is)\A\s*(?:<!--.*?-->\s*)*(?:<!doctype[^>]*>\s*)?<html\b")
HREF_ATTR = re.compile(r"""(?is)\bhref\s*=\s*["']([^"']+)["']""")


def declared_canonical(rel: str) -> "str | None":
    """The canonical URL the page declares in its own <head>, if any.

    Only the <head> counts. A card fragment can carry a canonical inside a sample
    string in its script (pro-seo-audit-toolkit), and that is not the page's own.
    """
    try:
        with open(os.path.join(ROOT, rel), encoding="utf-8", errors="replace") as fh:
            text = fh.read()
    except OSError:
        return None
    # A full document opens with <html>. A card fragment does not, and it may hold a
    # sample <head> inside a script, so it has no head of its own.
    if not DOCUMENT_START.search(text):
        return None
    head = HEAD_BLOCK.search(text)
    if not head:
        return None
    tag = CANONICAL_TAG.search(head.group(0))
    href = HREF_ATTR.search(tag.group(0)) if tag else None
    return href.group(1) if href else None


def own_path(rel: str) -> str:
    """The path (no leading slash) a file is served at; index pages use their folder."""
    if rel == "index.html":
        return ""
    if rel.endswith("/index.html"):
        return rel[: -len("index.html")]
    return rel


def listed_location(rel: str) -> "str | None":
    """The path to list this file under, or None if it is an alias.

    A page with no declared canonical keeps its file path. A page whose canonical
    is another URL (guides.html -> guides/) is left out, so the sitemap lists only
    the URLs each page declares as canonical.
    """
    declared = declared_canonical(rel)
    if declared is None:
        return rel
    if not declared.startswith(BASE):
        return None
    path = declared[len(BASE):].lstrip("/")
    return path if path == own_path(rel) else None


VERSION_TOKENS = [
    (re.compile(rb"\?v=\d+"), b"?v=N"),
    (re.compile(rb"CACHE_VERSION\s*=\s*'v\d+-[0-9-]+'"), b"CACHE_VERSION = 'vN'"),
    (re.compile(rb"APP_VERSION\s*=\s*\d+"), b"APP_VERSION = N"),
]


class BlobReader:
    """One `git cat-file --batch` process, so reading history stays fast."""

    def __enter__(self):
        self.proc = subprocess.Popen(["git", "cat-file", "--batch"], cwd=ROOT,
                                     stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        return self

    def __exit__(self, *exc):
        self.proc.stdin.close()
        self.proc.wait()

    def read(self, sha: str) -> bytes | None:
        self.proc.stdin.write((sha + "\n").encode())
        self.proc.stdin.flush()
        header = self.proc.stdout.readline().decode().split()
        if len(header) != 3:
            return None
        data = self.proc.stdout.read(int(header[2]))
        self.proc.stdout.read(1)  # trailing newline
        return data


def content_digest(blob: bytes) -> bytes:
    """The blob with version strings masked: two versions of one page compare equal."""
    for pattern, replacement in VERSION_TOKENS:
        blob = pattern.sub(replacement, blob)
    return blob


def commit_dates() -> Dict[str, str]:
    """Date of the newest content-changing commit per tracked path.

    A commit that only bumps a cache or asset version (?v=, CACHE_VERSION,
    APP_VERSION) is not a content edit, so it does not date the page: a sweep
    across 2,700 pages would otherwise make all of them look updated that day.
    Adding a file always counts. `--no-renames` makes a moved file read as a
    delete plus an add, which is the honest answer for the new path.
    """
    dates: Dict[str, str] = {}
    try:
        raw = subprocess.run(
            ["git", "log", "--format=@%cs", "--raw", "--no-abbrev", "--no-renames"],
            cwd=ROOT, capture_output=True, text=True, check=True,
        ).stdout
    except (subprocess.CalledProcessError, FileNotFoundError):
        return dates
    # Newest commit first. Collect the change records per path in that order.
    current = ""
    per_path: Dict[str, list] = {}
    for line in raw.splitlines():
        if line.startswith("@"):
            current = line[1:].strip()
        elif line.startswith(":") and "\t" in line and current:
            meta, path = line.split("\t", 1)
            fields = meta.split()
            per_path.setdefault(path, []).append((current, fields[2], fields[3], fields[4][:1]))
    digests: Dict[str, bytes] = {}
    with BlobReader() as blobs:
        def digest_of(sha: str) -> bytes | None:
            if sha not in digests:
                blob = blobs.read(sha)
                digests[sha] = content_digest(blob) if blob is not None else b""
            return digests[sha] or None
        for path, changes in per_path.items():
            for date, old, new, status in changes:
                if status == "D":
                    continue
                if status == "A":
                    dates[path] = date
                    break
                if digest_of(old) != digest_of(new):
                    dates[path] = date
                    break
    return dates


def dirty_paths() -> Set[str]:
    """Paths that differ from HEAD, staged or not — about to be committed."""
    try:
        raw = subprocess.run(
            ["git", "status", "--porcelain", "-z"],
            cwd=ROOT, capture_output=True, text=True, check=True,
        ).stdout
    except (subprocess.CalledProcessError, FileNotFoundError):
        return set()
    out: Set[str] = set()
    skip_old_path = False
    for rec in raw.split("\0"):
        if not rec:
            continue
        if skip_old_path:          # second half of a rename/copy record
            skip_old_path = False
            continue
        status, path = rec[:2], rec[3:]
        out.add(path)
        if "R" in status or "C" in status:
            skip_old_path = True
    return out


def is_shallow() -> bool:
    try:
        return subprocess.run(
            ["git", "rev-parse", "--is-shallow-repository"],
            cwd=ROOT, capture_output=True, text=True, check=True,
        ).stdout.strip() == "true"
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False


def build() -> str:
    today = datetime.date.today().isoformat()
    html = tracked_html()
    dates = commit_dates()
    dirty = dirty_paths()

    def lastmod(rel: str) -> str:
        if rel in dirty:
            return today            # editing now: the next commit is today
        return dates.get(rel, today)

    indexable = [f for f in html if not is_noindex(f)]
    skipped = [f for f in html if f not in indexable]

    ordered: list[tuple[str, str, str]] = []
    for page, (prio, freq) in PRIORITY.items():
        if page in indexable and not page.startswith("cards/"):
            ordered.append((page, prio, freq))
    # cards/*.html are fragments with no head. Their full pages are tool/*.html,
    # which are listed; the fragments are not listed (owner decision, round 6).
    ordered += [
        (f, "0.5", "monthly")
        for f in indexable if f not in PRIORITY and not f.startswith("cards/")
    ]

    # Each page is listed under the URL it declares as canonical. A page that
    # declares a different canonical is an alias and is left out.
    urls: list[tuple[str, str, str, str]] = []   # (file, location path, priority, changefreq)
    aliases: list[str] = []
    for rel, prio, freq in ordered:
        loc = listed_location(rel)
        if loc is None:
            aliases.append(rel)
        else:
            urls.append((rel, loc, prio, freq))

    body = "\n".join(
        f"  <url><loc>{BASE}/{loc.replace(' ', '%20')}</loc>"
        f"<lastmod>{lastmod(rel)}</lastmod>"
        f"<changefreq>{c}</changefreq><priority>{p}</priority></url>"
        for rel, loc, p, c in urls
    )
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
           + body + "\n</urlset>\n")

    print(f"sitemap: {len(urls)} URLs "
          f"({sum(1 for u in urls if u[0].startswith('cards/'))} card fragments; tool/ pages are listed), "
          f"{len(skipped)} noindex page(s) excluded: {', '.join(skipped) or 'none'}; "
          f"{len(aliases)} alias page(s) left out (declare another canonical): "
          f"{', '.join(aliases) or 'none'}")
    spread = len({lastmod(u) for u, _, _, _ in urls})
    print(f"  lastmod: {spread} distinct date(s), {len(dirty & {u for u, _, _, _ in urls})} "
          f"URL(s) dated today because they are dirty in the working tree")
    if is_shallow():
        print("  note: shallow clone — paths with no history here fall back to today. "
              "Build in a full clone before deploying.")
    return xml


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true",
                    help="fail if the URL set differs (lastmod is derived from "
                         "local history, so it is not compared)")
    args = ap.parse_args()

    fresh = build()

    if not args.check:
        with open(SITEMAP, "w", encoding="utf-8") as fh:
            fh.write(fresh)
        print("sitemap.xml written.")
        return 0

    if not os.path.exists(SITEMAP):
        print("SITEMAP FAILED: sitemap.xml does not exist.")
        return 1
    with open(SITEMAP, encoding="utf-8") as fh:
        current = fh.read()

    # Compare the URL set, not lastmod: the dates come from local history and
    # CI checks out with fetch-depth 1, so a lastmod comparison would fail every
    # night in CI while telling you nothing about the deployed file.
    strip = lambda t: sorted(re.findall(r"<loc>([^<]+)</loc>", t))
    if strip(current) != strip(fresh):
        cur, new = set(strip(current)), set(strip(fresh))
        for u in sorted(new - cur)[:10]:
            print(f"  MISSING from sitemap: {u}")
        for u in sorted(cur - new)[:10]:
            print(f"  STALE in sitemap: {u}")
        print("\nSITEMAP FAILED: out of date. "
              "Fix with:  python3 scripts/build-sitemap.py")
        return 1

    print("sitemap OK — matches the tracked, indexable page set.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
