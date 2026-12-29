#!/usr/bin/env python3
"""Keep shared browser asset URLs on the service worker's release version.

`CACHE_VERSION` in sw.js is the single numeric version source. Most generated
pages derive their URLs themselves; this final build step also covers pages
whose generators preserve their existing heads (the homepage, archive, news
pages, and the optional workbench).

Only shared catalogue/workbench assets are matched. Date-stamped product
assets and third-party query strings such as YouTube's `watch?v=` are left
alone. Run after the other generators, or with `--check` in CI.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# These are the assets whose query version is derived from PAGE_VERSION in
# sw.js, plus the optional workbench assets. Deliberately do not include
# seasonal.css or product-specific assets: they have independent versioning.
ASSETS = (
    "home.css", "home-deferred.css", "explore.css", "explore.js",
    "toolbox.css", "toolbox.js", "home-core.js", "risk-notices.js",
    "answer-desk.js", "start-shelf.js", "start-shelf.css",
    "catalogue-tour.js", "catalogue-tour.css",
    "intent-finder.js", "intent-finder.css", "search-assist.js",
    "search-assist.css", "compare-tools.js", "compare-tools.css",
    "tool-page.css", "tool-learning.css", "card.css", "voice-boot.js",
    "seasonal.js", "workspace.css", "workspace-catalogue.js",
    "workspace-core.js", "workspace-panels.js", "workspace-tool-boot.js",
    "workspace.js", "tool-workspace.css", "tool-workspace.js",
)
ASSET_RE = re.compile(
    r"((?:" + "|".join(re.escape(asset) for asset in ASSETS) + r")[?]v=)[0-9]+"
)


def page_version() -> str:
    source = (ROOT / "sw.js").read_text(encoding="utf-8")
    match = re.search(r"CACHE_VERSION[ \t]*=[ \t]*'v([0-9]+)-", source)
    if not match:
        raise SystemExit("sw.js has no CACHE_VERSION = 'vN-<date>'")
    return match.group(1)


def targets() -> list[Path]:
    paths = list(ROOT.glob("*.html")) + list(ROOT.glob("*.js"))
    for directory in ("categories", "tools", "tool", "guides", "blog", "launch"):
        paths.extend((ROOT / directory).glob("*.html"))
    return sorted({path for path in paths if path.is_file()})


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="report stale URLs without writing")
    args = parser.parse_args()
    version = page_version()
    changed: list[str] = []
    for path in targets():
        text = path.read_text(encoding="utf-8")
        updated = ASSET_RE.sub(lambda match: match.group(1) + version, text)
        if updated == text:
            continue
        relative = path.relative_to(ROOT).as_posix()
        changed.append(relative)
        if args.check:
            print(f"  STALE {relative}: shared asset ?v= must be {version}")
        else:
            path.write_text(updated, encoding="utf-8")
            print(f"  fixed {relative}: shared asset ?v= -> {version}")
    if args.check:
        if changed:
            print(f"ASSET VERSIONS FAILED — {len(changed)} file(s) need synchronization")
            return 1
        print(f"asset versions OK — shared assets use ?v={version}")
        return 0
    print(f"asset versions synchronized — {len(changed)} file(s), ?v={version}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
