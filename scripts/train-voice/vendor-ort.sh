#!/usr/bin/env bash
# vendor-ort.sh — self-host onnxruntime-web so the voice model never depends on
# a CDN (and never sends a request to a third party).
#
#   bash scripts/train-voice/vendor-ort.sh
#
# Produces vendor/ort/ (ort.min.js + the .wasm files). The manifest points at
# /vendor/ort/ort.min.js and /vendor/ort/ for wasmPaths. Re-run to upgrade.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DEST="$ROOT/vendor/ort"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

cd "$TMP"
npm init -y >/dev/null 2>&1
npm install --no-audit --no-fund onnxruntime-web@1.22.0

cp node_modules/onnxruntime-web/dist/ort.min.js "$DEST/ort.min.js"
cp node_modules/onnxruntime-web/dist/*.wasm "$DEST/" 2>/dev/null || true
cp node_modules/onnxruntime-web/dist/*.mjs "$DEST/" 2>/dev/null || true

echo "vendored onnxruntime-web into vendor/ort/:"
ls -la "$DEST" | tail -n +2
echo
echo "Point the manifest at:"
echo '  "ort": "/vendor/ort/ort.min.js",'
echo '  "wasmPaths": "/vendor/ort/",'
