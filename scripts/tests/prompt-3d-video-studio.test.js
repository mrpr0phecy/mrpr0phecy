'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }
const root = path.resolve(__dirname, '../..');
const card = fs.readFileSync(path.join(root, 'cards/prompt-3d-video-studio.html'), 'utf8');

function boot(reduced = false, callbacks = []) {
  const dom = new JSDOM(card, { url: 'https://example.test/tool/prompt-3d-video-studio.html', runScripts: 'outside-only' });
  const w = dom.window;
  w.matchMedia = () => ({ matches: reduced });
  w.requestAnimationFrame = cb => { callbacks.push(cb); return 1; };
  w.__paintCalls = 0;
  const noop = () => {};
  w.HTMLCanvasElement.prototype.getContext = () => ({
    createLinearGradient: () => ({ addColorStop: noop }), fillRect: () => { w.__paintCalls++; },
    beginPath: noop, lineTo: noop, moveTo: noop, closePath: noop,
    fill: noop, stroke: noop, fillText: noop, measureText: text => ({ width: text.length * 10 })
  });
  w.eval(w.document.querySelector('script').textContent);
  return dom;
}

test('prompt builds editable geometric scenes, clamps timing, and never interprets title markup', () => {
  const dom = boot();
  try {
    const d = dom.window.document, $ = sel => d.querySelector('[data-' + sel + ']');
    $('prompt').value = 'sunset orbiting wireframe sphere | <img src=x onerror=alert(1)>\nstatic gold pyramid | Title';
    $('length').value = 1;
    $('build').click();
    assert.equal($('beats').children.length, 2);
    assert.match($('beats').textContent, /sunset wireframe sphere · orbit/);
    assert.match($('beats').textContent, /pyramid/);
    assert.equal($('beats').querySelector('img'), null);
    assert.equal($('scrub').max, '2');
    $('beats').querySelectorAll('button')[1].click();
    assert.equal($('play').textContent, 'Play preview');
    assert.match($('time').textContent, /^1\.3 \/ 2\.0 s$/);
    $('format').value = 'portrait';
    $('format').dispatchEvent(new dom.window.Event('change'));
    assert.deepEqual([$('view').width, $('view').height], [360, 640]);
    $('prompt').value = '\n\n'; $('build').click();
    assert.equal($('beats').children.length, 2, 'invalid input preserves the previous scene');
  } finally { dom.window.close(); }
});

test('recording explicitly requests a canvas frame so the export does not depend on a capture timer', () => {
  const dom = boot();
  try {
    const w = dom.window, d = w.document;
    let frames = 0;
    const track = { requestFrame() { frames++; }, stop() {} };
    w.HTMLCanvasElement.prototype.captureStream = () => ({ getVideoTracks: () => [track], getTracks: () => [track] });
    w.MediaRecorder = class {
      static isTypeSupported(type) { return type.includes('webm'); }
      constructor() { this.state = 'inactive'; }
      start() { this.state = 'recording'; }
    };
    d.querySelector('[data-record]').click();
    assert(frames > 0, 'the first frame is sent immediately to MediaRecorder');
    assert.equal(d.querySelector('[data-record]').disabled, true);
    assert.equal(d.querySelector('[data-prompt]').disabled, true);
    assert.equal(d.querySelector('[data-scrub]').disabled, true);
  } finally { dom.window.close(); }
});

test('reduced motion pauses by default, does not redraw while idle, and handles unsupported export', () => {
  const callbacks = [];
  const dom = boot(true, callbacks);
  try {
    const d = dom.window.document, $ = sel => d.querySelector('[data-' + sel + ']');
    assert.equal($('play').textContent, 'Play preview');
    const painted = dom.window.__paintCalls;
    callbacks.shift()(100);
    assert.equal(dom.window.__paintCalls, painted, 'a paused preview does not repaint every animation frame');
    $('record').click();
    assert.match($('status').textContent, /not supported/);
    assert.equal($('download').hidden, true);
  } finally { dom.window.close(); }
});

test('project save/open round trip keeps scene text local and rejects invalid files without changing the draft', async () => {
  const dom = boot(true);
  try {
    const w = dom.window, d = w.document, $ = k => d.querySelector('[data-' + k + ']');
    let saved;
    w.URL.createObjectURL = blob => { saved = blob; return 'blob:project'; };
    w.URL.revokeObjectURL = () => {};
    w.HTMLAnchorElement.prototype.click = () => {};
    $('prompt').value = 'green wireframe torus | Keep <em>safe</em>';
    $('format').value = 'square'; $('length').value = '2';
    $('save-project').click();
    assert.equal(saved.type, 'application/json');
    const json = await new Promise((resolve, reject) => {
      const reader = new w.FileReader();
      reader.onload = () => resolve(JSON.parse(reader.result));
      reader.onerror = reject;
      reader.readAsText(saved);
    });
    assert.equal(json.prompt, $('prompt').value);
    assert.equal(json.format, 'square');
    $('prompt').value = 'blue cube | Another scene';
    const open = $('open-project');
    Object.defineProperty(open, 'files', { configurable: true, value: [{ size: 100, text: async () => JSON.stringify(json) }] });
    open.dispatchEvent(new w.Event('change'));
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal($('prompt').value, json.prompt);
    assert.equal($('view').width, 480);
    assert.equal($('scrub').max, '2');
    assert.equal(d.querySelector('[data-beats] em'), null);
    Object.defineProperty(open, 'files', { configurable: true, value: [{ size: 12, text: async () => JSON.stringify({ ...json, format: 'other' }) }] });
    open.dispatchEvent(new w.Event('change'));
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal($('prompt').value, json.prompt, 'invalid file does not overwrite the draft');
    assert.match($('status').textContent, /current scene was kept/);
  } finally { dom.window.close(); }
});
