'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const ROOT = path.resolve(__dirname, '../..');
const SITE = 'https://www.themostusefulsiteintheworld.com';

function renderFixtures(fixtures) {
  const python = `
import importlib.util, json, sys
module_spec = importlib.util.spec_from_file_location('fullpages', sys.argv[1])
module = importlib.util.module_from_spec(module_spec)
module_spec.loader.exec_module(module)
fixtures = json.loads(sys.argv[2])
print(json.dumps([{
    'panel': module.learning_panel(item['spec'], item['slug']),
    'example': module.learning_example(item['spec'], item['slug'])
} for item in fixtures], ensure_ascii=False))
`;
  const output = execFileSync('python3', ['-c', python,
    path.join(ROOT, 'scripts', 'build-tool-fullpages.py'), JSON.stringify(fixtures)],
  { cwd: ROOT, encoding: 'utf8' });
  return JSON.parse(output);
}

const fixtures = [
  { slug: 'bmi', spec: {
    formula: 'BMI = kg ÷ m²\n<18.5 <img src=x onerror=alert(1)>',
    prefill: { example: `${SITE}/tool.html?card=bmi&bmi-weight=70&run=1` }
  } },
  { slug: 'mortgage', spec: { formula: 'Payment = principal × rate' } },
  { slug: 'unit-converter', spec: {
    formula: 'Interactive converter. Enter values above.',
    prefill: { example: `${SITE}/tool.html?t=unit-converter&from=km&run=1` }
  } },
  { slug: 'placeholder', spec: { formula: 'Interactive card. Enter values above.' } },
  { slug: 'external', spec: { prefill: { example: 'https://outside.example/tool.html?card=external' } } },
  { slug: 'mismatch', spec: {
    formula: 'Useful formula',
    prefill: { example: `${SITE}/tool.html?card=other` }
  } },
  { slug: 'duplicate', spec: {
    prefill: { example: `${SITE}/tool.html?card=duplicate&card=other` }
  } },
  { slug: 'scheme', spec: { prefill: { example: 'javascript:alert(1)' } } },
  { slug: 'malformed', spec: { formula: { unexpected: true }, prefill: 'not an object' } }
];
const rendered = renderFixtures(fixtures);

test('canonical learning panels escape formulas and preserve worked-example state', () => {
  const panel = rendered[0].panel;
  assert.match(panel, /<details class="tool-learning tp-learn">/);
  assert.match(panel, /BMI = kg ÷ m²\n&lt;18\.5 &lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(panel, /<img/);
  assert.match(panel, /href="\.\.\/tool\.html\?card=bmi&amp;bmi-weight=70&amp;run=1"/);
  assert.match(panel, /Formula or method and a worked example/);
});

test('formula-only and example-only specs get accurate native panels', () => {
  assert.match(rendered[1].panel, /Formula or method/);
  assert.doesNotMatch(rendered[1].panel, /tp-example/);
  assert.match(rendered[1].panel, /<span class="tp-learn-hint">Formula or method<\/span>/);
  assert.doesNotMatch(rendered[2].panel, /Formula or method<\/h2>/);
  assert.match(rendered[2].panel, /href="\.\.\/tool\.html\?card=unit-converter&amp;from=km&amp;run=1"/);
  assert.match(rendered[2].panel, /<span class="tp-learn-hint">Ready-made example<\/span>/);
});

test('placeholder or malformed formulas produce no empty learning panel', () => {
  assert.equal(rendered[3].panel, '');
  assert.equal(rendered[3].example, '');
  assert.equal(rendered[8].panel, '');
  assert.equal(rendered[8].example, '');
});

test('only same-site, same-tool HTTPS examples become links', () => {
  for (const index of [4, 6, 7]) {
    assert.equal(rendered[index].panel, '', `unsafe fixture ${index} must not render`);
    assert.equal(rendered[index].example, '');
  }
  assert.match(rendered[5].panel, /Useful formula/);
  assert.doesNotMatch(rendered[5].panel, /tp-example/);
  assert.equal(rendered[5].example, '');
});

test('all generated canonical pages use the shared learning assets and safe slots', () => {
  const version = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')
    .match(/CACHE_VERSION\s*=\s*'v(\d+)-/)[1];
  const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards', 'cards.json'), 'utf8'));
  for (const { name } of cards) {
    const html = fs.readFileSync(path.join(ROOT, 'tool', `${name}.html`), 'utf8');
    assert(html.includes(`<link rel="stylesheet" href="../tool-learning.css?v=${version}">`), name);
    assert(html.includes(`<div class="tool-learning tp-current-actions" data-toolbox-row="${name}">`), `${name}: current-tool save slot`);
    assert(!html.includes('<p class="tp-formula">Interactive'), `${name}: placeholder formula rendered`);
  }
  const learningCss = fs.readFileSync(path.join(ROOT, 'tool-learning.css'), 'utf8');
  assert(learningCss.includes('content:"+ Save to toolbox"'));
  assert(learningCss.includes('content:"✓ Saved"'));
  const bmi = fs.readFileSync(path.join(ROOT, 'tool', 'bmi.html'), 'utf8');
  assert(bmi.includes('<details class="tool-learning tp-learn">'));
  assert(bmi.includes('BMI = weight(kg) ÷ height(m)²'));
  assert(bmi.includes('href="../tool.html?card=bmi&amp;'));
});
