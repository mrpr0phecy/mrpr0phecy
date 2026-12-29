'use strict';
// Independent arithmetic regressions for two remaining high-consequence cards.
// Sources reviewed 2026-12-18:
// - QT correction equations are printed in tools/qtc-heart-interval-calculator.html
//   and can be cross-checked against Rabkin & Cheng, World Journal of Cardiology
//   (2015), PMID 26131336: https://pubmed.ncbi.nlm.nih.gov/26131336/ .
//   The equations are checked here as arithmetic only, not clinical interpretation.
// - UK statutory redundancy bands and the £751 weekly cap from 6 April 2026 are
//   GOV.UK: https://www.gov.uk/redundancy-your-rights/redundancy-pay .
//   Age 47 with 12 full years spans ages 35–46: 6 years at 1.5 weeks and 6 at
//   1 week = 15 weeks. Capped pay £751 gives £11,265.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); } catch (_) {
  try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; }
}
const skip = !JSDOM && 'jsdom is not installed (see AGENTS.md §2)';
const CARDS = path.join(__dirname, '..', '..', 'cards');
function mount(slug) {
  return new JSDOM(fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8'), { runScripts: 'dangerously' }).window;
}
function set(w, id, value) {
  const el = w.document.getElementById(id);
  assert.ok(el, `missing #${id}`);
  el.value = String(value);
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
  el.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function text(w, id) { return w.document.getElementById(id).textContent.replace(/\s+/g, ' ').trim(); }

test('QT correction results match independent 60 bpm and tachycardia vectors', { skip }, () => {
  const w = mount('qtc-heart-interval-calculator');
  set(w, 'qtcx-qt', 400); set(w, 'qtcx-hr', 60);
  let out = text(w, 'qtcx-out');
  assert.match(out, /RR interval1000 ms/);
  assert.match(out, /QTc Bazett400 ms/);
  assert.match(out, /QTc Fridericia400 ms/);
  // At 100 bpm: RR=.6 s; 360/sqrt(.6)=464.758 -> 465 ms;
  // 360/cuberoot(.6)=426.827 -> 427 ms.
  set(w, 'qtcx-qt', 360); set(w, 'qtcx-hr', 100);
  out = text(w, 'qtcx-out');
  assert.match(out, /RR interval600 ms/);
  assert.match(out, /QTc Bazett465 ms/);
  assert.match(out, /QTc Fridericia427 ms/);
  w.close();
});

test('redundancy pay uses age bands, service-year limit and the 2026/27 weekly cap', { skip }, () => {
  const w = mount('redundancy-notice-calculator');
  set(w, 'rnc-age', 47); set(w, 'rnc-years', 12); set(w, 'rnc-weekly', 800);
  assert.equal(text(w, 'rnc-res-weeks'), "15 weeks' pay · capped at £751/wk");
  assert.equal(text(w, 'rnc-res-pay'), '£11,265');
  assert.match(text(w, 'rnc-breakdown'), /6 year\(s\) aged 41\+ × 1\.5 weeks = 9 weeks/);
  assert.match(text(w, 'rnc-breakdown'), /6 year\(s\) aged 22–40 × 1 week = 6 weeks/);
  // 31 with 10 years spans 21–30: one 0.5-week year, then nine 1-week years.
  set(w, 'rnc-age', 31); set(w, 'rnc-years', 10); set(w, 'rnc-weekly', 500);
  assert.equal(text(w, 'rnc-res-weeks'), "9.5 weeks' pay");
  assert.equal(text(w, 'rnc-res-pay'), '£4,750');
  w.close();
});
