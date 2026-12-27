#!/usr/bin/env bash
# vendor-voice.sh — put the site's own voice in the repository, from npm.
#
#   bash scripts/train-voice/vendor-voice.sh
#
# This is how voice-model/ was populated. It exists so the artefact can be
# rebuilt and audited rather than trusted: every download is hash-checked, and
# the licences of everything that lands in the repo are in voice-model/NOTICES.md
#
# Why npm and not Hugging Face? The voice and the phonemizer are published as
# npm packages. The model weights on Hugging Face are the same model, but this
# script must be runnable by anyone, and npm is the channel that is both
# reachable and immutable-by-version.
#
# What it writes:
#   voice-model/piper-en-us-joe-int8.onnx   the weights (CC0)
#   voice-model/cmudict.json                the pronunciation dictionary (CMU)
#   voice-model/g2p/…                       the phonemizer (MIT)
#
# It does NOT write voice-model/phonemes.json: that is derived data (symbol ->
# id, plus the inference scales), committed with the artefact. See
# make_phonemes.py if you are rebuilding from a different voice.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

VOICE_PKG=vowel-lab-voices-int8
VOICE_VER=0.1.0
VOICE_TGZ_SHA=c53e0b2af398e512bdca916d92535e422e4dadec4536e9dea7c433431abf9fbc
MODEL_SHA=ff47d1ad3f108d84f6c45e666e308efad025666e778b5623517962fc27341054

G2P_PKG=@piper-plus/g2p
G2P_VER=0.5.0
G2P_TGZ_SHA=c5f69a9d0cd9bab792bcd2db0014a4c473651db6db5e8e26f7e1bef64a33395b

fetch() {  # fetch <url> <expected-sha256> <output>
  local url="$1" want="$2" out="$3" got
  curl -fsSL "$url" -o "$out"
  got="$(sha256sum "$out" | cut -d' ' -f1)"
  if [ "$got" != "$want" ]; then
    echo "HASH MISMATCH for $url" >&2
    echo "  expected $want" >&2
    echo "  got      $got" >&2
    exit 1
  fi
}

echo "== voice model (${VOICE_PKG}@${VOICE_VER}, CC0)"
fetch "https://registry.npmjs.org/${VOICE_PKG}/-/${VOICE_PKG}-${VOICE_VER}.tgz" \
      "$VOICE_TGZ_SHA" "$TMP/voice.tgz"
mkdir -p "$TMP/voice"
tar xzf "$TMP/voice.tgz" -C "$TMP/voice"
install -m 0644 "$TMP/voice/package/int8.onnx" "$ROOT/voice-model/piper-en-us-joe-int8.onnx"
got="$(sha256sum "$ROOT/voice-model/piper-en-us-joe-int8.onnx" | cut -d' ' -f1)"
if [ "$got" != "$MODEL_SHA" ]; then
  echo "the model inside the package is not the model we shipped ($got)" >&2
  exit 1
fi
echo "   voice-model/piper-en-us-joe-int8.onnx  $(stat -c %s "$ROOT/voice-model/piper-en-us-joe-int8.onnx") bytes  sha256 ok"

echo "== phonemizer (${G2P_PKG}@${G2P_VER}, MIT)"
fetch "https://registry.npmjs.org/@piper-plus/g2p/-/g2p-${G2P_VER}.tgz" \
      "$G2P_TGZ_SHA" "$TMP/g2p.tgz"
mkdir -p "$TMP/g2p"
tar xzf "$TMP/g2p.tgz" -C "$TMP/g2p"
P="$TMP/g2p/package"

mkdir -p "$ROOT/voice-model/g2p/en"
cp "$P/src/en/index.js" "$P/src/en/cmudict.js" "$P/src/en/normalize.js" "$ROOT/voice-model/g2p/en/"
cp "$P/src/sanitize.js" "$P/src/encode.js" "$P/src/pua-map.js" "$ROOT/voice-model/g2p/"
cp "$P/LICENSE.md" "$ROOT/voice-model/g2p/LICENSE.md"
cp "$P/THIRD_PARTY_LICENSES.md" "$ROOT/voice-model/g2p/THIRD_PARTY_LICENSES.md"

mkdir -p "$ROOT/voice-model"
cp "$P/data/cmudict_data.json" "$ROOT/voice-model/cmudict.json"
echo "   voice-model/g2p/… , voice-model/cmudict.json  $(stat -c %s "$ROOT/voice-model/cmudict.json") bytes"

cat <<'NOTE'

Done. Now check what arrived, and re-run the gate:

  python3 scripts/train-voice/make_manifest.py voice-model/
  bash scripts/verify.sh --deep

Nothing here is generated code: it is vendored verbatim from the packages above,
so their licences travel with it. See voice-model/NOTICES.md.
NOTE
