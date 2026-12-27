#!/usr/bin/env node
'use strict';
// Behaviour coverage for the first twenty accessibility and classroom tools.
// Run with: node --test scripts/tests/accessibility-education-tools.test.js
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
const CARDS = path.join(ROOT, 'cards');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }

const SLUGS = [
  'accessible-error-recovery-map', 'screen-reader-landmark-inspector',
  'switch-access-dwell-planner', 'one-handed-target-layout-checker',
  'accessible-media-player-controls-planner', 'low-vision-reading-distance-planner',
  'screen-magnification-reflow-checker', 'reduced-motion-preference-auditor',
  'keyboard-shortcut-conflict-checker', 'accessible-table-header-checker',
  'concept-prerequisite-graph', 'assessment-blueprint-matrix',
  'misconception-distractor-workshop', 'revision-mistake-pattern-analyser',
  'lesson-reflection-evidence-log', 'small-group-rotation-scheduler',
  'assessment-moderation-consistency-checker', 'formative-item-quality-reviewer',
  'teacher-feedback-turnaround-planner', 'teacher-parent-conference-evidence-pack',
];

function mount(slug) {
  const html = fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="grid"></div></body></html>', {
    runScripts: 'outside-only', pretendToBeVisual: true,
    url: 'https://www.themostusefulsiteintheworld.com/',
    beforeParse(window) {
      window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      window.navigator.clipboard = { writeText: () => Promise.resolve() };
      window.URL.createObjectURL = () => 'blob:accessibility-education-test';
      window.URL.revokeObjectURL = () => {};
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
    window, doc,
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
    check(id, checked = true) {
      const el = this.$(id); el.checked = checked;
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    click(id) { this.$(id).click(); },
  };
}

function run(slug, values = {}) {
  const t = mount(slug);
  for (const [id, value] of Object.entries(values)) t.set(id, value);
  t.click('BUILD');
  return t;
}

const browserTest = (name, fn) => test(name, { skip: !JSDOM && 'jsdom is not installed (see AGENTS.md §2)' }, fn);

test('all twenty cards follow the repository instrument design contract', () => {
  for (const slug of SLUGS) {
    const html = fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8');
    const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
    assert.ok(css, slug + ' has scoped card CSS');
    assert.doesNotMatch(css, /#(?:67e8f9|fbbf24)|linear-gradient|min-height:40px|border-radius:(?:8|11|13)px/i, slug + ' retained a non-repository style');
    assert.match(css, /--ae-action:var\(--accent,#ffd700\)/, slug + ' action token');
    assert.match(css, /--ae-readout:var\(--readout,#d4af37\)/, slug + ' readout token');
    assert.match(css, /--ae-line:var\(--grey-soft,rgba\(85,85,85,\.82\)\)/, slug + ' structural grey token');
    assert.match(css, new RegExp(`#${slug}-root button\\{[^}]*min-height:44px`), slug + ' button target');
    assert.match(css, /font-family:var\(--ae-mono\)/, slug + ' instrument readout font');
    assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, slug + ' reduced motion');
    assert.match(css, /@media \(forced-colors:active\)/, slug + ' forced colours');
    assert.ok(html.includes(`id="${slug}-BUILD" aria-controls="${slug}-OUT"`), slug + ' build/output relationship');
  }
});

test('all twenty new cards are registered in their existing categories', () => {
  const cards = JSON.parse(fs.readFileSync(path.join(CARDS, 'cards.json'), 'utf8'));
  const found = cards.filter(card => SLUGS.includes(card.name));
  assert.equal(found.length, 20);
  for (const slug of SLUGS.slice(0, 10)) assert.equal(found.find(c => c.name === slug).category, 'Accessibility & Assistive Tools');
  for (const slug of SLUGS.slice(10)) assert.equal(found.find(c => c.name === slug).category, 'Education & Teaching');
});

browserTest('all twenty cards initialise offline with local reports and unique ids', () => {
  for (const slug of SLUGS) {
    const t = mount(slug);
    try {
      assert.ok(t.doc.getElementById(slug + '-root').getAttribute('data-ready'), slug);
      assert.ok(t.raw('OUT').length > 0, slug + ' did not initialise');
      const ids = Array.from(t.doc.querySelectorAll('[id]')).map(e => e.id);
      assert.strictEqual(ids.length, new Set(ids).size, slug + ' duplicate id');
    } finally { t.close(); }
  }
});

browserTest('error recovery map formats rows and rejects malformed input', () => {
  const t = run('accessible-error-recovery-map', { ERRORS: 'Name | Missing | Enter a name\nEmail | Invalid | Enter a complete address' });
  assert.match(t.raw('OUT'), /Field: Name[\s\S]*Recovery: Enter a name/);
  t.set('ERRORS', 'missing separators'); t.click('BUILD');
  assert.match(t.text('STATUS'), /field \| problem \| recovery/);
  t.close();
});

browserTest('landmark inspector finds structure without inserting the sample', () => {
  const t = run('screen-reader-landmark-inspector', { MARKUP: '<nav><a href="#x">X</a></nav><main id="x"><h1>Title</h1></main><main id="x">Duplicate</main>' });
  assert.match(t.raw('OUT'), /Navigation regions without an accessible name: 1/);
  assert.match(t.raw('OUT'), /Duplicate IDs: x/);
  assert.equal(t.doc.querySelector('#grid main'), null);
  t.close();
});

browserTest('switch planner calculates dwell and flags a narrow gap', () => {
  const t = run('switch-access-dwell-planner', { TARGETS: '4', DWELL: '1000', DISTANCE: '100', SPEED: '100', GAP: '4' });
  assert.match(t.raw('OUT'), /Total dwell time: 4.00 seconds/);
  assert.match(t.raw('OUT'), /Estimated movement time: 1.00 seconds/);
  assert.match(t.raw('OUT'), /below 8 px/);
  t.close();
});

browserTest('touch target checker accepts zero gap input and flags small targets', () => {
  const t = run('one-handed-target-layout-checker', { WIDTH: '20', HEIGHT: '24', GAP: '0', VIEWPORT: '360' });
  assert.match(t.raw('OUT'), /24 px planning guideline: not met/);
  assert.match(t.raw('OUT'), /Gap: 0 px; below 8 px/);
  t.close();
});

browserTest('media planner lists missing provisions and resets checkboxes correctly', () => {
  const t = mount('accessible-media-player-controls-planner');
  t.check('C1'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Provisions planned: 1 of 8/);
  assert.match(t.raw('OUT'), /Visible keyboard focus/);
  t.click('CLEAR');
  assert.equal(t.$('C1').checked, false);
  assert.equal(t.raw('OUT'), '');
  t.close();
});

browserTest('low vision planner flags contrast and estimated line overflow', () => {
  const t = run('low-vision-reading-distance-planner', { FONT: '12', LINE: '100', VIEWPORT: '300', CONTRAST: '3', DISTANCE: '50' });
  assert.match(t.raw('OUT'), /Font size is below the 16 px planning baseline/);
  assert.match(t.raw('OUT'), /Contrast ratio is below 4.5:1/);
  assert.match(t.raw('OUT'), /Estimated line width exceeds the viewport/);
  t.close();
});

browserTest('magnification planner calculates available CSS width', () => {
  const t = run('screen-magnification-reflow-checker', { VIEWPORT: '320', CONTENT: '800', ZOOM: '400', TEXT: '16' });
  assert.match(t.raw('OUT'), /approximately 80.0 CSS px/);
  assert.match(t.raw('OUT'), /horizontal scrolling may be needed/);
  t.close();
});

browserTest('reduced motion audit counts non-essential motion and open controls', () => {
  const t = mount('reduced-motion-preference-auditor');
  t.click('BUILD');
  assert.match(t.raw('OUT'), /Non-essential animations: 2/);
  assert.match(t.raw('OUT'), /STILL TO REVIEW/);
  t.close();
});

browserTest('shortcut checker reports duplicate shortcut and context pairs', () => {
  const t = run('keyboard-shortcut-conflict-checker');
  assert.match(t.raw('OUT'), /CONFLICTS/);
  assert.match(t.raw('OUT'), /Search vs Command palette/);
  t.close();
});

browserTest('table header checker flags missing scope and duplicate labels', () => {
  const t = run('accessible-table-header-checker', { HEADERS: 'Name | col | Ada\nName |  | Grace' });
  assert.match(t.raw('OUT'), /has no scope/);
  assert.match(t.raw('OUT'), /Duplicate header label: Name/);
  t.close();
});

browserTest('prerequisite graph produces an order and detects a cycle', () => {
  const t = run('concept-prerequisite-graph');
  assert.ok(t.raw('OUT').indexOf('1. Fractions') < t.raw('OUT').indexOf('2. Equivalent fractions'));
  t.set('CONCEPTS', 'A | B | 1\nB | A | 2'); t.click('BUILD');
  assert.match(t.raw('OUT'), /CIRCULAR DEPENDENCY/);
  t.close();
});

browserTest('assessment blueprint checks weights and item totals', () => {
  const t = run('assessment-blueprint-matrix', { TOTAL_ITEMS: '10', BLUEPRINT: 'A | 50 | 5 | Objective A\nB | 50 | 4 | Objective B' });
  assert.match(t.raw('OUT'), /Weights total 100%/);
  assert.match(t.raw('OUT'), /entered item count does not match the total/);
  t.close();
});

browserTest('distractor workshop creates options and an answer key', () => {
  const t = run('misconception-distractor-workshop');
  assert.match(t.raw('OUT'), /A. 3\/4/);
  assert.match(t.raw('OUT'), /Answer: A/);
  assert.match(t.raw('OUT'), /Misconception feedback/);
  t.close();
});

browserTest('revision analyser combines repeated topics and sorts by errors', () => {
  const t = run('revision-mistake-pattern-analyser', { ERRORS: 'Fractions | 2 | Counters\nDecimals | 1 | Number line\nFractions | 3 | Bar models' });
  assert.match(t.raw('OUT'), /Total recorded errors: 6/);
  assert.match(t.raw('OUT'), /1. Fractions \| 5 errors/);
  t.close();
});

browserTest('lesson reflection keeps evidence separate from interpretation', () => {
  const t = run('lesson-reflection-evidence-log', { EVIDENCE: 'Observed work', INTERPRETATION: 'Possible explanation' });
  assert.match(t.raw('OUT'), /OBSERVED EVIDENCE\nObserved work/);
  assert.match(t.raw('OUT'), /INTERPRETATION — HYPOTHESIS, NOT FACT\nPossible explanation/);
  t.close();
});

browserTest('rotation scheduler gives every group an activity in every round', () => {
  const t = run('small-group-rotation-scheduler', { GROUPS: 'A\nB', ACTIVITIES: 'Reading\nMaths', MINUTES: '10' });
  assert.match(t.raw('OUT'), /Round 1 \| 00:00–00:10/);
  assert.match(t.raw('OUT'), /A → Reading/);
  assert.match(t.raw('OUT'), /B → Maths/);
  assert.match(t.raw('OUT'), /Round 2[\s\S]*A → Maths[\s\S]*B → Reading/);
  t.close();
});

browserTest('moderation checker flags a difference over ten points', () => {
  const t = run('assessment-moderation-consistency-checker', { SCORES: 'A | 60 | 75\nB | 80 | 82' });
  assert.match(t.raw('OUT'), /Differences over 10 points: 1/);
  assert.match(t.raw('OUT'), /A \| A 60 \| B 75 \| average 67.5 \| difference 15 \| REVIEW/);
  t.close();
});

browserTest('item reviewer flags difficulty, discrimination and ambiguity', () => {
  const t = run('formative-item-quality-reviewer');
  assert.match(t.raw('OUT'), /Items with review flags: 2/);
  assert.match(t.raw('OUT'), /difficulty outside 0.2–0.8/);
  assert.match(t.raw('OUT'), /ambiguity marked yes/);
  t.close();
});

browserTest('feedback planner calculates working-day capacity', () => {
  const t = run('teacher-feedback-turnaround-planner', { SUBMITTED: '2026-12-21', DUE: '2026-12-23', ITEMS: '12', MIN_EACH: '8', DAILY: '60' });
  assert.match(t.raw('OUT'), /Working days from submission to return date \(weekends excluded\): 3/);
  assert.match(t.raw('OUT'), /Working days of feedback needed: 2/);
  assert.match(t.raw('OUT'), /workload fits/);
  t.close();
});

browserTest('conference pack requires evidence and keeps support actions visible', () => {
  const t = run('teacher-parent-conference-evidence-pack', { EVIDENCE: 'Two pieces of work', SUPPORT: 'Try a bar model' });
  assert.match(t.raw('OUT'), /EVIDENCE TO DISCUSS\nTwo pieces of work/);
  assert.match(t.raw('OUT'), /SUPPORT ACTIONS\nTry a bar model/);
  t.set('EVIDENCE', ''); t.click('BUILD');
  assert.match(t.text('STATUS'), /Evidence to discuss is required/);
  t.close();
});
