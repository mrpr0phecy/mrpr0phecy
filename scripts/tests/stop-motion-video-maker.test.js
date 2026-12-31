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
