#!/usr/bin/env python3
"""make_manifest.py — validate a voice artefact and write its manifest.

The engine (voice.js, provider `local`) reads voice-model/manifest.json. A
half-finished artefact must not produce a manifest: the engine would download
tens of MB and then fail on the first sentence, and the failure would look like
a broken website rather than an unfinished model.

This checks the artefact is complete and self-describing, then writes the
manifest. It does NOT judge quality — that is step 7 of
scripts/train-voice/README.md, and it needs ears.

    python3 scripts/train-voice/make_manifest.py voice-model/
    python3 scripts/train-voice/make_manifest.py voice-model/ --dry-run

Exit 1 with a list of problems if anything is missing or inconsistent.
"""
from __future__ import annotations

import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# The manifest keys the engine validates, and the ones this script fills in.
REQUIRED = ("name", "engine", "model", "ort", "sampleRate")
OPTIONAL = ("lang", "wasmPaths", "phonemes", "g2p", "encoder", "dict",
            "style", "version", "notes", "trainedOn", "sizeBytes")


def load_json(path: str):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def check(dir_path: str, dry_run: bool) -> list[str]:
    """Return a list of problems; empty means the artefact is ready."""
    problems: list[str] = []
    man_path = os.path.join(dir_path, "manifest.json")
    if not os.path.isfile(man_path):
        return ["voice-model/manifest.json is missing — copy manifest.example.json first"]

    try:
        m = load_json(man_path)
    except Exception as exc:  # noqa: BLE001 - report, do not crash
        return [f"manifest.json is not valid JSON: {exc}"]

    if not isinstance(m, dict):
        return ["manifest.json must be a JSON object"]

    for key in REQUIRED:
        if key not in m or m[key] in (None, ""):
            problems.append(f"manifest.{key} is missing or empty")

    for key in OPTIONAL:
        if key in m and m[key] in (None, ""):
            problems.append(f"manifest.{key} is present but empty — remove it or fill it in")

    # Paths must be same-origin absolutes: the engine refuses anything that
    # would send the weights to a third party.
    for key in ("model", "ort", "phonemes", "g2p", "encoder", "dict"):
        if key in m and isinstance(m[key], str) and m[key]:
            if not m[key].startswith("/"):
                problems.append(f"manifest.{key} must be an absolute same-origin path (got {m[key]!r})")
            elif ".." in m[key]:
                problems.append(f"manifest.{key} must not traverse upwards")
            else:
                target = os.path.join(ROOT, m[key].lstrip("/"))
                if not os.path.isfile(target):
                    problems.append(f"manifest.{key} names a file that is not there: {m[key]}")

    # wasmPaths is a directory, not a file.
    wp = m.get("wasmPaths")
    if isinstance(wp, str) and wp:
        if not wp.startswith("/"):
            problems.append(f"manifest.wasmPaths must be an absolute same-origin path (got {wp!r})")
        elif not os.path.isdir(os.path.join(ROOT, wp.lstrip("/"))):
            problems.append(f"manifest.wasmPaths names a directory that is not there: {wp}")

    sr = m.get("sampleRate")
    if sr is not None and (not isinstance(sr, int) or isinstance(sr, bool) or sr <= 0):
        problems.append("manifest.sampleRate must be a positive integer")

    if "sizeBytes" in m:
        model = m.get("model", "")
        if isinstance(model, str) and model.startswith("/"):
            target = os.path.join(ROOT, model.lstrip("/"))
            if os.path.isfile(target):
                real = os.path.getsize(target)
                if m["sizeBytes"] != real:
                    problems.append(
                        f"manifest.sizeBytes is {m['sizeBytes']} but {model} is {real} bytes"
                    )

    # The phoneme table is what makes the model speak real words; without it
    # the engine refuses to guess.
    ph = m.get("phonemes")
    if ph is None:
        problems.append("manifest.phonemes is missing — the model needs its phoneme id table")
    elif isinstance(ph, str) and ph.startswith("/"):
        target = os.path.join(ROOT, ph.lstrip("/"))
        if os.path.isfile(target):
            try:
                table = load_json(target)
            except Exception as exc:  # noqa: BLE001
                problems.append(f"{ph} is not valid JSON: {exc}")
            else:
                # `phonemeIdMap` is the Piper spelling (symbol -> [ids]); `map`
                # is the older Kokoro one (symbol -> id). The engine accepts both.
                id_map = table.get("phonemeIdMap") if isinstance(table, dict) else None
                if id_map is None and isinstance(table, dict):
                    id_map = table.get("map")
                if not isinstance(id_map, dict):
                    problems.append(f"{ph} must be an object with a 'phonemeIdMap' (or 'map') of symbol -> id")
                elif not id_map:
                    problems.append(f"{ph} has an empty id map")
                else:
                    for token in ("^", "$", "_"):
                        if token not in id_map:
                            problems.append(f"{ph} has no {token!r} entry — the encoder needs BOS/EOS/PAD")

    # The reference audio must never be published.
    for key, value in m.items():
        if isinstance(value, str) and "/ref/" in value:
            problems.append(f"manifest.{key} points into ref/ — reference audio is never served")

    if not dry_run and not problems:
        print(f"artefact OK: {os.path.basename(dir_path)}/")
        for key in ("name", "engine", "lang", "sampleRate", "model"):
            if key in m:
                print(f"  {key}: {m[key]}")
    return problems


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("directory", nargs="?", default=os.path.join(ROOT, "voice-model"),
                    help="the artefact directory (default: voice-model)")
    ap.add_argument("--dry-run", action="store_true",
                    help="report problems without printing the OK summary")
    args = ap.parse_args()

    problems = check(args.directory, args.dry_run)
    if problems:
        print(f"NOT READY — {len(problems)} problem(s) in {args.directory}:", file=sys.stderr)
        for p in problems:
            print(f"  - {p}", file=sys.stderr)
        return 1
    if args.dry_run:
        print("dry run: no problems")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
