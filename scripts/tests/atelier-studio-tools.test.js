'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('/tmp/tenv/node_modules/jsdom');
const tools = [
  'stained-glass-rose-window-studio', 'paper-marbling-ebru-studio',
  'loom-weaving-draft-studio', 'bookbinding-signature-planner',
  'ceramic-glaze-swatch-atlas', 'pressed-flower-composition-board',
  'letterpress-poster-layout-studio', 'embroidery-sampler-grid-studio',
  'paper-tessellation-crease-studio', 'shadow-lantern-cutout-studio',
];
function mount(slug) {
  const dom = new JSDOM(fs.readFileSync(`cards/${slug}.html`, 'utf8'), { runScripts: 'outside-only' });
  const { window } = dom, root = window.document.getElementById(`${slug}-root`);
  window.eval(window.document.querySelector('script').textContent);
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return { dom, window, root };
}
for (const slug of tools) test(`${slug} draws an accessible, downloadable local SVG`, () => {
  const { dom, root } = mount(slug);
  const svg = root.querySelector('svg');
  assert.ok(svg, 'initial preview should draw');
  assert.equal(svg.getAttribute('role'), 'img');
  assert.ok(svg.getAttribute('aria-label'));
  assert.ok(root.querySelector('[data-download]'));
  dom.window.close();
});
test('bookbinding plan calculates folded pages and a clear signature count', () => {
  const { dom, root, window } = mount('bookbinding-signature-planner');
  assert.match(root.querySelector('[data-result]').textContent, /Planned signatures: 8/);
  const pages = root.querySelector('#bookbinding_signature_planner_pages');
  pages.value = '164';
  pages.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.match(root.querySelector('[data-result]').textContent, /Pages in planned book: 180 \(16 blank\/extra pages\)/);
  dom.window.close();
});
test('interactive art cards do not inject markup from the visitor into HTML', () => {
  for (const slug of tools) {
    const source = fs.readFileSync(`cards/${slug}.html`, 'utf8');
    assert.doesNotMatch(source, /\.innerHTML\s*=/, `${slug} must use safe DOM construction`);
  }
});
