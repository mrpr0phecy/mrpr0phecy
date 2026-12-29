'use strict';
// Additional quality-lead vectors for cards not covered by the older accuracy
// suites. Expected values are calculated from the stated unit definitions or
// formula, not copied from the card output. Run with:
//   node --test scripts/tests/quality-lead-tools.test.js
// These tests deliberately do not approve clinical classifications or advice;
// those are audited separately in QUALITY.csv and scripts/quality-probe.js.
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
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function mount(slug) {
  const html = '<div class="card">' + fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8') + '</div>';
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/'
  });
  const w = dom.window;
  w.HTMLElement.prototype.scrollIntoView = function () {};
  return w;
}
function input(w, id, value) {
  const e = w.document.getElementById(id);
  assert.ok(e, 'no #' + id);
  e.value = String(value);
  e.dispatchEvent(new w.Event('input', { bubbles: true }));
  e.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function text(w, id) {
  const e = w.document.getElementById(id);
  assert.ok(e, 'no #' + id);
  return e.textContent.replace(/\s+/g, ' ').trim();
}
function close(w) { w.close(); }

test('liquid converter keeps UK and US pints/gallons distinct and rejects NaN output', { skip }, () => {
  const w = mount('gallons-litres-pints-converter');
  try {
    assert.equal(w.document.getElementById('glpt-ukpt').value, '1.7598'); // 1 / 0.56826125
    assert.equal(w.document.getElementById('glpt-usgal').value, '0.2642'); // 1 / 3.785411784
    input(w, 'glpt-ukgal', 1);
    assert.equal(w.document.getElementById('glpt-l').value, '4.5461');
    assert.equal(w.document.getElementById('glpt-ml').value, '4546.1');
    input(w, 'glpt-uspt', 1);
    assert.equal(w.document.getElementById('glpt-l').value, '0.4732');
    assert.equal(w.document.getElementById('glpt-ml').value, '473.2');
    input(w, 'glpt-l', 'not-a-number'); // number input sanitises this to blank
    assert.equal(w.document.getElementById('glpt-l').value, '');
    assert.match(text(w, 'glpt-out'), /Enter a valid/);
    assert.equal(w.document.getElementById('glpt-ml').value, '');
    assert.equal(w.document.getElementById('glpt-l').getAttribute('aria-invalid'), 'true');
    input(w, 'glpt-l', -1);
    assert.match(text(w, 'glpt-out'), /Enter a valid/);
    input(w, 'glpt-l', 0);
    assert.match(text(w, 'glpt-out'), /^0 ml/);
    input(w, 'glpt-ml', 1000);
    assert.equal(w.document.getElementById('glpt-l').value, '1');
    assert.equal(w.document.getElementById('glpt-l').hasAttribute('aria-invalid'), false);
  } finally { close(w); }
});

test('stone converter uses the exact avoirdupois pound and handles zero', { skip }, () => {
  const w = mount('stone-pounds-kg-weight-converter');
  try {
    input(w, 'stkg-kg', 79.83225712); // 176 lb × 0.45359237 kg
    assert.equal(w.document.getElementById('stkg-st').value, '12');
    assert.equal(w.document.getElementById('stkg-lb').value, '8');
    assert.equal(w.document.getElementById('stkg-totlb').value, '176');
    input(w, 'stkg-kg', 0);
    assert.match(text(w, 'stkg-out'), /^0 st 0 lb\s+=\s+0 kg\s+=\s+0 lb$/);
    input(w, 'stkg-kg', 'not-a-number');
    assert.equal(w.document.getElementById('stkg-kg').value, '');
    assert.match(text(w, 'stkg-out'), /Enter valid/);
    assert.equal(w.document.getElementById('stkg-totlb').value, '');
    assert.equal(w.document.getElementById('stkg-kg').getAttribute('aria-invalid'), 'true');
    input(w, 'stkg-st', 1);
    assert.match(text(w, 'stkg-out'), /stone and pounds/); // companion lb is blank
    input(w, 'stkg-lb', 0);
    assert.match(text(w, 'stkg-out'), /^1 st 0 lb/);
    input(w, 'stkg-totlb', 0);
    assert.match(text(w, 'stkg-out'), /^0 st 0 lb/);
    assert.equal(w.document.getElementById('stkg-kg').hasAttribute('aria-invalid'), false);
  } finally { close(w); }
});

test('temperature converter checks freezing, body temperature and absolute zero', { skip }, () => {
  const w = mount('celsius-fahrenheit-kelvin-converter');
  try {
    input(w, 'tmpk-c', 0);
    assert.equal(w.document.getElementById('tmpk-f').value, '32');
    assert.equal(w.document.getElementById('tmpk-k').value, '273.15');
    input(w, 'tmpk-f', 98.6);
    assert.equal(w.document.getElementById('tmpk-c').value, '37');
    assert.equal(w.document.getElementById('tmpk-k').value, '310.15');
    input(w, 'tmpk-c', -273.15);
    assert.equal(w.document.getElementById('tmpk-k').value, '0');
    assert.match(text(w, 'tmpk-out'), /absolute zero/i);
    input(w, 'tmpk-c', 'not-a-number');
    assert.equal(w.document.getElementById('tmpk-c').value, '');
    assert.match(text(w, 'tmpk-out'), /Enter a valid/);
    assert.equal(w.document.getElementById('tmpk-k').value, '');
    assert.equal(w.document.getElementById('tmpk-c').getAttribute('aria-invalid'), 'true');
    input(w, 'tmpk-k', -1);
    assert.match(text(w, 'tmpk-out'), /below absolute zero/);
    input(w, 'tmpk-k', 273.15);
    assert.equal(w.document.getElementById('tmpk-c').value, '0');
    assert.equal(w.document.getElementById('tmpk-c').hasAttribute('aria-invalid'), false);
  } finally { close(w); }
});

test('speed-distance-time solves each blank in km/h and rejects zero or nonsense denominators', { skip }, () => {
  const w = mount('speed-distance-time-calculator');
  const solve = () => w.document.querySelector('form').dispatchEvent(
    new w.Event('submit', { bubbles: true, cancelable: true })
  );
  try {
    input(w, 'sdtc-dist', 100); input(w, 'sdtc-spd', ''); input(w, 'sdtc-time', 1.5);
    solve();
    assert.match(text(w, 'sdtc-headline'), /Speed = 66\.6667/);
    assert.match(text(w, 'sdtc-alt'), /66\.67 km\/h/);
    input(w, 'sdtc-spd', 60); input(w, 'sdtc-time', '');
    solve();
    assert.match(text(w, 'sdtc-headline'), /Time = 1 h 40 min 0 s/);
    input(w, 'sdtc-spd', ''); input(w, 'sdtc-time', 0);
    solve();
    assert.match(text(w, 'sdtc-err'), /Time is zero/);
    input(w, 'sdtc-dist', -100); input(w, 'sdtc-spd', 60); input(w, 'sdtc-time', '');
    solve();
    assert.match(text(w, 'sdtc-err'), /zero or positive/);
    // HTML number inputs sanitise non-numeric text to an empty value.
    input(w, 'sdtc-dist', 'not-a-number'); input(w, 'sdtc-spd', 60); input(w, 'sdtc-time', '');
    solve();
    assert.match(text(w, 'sdtc-err'), /Leave exactly one field blank/);
    assert.doesNotMatch(text(w, 'sdtc-out'), /NaN/);
  } finally { close(w); }
});

test('BMR uses the Mifflin-St Jeor coefficients and shows its estimate limits', { skip }, async () => {
  const w = mount('bmr');
  try {
    w.bmrSelectGender('male');
    // Set values directly: the card schedules delayed recalculations from input
    // events, which would make this async test race with its own setup.
    w.document.getElementById('bmr-age-input').value = '30';
    w.document.getElementById('bmr-height-input').value = '175';
    w.document.getElementById('bmr-weight-input').value = '70';
    w.document.getElementById('bmr-activity').value = '1.55';
    w.bmrCalculate(); await wait(450);
    // 10×70 + 6.25×175 − 5×30 + 5 = 1648.75; ×1.55 = 2555.5625.
    assert.match(text(w, 'bmr-result'), /^1,649 kcal$/);
    assert.match(text(w, 'tdee-result'), /^2,556 kcal$/);
    assert.match(w.document.documentElement.textContent, /Mifflin-St Jeor/);
    w.document.getElementById('bmr-age-input').value = '14';
    w.bmrCalculate(); await wait(50);
    assert.equal(text(w, 'bmr-result'), 'Invalid input');
  } finally { close(w); }
});

test('protein calculator converts pounds without changing the arithmetic meaning', { skip }, () => {
  const w = mount('protein-daily-intake-calculator');
  try {
    assert.match(text(w, 'prtn-out'), /120 g \/ day/); // 75 kg × 1.6 g/kg
    input(w, 'prtn-w', 165); input(w, 'prtn-u', 'lb');
    assert.match(text(w, 'prtn-out'), /120 g \/ day/); // 165 lb = 74.8427 kg; rounds to 120 g
    input(w, 'prtn-w', 20); input(w, 'prtn-u', 'kg'); input(w, 'prtn-lvl', 0.8);
    assert.match(text(w, 'prtn-out'), /16 g \/ day/);
    input(w, 'prtn-w', 'not-a-number');
    assert.doesNotMatch(text(w, 'prtn-out'), /NaN/);
  } finally { close(w); }
});

// The drink log must never turn an unsupported weight/activity multiplier into
// a clinical fluid prescription, even when an old profile exists in storage.
test('hydration logs amounts without a computed clinical target', { skip }, () => {
  const w = mount('hydration');
  try {
    assert.match(text(w, 'hydration-desc'), /No automatic fluid target or dehydration diagnosis/);
    assert.equal(w.document.querySelector('#hydration-weight'), null);
    assert.equal(w.document.querySelector('#hydration-activity'), null);
    assert.equal(w.document.querySelector('#hydration-age'), null);
    assert.equal(w.document.querySelector('#hydration-climate'), null);
    assert.equal(text(w, 'hydration-total'), '0 mL logged today');
    assert.equal(w.document.querySelector('#hydration-track').hidden, true);
    w.document.querySelector('#hydration-quick-250').click();
    w.document.querySelector('#hydration-quick-500').click();
    assert.equal(text(w, 'hydration-total'), '750 mL logged today');
    input(w, 'hydration-goal', 1000);
    assert.match(text(w, 'hydration-progress'), /75% of your self-set logging goal/);
    assert.equal(w.document.querySelector('#hydration-track').getAttribute('aria-valuenow'), '75');
    input(w, 'hydration-goal', '');
    assert.equal(w.document.querySelector('#hydration-track').hidden, true);
    w.document.querySelector('#hydration-undo').click();
    assert.equal(text(w, 'hydration-total'), '250 mL logged today');
    input(w, 'hydration-amount', 0);
    w.document.querySelector('#hydration-add').click();
    assert.match(text(w, 'hydration-error'), /whole-number amount/);
    assert.equal(text(w, 'hydration-total'), '250 mL logged today');
    input(w, 'hydration-amount', 2.5);
    w.document.querySelector('#hydration-add').click();
    assert.equal(text(w, 'hydration-total'), '250 mL logged today');
    input(w, 'hydration-amount', 125);
    w.document.querySelector('#hydration-add').click();
    assert.equal(text(w, 'hydration-total'), '375 mL logged today');
    input(w, 'hydration-goal', -1);
    assert.equal(w.document.querySelector('#hydration-track').hidden, true);
    assert.match(text(w, 'hydration-progress'), /whole-number logging goal/);
    assert.doesNotMatch(w.document.querySelector('#hydration-root').textContent, /[Dd]ehydrated|[Oo]verhydrated|[Ss]cience-[Bb]ased|WHO & sports medicine/);
    const saved = JSON.parse(w.localStorage.getItem('hydrationDrinkLogV2'));
    assert.deepEqual(Array.from(saved.entries), [250, 125]);
    assert.equal(saved.date, new w.Date().toDateString());
    // The retired profile/target key is not read or updated by the new log.
    assert.equal(w.localStorage.getItem('hydrationPersonalPlan'), null);
    const RealDate = w.Date;
    w.Date = class NextDay extends RealDate {
      constructor(...args) { super(...(args.length ? args : [RealDate.now() + 86400000])); }
    };
    w.document.querySelector('#hydration-quick-250').click();
    assert.equal(text(w, 'hydration-total'), '250 mL logged today', 'new day never carries yesterday’s intake');
    assert.deepEqual(Array.from(JSON.parse(w.localStorage.getItem('hydrationDrinkLogV2')).entries), [250]);
    w.Date = RealDate;
  } finally { close(w); }
});

test('heart-rate Fox and Karvonen arithmetic uses resting heart-rate reserve', { skip }, () => {
  const w = mount('heartrate');
  try {
    assert.equal(w.document.getElementById('hr-results').hidden, true, 'no suggested training range on first load');
    input(w, 'hr-age', 30); input(w, 'hr-resting-hr', 70); input(w, 'hr-known-max', '');
    w.document.getElementById('hr-calculate').click();
    assert.match(text(w, 'hr-error'), /valid age-prediction method/, 'method must be explicit');
    input(w, 'hr-method', 'fox'); w.document.getElementById('hr-calculate').click();
    assert.equal(text(w, 'hr-max-hr'), '190 bpm');
    assert.equal(text(w, 'hr-hr-reserve'), '120 bpm');
    assert.equal(text(w, 'hr-target-hr'), '154 bpm'); // 70 + 120×0.70
    input(w, 'hr-method', 'tanaka'); w.document.getElementById('hr-calculate').click();
    assert.equal(text(w, 'hr-max-hr'), '187 bpm'); // Tanaka et al.: 208 − 0.7×30
    input(w, 'hr-known-max', 200); w.document.getElementById('hr-calculate').click();
    assert.equal(text(w, 'hr-max-hr'), '200 bpm');
    assert.equal(text(w, 'hr-target-hr'), '161 bpm'); // 70 + 130×0.70
    assert.match(text(w, 'hr-aha-ranges'), /100–140 bpm; at 70–85%, 140–170 bpm/);
    assert.match(text(w, 'hr-aha-ranges'), /not AHA chart values/);
    input(w, 'hr-age', '');
    assert.equal(w.document.getElementById('hr-results').hidden, true, 'editing an input clears old result');
    assert.equal(text(w, 'hr-max-hr'), '');
    w.document.getElementById('hr-calculate').click();
    assert.match(text(w, 'hr-error'), /adult age/);
    input(w, 'hr-age', 12); w.document.getElementById('hr-calculate').click();
    assert.match(text(w, 'hr-error'), /adult age/, 'adult regression is not extrapolated to children');
    input(w, 'hr-age', 30);
    input(w, 'hr-known-max', 60); w.document.getElementById('hr-calculate').click();
    assert.match(text(w, 'hr-error'), /optional measured maximum/);
    input(w, 'hr-resting-hr', 100); input(w, 'hr-known-max', 80); w.document.getElementById('hr-calculate').click();
    assert.match(text(w, 'hr-error'), /Resting pulse must be lower/);
    input(w, 'hr-known-max', '');
    input(w, 'hr-resting-hr', ''); input(w, 'hr-method', 'fox'); w.document.getElementById('hr-calculate').click();
    assert.equal(text(w, 'hr-hr-reserve'), 'not calculated');
    assert.match(text(w, 'hr-aha-ranges'), /50–70% of maximum/);
    input(w, 'hr-method', 'haskell'); w.document.getElementById('hr-calculate').click();
    assert.match(text(w, 'hr-error'), /valid age-prediction method/, 'retired misattribution cannot be selected');
    assert.equal(w.document.getElementById('hr-results').hidden, true);
    const card = w.document.getElementById('hr-root');
    for (const removed of ['hr-vo2-max','hr-hrv','hr-recovery-1min','hr-pulse-btn','hr-recommendations']) {
      assert.equal(card.querySelector('#' + removed), null, removed + ' is not a clinical output from age/pulse input');
    }
    assert.doesNotMatch(card.textContent, /Professional-grade analytics|fat burn zone|camera flashlight/i);
  } finally { close(w); }
});

test('blood-pressure guide separates NHS setting from AHA categories and rejects invalid readings', { skip }, () => {
  const w = mount('blood-pressure-category-guide');
  try {
    input(w, 'bpcg-sys', 128); input(w, 'bpcg-dia', 82);
    assert.match(text(w, 'bpcg-out'), /Pulse pressure46 mmHg/);
    assert.match(text(w, 'bpcg-out'), /Mean arterial \(approx\)97 mmHg/);
    input(w, 'bpcg-sys', 135); input(w, 'bpcg-dia', 85);
    assert.match(text(w, 'bpcg-out'), /NHS home comparisonAt or above 135\/85/);
    assert.match(text(w, 'bpcg-out'), /AHA \(US\) categoryStage 1/);
    input(w, 'bpcg-setting', 'clinic');
    assert.match(text(w, 'bpcg-out'), /NHS clinic comparisonBelow 140\/90/);
    input(w, 'bpcg-sys', 179); input(w, 'bpcg-dia', 120);
    assert.match(text(w, 'bpcg-out'), /AHA \(US\) categoryStage 2/);
    input(w, 'bpcg-sys', 180);
    assert.match(text(w, 'bpcg-out'), /AHA \(US\) categoryStage 2/);
    input(w, 'bpcg-sys', 181);
    assert.match(text(w, 'bpcg-out'), /AHA \(US\) categorySevere hypertension range/);
    input(w, 'bpcg-sys', 80); input(w, 'bpcg-dia', 100);
    assert.match(text(w, 'bpcg-out'), /systolic should be higher than diastolic/);
    assert.doesNotMatch(text(w, 'bpcg-out'), /Severe hypertension range/, 'clear stale category');
    input(w, 'bpcg-sys', 'not-a-number'); input(w, 'bpcg-dia', 82);
    assert.match(text(w, 'bpcg-out'), /Enter whole-number pressures/);
  } finally { close(w); }
});

test('debt payoff rejects blank balance and cancels old delayed results', { skip }, async () => {
  const w = mount('debtpayoff');
  try {
    await wait(400); // let the card's delayed initialisation settle
    input(w, 'dp-balance-input', 1200);
    input(w, 'dp-rate-input', 0);
    input(w, 'dp-payment-input', 100);
    w.dpCalculate();
    await wait(350);
    assert.equal(text(w, 'dp-months'), '12 months');
    assert.equal(text(w, 'dp-total-interest'), '£0.00');
    w.dpCalculate(); // A pending valid calculation must not overwrite the error.
    input(w, 'dp-balance-input', 'not-a-number');
    assert.equal(w.document.getElementById('dp-balance-input').value, '');
    assert.match(text(w, 'dp-error'), /Enter a valid positive balance/);
    assert.equal(w.document.getElementById('dp-results-section').style.display, 'none');
    assert.equal(text(w, 'dp-months'), '–');
    assert.equal(w.document.getElementById('dp-balance-input').getAttribute('aria-invalid'), 'true');
    await wait(850);
    assert.equal(text(w, 'dp-months'), '–');
    input(w, 'dp-balance-input', 1200);
    await wait(850);
    assert.equal(text(w, 'dp-months'), '12 months');
    assert.equal(w.document.getElementById('dp-error').style.display, 'none');
    input(w, 'dp-rate-input', '');
    assert.match(text(w, 'dp-error'), /non-negative interest rate/);
  } finally { close(w); }
});

test('compound interest keeps genuine zero rate and contributions, rejecting blank advanced fields', { skip }, async () => {
  const w = mount('compoundinterest');
  try {
    await wait(600);
    for (const [id, value] of Object.entries({
      'ci-principal': 1000, 'ci-monthly-contribution': 100, 'ci-annual-rate': 0,
      'ci-years': 1, 'ci-frequency': 12, 'ci-inflation': 1, 'ci-tax-rate': 10,
      'ci-goal': 2000, 'ci-contribution-increase': 1
    })) w.document.getElementById(id).value = String(value);
    w.ciCalculate();
    assert.equal(text(w, 'ci-stat-future'), '£2,200');
    assert.equal(text(w, 'ci-stat-interest'), '£0');
    w.document.getElementById('ci-monthly-contribution').value = '0';
    w.document.getElementById('ci-annual-rate').value = '12';
    w.ciCalculate();
    assert.equal(text(w, 'ci-stat-future'), '£1,127');
    assert.equal(text(w, 'ci-stat-contributions'), '£1,000');
    w.ciFlashStatus('Summary copied', '#ffd700');
    input(w, 'ci-inflation', 'not-a-number');
    assert.match(text(w, 'ci-status'), /Enter valid/);
    assert.equal(text(w, 'ci-stat-future'), '–');
    assert.equal(w.eval('ciLastCalc'), null);
    await wait(2100);
    assert.match(text(w, 'ci-status'), /Enter valid/); // old flash must not overwrite the error
    input(w, 'ci-inflation', 1);
    w.ciCalculate();
    assert.equal(text(w, 'ci-stat-future'), '£1,127');
  } finally { close(w); }
});

test('investment comparison is finite with zero return and monthly deposits', { skip }, () => {
  const w = mount('investment');
  try {
    assert.equal(w.calculateFutureValue(1200, 100, 0, 1), 2400);
    w.document.getElementById('inv-principal').value = '1200';
    w.document.getElementById('inv-monthly').value = '100';
    w.document.getElementById('inv-rate').value = '0';
    w.document.getElementById('inv-years').value = '1';
    w.calculateInvestment();
    assert.doesNotMatch(text(w, 'comparison-amount'), /NaN|Infinity/);
    assert.equal(text(w, 'late-start'), '£2k');
  } finally { close(w); }
});

test('loan calculator handles a zero-rate edge and refuses principal not above down payment', { skip }, () => {
  const w = mount('loan');
  try {
    w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
    w.lcSetCurrency('GBP');
    input(w, 'lc-amount', 12000); input(w, 'lc-downpayment', 0); input(w, 'lc-term', 1); input(w, 'lc-interest', 0);
    w.document.getElementById('lc-extra-payment-section').style.display = 'none';
    w.lcCalculate();
    assert.equal(text(w, 'lc-monthly-payment'), '£1,000');
    assert.equal(text(w, 'lc-total-interest'), '£0');
    assert.equal(text(w, 'lc-total-cost'), '£12,000');
    input(w, 'lc-downpayment', 12000); w.lcCalculate();
    assert.match(text(w, 'lc-error'), /Loan amount must be greater than down payment/);
    assert.equal(text(w, 'lc-monthly-payment'), '–');
    assert.equal(text(w, 'lc-total-cost'), '–');
    assert.equal(w.lcLastResults, null);
    input(w, 'lc-amount', 'not-a-number'); w.lcCalculate();
    assert.equal(w.document.getElementById('lc-amount').value, '');
    assert.match(text(w, 'lc-error'), /Enter a valid/);
    assert.equal(text(w, 'lc-total-cost'), '–');
    input(w, 'lc-amount', 12000); input(w, 'lc-downpayment', 0);
    input(w, 'lc-interest', ''); w.lcCalculate();
    assert.match(text(w, 'lc-error'), /Enter a valid/);
    assert.equal(text(w, 'lc-total-interest'), '–');
    input(w, 'lc-interest', 0); w.lcCalculate();
    assert.equal(text(w, 'lc-monthly-payment'), '£1,000');
    assert.equal(w.document.getElementById('lc-error').style.display, 'none');
    input(w, 'lc-downpayment', '');
    assert.match(text(w, 'lc-error'), /Enter a valid/);
    assert.equal(text(w, 'lc-monthly-payment'), '–');
    assert.equal(w.lcLastResults, null);
    input(w, 'lc-downpayment', 0);
    assert.equal(text(w, 'lc-monthly-payment'), '£1,000');
  } finally { close(w); }
});
