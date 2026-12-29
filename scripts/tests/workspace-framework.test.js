'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(require('path').join(__dirname, '..', '..', 'workspace-core.js'), 'utf8');

function harness() {
  const values = new Map();
  const document = {
    dispatchEvent() {},
    getElementById() { return null; },
    createElement() { return { style: {}, setAttribute() {}, appendChild() {}, remove() {} }; },
    body: { appendChild() {} }
  };
  const sandbox = {
    console,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    Buffer,
    setTimeout,
    clearTimeout,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    Promise,
    isFinite,
    parseInt,
    encodeURIComponent,
    decodeURIComponent,
    escape,
    unescape,
    document,
    location: { href: 'https://example.test/tool.html?card=bmi', pathname: '/tool.html', search: '?card=bmi' },
    navigator: { userAgent: 'test browser', language: 'en-GB', onLine: true },
    localStorage: {
      getItem(key) { return values.has(key) ? values.get(key) : null; },
      setItem(key, value) { values.set(key, String(value)); },
      removeItem(key) { values.delete(key); }
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(SOURCE, sandbox, { filename: 'workspace-core.js' });
  return { api: sandbox.mpWorkspace, sandbox, values };
}

function captureRoot() {
  const nodes = [
    { id: 'height', type: 'number', value: '175', disabled: false },
    { id: 'weight', type: 'number', value: '70', disabled: false },
    { id: 'notes', type: 'textarea', value: 'local note', disabled: false },
    { id: 'secret', type: 'password', value: 'do-not-capture', disabled: false },
    { id: 'upload', type: 'file', value: 'do-not-capture', disabled: false },
    { id: 'hidden', type: 'hidden', value: 'do-not-capture', disabled: false },
    { id: 'disabled', type: 'number', value: 'do-not-capture', disabled: true },
    { id: 'bmi-value', type: 'output', textContent: '22.9', value: null }
  ];
  return {
    querySelectorAll(selector) {
      if (selector === 'input[id], select[id], textarea[id]') return nodes.filter(n => ['number', 'textarea'].includes(n.type));
      if (selector === 'output, [data-output]') return nodes.filter(n => n.type === 'output');
      if (selector === '[id]') return nodes;
      return [];
    },
    contains(node) { return nodes.includes(node); }
  };
}

test('capture reads published inputs and outputs but excludes sensitive/control-only fields', () => {
  const { api } = harness();
  const spec = { title: 'BMI', inputs: [{ name: 'height', label: 'Height', unit: 'cm' }], outputs: [{ name: 'bmi-value', label: 'BMI', unit: 'kg/m²' }] };
  const session = api.capture(captureRoot(), 'bmi', spec);
  assert.deepEqual(Object.keys(session.inputs).sort(), ['height', 'notes', 'weight']);
  assert.equal(session.inputs.secret, undefined);
  assert.equal(session.inputs.upload, undefined);
  assert.equal(session.inputs.hidden, undefined);
  assert.equal(session.inputs.disabled, undefined);
  assert.equal(session.outputs['bmi-value'], '22.9');
  api.recordHistory(session);
  assert.equal(api.list('history').length, 1);
  assert.equal(api.list('journals').length, 1);
  assert.equal(api.list('journals')[0].outputs['bmi-value'], '22.9');
});

test('metadata and structured constraints use the generated positional contract', () => {
  const { api } = harness();
  const meta = api.metadata({ fields: ['slug', 'time', 'device', 'offline', 'review', 'updated'], tools: [
    ['bmi', '1–3 min', 'browser', 'ready', '2026-01-01', '2026-02-01'],
    ['remote', '15+ min', 'mobile', 'network', '', '2026-02-01']
  ], counts: { tools: 2 } });
  assert.equal(meta.map.bmi.time, '1–3 min');
  assert.equal(meta.map.bmi.updated, '2026-02-01');
  assert.equal(api.constraintMatches(meta.map.bmi, { time: '1–3 min', device: 'desktop', offline: 'ready' }), true);
  assert.equal(api.constraintMatches(meta.map.remote, { offline: 'ready' }), false);
  assert.equal(api.constraintMatches(null, {}), false);
});

test('preset and recipe URLs preserve bounded state without injecting reserved parameters', () => {
  const { api } = harness();
  const preset = api.savePreset('Everyday <setup>', 'bmi', { height: '175', 'not valid': 'discard' }, true);
  const presetURL = new URL(api.presetUrl(preset), 'https://example.test/');
  assert.equal(presetURL.searchParams.get('card'), 'bmi');
  assert.equal(presetURL.searchParams.get('height'), '175');
  assert.equal(presetURL.searchParams.get('not valid'), null);
  assert.equal(presetURL.searchParams.get('run'), '1');
  assert.equal(api.shareDecode(presetURL.searchParams.get('preset')).name, 'Everyday <setup>');
  const journey = { name: 'Two steps', steps: [{ slug: 'bmi', fills: { height: '175' } }, { slug: 'bmr', fills: {} }] };
  const recipeURL = new URL(api.journeyUrl(journey, 1, { weight: '70' }), 'https://example.test/');
  assert.equal(recipeURL.searchParams.get('card'), 'bmr');
  assert.equal(recipeURL.searchParams.get('step'), '2');
  assert.equal(recipeURL.searchParams.get('weight'), '70');
  assert.equal(api.parseRecipe(recipeURL.searchParams.get('recipe')).steps.length, 2);
  assert.equal(api.parseRecipe('not-a-recipe'), null);
});

test('share cards escape untrusted titles and outputs and remain self-contained', () => {
  const { api } = harness();
  const session = { slug: 'bmi', title: '<img src=x onerror=alert(1)>', at: '2026-12-23T00:00:00Z', inputs: { height: '175' }, outputs: { result: '<script>alert(2)</script>' } };
  const html = api.shareCardHTML(session, { outputs: [{ name: 'result', label: 'Result' }] });
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(!html.includes('<img src=x'));
  assert.ok(!html.includes('<script>alert'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('&lt;img src=x'));
  assert.ok(!/(?:src|href)=["']https?:/i.test(html));
  const record = api.recordShareCard(session, { updated: '2026-01-01' });
  assert.equal(record.slug, 'bmi');
  assert.equal(api.list('shareCards').length, 1);
});

test('range series and published derivation steps produce honest numeric/unit output', () => {
  const { api } = harness();
  assert.deepEqual(Array.from(api.rangeSeries(100, 200, 3)), ['100', '150', '200']);
  assert.deepEqual(Array.from(api.rangeSeries(200, 100, 3)), []);
  assert.equal(api.rangeSeries(1, 2, 99).length, 5);
  const chain = api.unitChain({ inputs: { a: '2' }, outputs: { b: '4' } }, {
    steps: [{ label: 'Double', value: '2 × 2', unit: 'm' }, { label: 'Halve', value: '4 ÷ 2', unit: 'm' }],
    outputs: [{ name: 'b', label: 'Result', unit: 'm' }]
  });
  assert.equal(chain[0].unit, 'm');
  assert.equal(chain[1].label, 'Halve');
  assert.equal(chain.at(-1).unit, 'm');
});

test('freshness distinguishes source review from spec update and flags ageing review', () => {
  const { api } = harness();
  assert.equal(api.freshness('2025-12-23', '2026-12-23').stale, true);
  assert.match(api.freshness('2026-01-01', '2026-12-23', 'updated').label, /^Spec updated/);
  assert.doesNotMatch(api.freshness('2026-01-01', '2026-12-23', 'updated').label, /^Reviewed/);
  assert.equal(api.freshness('', '2026-12-23').ageDays, null);
});

test('outcome metrics measure open to explicit export, not a capture event', () => {
  const { api } = harness();
  api.put('insights', { id: 'open-1', slug: 'bmi', type: 'open', at: '2026-12-23T10:00:00Z' });
  api.put('insights', { id: 'capture-not-outcome', slug: 'bmi', type: 'capture', at: '2026-12-23T10:01:00Z' });
  assert.equal(api.outcomeMetrics().length, 0);
  api.put('insights', { id: 'export-1', slug: 'bmi', type: 'export', at: '2026-12-23T10:02:00Z' });
  const metrics = api.outcomeMetrics();
  assert.equal(metrics.length, 1);
  assert.equal(metrics[0].samples, 1);
  assert.equal(metrics[0].averageMs, 120000);
});

test('observed ranges accept numeric displays but never coerce labels or placeholders to zero', () => {
  const { api } = harness();
  assert.equal(api.outputNumber('0'), 0);
  assert.equal(api.outputNumber('£1,234.50'), 1234.5);
  assert.equal(api.outputNumber('22.9%'), 22.9);
  assert.equal(api.outputNumber('−2.5'), -2.5);
  for (const value of ['', '—', 'not numeric', 'result: 4', '22.9 kg/m²', '1,2']) {
    assert.ok(Number.isNaN(api.outputNumber(value)), value + ' must not contribute to a numeric range');
  }
});

test('receipts and explanations preserve assumptions and distinguish source review from spec update', () => {
  const { api } = harness();
  const session = {
    slug: 'bmi', title: 'BMI', at: '2026-12-23T00:00:00Z',
    inputs: { height: '175' }, outputs: { result: '22.9' },
    assumptions: ['Visitor entered height and weight.']
  };
  const spec = {
    inputs: [{ name: 'height', label: 'Height', unit: 'cm' }],
    outputs: [{ name: 'result', label: 'BMI' }],
    assumptions: ['Informational screening estimate only.'],
    reviewed: '2026-01-01', updated: '2026-02-01',
    sources: [{ title: 'Published method source' }]
  };
  const receipt = api.receiptText(session, spec);
  assert.match(receipt, /Assumptions[\s\S]*Visitor entered height and weight/);
  assert.match(receipt, /Source review: Reviewed 2026-01-01/);
  assert.match(receipt, /Spec update: Spec updated 2026-02-01/);
  assert.match(receipt, /not a source review/);
  assert.match(receipt, /Sources: Published method source/);
  const saved = api.recordReceipt(session, spec);
  assert.equal(saved.reviewed, '2026-01-01');
  assert.equal(saved.assumptions.length, 2);
  const missing = api.receiptText({ ...session, assumptions: [] }, { updated: '2026-02-01' });
  assert.match(missing, /no separate assumptions were published or captured/);
  assert.match(missing, /Source review: not published/);
  assert.match(missing, /Sources: not published in the API spec/);
  assert.doesNotMatch(missing, /Source review: Spec updated/);
});

test('workspace export includes journals, share cards and toolbox; import merges safely', () => {
  const first = harness();
  first.sandbox.localStorage.setItem('mp.toolbox.v1', JSON.stringify({ tools: ['bmi', 'not valid'] }));
  first.api.savePreset('Preset', 'bmi', { height: '175' });
  first.api.recordJournal({ slug: 'bmi', title: 'BMI', inputs: { height: '175' }, outputs: { result: '22.9' } });
  first.api.recordShareCard({ slug: 'bmi', title: 'BMI', inputs: {}, outputs: { result: '22.9' } }, {});
  const bundle = first.api.exportBundle();
  assert.deepEqual(Array.from(bundle.toolbox), ['bmi', 'not valid']);
  assert.equal(bundle.data.journals.length, 1);
  assert.equal(bundle.data.shareCards.length, 1);
  const second = harness();
  const counts = second.api.importBundle(JSON.stringify(bundle), { toolbox: true });
  assert.equal(counts.presets, 1);
  assert.equal(counts.journals, 1);
  assert.equal(counts.shareCards, 1);
  assert.equal(second.api.list('presets').length, 1);
  assert.equal(second.api.importBundle(JSON.stringify(bundle), { toolbox: false }).presets, 0);
  assert.throws(() => second.api.importBundle('{"format":"other"}'), /Unsupported/);
});
