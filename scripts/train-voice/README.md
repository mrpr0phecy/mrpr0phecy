# Training our own voice — recipe

The engine side is already built (`voice.js`, provider `local`). What is
missing is the artefact: a model trained on a voice we own the rights to, in
the shape `voice-model/README.md` describes. This is how you make it.

**You need a GPU.** Not a big one: a single 8-16 GB card is enough for a
Kokoro-82M or CosyVoice fine-tune on a few minutes of speech. Expect a few hours
of training and an afternoon of iteration. This sandbox has no GPU, no corpus
and no route to model weights, so the artefact cannot be produced here — the
pipeline is, and it is designed so the artefact drops in.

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
bash scripts/train-voice/vendor-ort.sh          # npm i onnxruntime-web, copies dist -> vendor/ort/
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

`voice-model/` is committed (weights are large; the repo already carries a large
asset library (images, audio, video), and Git LFS is the right tool if the
host complains). The **Ours**
provider becomes available to every visitor automatically. Keep `ref/` out of
the repo and out of the server.

## Ongoing

- The voice is a product decision, not a one-off. Version it in the manifest
  (`version`), keep the old artefact until the new one is proven, and tell
  listeners the speech is synthesised — the engine already does.
- If the speaker withdraws consent, delete the artefact and the model stops
  being served. Build that deletion into the plan now, not later.
