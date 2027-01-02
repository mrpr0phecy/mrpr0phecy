#!/usr/bin/env node
'use strict';
// Behaviour tests for the twenty offline maths-theory coaching cards.
// Run with: node --test scripts/tests/maths-theory-tools.test.js
// jsdom is installed outside the repository (AGENTS.md §2).
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const test = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
const CARDS = path.join(ROOT, 'cards');
let JSDOM;
try {
  ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom'));
} catch (_) {
  try { ({ JSDOM } = require('jsdom')); } catch (e) {
    console.log('NOTE: jsdom not installed — maths-theory tests skipped');
    process.exit(0);
  }
}

const SLUGS = [
  'maths-algebra-like-terms',
  'maths-linear-equation-balance',
  'maths-fraction-operations',
  'maths-negative-number-signs',
  'maths-percent-fraction-conversion',
  'maths-linear-graph-slope',
  'maths-angle-relationships',
  'maths-triangle-angle-sum',
  'maths-unit-circle-trig',
  'maths-sequence-pattern',
  'maths-exponent-law-check',
  'maths-logarithm-translation',
  'maths-complex-i-powers',
  'maths-matrix-multiplication',
  'maths-derivative-rule',
  'maths-average-outlier-coach',
  'maths-probability-odds',
  'maths-logic-truth-table',
  'maths-unit-conversion-reasoning',
  'maths-surds-like-terms',
];

function mount(slug) {
  const html = fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="grid"></div></body></html>', {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    url: 'https://www.themostusefulsiteintheworld.com/',
    beforeParse(window) {
      window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      window.navigator.clipboard = { writeText: () => Promise.resolve() };
    },
  });
  const { window } = dom;
  const doc = window.document;
  const parsed = new window.DOMParser().parseFromString(html, 'text/html');
  const scripts = Array.from(parsed.querySelectorAll('script'));
  scripts.forEach(s => s.remove());
  const wrapper = doc.createElement('div');
  wrapper.innerHTML = parsed.body.innerHTML;
  doc.getElementById('grid').appendChild(wrapper);
  for (const s of scripts) window.eval(s.textContent);
  return {
    window,
    doc,
    close() { window.close(); },
    $(id) { return doc.getElementById(slug + '-' + id); },
    raw(id) { return (this.$(id).textContent || '').trim(); },
    text(id) { return this.raw(id).replace(/\s+/g, ' '); },
    set(id, value) {
      const el = this.$(id);
      el.value = String(value);
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    click(id) { this.$(id).click(); },
  };
}

function run(slug, values = {}, button = 'BUILD') {
  const t = mount(slug);
  for (const [id, value] of Object.entries(values)) t.set(id, value);
  t.click(button);
  return t;
}

test('all twenty cards initialise offline with a worked example', () => {
  for (const slug of SLUGS) {
    const t = mount(slug);
    assert.ok(t.doc.getElementById(slug + '-root').getAttribute('data-ready'), slug);
    assert.ok(t.raw('OUT').length > 0, slug + ' did not initialise');
    assert.strictEqual(t.doc.querySelectorAll('[id]').length, new Set(Array.from(t.doc.querySelectorAll('[id]')).map(e => e.id)).size, slug + ' duplicate id');
    t.close();
  }
});

test('like terms combines coefficients and preserves the constant', () => {
  const t = run('maths-algebra-like-terms', { A: 3, B: -2, C: 4 });
  assert.match(t.raw('OUT'), /Result: 1x \+ 4/);
  assert.match(t.raw('OUT'), /constant c was not combined/);
  t.close();
});

test('linear equation balance isolates x and rejects a zero coefficient', () => {
  const t = run('maths-linear-equation-balance', { A: 2, B: 3, C: 11 });
  assert.match(t.raw('OUT'), /x = 4/);
  assert.match(t.raw('OUT'), /Check: 2 × \(4\) \+ 3 = 11/);
  t.set('A', 0); t.click('BUILD');
  assert.match(t.text('STATUS'), /cannot be zero/);
  t.close();
});

test('fraction coach shows a common denominator and simplifies', () => {
  const t = run('maths-fraction-operations', { A_NUM: 1, A_DEN: 2, B_NUM: 1, B_DEN: 3, OP: 'add' });
  assert.match(t.raw('OUT'), /Result: 5\/6/);
  t.set('OP', 'multiply'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Result: 1\/6/);
  t.set('A_DEN', 0); t.click('BUILD');
  assert.match(t.text('STATUS'), /denominator cannot be zero/);
  t.close();
});

test('negative-number coach applies sign rules and rejects division by zero', () => {
  const t = run('maths-negative-number-signs', { A: -3, B: 5, OP: 'add' });
  assert.match(t.raw('OUT'), /Result: 2/);
  t.set('OP', 'multiply'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Result: -15/);
  t.set('OP', 'divide'); t.set('B', 0); t.click('BUILD');
  assert.match(t.text('STATUS'), /Division by zero/);
  t.close();
});

test('percent coach converts to a simplified fraction and decimal', () => {
  const t = run('maths-percent-fraction-conversion', { PERCENT: 37.5 });
  assert.match(t.raw('OUT'), /Simplified fraction: 3\/8/);
  assert.match(t.raw('OUT'), /0\.375/);
  t.set('PERCENT', 50); t.click('BUILD');
  assert.match(t.raw('OUT'), /Simplified fraction: 1\/2/);
  t.close();
});

test('slope coach finds gradient and intercept and identifies vertical lines', () => {
  const t = run('maths-linear-graph-slope', { X1: 1, Y1: 3, X2: 3, Y2: 7 });
  assert.match(t.raw('OUT'), /Gradient m = .* = 2/);
  assert.match(t.raw('OUT'), /Equation: y = 2x \+ 1/);
  t.set('X2', 1); t.click('BUILD');
  assert.match(t.raw('OUT'), /vertical line/);
  assert.match(t.raw('OUT'), /gradient is undefined/);
  t.close();
});

test('angle coach distinguishes supplementary, complementary and equal angles', () => {
  const t = run('maths-angle-relationships', { ANGLE: 40, REL: 'supplementary' });
  assert.match(t.raw('OUT'), /Required angle: 140°/);
  t.set('REL', 'complementary'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Required angle: 50°/);
  t.set('ANGLE', 100); t.click('BUILD');
  assert.match(t.text('STATUS'), /90° or less/);
  t.close();
});

test('triangle coach finds the missing angle and rejects impossible sums', () => {
  const t = run('maths-triangle-angle-sum', { A: 50, B: 60 });
  assert.match(t.raw('OUT'), /= 70°/);
  t.set('B', 150); t.click('BUILD');
  assert.match(t.text('STATUS'), /positive third angle/);
  t.close();
});

test('unit-circle coach handles quadrants, reference angles and axes', () => {
  const t = run('maths-unit-circle-trig', { ANGLE: 150 });
  assert.match(t.raw('OUT'), /Quadrant\/position: II/);
  assert.match(t.raw('OUT'), /Reference angle: 30°/);
  assert.match(t.raw('OUT'), /sin θ ≈ 0\.5/);
  t.set('ANGLE', 90); t.click('BUILD');
  assert.match(t.raw('OUT'), /axis \(positive y-axis\)/);
  t.close();
});

test('sequence coach detects arithmetic and geometric patterns without guessing', () => {
  const t = run('maths-sequence-pattern', { A: 2, B: 5, C: 8, RULE: 'auto' });
  assert.match(t.raw('OUT'), /Next term: 8 \+ 3 = 11/);
  t.set('A', 2); t.set('B', 4); t.set('C', 8); t.click('BUILD');
  assert.match(t.raw('OUT'), /Next term: 8 × 2 = 16/);
  t.set('A', 1); t.set('B', 2); t.set('C', 5); t.click('BUILD');
  assert.match(t.text('STATUS'), /unique pattern/);
  t.close();
});

test('exponent coach applies the selected law and validates the base', () => {
  const t = run('maths-exponent-law-check', { BASE: 2, M: 3, N: 4, OP: 'multiply' });
  assert.match(t.raw('OUT'), /Result: 2\^7 = 128/);
  t.set('OP', 'power'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Result: 2\^12 = 4096/);
  t.set('BASE', 0); t.click('BUILD');
  assert.match(t.text('STATUS'), /positive base/);
  t.close();
});

test('logarithm coach translates in both directions and checks the base', () => {
  const t = run('maths-logarithm-translation', { BASE: 2, VALUE: 8, MODE: 'exp-to-log' });
  assert.match(t.raw('OUT'), /log_2\(8\) = 3/);
  t.set('MODE', 'log-to-exp'); t.set('VALUE', 3); t.click('BUILD');
  assert.match(t.raw('OUT'), /2\^3 = 8/);
  t.set('BASE', 1); t.click('BUILD');
  assert.match(t.text('STATUS'), /not equal to 1/);
  t.close();
});

test('powers-of-i coach uses the four-step cycle including negative exponents', () => {
  const t = run('maths-complex-i-powers', { EXPONENT: 7 });
  assert.match(t.raw('OUT'), /Result: i\^7 = −i/);
  t.set('EXPONENT', -1); t.click('BUILD');
  assert.match(t.raw('OUT'), /Result: i\^-1 = −i/);
  t.set('EXPONENT', 1.5); t.click('BUILD');
  assert.match(t.text('STATUS'), /whole number/);
  t.close();
});

test('matrix coach shows every dot product and the resulting matrix', () => {
  const t = run('maths-matrix-multiplication', {});
  assert.match(t.raw('OUT'), /C11 = .* = 19/);
  assert.match(t.raw('OUT'), /Result: \[\[19, 22\], \[43, 50\]\]/);
  t.set('A11', ''); t.click('BUILD');
  assert.match(t.text('STATUS'), /A11 must be a valid number/);
  t.close();
});

test('derivative coach applies the power rule and evaluates at x', () => {
  const t = run('maths-derivative-rule', { A: 3, N: 2, C: 5, X: 2 });
  assert.match(t.raw('OUT'), /derivative is 6x/);
  assert.match(t.raw('OUT'), /At x = 2, the derivative is 12/);
  t.set('N', 0); t.click('BUILD');
  assert.match(t.raw('OUT'), /At x = 2, the derivative is 0/);
  t.close();
});

test('average coach compares mean and median with an outlier', () => {
  const t = run('maths-average-outlier-coach', { VALUES: '1, 2, 3, 100' });
  assert.match(t.raw('OUT'), /= 26\.5/);
  assert.match(t.raw('OUT'), /Median = 2\.5/);
  t.set('VALUES', '1, 2'); t.click('BUILD');
  assert.match(t.text('STATUS'), /between 3 and 7/);
  t.close();
});

test('probability coach distinguishes probability, odds and complement', () => {
  const t = run('maths-probability-odds', { FAV: 1, UNFAV: 3 });
  assert.match(t.raw('OUT'), /Probability = favourable \/ total = 1\/4/);
  assert.match(t.raw('OUT'), /Odds in favour = 1:3/);
  t.set('FAV', 0); t.set('UNFAV', 0); t.click('BUILD');
  assert.match(t.text('STATUS'), /at least one outcome/);
  t.close();
});

test('logic coach builds a complete truth table for the selected connective', () => {
  const t = run('maths-logic-truth-table', { CONNECTIVE: 'and' });
  assert.match(t.raw('OUT'), /P   Q   AND\(P, Q\)/);
  assert.match(t.raw('OUT'), /T   T   T/);
  t.set('CONNECTIVE', 'xor'); t.click('BUILD');
  assert.match(t.raw('OUT'), /T   F   T/);
  t.close();
});

test('unit coach checks families and shows dimensional analysis', () => {
  const t = run('maths-unit-conversion-reasoning', { VALUE: 2, FROM: 'km', TO: 'm' });
  assert.match(t.raw('OUT'), /Result: 2 km = 2000 m/);
  t.set('FROM', 'kg'); t.set('TO', 'g'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Result: 2 kg = 2000 g/);
  t.set('FROM', 'km'); t.set('TO', 'kg'); t.click('BUILD');
  assert.match(t.text('STATUS'), /same family/);
  t.close();
});

test('surds coach simplifies square factors before adding like terms', () => {
  const t = run('maths-surds-like-terms', { A: 2, R: 3, C: 5 });
  assert.match(t.raw('OUT'), /Result: 7√3/);
  t.set('R', 12); t.click('BUILD');
  assert.match(t.raw('OUT'), /Result: 14√3/);
  t.set('R', 0); t.click('BUILD');
  assert.match(t.text('STATUS'), /positive whole number/);
  t.close();
});
