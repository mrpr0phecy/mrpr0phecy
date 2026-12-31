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

function boot(reduced = false) {
  const dom = new JSDOM(card, { url: 'https://example.test/tool/prompt-3d-video-studio.html', runScripts: 'outside-only' });
  const w = dom.window;
  w.matchMedia = () => ({ matches: reduced });
  w.requestAnimationFrame = () => 1;
  const noop = () => {};
  w.HTMLCanvasElement.prototype.getContext = () => ({
    createLinearGradient: () => ({ addColorStop: noop }), fillRect: noop,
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

test('reduced motion pauses by default; unsupported export gives a truthful fallback', () => {
  const dom = boot(true);
  try {
    const d = dom.window.document, $ = sel => d.querySelector('[data-' + sel + ']');
    assert.equal($('play').textContent, 'Play preview');
    $('record').click();
    assert.match($('status').textContent, /not supported/);
    assert.equal($('download').hidden, true);
  } finally { dom.window.close(); }
});
