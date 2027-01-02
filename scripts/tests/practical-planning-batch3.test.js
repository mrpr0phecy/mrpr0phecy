#!/usr/bin/env node
'use strict';
// Offline behaviour, validation, and local-signing coverage for practical batch 3.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { test } = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const browserTest = (name, fn) => test(name, { skip: !JSDOM && 'jsdom is not installed (see AGENTS.md §2)' }, fn);

function mount(slug, { values = {}, webCrypto = false } = {}) {
  const networkCalls = [];
  const dom = new JSDOM('<!doctype html><body>' + fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8') + '</body>', {
    runScripts: 'dangerously', url: 'https://practical.test/', pretendToBeVisual: true,
    beforeParse(window) {
      window.navigator.clipboard = { writeText: () => Promise.resolve() };
      window.URL.createObjectURL = () => 'blob:practical-test';
      window.URL.revokeObjectURL = () => {};
      window.HTMLAnchorElement.prototype.click = function () {};
      window.fetch = (...args) => { networkCalls.push(args); return Promise.reject(new Error('unexpected network call')); };
      window.TextEncoder = TextEncoder;
      if (webCrypto) {
        Object.defineProperty(window, 'crypto', { configurable: true, value: { subtle: {
          importKey: async (_format, keyData) => ({ keyData }),
          sign: async (algorithm, key, data) => {
            assert.equal(algorithm, 'HMAC');
            const digest = createHmac('sha256', Buffer.from(key.keyData)).update(Buffer.from(data)).digest();
            return digest.buffer.slice(digest.byteOffset, digest.byteOffset + digest.byteLength);
          },
        } } });
      }
    },
  });
  const { window } = dom;
  const { document } = window;
  for (const [key, value] of Object.entries(values)) {
    const control = document.querySelector(`#${slug}-root [data-key="${key}"]`);
    assert.ok(control, `${slug}: missing ${key} control`);
    control.value = value;
  }
  return {
    dom, window, document, networkCalls,
    submit() { document.querySelector(`#${slug}-root form`).dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })); },
    output() { return document.getElementById(slug + '-output').textContent; },
    status() { return document.getElementById(slug + '-status').textContent; },
    close() { window.close(); },
  };
}

function invalid(slug, values, message) {
  const card = mount(slug, { values });
  try {
    card.submit();
    assert.equal(card.output().trim(), '', `${slug}: invalid input produced a plan`);
    assert.match(card.status(), message, `${slug}: wrong validation message`);
    assert.equal(card.networkCalls.length, 0, `${slug}: invalid input made a network call`);
  } finally { card.close(); }
}

browserTest('Batch 3 arithmetic and export formats retain their inputs and caveats', () => {
  const nps = mount('nps-survey-analyzer');
  try {
    nps.submit();
    assert.match(nps.output(), /Responses: 3 · promoters: 2 · passives: 0 · detractors: 1/);
    assert.match(nps.output(), /NPS: 33 · average score: 7\.67/);
    assert.match(nps.output(), /Need more help/);
    assert.match(nps.output(), /not proof of satisfaction/);
  } finally { nps.close(); }

  const tokens = mount('design-token-exporter', { values: { format: 'json' } });
  try {
    tokens.submit();
    assert.match(tokens.output(), /"color\.primary"/);
    assert.match(tokens.output(), /"value": "#ffd700"/);
    assert.match(tokens.output(), /Review names and values/);
  } finally { tokens.close(); }

  const fonts = mount('font-pairing-readability-preview', { values: { foreground: '#000000', background: '#ffffff' } });
  try {
    fonts.submit();
    assert.match(fonts.output(), /Contrast estimate: 21\.00:1/);
    assert.match(fonts.output(), /Screen estimates only/);
  } finally { fonts.close(); }
});

browserTest('Batch 3 invalid rows and impossible layouts are rejected without output', () => {
  const cases = [
    ['font-pairing-readability-preview', { bodySize: '2' }, /at least 8/],
    ['iconography-consistency-checker', { icons: 'home | 0 | 24 | 24 | outline | Navigation' }, /at least 0\.5/],
    ['layout-density-tester', { viewport: '200', columns: '4', gap: '200', padding: '0' }, /no usable column width/],
    ['print-css-preview', { pageWidth: '100', margin: '60' }, /no printable area/],
    ['design-critique-facilitator', { feedback: 'Observation | goal' }, /expected 4 pipe-separated fields/],
    ['user-testing-script-generator', { tasks: ' | success | follow-up' }, /task and success criterion are required/],
    ['content-inventory-planner', { entries: 'Page | Owner | 2026-02-30 | active | no' }, /real date/],
    ['customer-interview-guide', { questions: ' | why | follow-up' }, /is empty/],
    ['market-research-notebook', { entries: 'Source | 2026-02-30 | Hypothesis | evidence | high | next' }, /real date/],
    ['competitor-tracker', { entries: 'Co | Feature | price | position | 2026-02-30 | source' }, /real date/],
    ['customer-feedback-themes', { entries: 'Feedback | theme | negative | 1.5 | quote' }, /whole number/],
    ['nps-survey-analyzer', { responses: 'A | 11 | comment' }, /at most 10/],
    ['user-research-repository', { artifacts: 'Artifact | notes | Sam | 2026-02-30 | local | finding' }, /real date/],
    ['http-request-replayer', { requests: 'FETCH | /products | 200 | 200 | 20' }, /unsupported method/],
    ['http-request-replayer', { requests: 'GET | https://example.test | 200 | 200 | 20' }, /path must start with/],
    ['webhook-tester', { payload: '{not json}' }, /valid JSON/],
  ];
  for (const [slug, values, message] of cases) invalid(slug, values, message);
});

browserTest('Batch 3 heuristic findings stay visible instead of claiming certification', () => {
  const email = mount('email-accessibility-audit');
  try {
    email.submit();
    assert.match(email.output(), /missing alt text: 1/);
    assert.match(email.output(), /Add meaningful alt text/);
    assert.match(email.output(), /test with email clients and assistive technology/);
  } finally { email.close(); }

  const graph = mount('graphql-explorer', { values: { query: 'query { product(id: "123") { id missing } }' } });
  try {
    graph.submit();
    assert.match(graph.output(), /Field missing is not present on Product/);
    assert.match(graph.output(), /No endpoint was called/);
    assert.equal(graph.networkCalls.length, 0);
  } finally { graph.close(); }

  const http = mount('http-request-replayer');
  try {
    http.submit();
    assert.match(http.output(), /mock 500, delay 40 ms — FAILURE/);
    assert.match(http.output(), /No live request was sent/);
    assert.equal(http.networkCalls.length, 0);
  } finally { http.close(); }
});

browserTest('webhook signs the exact payload locally and never sends it', async () => {
  const card = mount('webhook-tester', { webCrypto: true });
  try {
    card.submit();
    await new Promise(resolve => setTimeout(resolve, 40));
    const expected = createHmac('sha256', 'local-test-secret').update('{"event":"order.created","id":123}').digest('hex');
    assert.match(card.output(), new RegExp(expected));
    assert.match(card.output(), /Valid JSON; 34 characters; not sent anywhere/);
    assert.match(card.status(), /Plan created/);
    assert.ok(card.window.localStorage.getItem('mp.practical.webhook-tester.v1'));
    assert.equal(card.networkCalls.length, 0);
  } finally { card.close(); }

  const withoutCrypto = mount('webhook-tester');
  try {
    withoutCrypto.submit();
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(withoutCrypto.output().trim(), '');
    assert.match(withoutCrypto.status(), /Web Crypto is unavailable/);
    assert.equal(withoutCrypto.networkCalls.length, 0);
  } finally { withoutCrypto.close(); }
});

browserTest('offline API cards contain no live request implementation', () => {
  for (const slug of ['http-request-replayer', 'webhook-tester', 'graphql-explorer']) {
    const html = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
    assert.doesNotMatch(html, /\bfetch\s*\(/, slug + ' fetch');
    assert.doesNotMatch(html, /\bXMLHttpRequest\b/, slug + ' XHR');
    assert.match(html, /Privacy and scope/);
  }
});
