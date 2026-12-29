#!/usr/bin/env node
'use strict';
// Integration and local behaviour coverage for the three practical-planning batches.
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
const BATCH1 = [
  'flowchart-studio', 'ergonomic-workstation-planner', 'standing-desk-micro-movement-coach',
  'home-office-acoustic-softening-planner', 'notification-budget-planner',
  'context-switch-cost-visualizer', 'decision-outcome-journal', 'weekly-reset-ritual-builder',
  'job-application-follow-up-tracker', 'performance-review-evidence-ledger',
  'professional-feedback-request-generator', 'team-retro-facilitator',
  'device-sale-transfer-checklist', 'old-phone-secure-wipe-guide', 'lost-device-response-checklist',
  'digital-legacy-inventory', 'noise-sensitivity-trip-planner', 'smell-sensitivity-environment-audit',
  'light-sensitivity-workspace-audit', 'accessible-travel-itinerary',
];
const BATCH2 = [
  'photo-dedup-storage-triage', 'caregiver-appointment-day-planner', 'health-record-export-checklist',
  'cold-snap-home-readiness', 'pollen-allergy-day-planner', 'accessible-recreation-planner',
  'quiet-space-finder', 'false-friend-explorer', 'pronoun-context-trainer', 'homophone-context-quiz',
  'etymology-timeline', 'sign-language-glossary-builder', 'dialect-variation-explorer',
  'minimal-pairs-trainer', 'code-switching-context-planner', 'content-warning-generator',
  'audience-adaptation-lab', 'reader-response-question-journal', 'dialogue-accent-guide',
  'print-proofing-simulator',
];
const BATCH3 = [
  'design-token-exporter', 'font-pairing-readability-preview', 'iconography-consistency-checker',
  'layout-density-tester', 'print-css-preview', 'email-accessibility-audit',
  'design-critique-facilitator', 'user-testing-script-generator', 'information-architecture-mapper',
  'content-inventory-planner', 'swot-canvas', 'customer-interview-guide', 'market-research-notebook',
  'competitor-tracker', 'customer-feedback-themes', 'nps-survey-analyzer', 'user-research-repository',
  'http-request-replayer', 'webhook-tester', 'graphql-explorer',
];
const SLUGS = [...BATCH1, ...BATCH2, ...BATCH3];
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const browserTest = (name, fn) => test(name, { skip: !JSDOM && 'jsdom is not installed (see AGENTS.md §2)' }, fn);

function mount(slug) {
  const dom = new JSDOM('<!doctype html><body>' + fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8') + '</body>', {
    runScripts: 'dangerously', url: 'https://practical.test/', pretendToBeVisual: true,
    beforeParse(window) {
      window.navigator.clipboard = { writeText: () => Promise.resolve() };
      window.URL.createObjectURL = () => 'blob:practical-test';
      window.URL.revokeObjectURL = () => {};
      window.HTMLAnchorElement.prototype.click = function () {};
    },
  });
  return dom;
}

function submit(dom, slug) {
  const document = dom.window.document;
  document.querySelector(`#${slug}-root form`).dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
}

test('all sixty practical cards are registered with generated surfaces', () => {
  const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards', 'cards.json'), 'utf8'));
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const directory = fs.readFileSync(path.join(ROOT, 'tools.html'), 'utf8');
  assert.equal(SLUGS.length, 60);
  assert.equal(new Set(SLUGS).size, 60);
  for (const slug of SLUGS) {
    const entry = catalogue.find(card => card.name === slug);
    assert.ok(entry, slug + ' catalogue entry');
    assert.ok(entry.category, slug + ' category');
    assert.ok(fs.existsSync(path.join(ROOT, 'cards', slug + '.html')), slug + ' fragment');
    assert.ok(fs.existsSync(path.join(ROOT, 'tool', slug + '.html')), slug + ' full page');
    assert.ok(fs.existsSync(path.join(ROOT, 'api', 'tools', slug + '.json')), slug + ' API spec');
    assert.ok(directory.includes(slug), slug + ' directory link');
    assert.ok(sitemap.includes('/tool/' + slug + '.html'), slug + ' sitemap URL');
    const fragment = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
    assert.match(fragment, /localStorage/);
    assert.match(fragment, /Download \.txt/);
    assert.match(fragment, /Privacy and scope/);
  }
});

test('health and local-file limitations remain explicit', () => {
  for (const slug of ['caregiver-appointment-day-planner', 'health-record-export-checklist', 'pollen-allergy-day-planner']) {
    const html = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
    assert.match(html, /not medical advice/i, slug);
  }
  const photo = fs.readFileSync(path.join(ROOT, 'cards', 'photo-dedup-storage-triage.html'), 'utf8');
  assert.match(photo, /not uploaded/i);
  assert.match(photo, /not confirmed duplicates/i);
});

browserTest('all text-based practical cards create and save a local plan', () => {
  // Photo input needs file/canvas APIs; Web Crypto is absent from jsdom and
  // has its own deterministic adapter test in practical-planning-batch3.test.js.
  for (const slug of SLUGS.filter(slug => !['photo-dedup-storage-triage', 'webhook-tester'].includes(slug))) {
    const dom = mount(slug);
    try {
      submit(dom, slug);
      const document = dom.window.document;
      assert.ok(document.getElementById(slug + '-output').textContent.trim(), slug + ' output');
      assert.match(document.getElementById(slug + '-status').textContent, /Plan created/, slug + ' status');
      assert.ok(dom.window.localStorage.getItem(`mp.practical.${slug}.v1`), slug + ' draft');
    } finally { dom.window.close(); }
  }
});

browserTest('photo comparison separates exact duplicates from perceptual candidates', async () => {
  const slug = 'photo-dedup-storage-triage';
  const dom = mount(slug);
  const { window } = dom;
  const { document } = window;
  const file = (name, bytes) => ({ name, size: bytes.length, buffer: new Uint8Array(bytes).buffer });
  const files = [file('a.png', [1, 2, 3]), file('b.png', [1, 2, 3]), file('c.png', [9, 8, 7])];
  window.FileReader = class {
    readAsArrayBuffer(input) { this.result = input.buffer; setTimeout(() => this.onload(), 0); }
  };
  window.createImageBitmap = async input => ({ width: 8, height: 8, close() {} });
  window.HTMLCanvasElement.prototype.getContext = function () {
    return { drawImage() {}, getImageData() {
      const data = new Uint8ClampedArray(64 * 4);
      for (let i = 0; i < 64; i += 1) { data[i * 4] = 120; data[i * 4 + 1] = 120; data[i * 4 + 2] = 120; data[i * 4 + 3] = 255; }
      return { data };
    } };
  };
  const input = document.querySelector(`#${slug}-root input[type=file]`);
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  try {
    submit(dom, slug);
    await new Promise(resolve => setTimeout(resolve, 40));
    const output = document.getElementById(slug + '-output').textContent;
    assert.match(output, /2 exact-byte group\(s\)/);
    assert.match(output, /2 perceptual review pair\(s\)/);
    assert.match(output, /exact group E1/);
    assert.match(output, /not confirmed duplicates/);
  } finally { dom.window.close(); }
});
