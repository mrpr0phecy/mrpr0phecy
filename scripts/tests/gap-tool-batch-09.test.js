'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }
const root = path.resolve(__dirname, '../..');
const slugs = [
  'misconception-question-diagnosis','worked-example-fading-planner','classroom-materials-quantity-estimator','learning-objective-assessment-alignment','lab-observation-claim-evidence-worksheet',
  'substitute-lesson-handover-planner','personal-knowledge-review-queue','tutoring-session-next-step-planner','teaching-activity-time-budget','learner-project-milestone-review',
  'social-profile-audience-review','family-tech-support-boundary-card','backup-restore-rehearsal-log','online-seller-verification-workflow','repair-part-compatibility-record',
  'event-material-reuse-planner','clothing-care-option-guide','household-low-waste-experiment-log','travel-disruption-contingency-card','garden-irrigation-observation-log'
];
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

test('ninth batch is registered in searchable discovery, routes, sitemap and API specs', () => {
  const cards = JSON.parse(read('cards/cards.json'));
  const list = read('tools.html'), sitemap = read('sitemap.xml');
  for (const slug of slugs) {
    assert.ok(cards.some(card => card.name === slug), `${slug} in catalogue`);
    assert.ok(list.includes(`data-slug="${slug}"`), `${slug} in crawlable list`);
    assert.ok(sitemap.includes(`/tool/${slug}.html`), `${slug} in sitemap`);
    assert.ok(fs.existsSync(path.join(root, `tool/${slug}.html`)), `${slug} standalone route`);
    assert.equal(JSON.parse(read(`api/tools/${slug}.json`)).slug, slug);
  }
});

test('ninth-batch tools are local-only, safely rendered and accessible', () => {
  for (const slug of slugs) {
    const card = read(`cards/${slug}.html`);
    assert.match(card, /not sent to a server or saved after refresh/, slug);
    assert.match(card, /createTextNode/, slug);
    assert.match(card, /aria-live="polite"/, slug);
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/, slug);
  }
});

async function calculate(slug, values) {
  const dom = new JSDOM(`<main>${read(`cards/${slug}.html`)}</main>`, {
    runScripts: 'dangerously', url: 'https://tools.test/cards/test.html'
  });
  const w = dom.window;
  for (const [label, value] of Object.entries(values)) {
    const field = [...w.document.querySelectorAll('[data-field]')].find(node => node.dataset.label === label);
    assert.ok(field, `${slug} includes ${label}`);
    field.value = value;
  }
  w.document.querySelector('form[data-form]').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  const result = w.document.querySelector('[data-entries] .computed')?.textContent || '';
  dom.window.close();
  return result;
}

test('materials, lesson-time and irrigation calculations validate inputs and show transparent outputs', async () => {
  assert.match(await calculate('classroom-materials-quantity-estimator', {
    'Number of groups': '5', 'Units needed per group': '12', 'Spare units to add': '8'
  }), /Plan for 68 units, including 8 spare/);
  assert.match(await calculate('teaching-activity-time-budget', {
    'Activity one minutes': '12', 'Activity two minutes': '15', 'Activity three minutes': '10',
    'Activity four minutes': '5', 'Time available minutes': '50'
  }), /42 minutes; 8 minutes remain/);
  assert.match(await calculate('garden-irrigation-observation-log', {
    'Collection volume (litres)': '6', 'Collection time (seconds)': '30',
    'Expected or previous flow (litres/min)': '10'
  }), /Measured flow: 12\.00 L\/min.*change vs reference: 20\.0%/);
  assert.match(await calculate('teaching-activity-time-budget', {
    'Activity one minutes': '20', 'Activity two minutes': '20', 'Activity three minutes': '20',
    'Activity four minutes': '0', 'Time available minutes': '50'
  }), /10 minutes over the available time/);
});
