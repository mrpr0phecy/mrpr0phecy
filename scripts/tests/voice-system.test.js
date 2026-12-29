'use strict';
// The voice system: the pure text engine, the voice ranking, and the fact that
// nothing is ever read aloud by default.
//
// Run with: node scripts/tests/voice-system.test.js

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

function mount(source, url = 'https://example.test/tool/bmi.html') {
  const dom = new JSDOM('<!doctype html><html><body><main><p>Hello</p></main></body></html>', {
    runScripts: 'outside-only',
    url,
    pretendToBeVisual: true,
  });
  const w = dom.window;
  // The script reads bare globals (window, document, localStorage, navigator,
  // speechSynthesis). Point them at the jsdom window the way a browser would.
  global.window = w;
  global.document = w.document;
  global.localStorage = w.localStorage;
  Object.defineProperty(global, 'navigator', { value: w.navigator, configurable: true });
  global.Audio = w.Audio;
  w.eval(source);
  return dom;
}

browserTest('voice.js exposes the pure helpers and defaults to off', () => {
  const dom = mount(read('voice.js'));
  const VS = dom.window.VoiceSystem;
  assert.ok(VS, 'window.VoiceSystem exists');
  assert.equal(VS.__voiceEngine, true);
  assert.equal(typeof VS.util.normalise, 'function');
  const s = VS.settings;
  assert.equal(s.provider, 'local', 'the site\'s own voice is the default engine');
  assert.equal(s.autoRead, false, 'autoRead must be off by default');
  assert.equal(s.rate, 1);
  assert.equal(typeof VS.speak, 'function');
  assert.equal(typeof VS.stop, 'function');
  assert.equal(typeof VS.open, 'function');
  assert.equal(typeof VS.util.segments, 'function');
});

browserTest('numbers, money, dates, times and units are spoken naturally', () => {
  const dom = mount(read('voice.js'));
  const n = dom.window.VoiceSystem.util.normalise;
  assert.equal(n('It costs £5.50.'), 'It costs five pounds and fifty pence.');
  assert.equal(n('£3'), 'three pounds');
  assert.equal(n('2.5kg'), 'two point five kilograms');
  assert.equal(n('50%'), 'fifty percent');
  assert.equal(n('23/12/2026'), 'the twenty-third of December twenty twenty-six');
  assert.equal(n('14:30'), 'fourteen thirty');
  assert.equal(n('Dr Smith'), 'Doctor Smith');
  assert.equal(n('1st, 21st, 12th'), 'first, twenty-first, twelfth');
  assert.equal(n('1,234,567'), 'one million two hundred and thirty-four thousand five hundred and sixty-seven');
  assert.equal(n('1000000'), 'one million');
  assert.equal(n('-4'), 'minus four');
  assert.equal(n('07700 900123'), 'zero seven seven zero zero nine zero zero one two three');
  assert.match(n('https://example.com/x?a=1'), /\blink\b/);
  assert.equal(n('**Bold** and _italics_'), 'Bold and italics');
});

browserTest('segments keep their offsets and respect the length cap', () => {
  const dom = mount(read('voice.js'));
  const seg = dom.window.VoiceSystem.util.segments;
  const text = 'One two three. Four five six.';
  const out = seg(text, 80);
  assert.equal(out.length, 2);
  assert.equal(text.slice(out[0].start, out[0].end).trim(), 'One two three.');
  const long = seg('word '.repeat(100), 40);
  assert.ok(long.length > 1, 'a long text is split');
  assert.ok(long.every((s) => s.text.length <= 42), 'each chunk is near the cap');
});

browserTest('voice ranking prefers a natural voice in the right language', () => {
  const dom = mount(read('voice.js'));
  const rank = dom.window.VoiceSystem.util.rankVoices;
  const list = [
    { name: 'Google UK English Female', lang: 'en-GB', localService: false },
    { name: 'Microsoft Aria Online (Natural) - en-GB', lang: 'en-GB', localService: false },
    { name: 'Samantha', lang: 'en-US', localService: true },
    { name: 'Daniel', lang: 'en-GB', localService: true },
  ];
  const ranked = rank(list, 'en-GB');
  assert.equal(ranked[0].name, 'Daniel', 'a local natural en-GB voice wins');
  assert.ok(ranked.findIndex((v) => v.lang === 'en-GB') < ranked.findIndex((v) => v.lang === 'en-US'),
    'the requested language outranks an out-of-language voice');
  assert.equal(dom.window.VoiceSystem.util.voiceQuality({ name: 'Microsoft Aria Online (Natural)' }), 'neural');
  assert.equal(dom.window.VoiceSystem.util.voiceQuality({ name: 'Baden' }), 'standard');
});

browserTest('the boot shim installs the button and a delegating API', async () => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    runScripts: 'outside-only', url: 'https://example.test/index.html', pretendToBeVisual: true,
  });
  const w = dom.window;
  global.window = w; global.document = w.document; global.localStorage = w.localStorage; Object.defineProperty(global, 'navigator', { value: w.navigator, configurable: true });
  w.eval(read('voice-boot.js'));
  await wait(30);
  const fab = w.document.getElementById('voice-fab');
  assert.ok(fab, 'the floating Listen button exists');
  assert.equal(fab.getAttribute('aria-label'), 'Listen — open voice controls');
  assert.equal(w.VoiceSystem.__shim, true, 'the shim is present before the engine loads');
  assert.equal(typeof w.VoiceSystem.speak, 'function');
  // The shim must never speak on its own.
  assert.equal(w.VoiceSystem.isSpeaking(), false);
  assert.equal(w.VoiceSystem.provider, 'local');
});

browserTest('no page-level script reads aloud without a press', () => {
  // A page that loads only voice-boot.js must not call speechSynthesis at parse
  // time. This is the property "off by default" means in practice.
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    runScripts: 'outside-only', url: 'https://example.test/index.html', pretendToBeVisual: true,
    beforeParse(window) {
      window.speechSynthesis = undefined;
    },
  });
  const w = dom.window;
  global.window = w; global.document = w.document; global.localStorage = w.localStorage; Object.defineProperty(global, 'navigator', { value: w.navigator, configurable: true });
  w.eval(read('voice-boot.js'));
  return wait(40).then(() => {
    assert.equal(w.VoiceSystem.__shim, true);
  });
});


browserTest('the panel links to the shipped voice clips, and only for our voice', () => {
  // voice-samples/index.html is a real page, but nothing linked to it. The one
  // place a visitor asks "what does this voice sound like?" before downloading
  // 31 MB is the provider note, so that is where the link belongs — and it
  // should disappear for the providers that are not the shipped voice.
  //
  // This mounts the script as a real <script> in the page rather than eval'ing
  // it against reassigned globals: voice.js builds the panel with the document
  // it was parsed in, and the eval harness cannot reproduce that.
  const dom = new JSDOM('<!doctype html><html><body><main><p>Hello</p></main></body></html>', {
    runScripts: 'dangerously',
    url: 'https://example.test/tool/bmi.html',
    pretendToBeVisual: true,
  });
  const w = dom.window;
  const script = w.document.createElement('script');
  script.textContent = read('voice.js');
  w.document.body.appendChild(script);
  w.VoiceSystem.open();
  const row = w.document.getElementById('vp-samples');
  assert.ok(row, 'the panel carries a samples row');
  const a = row.querySelector('a');
  assert.ok(a, 'the samples row is a link');
  assert.equal(a.getAttribute('href'), '/voice-samples/', 'it points at the clips page');
  assert.notEqual(row.hidden, true, 'visible while our own voice is selected');
  w.VoiceSystem.setProvider('device');
  assert.equal(row.hidden, true, 'hidden for a device voice');
  // jsdom has no speechSynthesis, which is also the shape of an old or
  // locked-down browser. Choosing the device voice there must say so once, not
  // retry forever: refreshDeviceVoices() answers synchronously when there is no
  // synth, so an unconditional retry would recurse without bound.
  const sel = w.document.getElementById('vp-voice');
  assert.equal(sel.options.length, 1, 'one honest empty state');
  assert.equal(sel.options[0].textContent, 'No speech voices on this device');
  w.VoiceSystem.setProvider('local');
  assert.notEqual(row.hidden, true, 'shown again for our own voice');
});
