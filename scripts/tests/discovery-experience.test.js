'use strict';

// Discovery and learning regressions. These tests deliberately use the real
// pages, rather than a second copy of their markup, so a stale count or a
// broken goal link fails with the page that shipped it.

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }

const ROOT = path.resolve(__dirname, '..', '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const USE_CASE = read('use-case.html');
const LEARNING = read('guides/learning-paths.html');
const CARDS = JSON.parse(read('cards/cards.json'));
const cardSlugs = new Set(CARDS.map(card => card.name));

function inlineScripts(html) {
  const scripts = [];
  const pattern = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = pattern.exec(html))) {
    if (/\bsrc\s*=/.test(match[1]) || /application\/ld\+json/.test(match[1])) continue;
    if (match[2].trim()) scripts.push(match[2]);
  }
  return scripts;
}

function domFor(html, url) {
  return new JSDOM(html, {
    url,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
}

function runScript(dom, marker) {
  const script = inlineScripts(dom.window.document.documentElement.outerHTML).find(code => code.includes(marker));
  assert.ok(script, `inline script containing ${marker} exists`);
  dom.window.eval(script);
}

function visibleGoals(document) {
  return Array.from(document.querySelectorAll('#goal-list .case'))
    .filter(item => !item.hidden)
    .map(item => item.id);
}

test('the goal directory has accurate counts, real destinations and useful fallbacks', () => {
  const blocks = Array.from(USE_CASE.matchAll(/<div class="case"[^>]*>([\s\S]*?)<\/div><\/div>/g));
  assert.equal(blocks.length, 35, 'the advertised situation count is real');
  assert.match(USE_CASE, /Tools by use case · 35 situations/);
  const ids = Array.from(USE_CASE.matchAll(/\bid="([^"]+)"/g), match => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'IDs are unique');

  for (const match of blocks) {
    const block = match[1];
    const links = Array.from(block.matchAll(/<a class="pill" href="tool\/([^"]+)\.html">/g), link => link[1]);
    const label = block.match(/<span class="count">(\d+) tools?<\/span>/);
    assert.ok(label, 'every goal has a count');
    assert.equal(Number(label[1]), links.length, 'count matches the actual recommendations');
    assert.ok(links.length > 0, 'every goal has at least one tool');
    for (const slug of links) {
      assert.ok(cardSlugs.has(slug), `${slug} is in the catalogue`);
      assert.ok(fs.existsSync(path.join(ROOT, 'tool', `${slug}.html`)), `${slug} has a tool page`);
    }
  }

  const mortgage = blocks.find(match => match[0].includes('id="goal-mortgage"'))[1];
  assert.doesNotMatch(mortgage, /differential-equations|magnetic-eddy-current-brake/);
  assert.match(mortgage, /mortgage-affordability-calculator/);
  const passwords = blocks.find(match => match[0].includes('id="goal-secrets"'))[1];
  assert.match(passwords, /password-strength-checker/);
  assert.doesNotMatch(passwords, /llm-prompt-token-counter/);
  assert.match(USE_CASE, /<form action="tools\.html" method="get" class="goal-search-form">/);
  assert.match(USE_CASE, /id="goal-travel"/);
  assert.match(USE_CASE, /id="goal-career"/);
  assert.match(USE_CASE, /id="goal-home"/);
  assert.match(USE_CASE, /id="goal-car"/);
});

test('goal search filters locally, handles empty results, and keeps its form fallback', () => {
  const dom = domFor(USE_CASE, 'https://home.test/use-case.html?q=mortgage');
  try {
    const { window } = dom;
    const { document } = window;
    // Without evaluating the enhancement, every goal and the directory form
    // remain available to a no-JavaScript visitor.
    assert.equal(document.querySelectorAll('#goal-list .case:not([hidden])').length, 35);
    assert.equal(document.querySelector('.goal-search-form').getAttribute('action'), 'tools.html');
    runScript(dom, 'goalSearch');
    assert.deepEqual(visibleGoals(document), ['goal-mortgage']);

    const input = document.getElementById('goalSearch');
    input.value = 'JSON';
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
    assert.ok(visibleGoals(document).includes('goal-code'));
    assert.match(document.getElementById('goalCount').textContent, /of 35 situations match/);

    input.value = 'take home';
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
    assert.deepEqual(visibleGoals(document), ['goal-salary', 'goal-career']);
    input.value = 'car';
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
    assert.ok(visibleGoals(document).includes('goal-car'));
    assert.ok(!visibleGoals(document).includes('goal-career'), 'car does not substring-match career');

    input.value = 'no-such-goal-xyz';
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
    assert.deepEqual(visibleGoals(document), []);
    assert.equal(document.getElementById('goalEmpty').hidden, false);

    document.getElementById('goalClear').click();
    assert.equal(visibleGoals(document).length, 35);
    assert.equal(document.getElementById('goalEmpty').hidden, true);
    const submit = new window.Event('submit', { bubbles: true, cancelable: true });
    document.querySelector('.goal-search-form').dispatchEvent(submit);
    assert.equal(submit.defaultPrevented, true, 'enhanced submit does not reload the page');
  } finally { dom.window.close(); }
});

test('the homepage starts goal discovery and retains the learning-path route', () => {
  const home = read('index.html');
  assert.match(home, /<a href="use-case\.html">Start with a goal<\/a>/);
  assert.match(home, /<a href="guides\/learning-paths\.html"[^>]*>Learning paths<\/a>/);
});

test('learning paths expose six optional, local-only completion controls', () => {
  const paths = Array.from(LEARNING.matchAll(/<article class="path"[^>]*>/g));
  assert.equal(paths.length, 6);
  assert.equal((LEARNING.match(/data-path-complete=/g) || []).length, 6);
  assert.match(LEARNING, /class="learning-progress"[^>]*hidden/);
  assert.match(LEARNING, /tmusitw:learning-path-progress:v1/);
  assert.doesNotMatch(LEARNING.match(/<script>([\s\S]*?)<\/script>/g).join('\n'), /fetch\s*\(|XMLHttpRequest|sendBeacon/);
});

test('learning progress persists, restores and resets without a server', () => {
  const url = 'https://home.test/guides/learning-paths.html';
  const first = domFor(LEARNING, url);
  try {
    const { window } = first;
    const { document } = window;
    runScript(first, 'pathSearch');
    runScript(first, 'storageKey');
    const panel = document.querySelector('.learning-progress');
    const button = document.querySelector('[data-path-complete="money"]');
    assert.equal(panel.hidden, false);
    assert.equal(button.hidden, false);
    assert.equal(document.getElementById('progressReset').disabled, true);

    button.click();
    assert.equal(button.getAttribute('aria-pressed'), 'true');
    assert.equal(button.textContent, 'Completed ✓');
    assert.match(document.getElementById('progressText').textContent, /^1 of 6 paths complete/);
    const saved = window.localStorage.getItem('tmusitw:learning-path-progress:v1');
    assert.deepEqual(JSON.parse(saved), { paths: ['money'] });

    const second = domFor(LEARNING, url);
    try {
      second.window.localStorage.setItem('tmusitw:learning-path-progress:v1', saved);
      runScript(second, 'storageKey');
      assert.equal(second.window.document.querySelector('[data-path-complete="money"]').getAttribute('aria-pressed'), 'true');
      assert.match(second.window.document.getElementById('progressText').textContent, /^1 of 6 paths complete/);
      second.window.document.getElementById('progressReset').click();
      assert.match(second.window.document.getElementById('progressText').textContent, /^0 of 6 paths complete/);
      assert.deepEqual(JSON.parse(second.window.localStorage.getItem('tmusitw:learning-path-progress:v1')), { paths: [] });
    } finally { second.window.close(); }
  } finally { first.window.close(); }
});

test('learning progress remains usable when browser storage is unavailable', () => {
  const dom = domFor(LEARNING, 'https://home.test/guides/learning-paths.html');
  try {
    Object.defineProperty(dom.window, 'localStorage', {
      configurable: true,
      get() { throw new Error('storage disabled'); },
    });
    runScript(dom, 'storageKey');
    const button = dom.window.document.querySelector('[data-path-complete="money"]');
    button.click();
    assert.equal(button.getAttribute('aria-pressed'), 'true');
    assert.match(dom.window.document.getElementById('progressText').textContent, /saved for this visit only/);
  } finally { dom.window.close(); }
});
