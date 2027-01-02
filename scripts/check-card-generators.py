#!/usr/bin/env python3
"""check-card-generators.py — the committed cards must be what the generators
emit.

The generated cards in `cards/` are produced by nineteen scripts in `scripts/`:
the ten accessibility tools, the ten hard-times tools, the four
condition-support tools, the ten Global AI Unison planning tools, the ten
oncology-research operations tools, the ten flood-safety decision tools, the
twenty maths-theory coaching tools, the twenty maths 3D visual tools, the
twenty intelligence-analyst workspace tools, the twenty accessibility and
classroom planning tools, the twenty legal-operations and defensive-security
tools, the sixty practical planning and safety tools in three batches, and
twenty focused text-inspection tools, twenty living mathematical art studios,
twenty offline algorithm workbenches, twenty numerical-method labs, twenty
geometry witness tools, thirty-four CSV workbenches, and twenty-eight time-series labs. Earlier generators
were rescued from scratch space; all now live in the repository as the source
of truth for their cards. This check proves the output still matches.

It runs each generator with `MP_CARD_OUT` pointed at a temporary directory and
compares every file it writes against the committed `cards/<slug>.html`. A
card that has been hand-edited after generation, a generator that has drifted,
or a card deleted without updating its generator all fail here — which is the
point: a generated card should be changed by changing its generator, not by
editing the artefact, or the next person to regenerate silently reverts it.

Usage:
    python3 scripts/check-card-generators.py
"""
from __future__ import annotations
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARDS = os.path.join(ROOT, "cards")
GENERATORS = [
    "generate-accessibility-cards.py",
    "generate-hard-times-cards.py",
    "generate-condition-cards.py",
    "generate-global-unison-cards.py",
    "generate-oncology-research-cards.py",
    "generate-flood-safety-cards.py",
    "generate-maths-theory-cards.py",
    "generate-maths-3d-cards.py",
    "generate-intelligence-analyst-cards.py",
    "generate-accessibility-education-cards.py",
    "generate-legal-security-cards.py",
    "generate-practical-planning-cards.py",
    "generate-text-inspection-cards.py",
    "generate-living-math-atlas-cards.py",
    "generate-algorithm-xray-cards.py",
    "generate-numerical-lab-cards.py",
    "generate-geometry-witness-cards.py",
    "generate-table-workbench-cards.py",
    "generate-time-series-cards.py",
    "generate-data-quality-cards.py",
    "generate-history-evidence-cards.py",
    "generate-world-history-chapters.py",
    "generate-creative-studios.py",
    "generate-chess-studio.py",
]


def main() -> int:
    if not os.path.isdir(CARDS):
        print(f"CARD GENERATORS OK — no cards directory at {CARDS}")
        return 0
    missing = [g for g in GENERATORS if not os.path.exists(os.path.join(ROOT, "scripts", g))]
    if missing:
        print("CARD GENERATORS FAILED — these generator(s) are referenced but "
              "not in scripts/: " + ", ".join(missing))
        return 1

    tmp = tempfile.mkdtemp(prefix="mp-card-gen-")
    problems = []
    produced = set()
    try:
        env = dict(os.environ, MP_CARD_OUT=tmp)
        for gen in GENERATORS:
            path = os.path.join(ROOT, "scripts", gen)
            r = subprocess.run([sys.executable, path], cwd=ROOT, env=env,
                               capture_output=True, text=True)
            if r.returncode != 0:
                problems.append(f"{gen} exited {r.returncode}: "
                                f"{(r.stderr or r.stdout or '').strip()[:200]}")
                continue
            for name in sorted(os.listdir(tmp)):
                if not name.endswith(".html"):
                    continue
                produced.add(name)
                fresh = open(os.path.join(tmp, name), encoding="utf-8").read()
                live = os.path.join(CARDS, name)
                if not os.path.exists(live):
                    problems.append(f"{name}: the generator emits it but it is not "
                                    f"committed to cards/ — run the generator and "
                                    f"commit the result")
                    continue
                if open(live, encoding="utf-8").read() != fresh:
                    problems.append(f"{name}: cards/{name} differs from what "
                                    f"{gen} emits. Edit the generator, not the card.")
            shutil.rmtree(tmp, ignore_errors=True)
            os.makedirs(tmp, exist_ok=True)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    if not problems:
        print(f"CARD GENERATORS OK — {len(produced)} cards in cards/ are "
              f"byte-for-byte what the {len(GENERATORS)} generators emit")
        return 0

    print(f"CARD GENERATORS DRIFTED — {len(problems)} problem(s). A generated "
          f"card must be changed by changing its generator; editing the artefact "
          f"means the next regeneration quietly reverts the change.")
    for p in problems:
        print(f"  {p}")
    print("\nFix: edit scripts/generate-*.py, run it, then commit both the "
          "generator and the cards it writes.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
