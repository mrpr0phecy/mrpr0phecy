# The site's own voice

This directory is where **our own voice** lives: a text-to-speech model we
trained on a voice we own the rights to, exported to ONNX and served from this
origin. When `manifest.json` is present, the voice engine's **Ours** provider
uses it. When it is absent, the provider is inert and the site falls back to
the device voices — nothing breaks, nothing is downloaded.

```
voice-model/
  manifest.json          the contract the engine reads (copy manifest.example.json)
  <model>.onnx           the weights, quantised (Kokoro q8f16 ≈ 86 MB)
  phonemes.json          the phoneme → id table the model was trained with
  ref/                   the consented reference audio (never served; see below)
  ort/                   onnxruntime-web dist + .wasm, vendored (self-hosted)
```

## Why this is the route to a voice that is ours

Training a speech model from scratch needs hundreds of hours of studio audio
and a cluster; nobody should pretend otherwise. **Fine-tuning** an open model
on a voice we have the rights to needs minutes of clean audio and a few hours
on one GPU, and produces weights we can use commercially forever: no API key,
no per-request fee, no third party able to change the terms or switch it off.

The base model must have a licence that allows commercial derivatives:

| Model | Weights licence | Cloning | Notes |
|---|---|---|---|
| **CosyVoice 3.0** | Apache-2.0 | zero-shot, ~3-10 s reference | 0.5 B, 9 languages + 18 Chinese dialects, streaming ~150 ms. Best candidate for a proprietary voice. |
| **Kokoro-82M** | Apache-2.0 | no cloning in v1.0; fine-tune instead | 82 M, 24 kHz, 54 voices / 8 languages, CPU-viable, ONNX exports 86 MB q8f16. |
| F5-TTS | MIT code, **CC-BY-NC weights** | zero-shot | Non-commercial — do not use for a public site. |
| StyleTTS 2 | MIT code, checkpoints require disclosure | fine-tune | Must tell listeners the speech is synthesised. |
| XTTS-v2 | Coqui Public Model Licence | zero-shot | Non-commercial terms; avoid. |

Rule: **read the licence on the model card for the exact checkpoint**, not the
repository's top-level LICENSE file.

## Consent and rights — do this before any recording

A voice is a person's. Before training on anyone's voice:

1. **Written grant** from the speaker: the right to record, reproduce, modify
   and synthesise their voice, in perpetuity, worldwide, for this site and its
   successors, including synthetic speech. Name the site and the model.
2. **Compensation agreed in writing** — a one-off buyout or a royalty, signed.
3. **A record of the grant** kept with the model artefact (who, when, what was
   agreed, where the signed document lives).
4. **The speaker is told** the voice will be used to read arbitrary text they
   did not record, and that they can withdraw and have it deleted.
5. If the speaker is the site owner, still write it down. "It's my voice" is
   not a licence when a company, a successor or an insurer asks.

Keep the reference audio in `ref/` — **it is never uploaded, never served, and
must not be committed to the repo**. Only the exported weights and the phoneme
table are published.

## Making the artefact

Full recipe: `scripts/train-voice/README.md`. In outline:

1. Record 10-30 minutes of clean, quiet, single-speaker speech (read aloud,
   consistent distance, no music). More is better; clean beats long.
2. Transcribe it exactly, one utterance per line.
3. Fine-tune the chosen base model on that corpus (LoRA/adapter where the
   trainer supports it — hours, not days).
4. Export to ONNX, quantise (q8f16 for Kokoro; int8/fp16 where the runtime
   supports it), and write `phonemes.json` from the same phonemiser the
   training used.
5. `python3 scripts/train-voice/make_manifest.py <artefact-dir>` — validates
   the files and writes `manifest.json`.
6. Put the artefact here, add `voice-model/` to the repo, and the **Ours**
   button in the voice panel starts working. Nothing else changes.

Validate before enabling: listen to at least 20 sentences, including numbers,
dates, names, questions and a long paragraph. A model that sounds good on "the
quick brown fox" and wrong on "£5.50 on 23/12/2026" is not ready — the engine
normalises text first, so test it through the Voice Studio card.

## What to expect, honestly

- **Quality**: good, and clearly better than a robotic device voice; not
  automatically ElevenLabs-tier. A fine-tuned CosyVoice or Kokoro is the
  practical ceiling for self-hosting.
- **Speed**: the model runs in one Web Worker. Single-threaded WASM is slower
  than real time on some machines (Kokoro q8 measured ~2× real time at one
  thread), so the engine fetches the weights ahead of time and queues
  sentences; multi-threaded WASM would need cross-origin isolation, which
  GitHub Pages cannot send.
- **Download**: tens of MB, once, then served from Cache Storage. It is only
  fetched when a visitor picks **Ours** — never on the first screen.
- **Offline**: works once cached, on the device, with no connection.
- **Languages**: whatever the model was trained for. `manifest.json` declares
  it; the engine does not pretend otherwise.

## The engine side

`voice.js`, provider `local`:

- `voice-model/manifest.json` is fetched (20 s watchdog) and validated by
  `VoiceSystem.util.validateManifest`.
- `ort` + the weights are fetched into Cache Storage (`mp-voice-model-v1`),
  then an ONNX session is created in a long-lived `Blob` worker
  (`VoiceSystem.util.prepareLocal()` warms this when the provider is chosen).
- Each segment is sent to the worker, which returns raw float PCM; the engine
  wraps it in a WAV (`VoiceSystem.util.wavFromPcm`) and plays it through Web
  Audio.
- `stop()` disposes the in-flight worker request.
- If the manifest is missing or invalid, `localSpeak` rejects and the caller
  falls back to the device voices.

The reference worker in `voice.js` targets the Kokoro-82M ONNX contract
(`input_ids` int64 `[1,T]`, `style` float `[1,256]`, `speed` float `[1]`).
**Validate it against the real artefact before enabling the provider**, and
replace the `talk()` adapter for a different model — the protocol around it
(load / speak / dispose) is the stable part.
