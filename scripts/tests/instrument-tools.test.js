'use strict';
// Behavioral checks for the twenty catalogue instrument cards. These cards are
// deliberately different from Product B's music pages: no autoplay, no
// artist/channel links, and no audio context until a visitor presses a control.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }

const ROOT = path.join(__dirname, '..', '..');
const SLUGS = [
  'piano-keys-studio', 'acoustic-guitar-studio', 'drum-machine-studio',
  'synth-pad-studio', 'bass-guitar-studio', 'flute-studio',
  'trumpet-studio', 'vibraphone-studio', 'music-box-studio', 'theremin-studio',
  'cello-studio', 'clarinet-studio', 'saxophone-studio', 'violin-studio',
  'double-bass-studio', 'oboe-studio', 'bassoon-studio', 'harp-studio',
  'accordion-studio', 'bagpipes-studio',
];

function audioMock(window) {
  const state = { contexts: 0, closed: 0, nodes: [] };
  function param() {
    return {
      setValueAtTime() {}, linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {}, setTargetAtTime() {},
      cancelScheduledValues() {},
    };
  }
  function node(kind) {
    const n = {
      kind, connected: false, started: false, stopped: false,
      connect() { this.connected = true; return this; },
      disconnect() { this.connected = false; },
      start() { this.started = true; }, stop() { this.stopped = true; },
      gain: param(), frequency: param(), detune: param(), Q: param(),
      playbackRate: param(), type: 'sine', buffer: null, loop: false,
    };
    state.nodes.push(n);
    return n;
  }
  function AudioContextMock() {
    state.contexts++;
    this.currentTime = 0;
    this.sampleRate = 44100;
    this.state = 'running';
    this.destination = node('destination');
  }
  AudioContextMock.prototype.createOscillator = function () { return node('oscillator'); };
  AudioContextMock.prototype.createGain = function () { return node('gain'); };
  AudioContextMock.prototype.createBiquadFilter = function () { return node('filter'); };
  AudioContextMock.prototype.createBufferSource = function () { return node('bufferSource'); };
  AudioContextMock.prototype.createBuffer = function (channels, length) {
    return { getChannelData: () => new Float32Array(length) };
  };
  AudioContextMock.prototype.resume = function () { this.state = 'running'; return Promise.resolve(); };
  AudioContextMock.prototype.close = function () { state.closed++; this.state = 'closed'; return Promise.resolve(); };
  window.AudioContext = window.webkitAudioContext = AudioContextMock;
  return state;
}

async function mount(slug) {
  let state;
  const dom = new JSDOM(fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8'), {
    runScripts: 'dangerously', pretendToBeVisual: true,
    url: 'https://tools.example.test/tool.html',
    beforeParse(window) {
      state = audioMock(window);
    },
  });
  // Let jsdom finish parsing and run the card's DOMContentLoaded initializer.
  // The first jsdom window can still be interactive for one turn; wait for the
  // actual initialization marker rather than assuming a fixed event ordering.
  for (let attempt = 0; attempt < 40; attempt++) {
    const candidate = dom.window.document.getElementById(slug + '-root');
    if (candidate && candidate.dataset.ready === '1') break;
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  const document = dom.window.document;
  const root = document.getElementById(slug + '-root');
  assert.ok(root, slug + ' mounts');
  assert.equal(root.dataset.ready, '1', slug + ' initializes');
  return {
    dom, document, root, state,
    q(id) { return document.getElementById(slug + '-' + id); },
    close() { dom.window.close(); },
  };
}

const browserTest = (name, fn) => test(name, { skip: !JSDOM && 'jsdom is not installed (see AGENTS.md §2)' }, fn);

test('twenty instrument cards are registered in Music & Audio', () => {
  const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards', 'cards.json'), 'utf8'));
  const found = cards.filter(card => SLUGS.includes(card.name));
  assert.equal(found.length, 20);
  assert.deepEqual(found.map(card => card.name).sort(), [...SLUGS].sort());
  assert.ok(found.every(card => card.category === 'Music & Audio'));
});

test('instrument cards are offline fragments with explicit, visible transport', () => {
  for (const slug of SLUGS) {
    const html = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
    assert.match(html, /data-audio-instrument=/);
    assert.match(html, new RegExp(`id="${slug}-play"`));
    assert.match(html, new RegExp(`id="${slug}-stop"`));
    assert.match(html, /Sound off/);
    assert.doesNotMatch(html, /<audio\b|\bautoplay\b|\bfetch\s*\(|https?:\/\//i, slug + ' must remain offline and must not autoplay');
  }
});

for (const slug of SLUGS) {
  browserTest(slug + ': silent on load, explicit play/audition, visible state, and Stop', async () => {
    const t = await mount(slug);
    try {
      assert.equal(t.state.contexts, 0, 'no AudioContext is created during initialization');
      assert.equal(t.state.nodes.length, 0, 'no audio nodes exist before playback');
      assert.equal(t.root.dataset.playing, 'false');
      assert.match(t.q('playing-text').textContent, /Sound off/);
      assert.equal(t.q('play').getAttribute('aria-pressed'), 'false');

      const volume = t.q('volume');
      volume.value = '25';
      volume.dispatchEvent(new t.dom.window.Event('input', { bubbles: true }));
      assert.equal(t.q('volume-value').textContent, '25%');

      t.q('play').click();
      assert.equal(t.state.contexts, 1, 'Play creates the audio context');
      assert.ok(t.state.nodes.some(node => node.kind === 'oscillator' && node.started), 'Play starts a synthesized note');
      assert.equal(t.root.dataset.playing, 'true');
      assert.match(t.q('playing-text').textContent, /Playing/);
      assert.equal(t.q('play').getAttribute('aria-pressed'), 'true');

      t.q('stop').click();
      assert.equal(t.root.dataset.playing, 'false');
      assert.match(t.q('playing-text').textContent, /Sound off/);
      assert.equal(t.q('play').getAttribute('aria-pressed'), 'false');
      assert.equal(t.state.closed, 1, 'Stop closes the audio context');
      assert.ok(t.state.nodes.filter(node => node.kind === 'oscillator').every(node => node.stopped && !node.connected), 'Stop silences and disconnects oscillators');

      const note = t.root.querySelector('[data-note-index="0"]');
      note.click();
      assert.equal(t.state.contexts, 2, 'a note audition after Stop starts a fresh context');
      assert.equal(t.root.dataset.playing, 'true');
      assert.match(t.q('playing-text').textContent, /Playing/);
      assert.ok(note.classList.contains('active'), 'the active note is visibly highlighted');
      t.q('stop').click();
      assert.equal(t.root.dataset.playing, 'false');
    } finally { t.close(); }
  });
}

browserTest('instrument audio is disposed when the shared tool shell removes the card', async () => {
  const t = await mount('piano-keys-studio');
  try {
    t.q('play').click();
    assert.equal(t.root.dataset.playing, 'true');
    t.root.remove();
    t.document.dispatchEvent(new t.dom.window.Event('DOMContentLoaded'));
    assert.equal(t.state.closed, 1, 'navigation closes the old audio context');
    assert.equal(t.root.dataset.playing, 'false');
  } finally { t.close(); }
});
