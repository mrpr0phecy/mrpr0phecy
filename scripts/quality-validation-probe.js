#!/usr/bin/env node
'use strict';
/*
 * Independent validation/edge diagnostic for the quality-lead register.
 * This is a probe, not an approval suite: expected and observed output are
 * printed separately, including known failures. It exits 2 if jsdom is absent.
 * Run: node scripts/quality-validation-probe.js
 */
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); } catch (_) {
  try { ({ JSDOM } = require('jsdom')); } catch (_) {
    console.error('SKIP quality validation probe: install jsdom in /tmp/tenv or the workspace.');
    process.exit(2);
  }
}
const CARDS = path.join(__dirname, '..', 'cards');
const results = [];
function mount(slug) {
  const html = '<div class="card">' + fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8') + '</div>';
  return new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/',
    beforeParse(w) { w.HTMLElement.prototype.scrollIntoView = function () {}; }
  }).window;
}
function set(w, id, value) {
  const e = w.document.getElementById(id);
  if (!e) throw new Error('missing #' + id);
  e.value = String(value);
}
function input(w, id, value) {
  set(w, id, value);
  const e = w.document.getElementById(id);
  e.dispatchEvent(new w.Event('input', { bubbles: true }));
  e.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function text(w, id) {
  const e = w.document.getElementById(id);
  if (!e) throw new Error('missing output #' + id);
  return e.textContent.replace(/\s+/g, ' ').trim();
}
function check(tool, kind, inputs, expected, actual, pass, note = '') {
  results.push({ tool, kind, inputs, expected, actual, status: pass ? 'PASS' : 'FAIL', note });
  console.log(JSON.stringify(results[results.length - 1]));
}
function probe(tool, kind, inputs, expected, evaluate, note = '') {
  const w = mount(tool);
  try {
    const result = evaluate(w);
    check(tool, kind, inputs, expected, result.actual, result.pass, result.note || note);
  } catch (error) {
    check(tool, kind, inputs, expected, 'EXCEPTION ' + error.name + ': ' + error.message, false, note);
  } finally { w.close(); }
}
const includes = (value, part) => value.includes(part);

// UK/US liquid conversions and blank-input handling.
probe('gallons-litres-pints-converter', 'normal-metric', 'litres=1', 'UK pints=1.7598; US gallons=0.2642; ml=1000', w => {
  const actual = ['glpt-ukpt', 'glpt-usgal', 'glpt-ml'].map(id => w.document.getElementById(id).value).join('; ');
  return { actual, pass: w.document.getElementById('glpt-ukpt').value === '1.7598' && w.document.getElementById('glpt-usgal').value === '0.2642' && w.document.getElementById('glpt-ml').value === '1000' };
});
probe('gallons-litres-pints-converter', 'UK-gallon', 'UK gallons=1', 'litres=4.5461; ml=4546.1', w => {
  input(w, 'glpt-ukgal', 1);
  const actual = w.document.getElementById('glpt-l').value + '; ' + w.document.getElementById('glpt-ml').value;
  return { actual, pass: actual === '4.5461; 4546.1' };
});
probe('gallons-litres-pints-converter', 'US-pint', 'US pints=1', 'litres=0.4732; ml=473.2', w => {
  input(w, 'glpt-uspt', 1);
  const actual = w.document.getElementById('glpt-l').value + '; ' + w.document.getElementById('glpt-ml').value;
  return { actual, pass: actual === '0.4732; 473.2' };
});
probe('gallons-litres-pints-converter', 'nonsense-litres', 'litres=not-a-number (HTML input becomes blank)', 'validation/error; blank must not silently become zero', w => {
  input(w, 'glpt-l', 'not-a-number');
  const actual = text(w, 'glpt-out');
  return { actual, pass: /enter|invalid|validation/i.test(actual) && !/^0 ml/.test(actual), note: 'Regression against the pre-fix blank-to-zero behavior in QUALITY.csv.' };
});

// Stone/pound and temperature converters.
probe('stone-pounds-kg-weight-converter', 'normal-UK-stone', 'kilograms=79.83225712 (176 lb)', '12 st 8 lb; total pounds=176', w => {
  input(w, 'stkg-kg', 79.83225712);
  const actual = ['stkg-st', 'stkg-lb', 'stkg-totlb'].map(id => w.document.getElementById(id).value).join(' st ');
  return { actual, pass: w.document.getElementById('stkg-st').value === '12' && w.document.getElementById('stkg-lb').value === '8' && w.document.getElementById('stkg-totlb').value === '176' };
});
probe('stone-pounds-kg-weight-converter', 'edge-zero', 'kilograms=0', '0 st 0 lb = 0 kg = 0 lb', w => {
  input(w, 'stkg-kg', 0);
  const actual = text(w, 'stkg-out');
  return { actual, pass: /^0 st 0 lb\s+=\s+0 kg\s+=\s+0 lb$/.test(actual) };
});
probe('stone-pounds-kg-weight-converter', 'nonsense-kilograms', 'kilograms=not-a-number (HTML input becomes blank)', 'validation/error; blank must not silently become zero', w => {
  input(w, 'stkg-kg', 'not-a-number');
  const actual = text(w, 'stkg-out');
  return { actual, pass: /enter|invalid|validation/i.test(actual) && !/^0 st/.test(actual), note: 'Regression against the pre-fix blank-to-zero behavior in QUALITY.csv.' };
});
probe('celsius-fahrenheit-kelvin-converter', 'UK-freezing-point', 'Celsius=0 °C', 'Fahrenheit=32 °F; Kelvin=273.15 K', w => {
  input(w, 'tmpk-c', 0);
  const actual = w.document.getElementById('tmpk-f').value + '; ' + w.document.getElementById('tmpk-k').value;
  return { actual, pass: actual === '32; 273.15' };
});
probe('celsius-fahrenheit-kelvin-converter', 'US-body-temperature', 'Fahrenheit=98.6 °F', 'Celsius=37 °C; Kelvin=310.15 K', w => {
  input(w, 'tmpk-f', 98.6);
  const actual = w.document.getElementById('tmpk-c').value + '; ' + w.document.getElementById('tmpk-k').value;
  return { actual, pass: actual === '37; 310.15' };
});
probe('celsius-fahrenheit-kelvin-converter', 'edge-absolute-zero', 'Celsius=-273.15 °C', 'Kelvin=0 K; absolute-zero warning', w => {
  input(w, 'tmpk-c', -273.15);
  const actual = w.document.getElementById('tmpk-k').value + '; ' + text(w, 'tmpk-out');
  return { actual, pass: w.document.getElementById('tmpk-k').value === '0' && /absolute zero/i.test(actual) };
});
probe('celsius-fahrenheit-kelvin-converter', 'nonsense-celsius', 'Celsius=not-a-number (HTML input becomes blank)', 'validation/error; blank must not silently become zero', w => {
  input(w, 'tmpk-c', 'not-a-number');
  const actual = text(w, 'tmpk-out');
  return { actual, pass: /enter|invalid|validation/i.test(actual) && !/0\.0 °C/.test(actual), note: 'Regression against the pre-fix blank-to-zero behavior in QUALITY.csv.' };
});

// Pro-rata salary: arithmetic and missing-salary regression.
probe('pro-rata-salary-calculator', 'normal-UK', 'salary=£32000; FT=37.5 h/week; PT=22.5 h/week; weeks=52', 'pro rata=£19,200; hourly=£16.41', w => {
  const actual = text(w, 'prsa-out');
  return { actual, pass: /Pro rata pay\s*£19,200/.test(actual) && /Hourly \(paid weeks\)\s*£16\.41/.test(actual) };
});
probe('pro-rata-salary-calculator', 'edge-term-time', 'same normal inputs; paid weeks=43.6', 'pro rata=£16,098; hourly=£16.41', w => {
  input(w, 'prsa-weeks', 43.6);
  const actual = text(w, 'prsa-out');
  return { actual, pass: /Pro rata pay\s*£16,098/.test(actual) && /Hourly \(paid weeks\)\s*£16\.41/.test(actual) };
});
probe('pro-rata-salary-calculator', 'nonsense-zero-hours', 'full-time hours=0', 'Enter a valid salary, positive hours and paid weeks; no calculated pay', w => {
  input(w, 'prsa-ft', 0);
  const actual = text(w, 'prsa-out');
  return { actual, pass: /Enter a valid salary/.test(actual) };
});
probe('pro-rata-salary-calculator', 'nonsense-nonnumeric-salary', 'salary=not-a-number (HTML input becomes blank); other normal inputs unchanged', 'validation/error; no silent £0 pay result', w => {
  input(w, 'prsa-pay', 'not-a-number');
  const actual = text(w, 'prsa-out');
  return { actual, pass: /Enter a valid salary|invalid/i.test(actual) && !/Pro rata pay\s*£0/.test(actual), note: 'Regression against the pre-fix blank-to-zero behavior in QUALITY.csv.' };
});

// Notice calendar and stale-output validation.
probe('notice-period-end-date-calculator', 'normal-UK-weeks', 'given=2026-09-28; length=4 weeks; counting=same day', 'last day=2026-10-25; first free=2026-10-26', w => {
  for (const [id, value] of Object.entries({ 'ntce-given': '2026-09-28', 'ntce-n': 4, 'ntce-u': 'week', 'ntce-inc': 'same' })) input(w, id, value);
  const actual = text(w, 'ntce-out');
  return { actual, pass: /Last day \(inclusive\).*October 25, 2026/.test(actual) && /First day free.*October 26, 2026/.test(actual) };
});
probe('notice-period-end-date-calculator', 'edge-month-clamp-inclusive', 'given=2026-01-31; length=1 month; counting=same day', 'last day=2026-02-28; first free=2026-03-01', w => {
  for (const [id, value] of Object.entries({ 'ntce-given': '2026-01-31', 'ntce-n': 1, 'ntce-u': 'month', 'ntce-inc': 'same' })) input(w, id, value);
  const actual = text(w, 'ntce-out');
  return { actual, pass: /Last day \(inclusive\).*February 28, 2026/.test(actual) && /First day free.*March 1, 2026/.test(actual) };
});
probe('notice-period-end-date-calculator', 'edge-corresponding-date', 'given=2026-09-30; length=1 month; counting=day after', 'last day=2026-10-30', w => {
  for (const [id, value] of Object.entries({ 'ntce-given': '2026-09-30', 'ntce-n': 1, 'ntce-u': 'month', 'ntce-inc': 'after' })) input(w, id, value);
  const actual = text(w, 'ntce-out');
  return { actual, pass: /Last day \(inclusive\).*October 30, 2026/.test(actual) };
});
probe('notice-period-end-date-calculator', 'nonsense-blank-date', 'given=blank after a valid calculation; length=1 month', 'validation error and cleared end date', w => {
  for (const [id, value] of Object.entries({ 'ntce-given': '2026-01-31', 'ntce-n': 1, 'ntce-u': 'month', 'ntce-inc': 'same' })) input(w, id, value);
  input(w, 'ntce-given', '');
  const actual = text(w, 'ntce-out');
  return { actual, pass: /enter|invalid|required/i.test(actual) && !/Last day/.test(actual), note: 'Regression against the pre-fix stale date in QUALITY.csv.' };
});

// Loan invalid amount: no NaN is not enough when a stale result remains.
probe('loan', 'normal-UK-zero-rate', 'currency=GBP; amount=£12000; down=£0; term=1; interest=0%', 'monthly=£1,000; interest=£0; total=£12,000', w => {
  w.lcSetCurrency('GBP');
  for (const [id, value] of Object.entries({ 'lc-amount': 12000, 'lc-downpayment': 0, 'lc-term': 1, 'lc-interest': 0 })) set(w, id, value);
  w.document.getElementById('lc-extra-payment-section').style.display = 'none';
  w.lcCalculate();
  const actual = ['lc-monthly-payment', 'lc-total-interest', 'lc-total-cost'].map(id => text(w, id)).join('; ');
  return { actual, pass: actual === '£1,000; £0; £12,000' };
});
probe('loan', 'nonsense-amount', 'amount=not-a-number after valid zero-rate calculation; down=£0', 'validation/error and cleared result; no stale £12,000', w => {
  w.lcSetCurrency('GBP');
  for (const [id, value] of Object.entries({ 'lc-amount': 12000, 'lc-downpayment': 0, 'lc-term': 1, 'lc-interest': 0 })) set(w, id, value);
  w.document.getElementById('lc-extra-payment-section').style.display = 'none';
  w.lcCalculate();
  set(w, 'lc-amount', 'not-a-number'); w.lcCalculate();
  const warning = w.document.body.textContent.replace(/\s+/g, ' ').match(/Loan amount must be greater than down payment|Enter a valid|invalid/i);
  const actual = text(w, 'lc-total-cost') + '; ' + (warning ? warning[0] : 'no validation warning');
  return { actual, pass: /Enter a valid|invalid/i.test(actual) && text(w, 'lc-total-cost') === '–', note: 'Regression against the pre-fix stale result in QUALITY.csv.' };
});

// Ohm-law zero guard and the voltage-drop method discrepancy.
probe('ohms-law', 'normal-SI', 'voltage=5 V; resistance=10000 Ω', 'current=0.0005 A; power=0.0025 W', w => {
  input(w, 'ol-voltage', 5); input(w, 'ol-resistance', 10000); w.olCalculateOnInput();
  const actual = text(w, 'ol-result-current') + '; ' + text(w, 'ol-result-power');
  return { actual, pass: actual === '0.0005; 0.0025' };
});
probe('ohms-law', 'edge-voltage-change', 'reset; voltage=24 V; resistance=4 Ω', 'current=6.00 A; power=144.00 W', w => {
  w.olReset(); input(w, 'ol-voltage', 24); input(w, 'ol-resistance', 4); w.olCalculateOnInput();
  const actual = text(w, 'ol-result-current') + '; ' + text(w, 'ol-result-power');
  return { actual, pass: actual === '6.00; 144.00' };
});
probe('ohms-law', 'nonsense-zero-resistance', 'voltage=12 V; resistance=0 Ω', 'current=–; power=–; no infinite current or NaN', w => {
  input(w, 'ol-voltage', 12); input(w, 'ol-resistance', 0); w.olCalculateOnInput();
  const actual = text(w, 'ol-result-current') + '; ' + text(w, 'ol-result-power');
  return { actual, pass: actual === '–; –' };
});
probe('voltage-drop', 'illustrative-resistance-path', 'current=20 A; one-way length=30 m; copper=2.5 mm2; system=230 V',
  '10.64 V; 4.63%; no pass/fail electrical clearance', w => {
  for (const [id, value] of Object.entries({ 'vd-current': 20, 'vd-length': 30, 'vd-size': 2.5, 'vd-voltage': 230, 'vd-material': 'copper' })) input(w, id, value);
  w.document.querySelector('#vd-calculate').click();
  const actual = w.document.querySelector('#vd-output').value.replace(/\s+/g, ' ').trim();
  const status = text(w, 'vd-status');
  return { actual: actual + '; ' + status,
    pass: /Voltage Drop: 10\.64 V/.test(actual) && /4\.63%/.test(actual) &&
      /no pass\/fail limit assessed/.test(status) && !/Within acceptable|Borderline/.test(actual + status),
    note: 'The arithmetic is characterised, not certified as BS 7671 compliance.' };
});
probe('voltage-drop', 'unverified-table-withheld', 'same inputs; inspect rounding/source statement',
  '17.73 mV/A/m illustrative resistance path; no asserted exact match to an unverified BS 7671 table', w => {
  for (const [id, value] of Object.entries({ 'vd-current': 20, 'vd-length': 30, 'vd-size': 2.5, 'vd-voltage': 230, 'vd-material': 'copper' })) input(w, id, value);
  w.document.querySelector('#vd-calculate').click();
  const actual = w.document.querySelector('#vd-output').value.replace(/\s+/g, ' ').trim();
  return { actual, pass: /17\.73 mV\/A\/m/.test(actual) &&
    /exact BS 7671 table and current edition have not been verified/.test(actual),
    note: 'The 18 mV/A/m rounded-table cross-check is not asserted as a verified exact equivalence.' };
});
probe('voltage-drop', 'blank-input-clears-result', 'after calculation, clear current input',
  'no stale result or status', w => {
  for (const [id, value] of Object.entries({ 'vd-current': 20, 'vd-length': 30, 'vd-size': 2.5, 'vd-voltage': 230, 'vd-material': 'copper' })) input(w, id, value);
  w.document.querySelector('#vd-calculate').click();
  input(w, 'vd-current', '');
  const actual = w.document.querySelector('#vd-output').value + '; ' + text(w, 'vd-status');
  return { actual, pass: actual === '; ' };
});

// Resistor colour code, including an invalid select value.
probe('resistor-color-code', 'normal-4-band', 'mode=4-band; brown, black, red, none', '1 kΩ; ±20%; 800 Ω–1.2 kΩ', w => {
  set(w, 'rcc-mode', 4); w.rccUpdateBands();
  ['brown', 'black', 'red', 'none'].forEach((c, i) => set(w, 'rcc-band-' + (i + 1), c));
  w.rccCalculate();
  const actual = [text(w, 'rcc-nominal'), text(w, 'rcc-tolerance'), text(w, 'rcc-range')].join('; ');
  return { actual, pass: actual === '1 kΩ; ±20%; 800 Ω – 1.2 kΩ' };
});
probe('resistor-color-code', 'edge-grey-multiplier', 'bands=brown, black, gray, gold', 'nominal=1 GΩ', w => {
  set(w, 'rcc-mode', 4); w.rccUpdateBands();
  ['brown', 'black', 'gray', 'gold'].forEach((c, i) => set(w, 'rcc-band-' + (i + 1), c));
  w.rccCalculate();
  const actual = text(w, 'rcc-nominal');
  return { actual, pass: actual === '1 GΩ' };
});
probe('resistor-color-code', 'nonsense-invalid-band', 'third band=not-a-colour (select becomes blank)', 'validation/error; no uncaught exception or stale result', w => {
  set(w, 'rcc-mode', 4); w.rccUpdateBands();
  ['brown', 'black', 'red', 'none'].forEach((c, i) => set(w, 'rcc-band-' + (i + 1), c));
  w.rccCalculate();
  set(w, 'rcc-band-3', 'not-a-colour');
  try {
    w.rccCalculate();
    const actual = text(w, 'rcc-error') + '; result=' + w.document.getElementById('rcc-results').style.display;
    return { actual, pass: /select valid/i.test(actual) && /result=none/.test(actual) &&
      w.document.getElementById('rcc-output').value === '' };
  } catch (error) {
    return { actual: error.name + ': ' + error.message + '; prior=' + text(w, 'rcc-nominal'), pass: false, note: 'Pre-fix diagnostic threw TypeError and left stale output.' };
  }
});

// Statistics parser and arithmetic.
probe('mean-median-mode', 'normal', 'numbers=4, 7, 7, 9, 12, 15', 'count=6; mean=9.00; median=8; mode=7', w => {
  set(w, 'stats', '4, 7, 7, 9, 12, 15'); w.document.getElementById('stats-go').click();
  const actual = text(w, 'stats-out');
  return { actual, pass: /Count:\s*6/.test(actual) && /Mean:\s*9\.00/.test(actual) && /Median:\s*8/.test(actual) && /Mode:\s*7/.test(actual) };
});
probe('mean-median-mode', 'edge-trailing-newline', 'numbers= 4, 7, 7, 9 followed by a newline', 'count=4; mean=6.75; median=7; mode=7', w => {
  set(w, 'stats', ' 4, 7, 7, 9\n'); w.document.getElementById('stats-go').click();
  const actual = text(w, 'stats-out');
  return { actual, pass: /Count:\s*4/.test(actual) && /Mean:\s*6\.75/.test(actual) && /Median:\s*7/.test(actual) && /Mode:\s*7/.test(actual) };
});
probe('mean-median-mode', 'nonsense-no-numbers', 'numbers=not numbers or blank', 'Enter some numbers.', w => {
  set(w, 'stats', 'not numbers'); w.document.getElementById('stats-go').click();
  const actual = text(w, 'stats-out');
  return { actual, pass: actual === 'Enter some numbers.' };
});

// SDLT invalid prices were observed outside the finance probe; keep them
// reproducible here as well. Valid band boundaries are in quality-probe.js.
for (const [kind, value] of [['nonsense-blank-price', ''], ['nonsense-nonnumeric-price', 'not-a-number'], ['nonsense-negative-price', -1]]) {
  probe('uk-stamp-duty-calculator', kind, 'buyer=standard; price=' + (value === '' ? 'blank' : value), 'validation error; no silent £0 success', w => {
    set(w, 'uksdc-type', 'standard'); set(w, 'uksdc-price', value); w.uksdcRun();
    const actual = text(w, 'uksdc-out');
    return { actual, pass: /enter|invalid|valid/i.test(actual) && !/SDLT due: £0/.test(actual), note: 'Regression against the pre-fix silent £0 result in QUALITY.csv.' };
  });
}

const failed = results.filter(r => r.status === 'FAIL').length;
console.log(JSON.stringify({ summary: { vectors: results.length, passed: results.length - failed, failed }, failed: results.filter(r => r.status === 'FAIL').map(r => ({ tool: r.tool, kind: r.kind })) }));
