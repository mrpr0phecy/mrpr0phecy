'use strict';
// Regression coverage for existing audio cards that previously could make
// sound without a fresh visitor action.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }

const ROOT = path.join(__dirname, '..', '..');
const browserTest = (name, fn) => test(name, { skip: !JSDOM && 'jsdom is not installed (see AGENTS.md §2)' }, fn);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function audioMock(window) {
  const state = { contexts: 0, oscillators: 0 };
  function param() {
    return { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  }
  function node(kind) {
    const n = {
      kind, connect() { return this; }, disconnect() {}, start() {}, stop() {},
      gain: param(), frequency: param(), detune: param(), Q: param(),
    };
    if (kind === 'oscillator') state.oscillators++;
    return n;
  }
  function AudioContextMock() {
    state.contexts++;
    this.currentTime = 0;
    this.state = 'running';
    this.destination = node('destination');
  }
  AudioContextMock.prototype.createOscillator = function () { return node('oscillator'); };
  AudioContextMock.prototype.createGain = function () { return node('gain'); };
  AudioContextMock.prototype.createBiquadFilter = function () { return node('filter'); };
  AudioContextMock.prototype.resume = function () { this.state = 'running'; return Promise.resolve(); };
  AudioContextMock.prototype.close = function () { this.state = 'closed'; return Promise.resolve(); };
  window.AudioContext = window.webkitAudioContext = AudioContextMock;
  return state;
}

async function mount(slug, savedRunning = false) {
  let state;
  const dom = new JSDOM(fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8'), {
    runScripts: 'dangerously', pretendToBeVisual: true,
    url: 'https://tools.example.test/tool.html',
    beforeParse(window) {
      state = audioMock(window);
      if (savedRunning) window.localStorage.setItem('metro-running', 'true');
      window.alert = () => {};
    },
  });
  // Wait for the card's DOMContentLoaded initializer, not merely for markup.
  for (let i = 0; i < 40; i++) {
    if (slug === 'metronome' && dom.window.document.querySelector('#metro-beat-visualizer')?.children.length) break;
    if (slug === 'interval-trainer' && dom.window.document.querySelector('#keyboard-visual')?.children.length) break;
    await wait(5);
  }
  return { dom, window: dom.window, document: dom.window.document, state };
}

browserTest('metronome ignores a saved running flag and starts only on request', async () => {
  const t = await mount('metronome', true);
  try {
    // The old implementation waited 500 ms and called metroStart here.
    await wait(650);
    assert.equal(t.state.contexts, 0, 'saved state must not create an AudioContext');
    assert.equal(t.state.oscillators, 0, 'saved state must not schedule a beat');
    assert.equal(t.document.getElementById('metro-play-state').textContent, 'Sound off');
    assert.match(t.document.getElementById('metro-start-btn').textContent, /Start/);

    t.window.metroStart();
    assert.equal(t.state.contexts, 1);
    assert.equal(t.document.getElementById('metro-play-state').textContent, 'Playing');
    t.window.metroStop();
    assert.equal(t.document.getElementById('metro-play-state').textContent, 'Sound off');
  } finally { t.dom.window.close(); }
});

browserTest('interval trainer is silent on load and after random question generation', async () => {
  const t = await mount('interval-trainer');
  try {
    assert.equal(t.state.contexts, 0, 'initialization must not create audio');
    t.window.generateRandomInterval();
    await wait(650);
    assert.equal(t.state.contexts, 0, 'a random question must not schedule audio');
    assert.equal(t.state.oscillators, 0);
    assert.match(t.document.getElementById('game-feedback').textContent, /Play Sound/);

    t.window.playInterval();
    assert.equal(t.state.contexts, 1, 'the explicit Play Sound action creates audio');
    assert.equal(t.document.getElementById('it-play-state').textContent, 'Playing interval');
    await wait(850);
    assert.equal(t.state.oscillators, 2, 'the requested two-note interval plays');
    await wait(800);
    assert.equal(t.document.getElementById('it-play-state').textContent, 'Sound off');
  } finally { t.dom.window.close(); }
});
