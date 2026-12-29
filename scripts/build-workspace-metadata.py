#!/usr/bin/env python3
"""Build the small, workbench-only catalogue capability manifest.

The home page and ordinary catalogue pages never read this file.  The
workbench loads it only when a constraint, taxonomy, freshness or offline
panel needs it.  It is deliberately separate from tools-index.json: adding
framework metadata to that payload would put it back on the home page's
critical path.

Sources are the generated catalogue, the generated per-tool API specs and the
repository's egress audit.  Time/effort are transparent estimates from the
number and kind of published inputs, not measured benchmarks.  Offline status
is a classification of the card's reviewed network behaviour, not a promise
that every third-party service will remain available.

Usage:
    python3 scripts/build-workspace-metadata.py
    python3 scripts/build-workspace-metadata.py --check
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from typing import Any

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "workspace-metadata.json")
CARDS = os.path.join(ROOT, "cards", "cards.json")
INDEX = os.path.join(ROOT, "tools-index.json")
SPECS = os.path.join(ROOT, "api", "tools")
EGRESS = os.path.join(ROOT, "scripts", "check-egress.py")

FIELDS = [
    "slug", "time", "effort", "cost", "device", "privacy", "accessibility",
    "offline", "review", "updated", "fieldCount", "textCount", "networkClass", "units",
]

# Labels are a fallback for the many older specs whose unit field is empty.
# They are only hints for the unit-chain visualiser; the published input label
# remains available when the detailed spec is opened.
UNIT_RE = re.compile(
    r"(?i)(?<![\w])(cm|mm|km|m|kg|g|lb|lbs|mi|ml|l|litres?|liters?|"
    r"°c|°f|celsius|fahrenheit|minutes?|mins?|hours?|hrs?|days?|weeks?|"
    r"months?|years?|%|ppm|mg|mcg|µg|kb|mb|gb|bytes?|bits?|px|rem|em|"
    r"db|hz|khz|psi|bar|kpa|mpa|pa|volts?|amperes?|watts?|£|\$)(?![\w])"
)
TEXT_TYPES = {"text", "textarea", "search", "url", "email", "tel"}
ASSISTIVE_WORDS = re.compile(
    r"accessib|screen.reader|low.vision|keyboard|switch.access|reduced.motion|"
    r"magnification|colour.blind|color.blind|one.handed|target.size",
    re.I,
)
MOBILE_WORDS = re.compile(r"mobile|responsive|touch|phone|tablet", re.I)


def read_json(path: str) -> Any:
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def network_classes() -> dict[str, str]:
    """Return the reviewed egress class for every network-touching card.

    check-egress.py is the authority; do not maintain a second list here.  A
    failure is not silently converted into an offline claim: the build stops
    so the safety scan remains a build input.
    """
    proc = subprocess.run(
        [sys.executable, EGRESS], cwd=ROOT, capture_output=True, text=True
    )
    if proc.returncode:
        sys.stderr.write(proc.stdout)
        sys.stderr.write(proc.stderr)
        raise SystemExit("workspace metadata: card egress audit failed; fix it before building")
    out: dict[str, str] = {}
    for line in proc.stdout.splitlines():
        match = re.match(r"^\s*class ([ABCL]):\s*(.*)$", line)
        if not match:
            continue
        cls, slugs = match.groups()
        for slug in slugs.split(","):
            slug = slug.strip()
            if slug:
                out[slug] = cls
    return out


def unit_hints(spec: dict) -> list[str]:
    hints: list[str] = []
    for field in list(spec.get("inputs") or []) + list(spec.get("outputs") or []):
        if not isinstance(field, dict):
            continue
        values = [field.get("unit"), field.get("label"), field.get("name")]
        for value in values:
            if not isinstance(value, str):
                continue
            for match in UNIT_RE.finditer(value):
                hint = match.group(1)
                # Keep the spelling stable enough for a useful filter while
                # preserving the common capitalisation of SI units.
                hint = {"mins": "minutes", "hrs": "hours", "lbs": "lb"}.get(hint.lower(), hint)
                if hint not in hints:
                    hints.append(hint)
            if len(hints) >= 12:
                return hints
    return hints[:12]


def estimate(fields: list[dict]) -> tuple[str, str, int, int]:
    count = len(fields)
    text_count = sum(
        1 for field in fields
        if isinstance(field, dict) and str(field.get("type", "")).lower() in TEXT_TYPES
    )
    if count <= 2:
        time = "1–3 min"
    elif count <= 5:
        time = "3–8 min"
    elif count <= 10:
        time = "8–15 min"
    else:
        time = "15+ min"
    if text_count >= 3 or count >= 10:
        effort = "high"
    elif count >= 3 or text_count:
        effort = "medium"
    else:
        effort = "low"
    return time, effort, count, text_count


def build() -> dict:
    cards = read_json(CARDS)
    index = read_json(INDEX)
    index_by_slug = {item.get("slug"): item for item in index.get("tools", []) if item.get("slug")}
    network = network_classes()
    rows: list[list[Any]] = []
    for card in cards:
        slug = str(card.get("name") or card.get("id") or "").removesuffix(".html")
        if not slug:
            continue
        spec_path = os.path.join(SPECS, slug + ".json")
        spec = read_json(spec_path) if os.path.exists(spec_path) else {}
        fields = [field for field in (spec.get("inputs") or []) if isinstance(field, dict)]
        time, effort, field_count, text_count = estimate(fields)
        searchable = " ".join([
            str(card.get("title") or ""), str(card.get("description") or ""),
            str(card.get("category") or ""), " ".join(spec.get("tags") or []),
        ])
        device = "keyboard" if ASSISTIVE_WORDS.search(searchable) else (
            "mobile" if MOBILE_WORDS.search(searchable) else "browser"
        )
        accessibility = "assistive" if ASSISTIVE_WORDS.search(searchable) else "standard"
        network_class = network.get(slug, "local")
        # A/B/C are reviewed network dependencies. L is a local blob/data URL;
        # an unclassified card is not present because the audit just failed
        # closed above.
        offline = "network" if network_class in {"A", "B", "C"} else "ready"
        privacy = "network" if offline == "network" else "local"
        # Keep source review and catalogue/spec update timestamps distinct.
        # An `added` or catalogue-update date is not evidence that a source was
        # reviewed, so it must never be presented as a review date.
        reviewed = spec.get("reviewed") or spec.get("reviewDate") or ""
        updated = spec.get("updated") or index_by_slug.get(slug, {}).get("updated") or ""
        rows.append([
            slug, time, effort, "free", device, privacy, accessibility, offline,
            str(reviewed or ""), str(updated or ""), field_count, text_count, network_class, unit_hints(spec),
        ])
    rows.sort(key=lambda row: row[0])
    return {
        "generatedBy": "scripts/build-workspace-metadata.py",
        "fields": FIELDS,
        "tools": rows,
        "counts": {
            "tools": len(rows),
            "offlineReady": sum(1 for row in rows if row[7] == "ready"),
            "network": sum(1 for row in rows if row[7] == "network"),
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    payload = json.dumps(build(), ensure_ascii=False, separators=(",", ":")) + "\n"
    if args.check:
        try:
            with open(OUT, encoding="utf-8") as fh:
                current = fh.read()
        except FileNotFoundError:
            current = ""
        if current != payload:
            raise SystemExit("workspace-metadata.json is stale — run: python3 scripts/build-workspace-metadata.py")
        print(f"workspace metadata OK — {len(json.loads(payload)['tools'])} tools")
        return
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write(payload)
    data = json.loads(payload)
    print(f"workspace metadata: {data['counts']['tools']} tools; "
          f"{data['counts']['offlineReady']} classified offline-ready; "
          f"{data['counts']['network']} network-dependent")


if __name__ == "__main__":
    main()
