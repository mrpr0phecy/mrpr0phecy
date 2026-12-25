#!/usr/bin/env node
'use strict';
// Behaviour tests for the condition-support tools.
//
//   node --test scripts/tests/condition-support-tools.test.js
//
// scripts/test-card.js already proves each card mounts without throwing. These
// tests drive the real source and assert what the visitor actually gets: the
// clock arithmetic in the dyspraxia plan, the sort order of the speaking map,
// the day-scoped persistence of the orientation board, and the numbers behind
// the colour-blindness comparison. A card can mount cleanly and still be wrong
// — the plan can drift a minute, the map can sort ascending, the board can
// survive into tomorrow — and none of that shows up as an error.
//
// Needs jsdom, installed OUTSIDE the workspace (AGENTS.md §2):
//   mkdir -p /tmp/tenv && cd /tmp/tenv && npm i jsdom
// Skipped with a NOTE (not a failure) when jsdom is absent.
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..', '..');
const CARDS = path.join(ROOT, 'cards');

let JSDOM;
try {
  ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom'));
} catch (_) {
  try {
    ({ JSDOM } = require('jsdom'));
  } catch (e) {
    console.log('NOTE: jsdom not installed — condition-support tool tests skipped');
    console.log('      install with: mkdir -p /tmp/tenv && cd /tmp/tenv && npm i jsdom');
    process.exit(0);
  }
}

const SHELL = `<!doctype html><html><head><meta charset="utf-8"></head><body><div id="grid"></div></body></html>`;

// Mount a card the way tool.html does. `opts.store` lets a test mount the same
// card twice against one localStorage, which is the only way to see the
// orientation board's "kept for today, gone tomorrow" behaviour.
function mount(slug, opts = {}) {
  const html = fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8');
  const store = opts.store || {};
  const spoken = [];
  const dom = new JSDOM(SHELL, {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    url: 'https://www.themostusefulsiteintheworld.com/',
    beforeParse(window) {
      window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      window.navigator.clipboard = { writeText: () => Promise.resolve() };
      const ls = {
        getItem: k => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: k => { delete store[k]; },
        clear: () => { for (const k of Object.keys(store)) delete store[k]; },
        get length() { return Object.keys(store).length; },
      };
      Object.defineProperty(window, 'localStorage', { value: ls, configurable: true });
      // A tool page always has the voice system. The card must speak through
      // it, and this records what it asked for so the test can check.
      window.__spoken = spoken;
      window.__stopped = 0;
      window.VoiceSystem = {
        __shim: true,
        provider: 'local',
        ready: () => Promise.resolve(window.VoiceSystem),
        speak: (text, o) => { spoken.push({ text: String(text == null ? '' : text), opts: o || {} }); return Promise.resolve(0); },
        stop: () => { window.__stopped += 1; }, pause: () => {}, resume: () => {},
        open: () => {}, close: () => {}, readPage: () => Promise.resolve(0),
        voices: () => Promise.resolve([]), refreshVoices: () => Promise.resolve([]),
        on: () => () => {}, off: () => {},
        isSpeaking: () => false, isPaused: () => false,
        configure: p => p || {}, saveKey: () => {}, setProvider: () => {},
        settings: {}, speaking: false, paused: false,
        util: {
          personas: [], persona: () => null, normalise: t => t, segments: t => [t],
          cleanPageText: t => t, rankVoices: l => l, voiceQuality: () => 0, clamp: v => v,
          intToWords: String, ordinalWords: String, validateManifest: () => true,
          wavFromPcm: () => new ArrayBuffer(0), workerSource: () => '',
          providers: () => ['local', 'device'], localCacheName: () => '',
          localManifestUrl: () => '', prepareLocal: () => Promise.resolve(),
          disposeLocal: () => {}, localBroken: () => false, lastFailure: () => null,
          SEGMENT_MAX: 1
        }
      };
    },
  });
  const { window } = dom;
  const doc = window.document;
  const host = doc.getElementById('grid');

  const parsed = new window.DOMParser().parseFromString(html, 'text/html');
  const scripts = Array.from(parsed.querySelectorAll('script'));
  scripts.forEach(s => s.remove());
  const wrapper = doc.createElement('div');
  wrapper.innerHTML = parsed.body.innerHTML;
  host.appendChild(wrapper);

  for (const s of scripts) {
    const el = doc.createElement('script');
    Array.from(s.attributes).forEach(a => el.setAttribute(a.name, a.value));
    host.appendChild(el);
    Object.defineProperty(doc, 'currentScript', { value: el, configurable: true });
    window.eval(s.textContent);
  }

  return {
    window, doc, store, spoken,
    get stopped() { return window.__stopped; },
    $: id => doc.getElementById(slug + '-' + id),
    text: id => (doc.getElementById(slug + '-' + id).textContent || '').replace(/\s+/g, ' ').trim(),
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

// ------------------------------------------------------------ dyspraxia plan
test('dyspraxia-everyday-planner: the clock arithmetic adds up', () => {
  const t = mount('dyspraxia-everyday-planner');
  t.set('TASK', 'drink');
  t.set('START', '08:00');
  t.set('TIME', '30');
  t.click('BUILD');

  const out = t.text('OUT');
  assert.match(out, /Plan for: Make a hot drink/, 'names the chosen task');
  assert.match(out, /starting at 08:00/, 'states the start');
  assert.match(out, /You have 30 minutes/, 'states the budget');
  assert.match(out, /Get ready tonight/, 'the prep list is in the plan');

  // Each step reads "1. 08:00 — Fill the kettle (1 min)". Pull the times and
  // the durations out of the printed plan and walk the clock forward.
  const re = /(\d{2}:\d{2}) — ([^()]+?) \((\d+) min\)/g;
  const steps = Array.from(out.matchAll(re));
  assert.ok(steps.length >= 8, `expected the eight drink steps, got ${steps.length}`);

  let mins = 8 * 60;
  const toMin = s => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  for (const s of steps) {
    assert.strictEqual(toMin(s[1]), mins,
      `step at ${s[1]} should follow the previous step's duration`);
    mins += Number(s[3]);
  }
  const total = mins - 8 * 60;
  assert.match(out, new RegExp(`about ${total} minutes`), 'the stated total matches the steps');
  assert.match(out, new RegExp(`${Math.max(5, Math.round(30 * 0.2))}-minute buffer`),
    'the buffer is 20% of the budget, at least 5 minutes');
});

test('dyspraxia-everyday-planner: the day plan keeps a running total', () => {
  const t = mount('dyspraxia-everyday-planner');
  t.set('TASK', 'drink'); t.set('START', '08:00'); t.set('TIME', '30');
  t.click('ADD');
  t.set('TASK', 'dressed'); t.set('TIME', '45');
  t.click('ADD');
  const day = t.text('DAY');
  assert.match(day, /Make a hot drink/, 'first task listed');
  assert.match(day, /Get dressed/, 'second task listed');
  assert.match(t.text('STATUS'), /2 task\(s\)/, 'the count is reported');
  assert.match(day, /Your day so far: about \d+ minutes/, 'a running total is reported');
});

test('dyspraxia-everyday-planner: the plan is read through the voice system', () => {
  const t = mount('dyspraxia-everyday-planner');
  t.set('TASK', 'drink'); t.set('START', '08:00'); t.set('TIME', '30');
  t.click('READ');
  assert.strictEqual(t.spoken.length, 1, 'one utterance was requested');
  assert.match(t.spoken[0].text, /Plan for: Make a hot drink/, 'the plan was read');
  assert.ok(t.spoken[0].opts.rate < 1, `it asked for a slow rate, got ${t.spoken[0].opts.rate}`);
});

// ------------------------------------------------------------- stammer map
test('stammer-fluency-coach: the map sorts hardest first and ticks off', () => {
  const t = mount('stammer-fluency-coach');
  t.set('SIT', 'Answering the phone'); t.set('DIFF', '3'); t.click('ADDSIT');
  t.set('SIT', 'Ordering a coffee'); t.set('DIFF', '8'); t.click('ADDSIT');
  t.set('SIT', 'Speaking in a meeting'); t.set('DIFF', '6'); t.click('ADDSIT');

  const map = t.text('MAP');
  const coffee = map.indexOf('Ordering a coffee');
  const meeting = map.indexOf('Speaking in a meeting');
  const phone = map.indexOf('Answering the phone');
  assert.ok(coffee >= 0 && meeting >= 0 && phone >= 0, 'all three situations are listed');
  assert.ok(coffee < meeting && meeting < phone,
    `hardest first: coffee(8) before meeting(6) before phone(3), got ${coffee}/${meeting}/${phone}`);
  assert.match(map, /3 situation\(s\)\. 0 practised this week\. Hardest: Ordering a coffee\./,
    'the summary names the hardest');

  const btn = Array.from(t.doc.querySelectorAll('#stammer-fluency-coach-MAP button'))
    .find(b => /Mark as practised/.test(b.textContent));
  assert.ok(btn, 'there is a mark-as-practised control');
  btn.click();
  assert.match(t.text('MAP'), /1 practised this week/, 'the tick is counted');
});

test('stammer-fluency-coach: the pulse and the techniques work', () => {
  const t = mount('stammer-fluency-coach');
  t.set('SENTENCE', 'I would like a cup of tea, please.');
  t.click('TIPB');
  assert.match(t.text('TIPBOX'), /Gentle onset/, 'the default technique is shown');

  t.click('BEAT');
  assert.strictEqual(t.text('BEAT'), '● Pulse on', 'the pulse announces it is on');
  t.click('STOPBEAT');
  assert.strictEqual(t.text('BEAT'), '▶ Start the slow pulse', 'the pulse can be stopped');
});

test('stammer-fluency-coach: a speak control goes through the voice system', () => {
  const t = mount('stammer-fluency-coach');
  t.set('SENTENCE', 'I would like a cup of tea, please.');
  t.click('READS');
  assert.strictEqual(t.spoken.length, 1, 'one utterance was requested');
  assert.match(t.spoken[0].text, /cup of tea/, 'the card read its own sentence');
  assert.ok(typeof t.spoken[0].opts.rate === 'number', 'the rate travelled with it');
});

// ------------------------------------------------------- orientation board
test('dementia-daily-orientation: the board shows the day and what was filled in', () => {
  const t = mount('dementia-daily-orientation');
  const day = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  t.set('NAME', 'Margaret');
  t.set('PLACE', 'At home, on Smith Street');
  t.set('TODAY', 'A quiet day at home');
  t.set('VISIT', 'Sarah at two o’clock');
  t.set('MEAL', 'Soup for lunch, fish for tea');
  t.click('SHOW');

  // The board is a stack of key/value rows; textContent concatenates them
  // without a separator, so read the rows as the browser lays them out.
  const rows = Array.from(t.doc.querySelectorAll('#dementia-daily-orientation-BOARD .acc-row'))
    .map(r => Array.from(r.children).map(c => c.textContent.trim()).join(' = '));
  const flat = rows.join(' | ');
  assert.ok(rows.length >= 6, `the board has a row per filled field, got ${rows.length}`);
  assert.ok(rows.some(r => /^Today is = /.test(r) && r.indexOf(day) >= 0),
    `the board opens with today's date (${day})`);
  assert.ok(rows.includes('This is = Margaret'), 'the person is named');
  assert.ok(rows.includes('You are = At home, on Smith Street'), 'the place is shown');
  assert.ok(rows.includes('Today = A quiet day at home'), 'the day is shown');
  assert.ok(rows.includes('Coming to see you = Sarah at two o’clock'), 'the visitor is shown');
  assert.ok(rows.includes('For tea = Soup for lunch, fish for tea'), 'the meal is shown');
  assert.ok(flat.length > 0);
});

test('dementia-daily-orientation: the board is kept for today and restored', () => {
  const store = {};
  const first = mount('dementia-daily-orientation', { store });
  first.set('NAME', 'Margaret');
  first.set('PLACE', 'At home');
  first.click('SHOW');
  assert.ok(store['orientation-board-v1'], 'the board is written to localStorage');

  const saved = JSON.parse(store['orientation-board-v1']);
  const pad = n => String(n).padStart(2, '0');
  const now = new Date();
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  assert.strictEqual(saved.day, stamp, 'the board is stamped with today, not a raw Date');
  assert.strictEqual(saved.PLACE, 'At home', 'the place is in the saved board');

  // A second visit on the same day restores it without retyping.
  const second = mount('dementia-daily-orientation', { store });
  assert.strictEqual(second.$('PLACE').value, 'At home', 'the place came back');
  assert.strictEqual(second.$('NAME').value, 'Margaret', 'the name came back');
  assert.ok(second.text('BOARD').indexOf('At home') >= 0, 'the restored board shows it');
});

test('dementia-daily-orientation: a board from another day is not shown', () => {
  const pad = n => String(n).padStart(2, '0');
  const yesterday = new Date(Date.now() - 86400000);
  const store = {
    'orientation-board-v1': JSON.stringify({
      day: `${yesterday.getFullYear()}-${pad(yesterday.getMonth() + 1)}-${pad(yesterday.getDate())}`,
      PLACE: 'A old place', NAME: 'An old name'
    })
  };
  const t = mount('dementia-daily-orientation', { store });
  assert.notStrictEqual(t.$('PLACE').value, 'A old place', 'yesterday’s board is not restored');
  assert.match(t.text('BOARD'), /Fill in the boxes/, 'the board starts empty');
});

test('dementia-daily-orientation: clearing empties the fields and the board', () => {
  const t = mount('dementia-daily-orientation');
  t.set('NAME', 'Margaret');
  t.set('PLACE', 'At home');
  t.click('SHOW');
  t.window.confirm = () => true;
  t.click('CLEAR');
  assert.strictEqual(t.$('NAME').value, '', 'the name field is empty');
  assert.strictEqual(t.$('PLACE').value, '', 'the place field is empty');
  assert.match(t.text('BOARD'), /Fill in the boxes/, 'the board is back to its prompt');
});

// ------------------------------------------------------- colour blindness
test('colour-blindness-viewer: the pair comparison reports real numbers', () => {
  const t = mount('colour-blindness-viewer');
  t.set('A', '#c0392b');
  t.set('B', '#27ae60');
  t.click('PAIR');
  const out = t.text('PAIROUT');
  assert.match(out, /#c0392b/, 'the first colour is echoed');
  assert.match(out, /#27ae60/, 'the second colour is echoed');
  // Pinned numbers: they come from the linear-light matrices, so a change to
  // the maths — or a silent revert to raw sRGB — fails here.
  assert.match(out, /normal colour vision, they are 200 apart/, 'the normal-vision distance is pinned');
  assert.match(out, /Protanopia \(no red cones\): \d+ apart/, 'protanopia is reported');
  assert.match(out, /Deuteranopia \(no green cones\): \d+ apart/, 'deuteranopia is reported');
  assert.match(out, /Tritanopia \(no blue cones\): \d+ apart/, 'tritanopia is reported');
  assert.match(out, /Achromatopsia \(no colour at all\): \d+ apart/, 'achromatopsia is reported');
  assert.match(out, /brightness/i, 'brightness is reported separately');
});

test('colour-blindness-viewer: three-digit hex and bad input are handled', () => {
  const t = mount('colour-blindness-viewer');
  t.set('A', '#f00');
  t.set('B', '#00f');
  t.click('PAIR');
  assert.match(t.text('PAIROUT'), /#ff0000/, 'three-digit shorthand is expanded');
  assert.match(t.text('PAIROUT'), /#0000ff/, 'the second shorthand too');

  t.set('A', 'not-a-colour');
  t.click('PAIR');
  assert.match(t.text('STATUS'), /#rrggbb/, 'bad input is refused with guidance');
});

test('colour-blindness-viewer: the read-aloud goes through the voice system', () => {
  const t = mount('colour-blindness-viewer');
  t.set('A', '#c0392b');
  t.set('B', '#27ae60');
  t.click('PAIR');
  t.click('READC');
  assert.strictEqual(t.spoken.length, 1, 'one utterance was requested');
  assert.match(t.spoken[0].text, /normal colour vision/, 'the comparison was read');
});

// ------------------------------------------------------------- voice routing
// The gate (scripts/check-card-voice.py) forbids a card from touching the
// platform speech API. This is the behavioural half: it proves the cards added
// in the last two batches actually speak through the layer, with the language
// and rate they promise.
test('the accessibility cards speak through window.VoiceSystem with their language', () => {
  const cards = [
    ['say-the-time', 'SAYTIME', null],
    ['money-reader', 'SAY', ['AMT', '12.50']],
    ['medication-label-reader', 'SAY', ['LABEL', 'Take one tablet with food.']],
  ];
  for (const [slug, button, fill] of cards) {
    const t = mount(slug);
    if (fill) t.set(fill[0], fill[1]);
    t.click(button);
    assert.ok(t.spoken.length >= 1, `${slug} asked the voice system to speak`);
    assert.strictEqual(t.spoken[0].opts.lang, 'en-GB', `${slug} said which language it wanted`);
  }
});

test('a language card sends its own language, not English', () => {
  const t = mount('japanese-romaji-converter');
  const input = t.doc.getElementById('romaji-input-text');
  input.value = 'konnichiwa';
  input.dispatchEvent(new t.window.Event('input', { bubbles: true }));
  t.doc.getElementById('romaji-speak-btn').click();
  assert.strictEqual(t.spoken.length, 1, 'the speak button asked for speech');
  assert.strictEqual(t.spoken[0].opts.lang, 'ja-JP',
    'the Japanese card asked for a Japanese voice');
});

// A card's status line is the only feedback it has. All twenty-four cards
// generated from the shared shell looked for `#slug-status` while the element
// carries `id="STATUS"`, so every message was silently dropped and a screen
// reader heard nothing. Pin it on the cards that report the most.
test('a card writes its feedback to its status line', () => {
  const cases = [
    ['dyspraxia-everyday-planner', (t) => { t.set('TIME', '30'); t.click('BUILD'); }, /Plan built/],
    ['colour-blindness-viewer', (t) => { t.set('A', '#c0392b'); t.set('B', '#27ae60'); t.click('PAIR'); }, /Comparison done/],
    ['stammer-fluency-coach', (t) => { t.set('SIT', 'Answering the phone'); t.set('DIFF', '5'); t.click('ADDSIT'); }, /Added/],
  ];
  for (const [slug, act, expected] of cases) {
    const t = mount(slug);
    act(t);
    assert.match(t.text('STATUS'), expected, `${slug} put its message on the status line`);
  }
});

// Every card that can speak must be able to stop. The accessibility batch had
// a Stop button; the later batches did not, so the only way to halt playback
// was the floating Listen control on the other side of the page.
test('every generated card that speaks has a working Stop button', () => {
  const slugs = [
    'say-the-time', 'number-speaker', 'spell-it-aloud', 'easy-read-aloud',
    'word-by-word-reader', 'instruction-steps', 'money-reader', 'appointment-aloud',
    'phone-number-reader', 'medication-label-reader',
    'carer-contingency-plan', 'benefit-appeal-letter', 'domestic-abuse-safety-plan',
    'bereavement-checklist', 'ehcp-send-plan', 'bladder-bowel-diary', 'seizure-diary',
    'blood-glucose-log', 'peak-flow-asthma-log', 'pacing-energy-planner',
    'dyspraxia-everyday-planner', 'stammer-fluency-coach', 'dementia-daily-orientation',
    'colour-blindness-viewer',
  ];
  for (const slug of slugs) {
    const t = mount(slug);
    const stop = t.doc.getElementById(slug + '-STOP');
    assert.ok(stop, `${slug} carries a Stop button`);
    assert.strictEqual(stop.getAttribute('type'), 'button', `${slug}'s Stop is a real button`);
    assert.strictEqual(t.stopped, 0, `${slug} had not stopped yet`);
    stop.click();
    assert.strictEqual(t.stopped, 1, `${slug}'s Stop called VoiceSystem.stop()`);
  }
});

// ------------------------------------------------------------------- runner
let failed = 0;
for (const { name, fn } of tests) {
  try {
    fn();
    console.log(`  ok   ${name}`);
  } catch (e) {
    failed += 1;
    console.log(`  FAIL ${name}`);
    console.log(`       ${(e.message || String(e)).split('\n')[0]}`);
  }
}
console.log(`\n${failed ? 'FAILED' : 'PASSED'} — ${tests.length - failed}/${tests.length} condition-support tests`);
process.exit(failed ? 1 : 0);
