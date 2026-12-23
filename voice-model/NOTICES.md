# Third-party notices — the site's own voice

Everything the `local` voice provider ships is listed here with its licence.
Nothing in this directory is written by us except `manifest.json`,
`phonemes.json` and this file.

The voice is **free to use forever and needs no key**, but it is **not
exclusive**: the timbre is a public-domain recording that anyone may use. See
`README.md` for what would make it genuinely ours.

---

## 1. The voice — `piper-en-us-joe-int8.onnx`

| | |
|---|---|
| File | `voice-model/piper-en-us-joe-int8.onnx` |
| Size | 16,599,901 bytes |
| SHA-256 | `ff47d1ad3f108d84f6c45e666e308efad025666e778b5623517962fc27341054` |
| Licence | **CC0-1.0** (public domain) |
| Voice | `en_US-joe-medium`, single speaker, 22.05 kHz |
| Training data | OHF-Voice `voice-datasets` |
| Model code | [rhasspy/piper](https://github.com/rhasspy/piper) (MIT) — VITS |
| Obtained from | npm `vowel-lab-voices-int8@0.1.0` |

CC0-1.0 means the author has waived copyright and related rights to the extent
allowed by law. We may use, modify, distribute and sell it without asking, and
without attributing — though we do so anyway, because it is the honest thing.

The voice is a recording of a real speaker reading a public-domain corpus. It is
**not** a clone of anyone, and nothing here was made from a recording of you or
anyone you know.

## 2. The phonemizer — `voice-model/g2p/`

| | |
|---|---|
| Licence | **MIT** |
| Copyright | © 2022 Michael Hansen; © 2025 ayutaz |
| Package | `@piper-plus/g2p@0.5.0` |
| Files | `g2p/en/index.js`, `g2p/en/cmudict.js`, `g2p/en/normalize.js`, `g2p/sanitize.js`, `g2p/encode.js`, `g2p/pua-map.js` |

The full MIT text is in `voice-model/g2p/LICENSE.md`; the package's own
`THIRD_PARTY_LICENSES.md` is beside it.

### CMU Pronouncing Dictionary

`voice-model/cmudict.json` is the CMU Pronouncing Dictionary 0.7b
(`cmudict_data.json` from the same package), © 1993–2015 Carnegie Mellon
University. It is redistributed under a BSD-style licence whose condition 5
requires this acknowledgement:

> This product includes data from the Carnegie Mellon Pronouncing Dictionary,
> which is freely available at <http://www.speech.cs.cmu.edu/cgi-bin/cmudict>.

The name "Carnegie Mellon" is not used in the product's name, and CMU has not
endorsed it.

## 3. The inference runtime — `vendor/ort/`

| | |
|---|---|
| Licence | **MIT** |
| Copyright | © Microsoft Corporation. All rights reserved. |
| Package | `onnxruntime-web@1.18.0` |
| Files | `ort.wasm.min.js` (142,930 bytes), `ort-wasm-simd.wasm` (10,595,041 bytes) |

Version **1.18.0 is the last release that ships a single-threaded WASM build**.
From 1.19 onwards only `ort-wasm-simd-threaded.wasm` is published, and the
threaded build needs `SharedArrayBuffer`, which needs the `Cross-Origin-Opener-Policy`
and `Cross-Origin-Embedder-Policy` response headers — headers GitHub Pages
cannot send. Pinning 1.18.0 is therefore a hard requirement, not a preference;
`scripts/train-voice/vendor-ort.sh` checks the hash so a careless `npm update`
cannot silently break the voice.

---

## What this means in practice

* No API key, no account, no per-request fee, no request leaves the device.
* Every file is served from this origin and cached on the device, so the voice
  keeps working offline once it has been fetched.
* The first screen never downloads any of it: the whole stack is fetched only
  when someone picks **Our voice**.
* The voice is a real neural model (VITS, int8-quantised), not a formant
  synthesiser or a recording of phrases.
