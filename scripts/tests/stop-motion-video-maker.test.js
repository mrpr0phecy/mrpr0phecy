'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }
const card = fs.readFileSync(path.resolve(__dirname, '../../cards/stop-motion-video-maker.html'), 'utf8');
function boot() {
  const dom = new JSDOM(card, { url: 'https://example.test/tool/stop-motion-video-maker.html', runScripts: 'outside-only' });
  const w = dom.window;
  w.requestAnimationFrame = () => 1;
  w.HTMLCanvasElement.prototype.getContext = () => ({ fillRect() {}, fillText() {}, strokeText() {} });
  w.eval(w.document.querySelector('script').textContent);
  return dom;
}
test('stop motion opens empty, resizes, and handles unsupported recording without a fake download', () => {
  const dom = boot();
  try {
    const d = dom.window.document, $ = k => d.querySelector('[data-' + k + ']');
    assert.match($('status').textContent, /Choose images/);
    assert.equal($('link').hidden, true);
    $('save').click();
    assert.match($('status').textContent, /Add at least one image/);
    $('frame').click();
    assert.match($('status').textContent, /Add an image/);
    $('size').value = 'square';
    $('size').dispatchEvent(new dom.window.Event('change'));
    assert.deepEqual([$('canvas').width, $('canvas').height], [480, 480]);
    $('caption').value = '<img src=x onerror=alert(1)>';
    $('caption').dispatchEvent(new dom.window.Event('input'));
    assert.equal(d.querySelector('[data-smv] img'), null);
    $('clear').click();
    assert.match($('status').textContent, /cleared/);
  } finally { dom.window.close(); }
});

test('photos can be reordered and removed with named controls without losing selection', async () => {
  const dom = new JSDOM(card, { url: 'https://example.test/tool/stop-motion-video-maker.html', runScripts: 'outside-only' });
  try {
    const w = dom.window, d = w.document;
    w.requestAnimationFrame = () => 1;
    let id = 0;
    const revoked = [];
    w.URL.createObjectURL = () => 'blob:local/' + (++id);
    w.URL.revokeObjectURL = url => revoked.push(url);
    w.HTMLAnchorElement.prototype.click = () => {};
    const create = d.createElement.bind(d);
    d.createElement = tag => {
      const node = create(tag);
      if (tag === 'img') {
        Object.defineProperty(node, 'naturalWidth', { value: 32 });
        Object.defineProperty(node, 'naturalHeight', { value: 24 });
        Object.defineProperty(node, 'src', {
          configurable: true, set(url) { this.setAttribute('src', url); if (url) queueMicrotask(() => this.onload?.()); },
          get() { return this.getAttribute('src'); }
        });
      }
      if (tag === 'canvas') node.toBlob = done => done(new w.Blob(['small'], { type: 'image/png' }));
      return node;
    };
    w.HTMLCanvasElement.prototype.getContext = () => ({ fillRect() {}, fillText() {}, strokeText() {}, drawImage() {} });
    w.HTMLCanvasElement.prototype.toBlob = done => done(new w.Blob(['png'], { type: 'image/png' }));
    w.eval(d.querySelector('script').textContent);
    const input = d.querySelector('[data-files]');
    Object.defineProperty(input, 'files', { value: [new w.File(['a'], 'a.png', { type: 'image/png' }), new w.File(['b'], 'b.png', { type: 'image/png' }), new w.File(['c'], 'c.png', { type: 'image/png' })] });
    input.dispatchEvent(new w.Event('change'));
    await new Promise(resolve => setTimeout(resolve, 20));
    const boxes = () => [...d.querySelectorAll('.smv-frame')];
    assert.equal(boxes().length, 3);
    d.querySelector('[data-frame]').click();
    assert.match(d.querySelector('[data-status]').textContent, /saved as a PNG/);
    assert.equal(boxes()[0].querySelector('[aria-label^="Move"]').disabled, true);
    const first = boxes()[0].querySelector('img').getAttribute('src');
    d.querySelector('[aria-label="Move frame 1 later"]').click();
    assert.equal(boxes()[1].querySelector('img').getAttribute('src'), first);
    assert.equal(boxes()[1].getAttribute('aria-current'), 'true');
    assert.equal(d.activeElement.getAttribute('aria-label'), 'Show frame 2');
    d.querySelector('[aria-label="Remove frame 2"]').click();
    assert.equal(boxes().length, 2);
    assert(revoked.includes(first), 'removed frame releases its local object URL');
    boxes()[1].querySelector('[aria-label^="Show frame"]').click();
    const selected = boxes()[1].querySelector('img').getAttribute('src');
    d.querySelector('[aria-label="Remove frame 1"]').click();
    assert.equal(boxes().length, 1);
    assert.equal(boxes()[0].getAttribute('aria-current'), 'true');
    assert.equal(boxes()[0].querySelector('img').getAttribute('src'), selected,
      'removing an earlier frame keeps the selected frame on screen');
    let captured = 0;
    const track = { requestFrame() { captured++; }, stop() {} };
    w.HTMLCanvasElement.prototype.captureStream = () => ({ getVideoTracks: () => [track], getTracks: () => [track] });
    w.MediaRecorder = class {
      static isTypeSupported(type) { return type.includes('webm'); }
      start() {}
    };
    d.querySelector('[data-save]').click();
    assert(captured > 0, 'recording requests the first canvas frame explicitly');
    assert.equal(d.querySelector('[data-caption]').disabled, true);
    assert.equal(d.querySelector('[data-rate]').disabled, true);
    assert.equal(d.querySelector('[data-clear]').disabled, true);
  } finally { dom.window.close(); }
});
