'use strict';
// The site's own voice (provider `local`): the artefact contract, the WAV
// wrapper, and the promise that a missing artefact degrades instead of failing.
//
// Run with: node scripts/tests/voice-local.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }

const ROOT = path.join(__dirname, '..', '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const browserTest = (name, fn) => test(name, { skip: !JSDOM && 'jsdom is not installed (see AGENTS.md §2)' }, fn);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function mount(source, url = 'https://example.test/tool/text-to-speech.html') {
  const dom = new JSDOM('<!doctype html><html><body><main><p>Hello</p></main></body></html>', {
    runScripts: 'outside-only',
    url,
    pretendToBeVisual: true,
  });
  const w = dom.window;
  global.window = w;
  global.document = w.document;
  global.localStorage = w.localStorage;
  Object.defineProperty(global, 'navigator', { value: w.navigator, configurable: true });
  global.Audio = w.Audio;
  w.eval(source);
  return dom;
}

const GOOD = {
  name: 'Our voice',
  engine: 'kokoro',
  lang: 'en-GB',
  sampleRate: 24000,
  ort: '/vendor/ort/ort.min.js',
  wasmPaths: '/vendor/ort/',
  model: '/voice-model/kokoro-q8f16.onnx',
  phonemes: '/voice-model/phonemes.json',
};

browserTest('validateManifest accepts a complete artefact', () => {
  const dom = mount(read('voice.js'));
  const v = dom.window.VoiceSystem.util.validateManifest;
  assert.equal(typeof v, 'function');
  assert.equal(v(GOOD), '');
  assert.equal(v(Object.assign({}, GOOD, { name: 'X' })), '');
});

browserTest('validateManifest names every defect instead of guessing', () => {
  const dom = mount(read('voice.js'));
  const v = dom.window.VoiceSystem.util.validateManifest;
  assert.match(v(null), /not an object/);
  assert.match(v({}, ), /name missing/);
  assert.match(v(Object.assign({}, GOOD, { engine: '' })), /engine missing/);
  assert.match(v(Object.assign({}, GOOD, { model: 'voice-model/x.onnx' })), /absolute same-origin/);
  assert.match(v(Object.assign({}, GOOD, { model: '/voice-model/../secret.onnx' })), /traverse upwards/);
  assert.match(v(Object.assign({}, GOOD, { ort: '' })), /ort must be/);
  assert.match(v(Object.assign({}, GOOD, { sampleRate: 0 })), /sampleRate/);
  assert.match(v(Object.assign({}, GOOD, { sampleRate: '24000' })), /sampleRate/);
  assert.match(v(Object.assign({}, GOOD, { style: 'nope' })), /style must be an array/);
  assert.match(v(Object.assign({}, GOOD, { wasmPaths: 7 })), /wasmPaths must be a string/);
  assert.match(v(Object.assign({}, GOOD, { phonemes: { noMap: 1 } })), /phonemes/);
});

browserTest('wavFromPcm writes a real 16-bit mono WAV', () => {
  const dom = mount(read('voice.js'));
  const wav = dom.window.VoiceSystem.util.wavFromPcm;
  assert.equal(typeof wav, 'function');
  const buf = wav(new Float32Array([0, 0.5, -0.5, 1, -1]), 24000);
  const b = new Uint8Array(buf);
  const tag = (o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  assert.equal(tag(0), 'RIFF');
  assert.equal(tag(8), 'WAVE');
  assert.equal(tag(12), 'fmt ');
  assert.equal(tag(36), 'data');
  const dv = new DataView(buf);
  assert.equal(dv.getUint32(24, true), 24000, 'sample rate');
  assert.equal(dv.getUint16(22, true), 1, 'mono');
  assert.equal(dv.getUint16(34, true), 16, '16-bit');
  assert.equal(dv.getUint32(40, true), 10, '5 samples * 2 bytes');
  assert.equal(buf.byteLength, 54);
  assert.equal(dv.getInt16(44, true), 0);
  assert.ok(dv.getInt16(46, true) > 16000, 'half-scale positive');
  assert.ok(dv.getInt16(48, true) < -16000, 'half-scale negative');
  assert.equal(dv.getInt16(50, true), 0x7fff, 'clipped positive');
  assert.equal(dv.getInt16(52, true), -0x8000, 'clipped negative');
});

browserTest('the local cache and manifest paths are fixed and same-origin', () => {
  const dom = mount(read('voice.js'));
  const u = dom.window.VoiceSystem.util;
  assert.equal(u.localManifestUrl(), '/voice-model/manifest.json');
  assert.equal(u.localCacheName(), 'mp-voice-model-v1');
});

browserTest('the local provider is the default, and nothing is ever read unasked', () => {
  const dom = mount(read('voice.js'));
  const VS = dom.window.VoiceSystem;
  assert.equal(VS.settings.provider, 'local', 'our voice is the default engine');
  assert.equal(VS.settings.autoRead, false);
  assert.equal(JSON.stringify(VS.util.providers()), JSON.stringify(['device', 'local', 'elevenlabs', 'cartesia']));
  // The cloud key is the one thing our voice must never ask for.
  assert.equal(VS.util.validateManifest(GOOD), '');
  VS.configure({ provider: 'local' });
  assert.equal(VS.settings.provider, 'local');
  VS.configure({ provider: 'device' });
  assert.equal(VS.settings.provider, 'device');
  VS.configure({ provider: 'nope' });
  assert.equal(VS.settings.provider, 'device', 'an unknown provider falls back to device');
});

browserTest('a missing artefact rejects loudly and does not read aloud', async () => {
  const dom = mount(read('voice.js'));
  const w = dom.window;
  // No manifest on this origin: the engine must say so, not invent a voice.
  w.fetch = () => Promise.reject(new Error('HTTP 404'));
  const VS = w.VoiceSystem;
  let failed = '';
  VS.on('error', (e) => { failed = String(e && e.error || ''); });
  VS.configure({ provider: 'local' });
  const errors = [];
  VS.on('error', (e) => errors.push(String(e && e.provider || '')));
  // The promise settles either way — a tool must always be able to reset its
  // button — but the failure is named, and nothing is left "playing".
  await VS.speak('hello there');
  assert.equal(VS.isSpeaking(), false, 'nothing is left playing');
  assert.ok(VS.util.lastFailure().length > 0, 'the failure is recorded for the UI');
  assert.ok(VS.util.localBroken().length > 0, 'the local provider says why');
  assert.deepEqual(errors, ['local']);
});

browserTest('a present artefact is reported as one on-device voice', async () => {
  const dom = mount(read('voice.js'));
  const w = dom.window;
  w.fetch = (url) => Promise.resolve({
    ok: true, status: 200,
    json: () => Promise.resolve(String(url).indexOf('phonemes') > -1 ? { map: { a: 1 } } : GOOD),
    clone() { return this; },
  });
  const VS = w.VoiceSystem;
  const list = await VS.voices('local');
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 'local');
  assert.equal(list[0].localService, true, 'our voice is on-device, not cloud');
});

browserTest('an unknown graph contract is refused by name', () => {
  const dom = mount(read('voice.js'));
  const v = dom.window.VoiceSystem.util.validateManifest;
  assert.match(v(Object.assign({}, GOOD, { engine: 'whisperizer' })), /piper or kokoro/);
  assert.match(v(Object.assign({}, GOOD, { g2p: 'voice-model/g2p/en/index.js' })), /g2p must be an absolute/);
  assert.match(v(Object.assign({}, GOOD, { dict: '/voice-model/../secret.json' })), /dict must not traverse/);
});

/* The shipped artefact. These tests are the difference between "a manifest
   says a model exists" and "the model exists and speaks": they read the real
   files and run the real phonemizer. */
test('the shipped manifest describes the files that are actually there', () => {
  const man = JSON.parse(read('voice-model/manifest.json'));
  const paths = ['model', 'ort', 'phonemes', 'g2p', 'encoder', 'dict'];
  for (const key of paths) {
    assert.ok(man[key] && man[key].startsWith('/'), `manifest.${key} is a same-origin path`);
    const abs = path.join(ROOT, man[key].replace(/^\//, ''));
    assert.ok(fs.existsSync(abs), `manifest.${key} names a real file: ${man[key]}`);
    assert.ok(fs.statSync(abs).size > 0, `manifest.${key} is not empty`);
  }
  assert.equal(man.sizeBytes, fs.statSync(path.join(ROOT, 'voice-model/piper-en-us-joe-int8.onnx')).size,
    'sizeBytes matches the weights on disk');
  assert.equal(man.engine, 'piper');
  assert.equal(man.sampleRate, 22050);
});

test('the shipped phonemizer turns real text into model ids', async () => {
  const { EnglishG2P } = await import('../../voice-model/g2p/en/index.js');
  const { Encoder } = await import('../../voice-model/g2p/encode.js');
  const cfg = JSON.parse(read('voice-model/phonemes.json'));
  const dict = JSON.parse(read('voice-model/cmudict.json'));
  const g2p = await EnglishG2P.create({ cmuDict: dict });
  const encoder = new Encoder(cfg.phonemeIdMap);
  for (const text of ['Hello world.', 'It costs five pounds and fifty pence.']) {
    const { tokens } = g2p.phonemize(text, { language: 'en' });
    assert.ok(tokens.length > 0, 'tokens are produced');
    const { phonemeIds, droppedSymbols } = encoder.encode(tokens);
    assert.ok(phonemeIds.length > tokens.length, 'BOS, PAD and EOS are inserted');
    assert.deepEqual(droppedSymbols, [], `nothing is dropped for ${text}`);
    assert.equal(phonemeIds[0], cfg.phonemeIdMap['^'][0], 'starts at BOS');
    assert.equal(phonemeIds[phonemeIds.length - 1], cfg.phonemeIdMap['$'][0], 'ends at EOS');
  }
});

/* The default engine is ours, so these two properties matter more than they
   used to: our model must never be handed a language it cannot speak, and a
   failure to load it must never leave the visitor silent. */

browserTest('our voice takes English and hands every other language to a device voice', async () => {
  const errors = [];
  const dom = mount(read('voice.js'));
  const w = dom.window;
  w.fetch = () => Promise.reject(new Error('HTTP 404'));
  const VS = w.VoiceSystem;
  VS.on('error', () => errors.push('error'));
  await VS.speak('hello there', { lang: 'en-GB' });
  assert.equal(errors.length, 1, 'English is spoken by our voice (and fails loudly here: no artefact)');

  const dom2 = mount(read('voice.js'));
  const w2 = dom2.window;
  w2.fetch = () => Promise.reject(new Error('HTTP 404'));
  const VS2 = w2.VoiceSystem;
  const errors2 = [];
  VS2.on('error', () => errors2.push('error'));
  await VS2.speak('こんにちは', { lang: 'ja-JP' });
  assert.equal(errors2.length, 0, 'Japanese never reaches the English model');
  assert.equal(VS2.util.lastFailure(), '', 'and nothing is recorded as a failure');
});

browserTest('a model that cannot load falls back to a device voice rather than silence', async () => {
  const spoken = [];
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    runScripts: 'outside-only', url: 'https://example.test/index.html', pretendToBeVisual: true,
    beforeParse(w) {
      w.fetch = () => Promise.reject(new Error('HTTP 404'));
      w.speechSynthesis = { cancel() {}, getVoices() { return []; }, speak(u) { spoken.push(u.text); setTimeout(function () { if (u.onend) u.onend(); }, 0); } };
      w.SpeechSynthesisUtterance = function (t) { this.text = t; };
    },
  });
  const w = dom.window;
  global.window = w; global.document = w.document; global.localStorage = w.localStorage;
  Object.defineProperty(global, 'navigator', { value: w.navigator, configurable: true });
  global.Audio = w.Audio;
  global.speechSynthesis = w.speechSynthesis;
  global.SpeechSynthesisUtterance = w.SpeechSynthesisUtterance;
  w.eval(read('voice.js'));
  const VS = w.VoiceSystem;
  const fallbacks = [];
  VS.on('fallback', (e) => fallbacks.push(e && e.provider || ''));
  await VS.speak('the door is on your left');
  assert.deepEqual(fallbacks, ['local'], 'the fallback is announced');
  assert.equal(spoken.length, 1, 'the sentence was still said out loud');
  assert.ok(String(spoken[0]).indexOf('door') >= 0, 'and it was the right sentence');
  assert.ok(VS.util.lastFailure().length > 0, 'the reason is recorded for the UI');
  delete global.speechSynthesis;
  delete global.SpeechSynthesisUtterance;
});
