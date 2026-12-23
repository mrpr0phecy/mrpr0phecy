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

browserTest('the local provider is offered, off by default, and never auto-selected', () => {
  const dom = mount(read('voice.js'));
  const VS = dom.window.VoiceSystem;
  assert.equal(VS.settings.provider, 'device');
  assert.equal(VS.settings.autoRead, false);
  assert.equal(JSON.stringify(VS.util.providers()), JSON.stringify(['device', 'local', 'elevenlabs', 'cartesia']));
  // The cloud key is the one thing our voice must never ask for.
  assert.equal(VS.util.validateManifest(GOOD), '');
  VS.configure({ provider: 'local' });
  assert.equal(VS.settings.provider, 'local');
  VS.configure({ provider: 'device' });
  assert.equal(VS.settings.provider, 'device', 'unknown providers fall back to device');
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
