# The site's own voice

This directory holds **the site's own voice**: a neural text-to-speech model
served from this origin, running on the device, with no API key, no per-request
fee and no third party in the path. The voice engine's **Ours** provider uses
it. If `manifest.json` were absent, the provider would be inert and the site
would fall back to the device voices — nothing breaks, nothing is downloaded.

**It is real and it ships today.** Not a pipeline, not a plan: the weights, the
phonemizer and the inference runtime are in this repository, and the Voice
Studio card speaks with them.

```
voice-model/
  manifest.json                     the contract the engine reads
  piper-en-us-joe-int8.onnx         the weights, 16.6 MB, int8-quantised, CC0
  phonemes.json                     symbol -> id table + the inference scales
  cmudict.json                      the pronunciation dictionary, 3.7 MB
  g2p/                              the phonemizer (MIT), vendored verbatim
  NOTICES.md                        every licence, with hashes
vendor/ort/
  ort.wasm.min.js + ort-wasm-simd.wasm   onnxruntime-web 1.18.0 (MIT)
```

## What it is, honestly

The voice is **`en_US-joe-medium`** — a public-domain Piper (VITS) voice,
int8-quantised, 22.05 kHz. It is a real neural model, not a formant synth and
not a set of recorded phrases. It sounds like a person reading clearly.

**It is not exclusive.** The timbre is CC0, so anyone can download it and use
it. That is a deliberate trade: CC0 means no licence review, no attribution
obligation, no chance the terms change, and no chance a vendor switches it off
— and the price is that the voice is not unique to this site. Everything
around it (the normalisation layer, the personas, the queue, the honest
"synthesised" labelling) is ours; the voice itself is a public utility.

To make the timbre genuinely ours, train a replacement and point `manifest.json`
at it. That route is below, and it is the same engine — no rewrite needed.

## The decision on timbre (2026-12-23)

**We stay on the CC0 voice.** This was weighed against training one of our
own, and it is a decision rather than an oversight:

- Everything the site actually needs is already met. The voice is ours to use
  forever: no key, no per-request fee, no vendor who can withdraw it, no
  licence to review, no attribution to track, nothing that can lapse. That is
  the strongest form of "our own tech" available, and CC0 is what provides it.
- The one property it lacks is exclusivity, and exclusivity is not an
  engineering problem. It needs a speaker who consents in writing, a signed
  perpetual grant (see `scripts/train-voice/consent-and-licence.md`) and a GPU
  to fine-tune on. Nothing inside this repository changes that arithmetic.
- The obvious shortcuts do not buy it either. Pitch- or formant-shifting the
  output, or swapping to a different CC0 checkpoint, would still be
  non-exclusive — anyone can apply the same transform to the same file — and
  both would cost the clarity that makes this voice usable for reading a tool
  aloud. Changing the site's voice on a guess, with nobody able to listen to
  the result first, is not a change worth shipping.

**Trigger to revisit:** a signed grant plus 10–30 minutes of clean speech from
one speaker. At that point the swap is `manifest.json` and two commands —
`make_manifest.py` then `verify.sh --deep` — because the engine does not
change. The recipe, the base-model licence comparison and the consent
checklist are already written, so the day a recording exists this decision
flips on its own.

Until then the honest description of the artefact is: a public-domain voice,
ours to use forever, not ours alone.

## What it costs

- **First load**: about 31 MB, downloaded once, then held in Cache Storage.
  Only when someone picks **Our voice** — never on the first screen, never by
  default.
- **Speed**: one Web Worker, single-threaded WASM. Roughly real-time on a
  modern laptop, slower on an old phone. The engine warms the download when the
  provider is chosen and queues sentences, so a slow machine waits rather than
  stutters.
- **Offline**: works once cached, with no connection at all.
- **Language**: English (`en-US`). `manifest.lang` says so; the engine refuses
  to feed the phonemizer another language rather than pretend.
- **Quality**: clearly better than a robotic device voice; not automatically
  ElevenLabs-tier. Listen to it in the Voice Studio before judging.

## How it works

`voice.js`, provider `local`:

1. `voice-model/manifest.json` is fetched (20 s watchdog) and validated by
   `VoiceSystem.util.validateManifest`. An unknown graph contract is refused by
   name, not discovered as a runtime `TypeError`.
2. `ort`, the weights and the dictionary are fetched into Cache Storage
   (`mp-voice-model-v1`). `VoiceSystem.util.prepareLocal()` warms this the
   moment a visitor picks **Ours**, so the first sentence is not waiting on
   31 MB.
3. Each segment is normalised and split (≤220 chars), then turned into phoneme
   ids: text → `g2p/en/index.js` (CMU dictionary + rules) → `g2p/encode.js`
   (BOS / PAD / EOS and the symbol→id table).
4. A long-lived `Blob` worker loads the runtime with `importScripts` and creates
   one ONNX session, then runs the Piper contract — `input` int64 `[1,T]`,
   `input_lengths` int64 `[1]`, `scales` float `[3]` (`noise_scale`,
   `length_scale`, `noise_w`) → `output` float `[1,1,1,N]`.
5. The worker returns raw float PCM; the engine wraps it in a WAV
   (`VoiceSystem.util.wavFromPcm`) and plays it through Web Audio.
6. `stop()` disposes the in-flight request. A missing or broken artefact
   rejects loudly, records `util.lastFailure()`, and leaves nothing "playing".

`importScripts` is used rather than `eval` on purpose: the runtime is a classic
script whose top-level `var ort` only becomes a global when it runs *as* a
script. `eval` code keeps its own scope, so it would silently fail — and a
Content-Security-Policy that refuses `eval` would refuse it anyway.

## Rebuilding the artefact

```bash
bash scripts/train-voice/vendor-ort.sh      # onnxruntime-web 1.18.0, hash-checked
bash scripts/train-voice/vendor-voice.sh    # the CC0 voice + MIT phonemizer
python3 scripts/train-voice/make_manifest.py voice-model/
bash scripts/verify.sh --deep
```

Both vendor scripts check SHA-256 and stop on a mismatch. `vendor-ort.sh` pins
**1.18.0** deliberately: it is the last release with a single-threaded WASM
build. Later versions publish only the threaded build, which needs
`SharedArrayBuffer` and therefore COOP/COEP response headers — headers GitHub
Pages cannot send. Do not "upgrade" it without solving that first.

## Making the voice genuinely ours

The recipe is in `scripts/train-voice/README.md`. In outline:

1. **Consent first** — see `scripts/train-voice/consent-and-licence.md`. A
   signed, perpetual, worldwide grant covering synthetic speech and commercial
   use, with compensation agreed and a named person who handles withdrawal.
2. Record 10–30 minutes of clean, quiet, single-speaker speech. Clean beats
   long.
3. Transcribe it exactly, one utterance per line.
4. Fine-tune an open base model that permits commercial derivatives. Keep the
   reference audio in `ref/` — **never committed, never served**.
5. Export to ONNX, quantise, and write `phonemes.json` from the same phonemizer
   the training used.
6. `make_manifest.py` validates the result; point `manifest.json` at it.

Base models worth considering:

| Model | Weights licence | Cloning | Notes |
|---|---|---|---|
| **CosyVoice 3.0** | Apache-2.0 | zero-shot, ~3–10 s reference | 0.5 B, 9 languages, streaming ~150 ms. Best candidate for a proprietary voice. |
| **Kokoro-82M / v1.0** | Apache-2.0 | no cloning in v1.0; fine-tune instead | 82 M, 24 kHz, 54 voices / 8 languages, CPU-viable. |
| F5-TTS | MIT code, **CC-BY-NC weights** | zero-shot | Non-commercial — do not use for a public site. |
| StyleTTS 2 | MIT code, checkpoints require disclosure | fine-tune | Must tell listeners the speech is synthesised. |
| XTTS-v2 | Coqui Public Model Licence | zero-shot | Non-commercial terms; avoid. |

Rule: **read the licence on the model card for the exact checkpoint**, not the
repository's top-level LICENSE file.

Validate before enabling: listen to at least 20 sentences, including numbers,
dates, names, questions and a long paragraph. A model that sounds good on "the
quick brown fox" and wrong on "£5.50 on 23/12/2026" is not ready — the engine
normalises text first, so test it through the Voice Studio card.

## Licence summary

| Piece | Licence | Commercial use |
|---|---|---|
| Voice weights `piper-en-us-joe-int8.onnx` | CC0-1.0 | Yes, no obligation |
| Phonemizer `voice-model/g2p/` | MIT | Yes, keep the notice |
| `cmudict.json` | CMU BSD-style | Yes, with acknowledgement |
| `vendor/ort/` | MIT | Yes, keep the notice |

Full text, hashes and the CMU acknowledgement: **`NOTICES.md`**.
