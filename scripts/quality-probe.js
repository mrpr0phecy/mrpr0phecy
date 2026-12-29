#!/usr/bin/env node
'use strict';
/*
 * Diagnostic vectors for the quality-lead audit. This is deliberately a probe,
 * not a approval suite: it prints expected and observed values even when they
 * differ, so a known card defect cannot be hidden by a green test run.
 *
 * Run: node scripts/quality-probe.js
 * jsdom is intentionally external to the zero-dependency site.
 */
const fs = require('node:fs');
const path = require('node:path');

let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); } catch (_) {
  try { ({ JSDOM } = require('jsdom')); } catch (_) {
    console.error('SKIP quality probe: install jsdom in /tmp/tenv or the workspace.');
    process.exit(2);
  }
}
const CARDS = path.join(__dirname, '..', 'cards');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const results = [];

function mount(slug) {
  const stub = new Proxy(function () {}, {
    get: (_, key) => key === 'width' ? 0 : stub,
    apply: () => stub,
    set: () => true
  });
  const html = '<div class="card">' + fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8') + '</div>';
  return new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/',
    beforeParse(w) {
      w.HTMLElement.prototype.scrollIntoView = function () {};
      w.HTMLCanvasElement.prototype.getContext = () => stub;
    }
  }).window;
}
function set(w, id, value) {
  const element = w.document.getElementById(id);
  if (!element) throw new Error('missing #' + id);
  // Direct assignment avoids debounce/auto-calculate timers in the cards.
  element.value = String(value);
}
function text(w, id) {
  const element = w.document.getElementById(id);
  if (!element) throw new Error('missing output #' + id);
  return element.textContent.replace(/\s+/g, ' ').trim();
}
function join(values) { return values.join('; '); }
function check(tool, kind, inputs, expected, actual, pass, note = '') {
  results.push({ tool, kind, inputs, expected, actual, status: pass ? 'PASS' : 'FAIL', note });
  console.log(JSON.stringify(results[results.length - 1]));
}
function money(value, currency = 'GBP') {
  return new Intl.NumberFormat(currency === 'USD' ? 'en-US' : 'en-GB', {
    style: 'currency', currency
  }).format(value);
}
function payment(principal, monthlyRate, months) {
  if (monthlyRate === 0) return principal / months;
  const factor = Math.pow(1 + monthlyRate, months);
  return principal * monthlyRate * factor / (factor - 1);
}
function debtSchedule(balance, annualRate, paymentAmount) {
  let remaining = balance;
  const monthlyRate = annualRate / 100 / 12;
  let months = 0, interest = 0, paid = 0;
  while (remaining > 0 && months < 600) {
    const monthInterest = remaining * monthlyRate;
    interest += monthInterest;
    const thisPayment = Math.min(paymentAmount, remaining + monthInterest);
    remaining += monthInterest - thisPayment;
    paid += thisPayment;
    months++;
  }
  return { months, interest, paid };
}
function ciMonthlyFuture(principal, annualRate, years, monthlyContribution) {
  const monthlyGrowth = Math.pow(1 + annualRate / 100 / 12, 1);
  if (monthlyGrowth === 1) return principal + monthlyContribution * 12 * years;
  const months = years * 12;
  return principal * Math.pow(monthlyGrowth, months) + monthlyContribution *
    (Math.pow(monthlyGrowth, months) - 1) / (monthlyGrowth - 1);
}

async function mortgage() {
  const cases = [
    {
      kind: 'normal-UK-zero-rate',
      inputs: { price: 120000, down: 0, rate: 0, years: 1, extra: 0, tax: 0, insurance: 0, currency: 'GBP' },
      expected: join(['monthly=' + money(10000), 'interest=' + money(0), 'total=' + money(120000), 'payoff=1y 0m']),
      actual: w => join(['monthly=' + text(w, 'mc-res-monthly'), 'interest=' + text(w, 'mc-res-interest'), 'total=' + text(w, 'mc-res-total'), 'payoff=' + text(w, 'mc-res-payoff')]),
      pass: w => text(w, 'mc-res-monthly') === money(10000) && text(w, 'mc-res-interest') === money(0) && text(w, 'mc-res-total') === money(120000)
    },
    {
      kind: 'normal-UK-interest',
      inputs: { price: 120000, down: 20000, rate: 12, years: 1, extra: 0, tax: 0, insurance: 0, currency: 'GBP' },
      expected: 'monthly=' + money(payment(100000, 0.12 / 12, 12)) + '; principal=' + money(100000),
      actual: w => join(['monthly=' + text(w, 'mc-res-monthly'), 'principal=' + text(w, 'mc-res-loan')]),
      pass: w => text(w, 'mc-res-monthly') === money(payment(100000, 0.12 / 12, 12)) && text(w, 'mc-res-loan') === money(100000)
    },
    {
      kind: 'normal-US-zero-rate',
      inputs: { price: 120000, down: 0, rate: 0, years: 1, extra: 0, tax: 0, insurance: 0, currency: 'USD' },
      expected: 'monthly=' + money(10000, 'USD') + '; principal=' + money(120000, 'USD'),
      actual: w => join(['monthly=' + text(w, 'mc-res-monthly'), 'principal=' + text(w, 'mc-res-loan')]),
      pass: w => text(w, 'mc-res-monthly') === money(10000, 'USD') && text(w, 'mc-res-loan') === money(120000, 'USD')
    },
    {
      kind: 'edge-down-equals-price',
      inputs: { price: 120000, down: 120000, rate: 0, years: 1 },
      expected: 'validation: Down payment must be less than the property value',
      actual: w => text(w, 'mc-status'),
      pass: w => /Down payment must be less than the property value/.test(text(w, 'mc-status'))
    },
    {
      kind: 'nonsense-price',
      inputs: { price: 'not-a-number', down: 0, rate: 0, years: 1 },
      expected: 'validation: Enter a property value, term and rate first',
      actual: w => text(w, 'mc-status'),
      pass: w => /Enter a property value, term and rate first/.test(text(w, 'mc-status'))
    }
  ];
  for (const c of cases) {
    const w = mount('mortgage');
    try {
      for (const [id, value] of Object.entries({
        'mortgage-price': c.inputs.price, 'mortgage-down': c.inputs.down,
        'mortgage-rate': c.inputs.rate, 'mortgage-years': c.inputs.years,
        'mortgage-extra': c.inputs.extra || 0, 'mc-property-tax': c.inputs.tax || 0,
        'mc-insurance': c.inputs.insurance || 0, 'mortgage-currency': c.inputs.currency || 'GBP'
      })) set(w, id, value);
      w.mcUpdateCurrency();
      w.mcCalculate(w.document.querySelector('[onclick="mcCalculate(this)"]'));
      await wait(40);
      check('mortgage', c.kind, c.inputs, c.expected, c.actual(w), c.pass(w));
    } finally { w.close(); }
  }
}

async function debtPayoff() {
  const cases = [
    {
      kind: 'normal-UK-zero-rate', inputs: { balance: 1200, rate: 0, payment: 100 },
      expected: '12 months; interest=£0.00; total=£1200.00',
      actual: w => join(['months=' + text(w, 'dp-months'), 'interest=' + text(w, 'dp-total-interest'), 'total=' + text(w, 'dp-total-payment')]),
      pass: w => text(w, 'dp-months') === '12 months' && text(w, 'dp-total-interest') === '£0.00' && text(w, 'dp-total-payment') === '£1200.00'
    },
    {
      kind: 'normal-UK-interest', inputs: { balance: 1200, rate: 12, payment: 100 },
      expected: (() => { const x = debtSchedule(1200, 12, 100); return x.months + ' months; interest=£' + x.interest.toFixed(2) + '; total=£' + (1200 + x.interest).toFixed(2); })(),
      actual: w => join(['months=' + text(w, 'dp-months'), 'interest=' + text(w, 'dp-total-interest'), 'total=' + text(w, 'dp-total-payment')]),
      pass: w => { const x = debtSchedule(1200, 12, 100); return text(w, 'dp-months') === x.months + ' months' && text(w, 'dp-total-interest') === '£' + x.interest.toFixed(2) && text(w, 'dp-total-payment') === '£' + (1200 + x.interest).toFixed(2); }
    },
    {
      kind: 'edge-payment-below-interest', inputs: { balance: 1200, rate: 12, payment: 10 },
      expected: 'Payment too low; Payment insufficient to cover interest',
      actual: w => join([text(w, 'dp-months'), text(w, 'dp-timeline-summary')]),
      pass: w => text(w, 'dp-months') === 'Payment too low' && /Payment insufficient/.test(text(w, 'dp-timeline-summary'))
    },
    {
      kind: 'nonsense-blank-balance', inputs: { balance: 'not-a-number', rate: 0, payment: 100 },
      expected: 'validation error; no zero-month success',
      actual: w => join(['months=' + text(w, 'dp-months'), 'interest=' + text(w, 'dp-total-interest'), 'total=' + text(w, 'dp-total-payment')]),
      pass: w => /valid|enter|positive/i.test(text(w, 'dp-timeline-summary')) && !/^0 months/.test(text(w, 'dp-months'))
    }
  ];
  for (const c of cases) {
    const w = mount('debtpayoff');
    try {
      await wait(400); // let the card's initial calculation finish
      set(w, 'dp-balance-input', c.inputs.balance);
      set(w, 'dp-rate-input', c.inputs.rate);
      set(w, 'dp-payment-input', c.inputs.payment);
      w.dpCalculate();
      await wait(400);
      check('debtpayoff', c.kind, c.inputs, c.expected, c.actual(w), c.pass(w));
    } finally { w.close(); }
  }
}

async function compoundInterest() {
  const normal = { principal: 1000, monthly: 100, rate: 12, years: 1, frequency: '12', inflation: 1, tax: 10, increase: 1, goal: 2000 };
  const normalFuture = ciMonthlyFuture(normal.principal, normal.rate, normal.years, normal.monthly);
  const cases = [
    {
      kind: 'normal-UK', inputs: normal,
      expected: join(['future=£' + Math.round(normalFuture).toLocaleString('en-GB'), 'interest=£' + Math.round(normalFuture - 2200).toLocaleString('en-GB'), 'contributions=£2,200', 'real=£' + Math.round(normalFuture / 1.01).toLocaleString('en-GB')]),
      actual: w => join(['future=' + text(w, 'ci-stat-future'), 'interest=' + text(w, 'ci-stat-interest'), 'contributions=' + text(w, 'ci-stat-contributions'), 'real=' + text(w, 'ci-stat-real')]),
      pass: w => text(w, 'ci-stat-future') === '£2,395' && text(w, 'ci-stat-interest') === '£195' && text(w, 'ci-stat-contributions') === '£2,200' && text(w, 'ci-stat-real') === '£2,371'
    },
    {
      kind: 'normal-US-currency', inputs: { ...normal, currency: 'USD' },
      expected: 'future=$2,395; interest=$195; contributions=$2,200; real=$2,371',
      actual: w => join(['future=' + text(w, 'ci-stat-future'), 'interest=' + text(w, 'ci-stat-interest'), 'contributions=' + text(w, 'ci-stat-contributions'), 'real=' + text(w, 'ci-stat-real')]),
      pass: w => text(w, 'ci-stat-future') === '$2,395' && text(w, 'ci-stat-interest') === '$195' && text(w, 'ci-stat-contributions') === '$2,200' && text(w, 'ci-stat-real') === '$2,371'
    },
    {
      kind: 'edge-zero-rate', inputs: { ...normal, rate: 0 },
      expected: 'future=£2,200; interest=£0; contributions=£2,200; real=£2,178',
      actual: w => join(['future=' + text(w, 'ci-stat-future'), 'interest=' + text(w, 'ci-stat-interest'), 'contributions=' + text(w, 'ci-stat-contributions'), 'real=' + text(w, 'ci-stat-real')]),
      pass: w => text(w, 'ci-stat-future') === '£2,200' && text(w, 'ci-stat-interest') === '£0' && text(w, 'ci-stat-real') === '£2,178'
    },
    {
      kind: 'edge-zero-contribution', inputs: { ...normal, monthly: 0 },
      expected: 'future=£1,127; interest=£127; contributions=£1,000; real=£1,116',
      actual: w => join(['future=' + text(w, 'ci-stat-future'), 'interest=' + text(w, 'ci-stat-interest'), 'contributions=' + text(w, 'ci-stat-contributions'), 'real=' + text(w, 'ci-stat-real')]),
      pass: w => text(w, 'ci-stat-future') === '£1,127' && text(w, 'ci-stat-interest') === '£127' && text(w, 'ci-stat-contributions') === '£1,000' && text(w, 'ci-stat-real') === '£1,116'
    },
    {
      kind: 'range-sanitization', inputs: { ...normal, principal: 'not-a-number' },
      expected: 'HTML range sanitizes invalid assignment to midpoint 500050; not a blank-input case',
      actual: w => join(['principal=' + w.document.getElementById('ci-principal').value, 'contributions=' + text(w, 'ci-stat-contributions')]),
      pass: w => w.document.getElementById('ci-principal').value === '500050' && text(w, 'ci-stat-contributions') === '£501,250'
    }
  ];
  for (const c of cases) {
    const w = mount('compoundinterest');
    try {
      await wait(600); // finish ciInit's initial timer before direct setup
      for (const [id, value] of Object.entries({
        'ci-principal': c.inputs.principal, 'ci-monthly-contribution': c.inputs.monthly,
        'ci-annual-rate': c.inputs.rate, 'ci-years': c.inputs.years,
        'ci-frequency': c.inputs.frequency, 'ci-inflation': c.inputs.inflation,
        'ci-tax-rate': c.inputs.tax, 'ci-contribution-increase': c.inputs.increase,
        'ci-goal': c.inputs.goal, 'ci-currency': c.inputs.currency || 'GBP'
      })) set(w, id, value);
      w.ciCalculate();
      check('compoundinterest', c.kind, c.inputs, c.expected, c.actual(w), c.pass(w));
    } finally { w.close(); }
  }
  const w = mount('compoundinterest');
  try {
    const actual = w.ciCalculateFutureValue(1000, 12, 1, '12', 0, 0).total;
    const expected = ciMonthlyFuture(1000, 12, 1, 0);
    check('compoundinterest', 'edge-engine-zero-contribution',
      { principal: 1000, monthly: 0, rate: 12, years: 1, frequency: '12' },
      String(expected), String(actual), Math.abs(actual - expected) < 1e-9,
      'The pure engine is correct; the DOM zero fallback is tested separately.');
  } finally { w.close(); }
}

async function investment() {
  const cases = [
    {
      kind: 'normal-UK-zero-rate-main', inputs: { principal: 1200, monthly: 0, rate: 0, years: 1 },
      expected: 'future=£1.2k; total=£1.2k; growth=£0; growth_pct=0%',
      actual: w => join(['future=' + text(w, 'inv-future'), 'total=' + text(w, 'inv-total'), 'growth=' + text(w, 'inv-growth'), 'growth_pct=' + text(w, 'inv-growth-pct')]),
      pass: w => text(w, 'inv-future') === '£1.2k' && text(w, 'inv-total') === '£1.2k' && text(w, 'inv-growth') === '£0' && text(w, 'inv-growth-pct') === '0%'
    },
    {
      kind: 'normal-UK-monthly-interest', inputs: { principal: 1200, monthly: 100, rate: 12, years: 1 },
      expected: 'future=£2.6k; total=£2.4k; growth=£220; growth_pct=9%',
      actual: w => join(['future=' + text(w, 'inv-future'), 'total=' + text(w, 'inv-total'), 'growth=' + text(w, 'inv-growth'), 'growth_pct=' + text(w, 'inv-growth-pct')]),
      pass: w => text(w, 'inv-future') === '£2.6k' && text(w, 'inv-total') === '£2.4k' && text(w, 'inv-growth') === '£220' && text(w, 'inv-growth-pct') === '9%'
    },
    {
      kind: 'edge-zero-rate-comparison', inputs: { principal: 1200, monthly: 0, rate: 0, years: 1 },
      expected: 'numeric early/late comparison; no NaN',
      actual: w => join(['early=' + text(w, 'early-start'), 'late=' + text(w, 'late-start'), 'difference=' + text(w, 'comparison-amount')]),
      pass: w => !/NaN/.test(text(w, 'early-start') + text(w, 'late-start') + text(w, 'comparison-amount'))
    },
    {
      kind: 'range-sanitization', inputs: { principal: 1200, monthly: 100, rate: 'not-a-number', years: 1 },
      expected: 'HTML range sanitizes invalid assignment to midpoint 10%; caption and calculation use 10%',
      actual: w => join(['range=' + w.document.getElementById('inv-rate').value, 'rate=' + text(w, 'rate-value'), 'future=' + text(w, 'inv-future')]),
      pass: w => w.document.getElementById('inv-rate').value === '10' && text(w, 'rate-value') === '10%' && !/NaN/.test(text(w, 'inv-future'))
    }
  ];
  for (const c of cases) {
    const w = mount('investment');
    try {
      set(w, 'inv-principal', c.inputs.principal); set(w, 'inv-monthly', c.inputs.monthly);
      set(w, 'inv-rate', c.inputs.rate); set(w, 'inv-years', c.inputs.years);
      w.setCompounding('monthly'); w.calculateInvestment();
      check('investment', c.kind, c.inputs, c.expected, c.actual(w), c.pass(w));
    } finally { w.close(); }
  }
}

async function salary() {
  const cases = [
    {
      kind: 'normal-UK-pension', inputs: { country: 'uk', currency: '£', gross: 30000, pension: 5, ni: 12 },
      expected: 'net=£23.9K; tax=£3.2K (display rounded; underlying net £23,920, tax £3,186)',
      actual: w => join(['net=' + text(w, 'sc-net-annual'), 'tax=' + text(w, 'sc-tax-paid')]),
      pass: w => text(w, 'sc-net-annual') === '£23.9K' && text(w, 'sc-tax-paid') === '£3.2K'
    },
    {
      kind: 'edge-UK-no-pension', inputs: { country: 'uk', currency: '£', gross: 30000, pension: 0, ni: 12 },
      expected: 'net=£25.1K (display rounded)',
      actual: w => text(w, 'sc-net-annual'),
      pass: w => text(w, 'sc-net-annual') === '£25.1K'
    },
    {
      kind: 'US-illustrative-brackets', inputs: { country: 'us', currency: '$', gross: 40000, pension: 0, ni: 7 },
      expected: 'net=$32.6K; tax=$4.6K; monthly=$2.7K (card illustrative brackets only)',
      actual: w => join(['net=' + text(w, 'sc-net-annual'), 'tax=' + text(w, 'sc-tax-paid'), 'monthly=' + text(w, 'sc-monthly-net')]),
      pass: w => text(w, 'sc-net-annual') === '$32.6K' && text(w, 'sc-tax-paid') === '$4.6K' && text(w, 'sc-monthly-net') === '$2.7K',
      note: 'Arithmetic only; the US bracket table is not an official-source approval.'
    }
  ];
  for (const c of cases) {
    const w = mount('salary');
    try {
      await wait(30);
      for (const [id, value] of Object.entries({
        'sc-country': c.inputs.country, 'sc-currency': c.inputs.currency,
        'sc-pay-period': 'annual', 'sc-gross': c.inputs.gross,
        'sc-pension': c.inputs.pension, 'sc-other-deductions': 0,
        'sc-ni': c.inputs.ni, 'sc-student-loan': 0
      })) set(w, id, value);
      w.scCalculate();
      check('salary', c.kind, c.inputs, c.expected, c.actual(w), c.pass(w), c.note || '');
    } finally { w.close(); }
  }
  const w = mount('salary');
  try {
    await wait(30);
    for (const [id, value] of Object.entries({
      'sc-country': 'uk', 'sc-currency': '£', 'sc-pay-period': 'annual',
      'sc-gross': 30000, 'sc-pension': 0, 'sc-other-deductions': 0,
      'sc-ni': 12, 'sc-student-loan': 0
    })) set(w, id, value);
    w.scCalculate();
    set(w, 'sc-gross', 0);
    w.scCalculate();
    const inputs = { country: 'uk', gross: 'valid 30000 -> 0', pension: 0 };
    const expected = 'warning plus cleared results';
    const actual = join(['net=' + text(w, 'sc-net-annual'), 'warning=' + text(w, 'sc-error')]);
    check('salary', 'edge-zero-after-valid', inputs, expected, actual,
      /Enter a valid gross income/.test(actual) && text(w, 'sc-net-annual') === '–' &&
      w.document.getElementById('sc-results').style.display === 'none',
      'Regression against the pre-fix stale salary in QUALITY.csv.');
  } finally { w.close(); }
}

async function supplemental() {
  const sdlCases = [
    ['standard', 125000, '£0'], ['standard', 250000, '£2,500'],
    ['standard', 300000, '£5,000'], ['standard', 925000, '£36,250'],
    ['standard', 1500000, '£93,750'], ['ftb', 300000, '£0'],
    ['ftb', 500000, '£10,000'], ['ftb', 500001, '£15,000'],
    ['additional', 30000, '£0'], ['additional', 300000, '£20,000']
  ];
  for (const [type, price, due] of sdlCases) {
    const w = mount('uk-stamp-duty-calculator');
    try {
      set(w, 'uksdc-type', type); set(w, 'uksdc-price', price); w.uksdcRun();
      const actual = text(w, 'uksdc-out');
      check('uk-stamp-duty-calculator', type + '-boundary', { type, price },
        'SDLT due: ' + due, actual, actual.includes('SDLT due: ' + due),
        'England/NI residential bands; eligibility and relief still require owner/source review.');
    } finally { w.close(); }
  }
  const w = mount('speed-distance-time-calculator');
  try {
    for (const [id, value] of Object.entries({
      'sdtc-dist': 1, 'sdtc-du': '1609.344', 'sdtc-spd': '',
      'sdtc-su': '0.44704', 'sdtc-time': 1
    })) set(w, id, value);
    w.document.querySelector('form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
    const actual = join(['headline=' + text(w, 'sdtc-headline'), 'alt=' + text(w, 'sdtc-alt')]);
    const expected = 'headline=Speed = 1 in the selected unit; alt=1.609 km · 1 mi · 1.61 km/h · 1 mph · 1 h 0 min 0 s';
    check('speed-distance-time-calculator', 'US-miles-mph', { distance: 1, distanceUnit: 'mile', timeHours: 1, speedUnit: 'mph', speed: 'blank' }, expected, actual,
      actual === expected, 'Independent 1609.344 m and 0.44704 m/s per mph definitions.');
  } finally { w.close(); }
}

async function tax() {
  const base = { salary: 40000, pension: 0, code: '1257L', region: 'ruk', loan: 'none' };
  const cases = [
    {
      kind: 'normal-UK-zero-pension', inputs: base,
      expected: 'annual=£32,320; tax=£5,486; NI=£2,194; monthly=£2,693',
      actual: w => join(['annual=' + text(w, 'tax-annual'), 'tax=' + text(w, 'tax-income-tax'), 'NI=' + text(w, 'tax-ni'), 'monthly=' + text(w, 'tax-monthly')]),
      pass: w => text(w, 'tax-annual') === '£32,320' && text(w, 'tax-income-tax') === '£5,486' && text(w, 'tax-ni') === '£2,194' && text(w, 'tax-monthly') === '£2,693'
    },
    {
      kind: 'normal-UK-pension-NI', inputs: { ...base, pension: 5 },
      expected: 'annual=£30,720; tax=£5,086; NI=£2,194; pension=£2,000; monthly=£2,560 (NICs on gross earnings)',
      actual: w => join(['annual=' + text(w, 'tax-annual'), 'tax=' + text(w, 'tax-income-tax'), 'NI=' + text(w, 'tax-ni'), 'pension=' + text(w, 'tax-pension-amount'), 'monthly=' + text(w, 'tax-monthly')]),
      pass: w => text(w, 'tax-annual') === '£30,720' && text(w, 'tax-income-tax') === '£5,086' && text(w, 'tax-ni') === '£2,194' && text(w, 'tax-monthly') === '£2,560',
      note: 'HMRC NIM02365 requires NICs on gross earnings before pension deductions.'
    },
    {
      kind: 'edge-zero-salary', inputs: { ...base, salary: 0 },
      expected: 'annual=–; monthly=–; no NaN',
      actual: w => join(['annual=' + text(w, 'tax-annual'), 'monthly=' + text(w, 'tax-monthly')]),
      pass: w => text(w, 'tax-annual') === '–' && text(w, 'tax-monthly') === '–' && !/NaN/.test(text(w, 'tax-main-result'))
    },
    {
      kind: 'nonsense-blank-salary', inputs: { ...base, salary: 'not-a-number' },
      expected: 'annual=–; monthly=–; no NaN',
      actual: w => join(['annual=' + text(w, 'tax-annual'), 'monthly=' + text(w, 'tax-monthly')]),
      pass: w => text(w, 'tax-annual') === '–' && text(w, 'tax-monthly') === '–' && !/NaN/.test(text(w, 'tax-main-result'))
    }
  ];
  for (const c of cases) {
    const w = mount('tax');
    try {
      await wait(30);
      set(w, 'tax-salary', c.inputs.salary); set(w, 'tax-pension', c.inputs.pension);
      set(w, 'tax-code', c.inputs.code); set(w, 'tax-region', c.inputs.region); set(w, 'tax-loan', c.inputs.loan);
      w.taxCalculate();
      check('tax', c.kind, c.inputs, c.expected, c.actual(w), c.pass(w), c.note || '');
    } finally { w.close(); }
  }
}

(async () => {
  await mortgage();
  await debtPayoff();
  await compoundInterest();
  await investment();
  await salary();
  await supplemental();
  await tax();
  const failed = results.filter(result => result.status === 'FAIL');
  console.log(JSON.stringify({ summary: { vectors: results.length, passed: results.length - failed.length, failed: failed.length }, failed: failed.map(result => ({ tool: result.tool, kind: result.kind })) }));
  // Diagnostic exit status is intentionally zero: the log, not a green test
  // command, is the audit artifact. Harness errors still throw above.
})().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
