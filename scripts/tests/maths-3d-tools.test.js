#!/usr/bin/env node
'use strict';
// Behaviour tests for the twenty offline projected-3D mathematics cards.
// jsdom is installed outside the repository (AGENTS.md §2).
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const test = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
const CARDS = path.join(ROOT, 'cards');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) {
  try { ({ JSDOM } = require('jsdom')); }
  catch (_) { console.log('NOTE: jsdom not installed — maths 3D tests skipped'); process.exit(0); }
}

const SLUGS = [
  'maths-3d-gaussian-surface', 'maths-3d-lorenz-attractor',
  'maths-3d-mandelbulb', 'maths-3d-spherical-harmonics',
  'maths-3d-quadratic-forms', 'maths-3d-convex-optimization',
  'maths-3d-pascal-pyramid', 'maths-3d-modular-arithmetic',
  'maths-3d-spherical-geometry', 'maths-3d-fourier-waves',
  'maths-3d-petersen-graph', 'maths-3d-euler-characteristic',
  'maths-3d-random-walk', 'maths-3d-log-spiral',
  'maths-3d-probability-simplex', 'maths-3d-wave-equation',
  'maths-3d-normal-modes', 'maths-3d-prime-lattice',
  'maths-3d-latin-cube', 'maths-3d-taylor-surface',
];

function recordingContext(canvas) {
  const gradient = () => ({ addColorStop() {} });
  return {
    canvas,
    setTransform() {}, clearRect() {}, fillRect() {}, beginPath() {},
    moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
    arc() {}, fillText() {}, strokeText() {}, setLineDash() {},
    createLinearGradient: gradient, createRadialGradient: gradient,
  };
}

function mount(slug, options = {}) {
  const html = fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="grid"></div></body></html>', {
    runScripts: 'outside-only', pretendToBeVisual: true,
    url: 'https://www.themostusefulsiteintheworld.com/',
  });
  const { window } = dom;
  window.matchMedia = () => ({
    matches: !!options.reducedMotion, addEventListener() {}, removeEventListener() {},
  });
  window.requestAnimationFrame = () => 1;
  window.cancelAnimationFrame = () => {};
  window.HTMLCanvasElement.prototype.getContext = function () { return recordingContext(this); };
  window.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,AA==';
  const doc = window.document;
  const parsed = new window.DOMParser().parseFromString(html, 'text/html');
  const scripts = Array.from(parsed.querySelectorAll('script'));
  scripts.forEach(s => s.remove());
  const wrapper = doc.createElement('div');
  wrapper.innerHTML = parsed.body.innerHTML;
  doc.getElementById('grid').appendChild(wrapper);
  for (const script of scripts) window.eval(script.textContent);
  return {
    window, doc, slug,
    $(id) { return doc.getElementById(slug + '-' + id); },
    readout() { return this.$('readout').textContent; },
    set(id, value) {
      const el = this.$(id); el.value = String(value);
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    click(id) { this.$(id).click(); },
    close() { window.close(); },
  };
}

function assertHealthy(t) {
  const root = t.doc.getElementById(t.slug + '-root');
  assert.strictEqual(root.getAttribute('data-m3d-error'), null, t.readout());
  assert.strictEqual(root.getAttribute('data-m3d-ready'), 'true', t.slug);
  assert.strictEqual(t.$('canvas').getAttribute('data-drawn'), 'true', t.slug + ' did not draw');
  assert.ok(t.readout().length > 20, t.slug + ' has no mathematical readout');
  assert.doesNotMatch(t.readout(), /Preparing|could not start|Unknown 3D scene|Unable to draw/i, t.readout());
  assert.doesNotMatch(t.readout(), /\b0 sampled surface points\b/, t.slug + ' has an empty fractal shell');
}

test('all twenty 3D scenes render with a mathematical readout', () => {
  for (const slug of SLUGS) {
    const t = mount(slug);
    try { assertHealthy(t); }
    finally { t.close(); }
  }
});

test('every scene responds to its first control without a rendering error', () => {
  for (const slug of SLUGS) {
    const t = mount(slug);
    try {
      const control = t.doc.querySelector(`#${slug}-root [data-m3d-control]`);
      assert.ok(control, slug + ' has no control');
      if (control.tagName === 'SELECT') {
        const option = control.options[control.options.length - 1];
        t.set(control.id.slice(slug.length + 1), option.value);
      } else {
        const alternate = control.value === control.min ? control.max : control.min;
        t.set(control.id.slice(slug.length + 1), alternate);
      }
      assertHealthy(t);
    } finally { t.close(); }
  }
});

test('topology, probability and optimisation guards report useful results', () => {
  const euler = mount('maths-3d-euler-characteristic');
  try {
    euler.set('shape', 'torus'); assert.match(euler.readout(), /χ = 0/);
    euler.set('shape', 'cube'); assert.match(euler.readout(), /χ = 2/);
  } finally { euler.close(); }

  const probability = mount('maths-3d-probability-simplex');
  try {
    probability.set('p', 80); probability.set('q', 50);
    assert.match(probability.readout(), /p \+ q ≤ 100%/);
  } finally { probability.close(); }

  const optimisation = mount('maths-3d-convex-optimization');
  try {
    optimisation.set('a', 0.5); optimisation.set('b', 1); optimisation.set('c', 0.5);
    assert.match(optimisation.readout(), /positive-definite/);
  } finally { optimisation.close(); }
});

test('Mandelbulb boundary sampling remains non-empty across its controls', () => {
  const t = mount('maths-3d-mandelbulb');
  try {
    for (const power of [2, 8]) for (const detail of [2, 5]) {
      t.set('power', power); t.set('detail', detail);
      const match = t.readout().match(/(\d+) sampled surface points/);
      assert.ok(match && Number(match[1]) > 0, `power ${power}, detail ${detail}: ${t.readout()}`);
      assertHealthy(t);
    }
  } finally { t.close(); }
});

test('higher Taylor degree reduces the probe error', () => {
  const t = mount('maths-3d-taylor-surface');
  try {
    t.set('degree', 1);
    const low = Number(t.readout().match(/error = ([0-9.]+)/)[1]);
    t.set('degree', 6);
    const high = Number(t.readout().match(/error = ([0-9.]+)/)[1]);
    assert.ok(high < low, `degree 6 error ${high} should be below degree 1 error ${low}`);
  } finally { t.close(); }
});

test('reduced motion starts paused and reset restores control defaults', () => {
  const t = mount('maths-3d-gaussian-surface', { reducedMotion: true });
  try {
    assert.strictEqual(t.$('spin').getAttribute('aria-pressed'), 'false');
    const control = t.doc.querySelector(`#${t.slug}-root [data-m3d-control]`);
    const key = control.getAttribute('data-m3d-control');
    t.set(key, control.min === control.value ? control.max : control.min);
    t.click('reset');
    assert.strictEqual(t.$(key).value, control.getAttribute('data-default'));
    assertHealthy(t);
  } finally { t.close(); }
});
