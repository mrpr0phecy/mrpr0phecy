#!/usr/bin/env node
'use strict';
// Behaviour tests for the ten offline Global AI Unison cards.
// Run with: node --test scripts/tests/global-unison-tools.test.js
// jsdom is intentionally installed outside the repository (AGENTS.md §2).
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..', '..');
const CARDS = path.join(ROOT, 'cards');
let JSDOM;
try {
  ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom'));
} catch (_) {
  try { ({ JSDOM } = require('jsdom')); } catch (e) {
    console.log('NOTE: jsdom not installed — Global AI Unison tests skipped');
    process.exit(0);
  }
}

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
  for (const s of scripts) {
    const el = doc.createElement('script');
    Array.from(s.attributes).forEach(a => el.setAttribute(a.name, a.value));
    doc.getElementById('grid').appendChild(el);
    window.eval(s.textContent);
  }
  return {
    window, doc,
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

const tests = [];
function test(name, fn) { tests.push({ name, fn }); }

test('conductor: round times and finish use one UTC clock', () => {
  const t = mount('ai-unison-conductor');
  t.set('GOAL', 'Launch a test brief');
  t.set('ROSTER', 'London | researcher\nTokyo | reviewer');
  t.set('START', '2026-12-23T09:00');
  t.set('ROUND', '10'); t.set('ROUNDS', '2');
  t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /Start: 2026-12-23 09:00 UTC/);
  assert.match(out, /Finish: 2026-12-23 09:40 UTC/);
  assert.match(out, /1\.1.*London \/ researcher/);
  assert.match(out, /2\.2.*Tokyo \/ reviewer/);
  assert.match(out, /not evidence that remote agents received/);
});

test('beat clock: the same UTC instant is rendered in regional zones', () => {
  const t = mount('ai-unison-beat-clock');
  t.set('START', '2026-12-23T09:00'); t.set('DURATION', '60');
  t.set('REGIONS', 'London | Europe/London\nNew York | America/New_York\nTokyo | Asia/Tokyo');
  t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /London \(Europe\/London\):.*09:00 →.*10:00/);
  assert.match(out, /New York \(America\/New_York\):.*04:00 →.*05:00/);
  assert.match(out, /Tokyo \(Asia\/Tokyo\):.*18:00 →.*19:00/);
  assert.strictEqual(t.doc.querySelectorAll('#ai-unison-beat-clock-TIMELINE .u-row').length, 3);
});

test('wave planner: dependencies produce earliest starts and a correct makespan', () => {
  const t = mount('ai-unison-wave-planner');
  t.set('TASKS', 'A | 10 |\nB | 20 | A\nC | 5 |\nD | 10 | B, C');
  t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /Makespan: 40 minutes/);
  assert.match(out, /Wave 1 · A — 0–10 min/);
  assert.match(out, /Wave 2 · B — 10–30 min/);
  assert.match(out, /Wave 3 · D — 30–40 min/);
});

test('wave planner: cycles are rejected instead of hanging', () => {
  const t = mount('ai-unison-wave-planner');
  t.set('TASKS', 'A | 10 | B\nB | 10 | A');
  t.click('BUILD');
  assert.match(t.text('STATUS'), /cycle/i);
});

test('context sync: coverage is calculated from unique content words', () => {
  const t = mount('ai-unison-context-sync');
  t.set('CANONICAL', 'Alpha beta gamma delta');
  t.set('AGENT_A', 'alpha beta gamma'); t.set('AGENT_B', 'alpha');
  t.set('THRESHOLD', '75'); t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /Agent A: 75% lexical coverage/);
  assert.match(out, /Agent B: 25% lexical coverage/);
  assert.match(out, /Missing content words: delta/);
  assert.match(out, /Needs a shared-context pass/);
});

test('version matrix: self-reported drift is flagged without querying a model', () => {
  const t = mount('ai-unison-version-alignment');
  t.set('BASELINE', 'v2');
  t.set('AGENTS', 'London | researcher | v2 | en-GB\nTokyo | reviewer | v1 | ja-JP');
  t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /1 of 2 rows match the baseline string/);
  assert.match(out, /Tokyo \/ reviewer: v1 · ja-JP · REVIEW/);
  assert.match(out, /no model is queried|behaviour still needs testing/i);
});

test('drift checker: punctuation does not count, but numeric drift does', () => {
  const t = mount('ai-unison-drift-check');
  t.set('REFERENCE', 'The launch is ready at 17:00 UTC.');
  t.set('CANDIDATE', 'THE LAUNCH IS READY AT 17:00 UTC!');
  t.set('THRESHOLD', '90'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Lexical similarity: 100%/);
  assert.match(t.raw('OUT'), /Numeric tokens: match/);
  t.set('CANDIDATE', 'The launch is ready at 18:00 UTC');
  t.click('BUILD');
  assert.match(t.raw('OUT'), /Lexical similarity: 88%/);
  assert.match(t.raw('OUT'), /Numeric tokens: differ/);
  assert.match(t.raw('OUT'), /REVIEW:/);
});

test('relay: every agent gets one bounded turn and a loop guard', () => {
  const t = mount('ai-unison-relay');
  t.set('AGENTS', 'London | researcher\nTokyo | reviewer');
  t.set('TASK', 'Draft and review a brief'); t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /1\. London \/ researcher/);
  assert.match(out, /2\. Tokyo \/ reviewer/);
  assert.match(out, /LOOP GUARD: one pass per agent/);
  assert.match(out, /HUMAN REVIEW/);
});

test('pause and resume: duration and per-agent instructions are consistent', () => {
  const t = mount('ai-unison-pause-resume');
  t.set('PAUSED_AT', '2026-12-23T10:00'); t.set('RESUME_AT', '2026-12-23T10:15');
  t.set('AGENTS', 'London | researcher\nTokyo | reviewer'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Pause duration: 15 minutes/);
  assert.match(t.raw('OUT'), /London \/ researcher: preserve current output/);
  t.set('RESUME_AT', '2026-12-23T09:00'); t.click('BUILD');
  assert.match(t.text('STATUS'), /Resume must be at or after/);
});

test('readiness: weighted score and weakest link are reproducible', () => {
  const t = mount('ai-unison-readiness');
  t.click('BUILD');
  assert.match(t.text('SCORE'), /77\/100/);
  assert.match(t.raw('OUT'), /Weakest link: Handoff readiness \(60\/100\)/);
  ['CONTEXT', 'VERSIONS', 'HANDOFFS', 'TIMING'].forEach(id => t.set(id, '100'));
  t.click('BUILD');
  assert.match(t.text('SCORE'), /100\/100/);
  assert.match(t.raw('OUT'), /Ready for a rehearsal/);
});

test('rehearsal: the chorus is scripted, bounded and visible', () => {
  const t = mount('ai-unison-rehearsal');
  t.set('AGENTS', 'London | researcher\nTokyo | reviewer');
  t.set('ROUNDS', '2'); t.set('TONE', 'playful'); t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /SIMULATION: these contributions are templates/);
  assert.match(out, /ROUND 2/);
  assert.match(out, /London \/ researcher/);
  assert.match(out, /Tokyo \/ reviewer/);
  assert.match(out, /SYNC COMPLETE/);
  assert.strictEqual(t.doc.querySelectorAll('#ai-unison-rehearsal-CHORUS .u-voice').length, 4);
});

for (const t of tests) {
  try { t.fn(); console.log('ok — ' + t.name); }
  catch (e) { console.error('not ok — ' + t.name + '\n' + e.stack); process.exitCode = 1; }
}
