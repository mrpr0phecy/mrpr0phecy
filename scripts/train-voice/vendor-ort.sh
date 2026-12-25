#!/usr/bin/env bash
# vendor-ort.sh — self-host onnxruntime-web so the voice model never depends on
# a CDN (and never sends a request to a third party).
#
#   bash scripts/train-voice/vendor-ort.sh
#
# Produces vendor/ort/ort.wasm.min.js + vendor/ort/ort-wasm-simd.wasm.
#
# THE VERSION IS PINNED ON PURPOSE. 1.18.0 is the last release that publishes
# a single-threaded WASM build. From 1.19 on, only ort-wasm-simd-threaded.wasm
# exists, and the threaded build needs SharedArrayBuffer — which needs the
# Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy response headers,
# which GitHub Pages cannot send. Bumping this version silently breaks the
# voice, so the expected hashes are checked below and a mismatch is an error.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DEST="$ROOT/vendor/ort"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

ORT_VERSION=1.18.0
ORT_JS_SHA=90533a3fd7006df7f897c0d63c468996da5c8e430e39964d92ebe586c4996614
ORT_WASM_SHA=f533b5f21790563d7556c611c3835ac65848ee326da2689aac54ed7d9cc8c6a4

mkdir -p "$DEST"
cd "$TMP"
npm init -y >/dev/null 2>&1
npm install --no-audit --no-fund "onnxruntime-web@${ORT_VERSION}"

cp node_modules/onnxruntime-web/dist/ort.wasm.min.js "$DEST/ort.wasm.min.js"
cp node_modules/onnxruntime-web/dist/ort-wasm-simd.wasm "$DEST/ort-wasm-simd.wasm"

echo "vendored onnxruntime-web ${ORT_VERSION} into vendor/ort/"

# A wrong build is worse than a missing one: it fails on the first utterance,
# not here. Check what we actually wrote.
check_hash() {
  local file="$1" want="$2"
  local got
  got="$(sha256sum "$file" | cut -d' ' -f1)"
  if [ "$got" != "$want" ]; then
    echo "HASH MISMATCH for $file" >&2
    echo "  expected $want" >&2
    echo "  got      $got" >&2
    echo "Do not ship this. The pinned version or the package has changed." >&2
    exit 1
  fi
}
check_hash "$DEST/ort.wasm.min.js" "$ORT_JS_SHA"
check_hash "$DEST/ort-wasm-simd.wasm" "$ORT_WASM_SHA"

# The threaded build must NOT be the one the manifest points at.
if [ ! -f "$DEST/ort-wasm-simd.wasm" ]; then
  echo "ort-wasm-simd.wasm is missing — this ORT version has no single-thread build." >&2
  exit 1
fi

echo "hashes OK (sha256 verified)"
ls -la "$DEST" | tail -n +2
echo
echo "Point the manifest at:"
echo '  "ort": "/vendor/ort/ort.wasm.min.js",'
echo '  "wasmPaths": "/vendor/ort/",'
