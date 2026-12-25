# Training our own voice — recipe

The engine is built (`voice.js`, provider `local`) and the artefact is shipped:
`voice-model/` holds a real, working, on-device neural voice — the public-domain
Piper voice `en_US-joe-medium`, plus an MIT phonemizer. It is free to use
forever and needs no key. It is **not exclusive**, because CC0 is public domain.

This recipe is for replacing that timbre with one that is genuinely ours: a
model trained on a voice we own the rights to, in the shape `voice-model/README.md`
describes. Nothing about the engine changes — only `manifest.json` points
somewhere else.

**You need a GPU.** Not a big one: a single 8-16 GB card is enough for a
Kokoro-82M or CosyVoice fine-tune on a few minutes of speech. Expect a few hours
of training and an afternoon of iteration. A sandbox with no GPU and no corpus
cannot produce that — which is exactly why the shipped voice is a public-domain
one rather than a placeholder.

## Replacing the shipped voice, in one line

Everything below ends with the same two commands:

```bash
python3 scripts/train-voice/make_manifest.py voice-model/
bash scripts/verify.sh --deep
```

The gate reads the manifest, so a wrong tensor name or a missing dictionary is
caught before a visitor meets it.

## 0. Before anything: consent

Read and follow `consent-and-licence.md`. No grant, no recording. This is not
bureaucracy: a synthesised voice is the speaker's, and the site will be
reading arbitrary text in it.

## 1. Record

- 10-30 minutes of one speaker, read aloud, in a quiet room.
- Consistent distance and level; no music, no other voices, no heavy reverb.
- Plain sentences, but **include the hard cases**: numbers, money, dates,
  times, ordinals, addresses, postcodes, names, questions, and a few long
  paragraphs. This is what the model will be judged on.
- WAV, 16-24 kHz, mono. More data helps; clean data helps more.

## 2. Transcribe

One utterance per line, exactly as spoken, punctuation included. Keep the
audio/transcript pairs in the same order.

## 3. Choose the base model

| Model | When |
|---|---|
| **CosyVoice 3.0** (Apache-2.0) | you want the best practical quality and zero-shot cloning from a short reference. First choice. |
| **Kokoro-82M** (Apache-2.0) | you want the smallest artefact (~86 MB q8f16) and CPU-friendly inference; fine-tune rather than clone. |

Do **not** use F5-TTS (CC-BY-NC weights), XTTS-v2 (non-commercial) or
StyleTTS 2 (must disclose synthesis) for a public site without taking legal
advice. Read the licence on the exact model card.

## 4. Fine-tune

Follow the upstream trainer for the model you chose. The shape is the same in
each case:

```bash
# CosyVoice 3.0 (Apache-2.0) — example; use the upstream repo's own flags
git clone https://github.com/FunAudioLLM/CosyVoice.git
pip install -r CosyVoice/requirements.txt
python CosyVoice/webui.py            # or the trainer entry point
#   train on your corpus, then export the checkpoint to ONNX

# Kokoro-82M — fine-tune with the upstream kokoro repo / a LoRA trainer
git clone https://github.com/hexgrad/kokoro.git
pip install -r kokoro/requirements.txt
#   train, then export with the repo's ONNX export path
```

Keep the training log with the artefact: base checkpoint, corpus hash, steps,
learning rate, final loss. If the voice ever needs rebuilding, that is what
makes it reproducible.

## 5. Export and quantise

- ONNX, with the phonemiser the trainer used. Kokoro needs phoneme ids, not
  text — the same table must ship as `voice-model/phonemes.json`.
- Quantise for the browser: Kokoro q8f16 ≈ 86 MB (fp32 326 MB, fp16 163 MB,
  q8 92 MB). Quantisation is the difference between "downloads once" and
  "never downloads".
- Record the exact input/output names and shapes; the worker adapter in
  `voice.js` (`talk()`) must match them.

## 6. Write the manifest

```bash
python3 scripts/train-voice/make_manifest.py voice-model/
```

It checks that every file the manifest names is present, that the ONNX file is
non-trivial, and that the phoneme table parses — then writes
`voice-model/manifest.json`. It refuses to write a manifest for a half-finished
artefact.

Vendor the runtime so nothing is fetched from a CDN:

```bash
bash scripts/train-voice/vendor-ort.sh          # onnxruntime-web 1.18.0, hash-checked
```

`1.18.0` is pinned on purpose — it is the last release with a single-threaded
WASM build. Later releases only ship the threaded build, which needs
`SharedArrayBuffer` and therefore COOP/COEP headers that GitHub Pages cannot
send. The script checks SHA-256 and refuses to continue on a mismatch.

To rebuild the **shipped** voice from its upstream packages instead of training
one:

```bash
bash scripts/train-voice/vendor-voice.sh        # CC0 voice + MIT phonemizer, hash-checked
```

## 7. Validate before enabling

This is the step that matters. Do not ship on "it sounds fine".

1. Open the Voice Studio tool (`/tool/text-to-speech.html`), pick **Ours**,
   and read at least 20 sentences: numbers, money, dates, times, ordinals,
   names, questions, a long paragraph.
2. Listen for: dropped words, wrong numbers, monotone, clipping, long pauses,
   and any phrase it consistently misreads.
3. Check the first-run cost in DevTools: one download, then Cache Storage hits.
4. Check it on a phone on a slow connection — that is who it is for.
5. If it fails, go back to step 4 with more or cleaner data. Do not lower your
   standards to match the model.

## 8. Ship

`voice-model/` is committed — the shipped weights are 16.6 MB and the runtime
10.6 MB, which is large for source and normal for an asset; the repo already
carries a large asset library. The **Ours** provider becomes available to every
visitor automatically, off by default, and nothing is downloaded unless they
choose it. Keep `ref/` out of the repo and out of the server.

Record the new artefact's provenance in `voice-model/NOTICES.md` — licence,
where the weights came from, and the hashes — before committing. That file is
what makes a voice auditable by someone who was not there.

## Ongoing

- The voice is a product decision, not a one-off. Version it in the manifest
  (`version`), keep the old artefact until the new one is proven, and tell
  listeners the speech is synthesised — the engine already does.
- If the speaker withdraws consent, delete the artefact and the model stops
  being served. Build that deletion into the plan now, not later.
