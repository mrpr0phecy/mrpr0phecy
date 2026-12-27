# Consent and licence checklist — read before recording anything

A synthesised voice reads text its speaker never said. That is only legitimate
with the speaker's informed, written, perpetual permission. Work through every
line; if any line cannot be answered yes, stop.

## About the speaker

- [ ] Who is the speaker? Named individual, or the site owner.
- [ ] Are they an adult, recording their own voice, of their own free will?
- [ ] Have they been told, in plain language, that the model will read
      **arbitrary text they did not record** — including text a visitor types?
- [ ] Have they been told what the site is, who runs it, and that the voice
      may be heard by anyone on the internet?
- [ ] Do they understand the voice can be copied from the website by a
      visitor? (It can. Say so.)
- [ ] Have they been told they can withdraw, and that withdrawal means the
      artefact is deleted and the voice stops being served?

## The grant (must be written and signed)

- [ ] The right to **record** the voice.
- [ ] The right to **reproduce, modify and create derivatives** of it —
      training a model is creating a derivative.
- [ ] The right to **synthesise new speech** in that voice.
- [ ] **Perpetual** and **worldwide**.
- [ ] Covers **this site and its successors** (a sale, a rebrand, a new owner).
- [ ] Covers **commercial use** — the site is free to use but may carry
      sponsorship, and that is commercial.
- [ ] **Compensation agreed and signed** — buyout or royalty, with the amount.
- [ ] The grant is **not exclusive to the site** unless that was agreed and
      paid for (the speaker usually keeps their own voice).

## Records

- [ ] Signed grant stored somewhere that survives (with the artefact's
      provenance file, and somewhere offline).
- [ ] Date of the recording, and the corpus hash.
- [ ] The model card's licence recorded (which checkpoint, which licence,
      commercial derivatives allowed: yes/no).
- [ ] If a third-party base model was used: its licence checked on the exact
      checkpoint, not the repository's top-level LICENSE.

## Base model licence

- [ ] CosyVoice 3.0 — Apache-2.0: commercial derivatives allowed.
- [ ] Kokoro-82M — Apache-2.0: commercial derivatives allowed.
- [ ] Anything else — legal advice before use. In particular: F5-TTS weights
      are CC-BY-NC, XTTS-v2 is non-commercial, StyleTTS 2 requires telling
      listeners the speech is synthesised.

## Disclosure

- [ ] The site tells listeners the speech is synthesised. The engine already
      does this in the voice panel; keep it.
- [ ] No claim is made that a real person said the words.

## Withdrawal

- [ ] There is a named person responsible for deleting the artefact.
- [ ] Deletion means: the weights, the phoneme table, the manifest, the
      Cache Storage entry in returning visitors' browsers (a cache-version
      bump), and the reference audio.
- [ ] The speaker knows who to contact.

---

**Why this file exists.** The site's promise is that its tools run in the
browser and belong to the visitor. A voice is the one thing on the site that
belongs to someone else. Treat it accordingly.
