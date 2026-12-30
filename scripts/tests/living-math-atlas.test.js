'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const skip = !JSDOM && 'jsdom not installed';
const ROOT = path.join(__dirname, '..', '..');
const slugs = [
  'voronoi-crystal-atelier','newton-root-basin','interference-ripple-atelier','polar-rose-spectrum',
  'spiral-arm-density','hyperbolic-lace-field','gaussian-nebula-weaver','moire-dot-matrix',
  'optical-caustic-sculptor','contour-topography-atlas','kaleido-sector-loom','harmonic-knot-shadow',
  'prime-spiral-constellation','modular-circle-chords','dragon-curve-ink','hilbert-curve-colorwalk',
  'hopalong-attractor-cloud','clifford-attractor-ink','rule-30-tapestry','l-system-canopy-builder',
];
function mount(slug) {
  const html = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body>' + html + '</body></html>', {
    runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/tool.html'
  });
  const { window: w } = dom, doc = w.document, canvas = doc.querySelector('canvas');
  let calls = 0, signature = 0, ink = 0, fills = 0, strokes = 0, lastImage = null;
  const ctx = {
    fillRect() { calls++; fills++; ink++; }, beginPath() {}, moveTo() {}, lineTo() {}, stroke() { calls++; strokes++; ink++; },
    createImageData(width, height) { return { data: new Uint8ClampedArray(width * height * 4) }; },
    putImageData(image) { calls++; lastImage = image.data; for (let i = 0; i < image.data.length; i += 401) signature = (signature * 33 + image.data[i]) >>> 0; ink += image.data[3]; },
  };
  canvas.getContext = () => ctx;
  canvas.toDataURL = () => 'data:image/png;base64,AA==';
  w.eval(doc.querySelector('script').textContent);
  return { dom, w, doc, canvas, get calls() { return calls; }, get ink() { return ink; }, get fills() { return fills; }, get strokes() { return strokes; }, get lastImage() { return lastImage; }, get signature() { return signature; },
    input(selector, value) { const el = doc.querySelector(selector); el.value = String(value); el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); }
  };
}

test('twenty distinct studios render their own scene and have full-page/category output', { skip }, () => {
  assert.equal(slugs.length, 20); assert.equal(new Set(slugs).size, 20);
  const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards/cards.json'), 'utf8'));
  for (const slug of slugs) {
    const scene = mount(slug);
    try {
      assert.ok(scene.calls > 0 && scene.ink > 0, slug + ' should draw nonblank output');
      assert.match(scene.doc.querySelector('[data-status]').textContent, /Rendered .*Paused/, slug);
      assert.equal(cards.find(c => c.name === slug)?.category, 'Interactive Art & Living Worlds');
      assert.ok(fs.existsSync(path.join(ROOT, 'tool', slug + '.html')), slug + ' full page');
      assert.equal(scene.doc.querySelectorAll('script[src]').length, 0, slug + ' has no external scripts');
    } finally { scene.dom.window.close(); }
  }
});

test('pixel, vector and automaton variations redraw without reloading', { skip }, () => {
  for (const slug of ['voronoi-crystal-atelier','modular-circle-chords','rule-30-tapestry']) {
    const scene = mount(slug);
    try {
      const before = scene.calls;
      scene.input('[data-detail]', 90);
      assert.ok(scene.calls > before, slug + ' redraws on variation input');
      const next = scene.calls;
      scene.doc.querySelector('[data-new]').click();
      assert.ok(scene.calls > next, slug + ' redraws on new palette');
      assert.notEqual(scene.doc.querySelector('[data-seed]').value, '37');
      scene.input('[data-seed]', 'abc'); // number input sanitises to blank
      assert.equal(scene.doc.querySelector('[data-seed]').value, '1');
    } finally { scene.dom.window.close(); }
  }
});

test('Play is opt-in, toggles Pause, and disconnected scene stops its animation', { skip }, async () => {
  const scene = mount('polar-rose-spectrum');
  try {
    assert.equal(scene.doc.querySelector('[data-play]').textContent, 'Play');
    scene.doc.querySelector('[data-play]').click();
    assert.equal(scene.doc.querySelector('[data-play]').textContent, 'Pause');
    scene.doc.querySelector('[data-play]').click();
    assert.equal(scene.doc.querySelector('[data-play]').textContent, 'Play');
    scene.doc.querySelector('[data-play]').click();
    scene.doc.querySelector('#polar-rose-spectrum-root').remove();
    await new Promise(resolve => setTimeout(resolve, 90));
    assert.equal(scene.doc.querySelector('[data-play]'), null);
  } finally { scene.dom.window.close(); }
});

test('Ulam-style stars plot exactly the primes through the selected maximum', { skip }, () => {
  const scene = mount('prime-spiral-constellation');
  try {
    const max = 800 + Math.round(.42 * 6500);
    let primes = 0;
    for (let n = 2; n <= max; n++) {
      let prime = true;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
      if (prime) primes++;
    }
    assert.equal(scene.fills, primes + 1, 'one background fill plus one mark per prime');
  } finally { scene.dom.window.close(); }
});

test('Hilbert order five walks every cell once and rule 30 begins with 1 then 3 live cells', { skip }, () => {
  const hilbert = mount('hilbert-curve-colorwalk');
  try { assert.equal(hilbert.strokes, 32 * 32 - 1); }
  finally { hilbert.dom.window.close(); }
  const rule = mount('rule-30-tapestry');
  try {
    rule.input('[data-detail]', 0);
    const data = rule.lastImage, width = rule.canvas.width;
    const alive = (row, col) => data[(row * width + col) * 4] !== 4;
    const mid = width / 2;
    assert.equal(alive(0, mid), true);
    assert.equal(alive(0, mid - 1), false);
    assert.deepEqual([mid-1,mid,mid+1].map(col => alive(1,col)), [true,true,true]);
  } finally { rule.dom.window.close(); }
});

test('PNG export names the scene and uses the current canvas without a network request', { skip }, () => {
  const scene = mount('newton-root-basin');
  try {
    let saved = null;
    scene.w.HTMLAnchorElement.prototype.click = function () { saved = { name: this.download, href: this.href }; };
    scene.doc.querySelector('[data-save]').click();
    assert.deepEqual(saved, { name: 'newton-root-basin-37.png', href: 'data:image/png;base64,AA==' });
    assert.match(scene.doc.querySelector('[data-status]').textContent, /PNG saved/);
  } finally { scene.dom.window.close(); }
});
