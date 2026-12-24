#!/usr/bin/env python3
"""check-card-voice.py — a card must not synthesize speech itself.

The site has one voice layer: voice-boot.js puts `window.VoiceSystem` on every
tool page and loads voice.js (our own offline model, a cloud provider, or the
platform's device voices) behind it. A card calls `VoiceSystem.speak(...)` and
nothing else. That single path is what makes the rest of the system possible:

  * the engine is off the critical path until a visitor asks for it;
  * "this was synthesised" is said once, by the layer, not re-decided per card;
  * a fallback to a device voice is reported once, in the panel and on the
    Listen button, instead of happening silently in whichever card happened to
    have its own copy of the fallback;
  * a card cannot pick a different voice behind the visitor's back.

It worked because the layer was written, not because anyone policed it. For a
while 22 cards carried their own `if ('speechSynthesis' in window) { … }`
second route underneath the layer — correct when it was added, dead in
production (the shim is always there), and a place where a future change would
have to be made twice and audited twice. They are gone now; this guard is what
keeps them gone.

One card is exempt, and the exemption is narrow on purpose: text-to-speech.html
is the Voice Studio, the tool whose whole job is to compare our voice against
the device voices and the cloud providers. It has to enumerate device voices
and speak with them directly, or it cannot show what the alternatives sound
like. Its references are capped below, so the exemption cannot quietly grow
into a second voice path.

Usage:
    python3 scripts/check-card-voice.py            # exit 1 on any raw synthesis
    python3 scripts/check-card-voice.py --verbose  # list every reference
"""
from __future__ import annotations
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARDS = os.path.join(ROOT, "cards")

SCRIPT_RE = re.compile(r"<script[^>]*>([\s\S]*?)</script>", re.I)
API_RE = re.compile(r"speechSynthesis|SpeechSynthesisUtterance|SpeechSynthesisVoice")

# The one file allowed to touch the platform API, and how many references it
# may carry. See the module docstring: the Voice Studio compares voices, and
# the comparison is the product. Raise the cap only by editing this file, which
# puts the change in the diff where it can be argued about.
EXEMPT = {"text-to-speech.html": 6}


def references(src: str):
    """Yield (line_number, matched_text) for every API use inside a script."""
    for block in SCRIPT_RE.finditer(src):
        body = block.group(1)
        offset = block.start(1)
        for m in API_RE.finditer(body):
            line = src.count("\n", 0, offset + m.start()) + 1
            yield line, m.group(0)


def main() -> int:
    verbose = "--verbose" in sys.argv[1:]
    if not os.path.isdir(CARDS):
        print(f"CARD VOICE OK — no cards directory at {CARDS}")
        return 0

    bad = {}
    for name in sorted(os.listdir(CARDS)):
        if not name.endswith(".html"):
            continue
        path = os.path.join(CARDS, name)
        src = open(path, encoding="utf-8").read()
        hits = list(references(src))
        if name in EXEMPT:
            cap = EXEMPT[name]
            if len(hits) > cap:
                bad[name] = hits
                print(f"  {name}: {len(hits)} platform-API references, over the "
                      f"{cap} its exemption allows — the Voice Studio exception has "
                      f"grown; review it or move the work into the voice layer.")
            continue
        if hits:
            bad[name] = hits

    if not bad:
        print("CARD VOICE OK — no card synthesises on its own; every card speaks "
              "through window.VoiceSystem (one exemption: the Voice Studio).")
        return 0

    total = sum(len(v) for v in bad.values())
    print(f"CARD VOICE LEAKS — {total} raw speech-synthesis reference(s) in "
          f"{len(bad)} card(s). A card that speaks for itself is a second voice "
          f"path: it is not covered by the engine's fallback messaging, and it "
          f"can read with a voice the visitor did not choose.")
    for name, hits in bad.items():
        print(f"  {name}")
        shown = hits if verbose else hits[:4]
        for line, text in shown:
            print(f"      line {line}: {text}")
        if not verbose and len(hits) > 4:
            print(f"      … {len(hits) - 4} more (--verbose)")
    print("\nFix:")
    print("  call window.VoiceSystem.speak(text, { lang, rate, pitch, volume })")
    print("  and window.VoiceSystem.stop() — voice-boot.js installs that on every")
    print("  tool page, and its own fallback covers a failed engine load.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
