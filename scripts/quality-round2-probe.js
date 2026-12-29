#!/usr/bin/env node
'use strict';
/*
 * Round-2 focused DOM diagnostics for the 50-tool quality audit.
 * This is an observation probe, not clinical, financial, legal, electrical,
 * fire-safety, or source approval. Every input is explicitly assigned and
 * events are dispatched; card defaults are not used as substitute vectors.
 * A zero exit status means the probe completed, not that every case passed.
 */
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); } catch (_) {
  try { ({ JSDOM } = require('jsdom')); } catch (_) {
    console.error('ERROR: jsdom is required for this probe; install it in /tmp/tenv or the workspace.');
    process.exit(2);
  }
}
const CARDS = path.join(__dirname, '..', 'cards');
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
function input(w, id, value) {
  const e = w.document.getElementById(id);
  if (!e) throw new Error('missing #' + id);
  e.value = String(value);
  e.dispatchEvent(new w.Event('input', { bubbles: true }));
  e.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function tick(w, id, value) {
  const e = w.document.getElementById(id);
  if (!e) throw new Error('missing #' + id);
  e.checked = Boolean(value);
  e.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function text(w, id) {
  const e = w.document.getElementById(id);
  if (!e) throw new Error('missing output #' + id);
  return e.textContent.replace(/\s+/g, ' ').trim();
}
function record(tool, kind, inputs, expected, actual, status, note = '') {
  if (!['PASS', 'FAIL', 'REVIEW'].includes(status)) throw new Error('bad status ' + status);
  const row = { tool, kind, inputs, expected, actual, status, note };
  results.push(row);
  console.log(JSON.stringify(row));
}
function hasAll(value, parts) { return parts.every(part => value.includes(part)); }
function withCard(slug, fn) {
  const w = mount(slug);
  try { fn(w); } finally { w.close(); }
}

// Q008: arithmetic is checked independently of the disputed clinical labels.
for (const [sys, dia] of [[128, 82], [135, 85], [140, 90], [179, 120], [180, 120], [180, 121]]) {
  withCard('blood-pressure-category-guide', w => {
    input(w, 'bpcg-sys', sys); input(w, 'bpcg-dia', dia);
    const out = text(w, 'bpcg-out');
    const pulse = sys - dia;
    const map = (dia + pulse / 3).toFixed(0);
    const arithmeticPass = hasAll(out, ['Pulse pressure' + pulse + ' mmHg', 'Mean arterial (approx)' + map + ' mmHg']);
    record('Q008 blood-pressure-category-guide', 'bp-' + sys + '-' + dia, { systolic: sys, diastolic: dia },
      'pulse=' + pulse + ' mmHg; approximate MAP=' + map + ' mmHg; clinical band requires separate review', out,
      arithmeticPass ? 'PASS' : 'FAIL', 'Arithmetic only; AHA/NHS labels are not approved by this vector.');
  });
}
withCard('blood-pressure-category-guide', w => {
  input(w, 'bpcg-sys', 179); input(w, 'bpcg-dia', 120);
  const atBoundary = text(w, 'bpcg-out');
  input(w, 'bpcg-sys', 180); input(w, 'bpcg-dia', 120);
  const at180 = text(w, 'bpcg-out');
  record('Q008 blood-pressure-category-guide', 'crisis-boundary-source-review', { systolic: '179 then 180', diastolic: 120 },
    'AHA severe range must require strictly >180 systolic or >120 diastolic; NHS clinic/home remain distinct.',
    '179/120=' + atBoundary + ' | 180/120=' + at180,
    !atBoundary.includes('Severe hypertension range') && !at180.includes('Severe hypertension range') &&
      at180.includes('AHA (US) categoryStage 2') ? 'PASS' : 'FAIL',
    'AHA boundary and setting presentation only; one reading is never a diagnosis.');
});

// Q010: dose arithmetic and maximum guards, with the reference table kept separate.
function doseSetup(w, extra = {}) {
  for (const [id, value] of Object.entries({ 'wbdose-wt': 18, 'wbdose-dose': 15, 'wbdose-dunit': 'mg-kg', 'wbdose-div': 4, 'wbdose-conc': 50, 'wbdose-max': '', 'wbdose-max24': '' })) input(w, id, value);
  for (const [id, value] of Object.entries(extra)) input(w, id, value);
}
withCard('weight-based-dose-calculator', w => {
  doseSetup(w);
  const out = text(w, 'wbdose-out');
  record('Q010 weight-based-dose-calculator', 'normal-18kg', { weightKg: 18, doseMgKg: 15, dosesPerDay: 4, concentrationMgMl: 50, maxima: 'blank' },
    '270 mg; 5.4 mL; 1080 mg/24 h; 60.0 mg/kg/day; no ceiling checked', out,
    hasAll(out, ['270 mg', '5.4 mL', '1080 mg', '60.0 mg/kg/day', 'No maximum entered']) ? 'PASS' : 'FAIL',
    'Arithmetic only; this is not a paracetamol dosing recommendation.');
});
withCard('weight-based-dose-calculator', w => {
  doseSetup(w, { 'wbdose-max': 250 });
  const out = text(w, 'wbdose-out');
  record('Q010 weight-based-dose-calculator', 'single-maximum-250mg', { weightKg: 18, doseMgKg: 15, maxSingleMg: 250 },
    'STOP: 270 mg exceeds entered maximum', out,
    /STOP: 270 mg per dose exceeds the 250 mg maximum/.test(out) ? 'PASS' : 'FAIL', 'Guard arithmetic only.');
});
withCard('weight-based-dose-calculator', w => {
  doseSetup(w, { 'wbdose-max24': 1000 });
  const out = text(w, 'wbdose-out');
  record('Q010 weight-based-dose-calculator', 'daily-maximum-1000mg', { weightKg: 18, dailyDoseMg: 1080, max24hMg: 1000 },
    'STOP: 1080 mg over 24 h exceeds entered maximum', out,
    /STOP: 1080 mg over 24 h exceeds the 1000 mg 24-hour maximum/.test(out) ? 'PASS' : 'FAIL', 'Guard arithmetic only.');
});
withCard('weight-based-dose-calculator', w => {
  const ref = text(w, 'wbdose-ref');
  record('Q010 weight-based-dose-calculator', 'reference-table-withdrawn', { staticCardTable: false },
    'No built-in dosing table or suggested product-specific dose; source verification prompt only.', ref,
    ref.includes('No built-in dose reference') && !w.document.querySelector('#wbdose-root table') ? 'PASS' : 'FAIL',
    'This checks removal of the unverified table, not clinical suitability of a calculated dose.');
  input(w, 'wbdose-wt', 18); input(w, 'wbdose-dose', 15);
  const missing = text(w, 'wbdose-out');
  record('Q010 weight-based-dose-calculator', 'frequency-required', { weightKg: 18, doseMgKg: 15, frequency: 'blank' },
    'No calculation without entered administrations per 24 h.', missing,
    missing.includes('whole-number administrations') && !missing.includes('Dose per administration') ? 'PASS' : 'FAIL',
    'A blank 24-hour frequency no longer silently becomes one dose.');
});
record('Q010 weight-based-dose-calculator', 'product-specific-dose-review', { currentBNFBNFC: 'not verified', productSPC: 'formulation-specific' },
  'Clinical appropriateness of any entered order remains outside this arithmetic tool.',
  'Product-specific SmPCs differ by age and formulation; the card has no drug, indication or patient context. No dose recommendation is claimed.',
  'REVIEW', 'Qualified pharmacy/prescriber review required for each medicine, route, age, patient and order.');

// Q017: exact scoring vectors, plus the guideline mismatch as a separate review item.
withCard('chads2vasc-hasbled-calculator', w => {
  input(w, 'chav-age', 72); input(w, 'chav-sex', 'f');
  for (const id of ['chav-htn', 'chav-dm', 'chav-stroke', 'chav-bdrug', 'chav-balc']) tick(w, id, true);
  const out = text(w, 'chav-out');
  record('Q017 chads2vasc-hasbled-calculator', 'worked-AF-72F', { age: 72, sex: 'female', hypertension: true, diabetes: true, priorTIA: true, drugs: true, alcohol: true },
    'CHA2DS2-VASc=6/9; non-sex=5; HAS-BLED=3/9; no unverified annual percentage', out,
    hasAll(out, ['CHA₂DS₂-VASc 6 / 9', 'the score is 5', 'HAS-BLED 3 / 9', 'NICE recommends ORBIT']) && !out.includes('9.7 %') ? 'PASS' : 'FAIL',
    'Score arithmetic and exclusion of unverified absolute rates; not an approval of individual treatment.');
});
withCard('chads2vasc-hasbled-calculator', w => {
  input(w, 'chav-age', 60); input(w, 'chav-sex', 'f');
  const out = text(w, 'chav-out');
  record('Q017 chads2vasc-hasbled-calculator', 'female-sex-only', { age: 60, sex: 'female', otherFactors: false },
    'CHA2DS2-VASc=1/9; NICE does not offer solely for female sex under 65', out,
    hasAll(out, ['CHA₂DS₂-VASc 1 / 9', 'NICE: do not offer solely for this score']) ? 'PASS' : 'FAIL',
    'Implementation regression only; current clinical guidance needs separate review.');
});
withCard('chads2vasc-hasbled-calculator', w => {
  input(w, 'chav-age', 60); input(w, 'chav-sex', 'm'); tick(w, 'chav-htn', true);
  const out = text(w, 'chav-out');
  record('Q017 chads2vasc-hasbled-calculator', 'male-one-factor', { age: 60, sex: 'male', hypertension: true },
    'CHA2DS2-VASc=1/9; consider anticoagulation', out,
    hasAll(out, ['CHA₂DS₂-VASc 1 / 9', 'NICE: consider anticoagulation']) ? 'PASS' : 'FAIL',
    'Implementation regression only; not a treatment recommendation.');
});
withCard('chads2vasc-hasbled-calculator', w => {
  input(w, 'chav-age', 60); input(w, 'chav-sex', 'f'); tick(w, 'chav-htn', true);
  const out = text(w, 'chav-out');
  record('Q017 chads2vasc-hasbled-calculator', 'female-score-two-NICE', { age: 60, sex: 'female', hypertension: true },
    'CHA2DS2-VASc=2/9; NICE offer assessment, not ESC consider threshold', out,
    hasAll(out, ['CHA₂DS₂-VASc 2 / 9', 'NICE: offer anticoagulation assessment']) ? 'PASS' : 'FAIL',
    'NICE NG196 1.6.3 applies at score 2; bleeding/contraindications and shared decision remain essential.');
});
record('Q017 chads2vasc-hasbled-calculator', 'NICE-bleeding-score-source-review', { guideline: 'NICE NG196, published 27 April 2021, updated 30 June 2021', retrievedChunk: 0 },
  'Card must explicitly defer absolute bleeding risk to ORBIT; HAS-BLED remains a supplementary checklist needing clinical verification.',
  'NICE recommends ORBIT. Card now labels HAS-BLED supplementary and removes unverified Friberg percentages/ESC treatment wording.', 'REVIEW',
  'UNVERIFIED: HAS-BLED component and score calibration as an individual bleeding-risk estimate. UK NICE thresholds are now used; the removed Friberg/ESC claims are not approved.');

// Q018: explicit ABG vectors; formula/source claims are not inferred from a pass.
withCard('abg-blood-gas-interpreter', w => {
  for (const [id, value] of Object.entries({ 'abgx-unit': 'kpa', 'abgx-ph': 7.25, 'abgx-co2': 3.2, 'abgx-hco3': 12, 'abgx-po2': 12, 'abgx-fio2': 21, 'abgx-age': 40, 'abgx-chronic': 'acute' })) input(w, id, value);
  const out = text(w, 'abgx-out');
  record('Q018 abg-blood-gas-interpreter', 'normal-kPa', { unit: 'kPa', pH: 7.25, PaCO2: 3.2, HCO3: 12, PaO2: 12, FiO2: 21, age: 40, chronic: 'acute' },
    'Acidaemia; metabolic acidosis; Winter 24–28 mmHg; A-a=29.7; expected≈14; P/F=429', out,
    hasAll(out, ['Acidaemia', 'Metabolic acidosis', '24–28 mmHg', '29.7 mmHg', 'expected ≈ 14', '429']) ? 'PASS' : 'FAIL',
    'Arithmetic/classification regression only; compensation and oxygenation rules are not clinically approved.');
  record('Q018 abg-blood-gas-interpreter', 'oxygenation-wording-logic', { PaO2: 12, PaO2mmHg: 90, FiO2: 21, displayedPF: 429, displayedAA: '29.7; expected≈14' },
    'Widened gradient is described without diagnosing hypoxaemia from that metric alone.',
    out, out.includes('does not diagnose hypoxaemia') && !out.includes('the hypoxaemia is not explained') ? 'PASS' : 'FAIL',
    'Word-consistency check only; the age-based reference and clinical interpretation still need specialist review.');
  input(w, 'abgx-co2', 4.5);
  const added = text(w, 'abgx-out');
  record('Q018 abg-blood-gas-interpreter', 'added-respiratory-acidosis', { PaCO2: 4.5, otherInputs: 'normal-kPa unchanged' },
    'added respiratory acidosis', added, /added respiratory acidosis/.test(added) ? 'PASS' : 'FAIL', 'Boundary/regression vector only.');
  input(w, 'abgx-ph', 6.2);
  const invalid = text(w, 'abgx-out');
  record('Q018 abg-blood-gas-interpreter', 'invalid-pH', { pH: 6.2 }, 'refusal between 6.5 and 7.9', invalid,
    /between 6\.5 and 7\.9/.test(invalid) ? 'PASS' : 'FAIL', 'Input guard only.');
});
record('Q018 abg-blood-gas-interpreter', 'citation-and-formula-source-review', { cardCitation: 'Albert, Dell & Winters, Ann Intern Med 1967', pubmed: '6016545', additionalPaper: '33916476 / PMC8038584' },
  'Verify the original publication and the exact compensation, A-a expected-value and P/F rules before clinical use.',
  'PubMed 6016545 identifies Ann Intern Med 1967;66(2):312-22, no abstract. Gutowski et al. 2021 discusses multiple approaches and no consensus; retrieved abstract/text does not establish every card rule.', 'REVIEW',
  'UNVERIFIED: Winter ±2 range as a general clinical rule, age/4+4 expected A-a rule and Berlin thresholds. The card citation is now corrected to the PubMed journal.');

// Q019: exact electrolyte vectors and source-attribution review.
withCard('anion-gap-electrolyte-corrector', w => {
  for (const [id, value] of Object.entries({ 'agap-units': 'si', 'agap-na': 130, 'agap-k': 4, 'agap-cl': 100, 'agap-hco3': 12, 'agap-alb': 25, 'agap-glu': 28, 'agap-urea': 8, 'agap-ca': 2.10, 'agap-osm': '', 'agap-una': '', 'agap-unk': '', 'agap-uncl': '' })) input(w, id, value);
  let out = text(w, 'agap-out');
  record('Q019 anion-gap-electrolyte-corrector', 'normal-SI', { Na: 130, K: 4, Cl: 100, HCO3: 12, albumin: 25, glucose: 28, urea: 8, calcium: 2.10, units: 'SI' },
    'AG=18; with K=22; corrected AG=21.8; delta=0.50; Katz=136.4; Hillier=139.6; corrected Ca=2.40; calculated osmolality=296', out,
    hasAll(out, ['18 mmol/L', '22 mmol/L', '21.8 mmol/L', '0.50', '136.4 mmol/L', '139.6 mmol/L', '2.40 mmol/L', '296 mmol/kg']) ? 'PASS' : 'FAIL',
    'Arithmetic only. Albumin correction is sourced separately; delta bands, sodium/calcium choices and osmolality remain clinical review items.');
  for (const [id, value] of Object.entries({ 'agap-una': 40, 'agap-unk': 25, 'agap-uncl': 80 })) input(w, id, value);
  out = text(w, 'agap-out');
  record('Q019 anion-gap-electrolyte-corrector', 'urine-gap-raised-plasma-gap', { urineNa: 40, urineK: 25, urineCl: 80, plasma: 'normal-SI unchanged' },
    'urine AG=-15 mmol/L; not interpretable with raised plasma gap', out,
    (out.includes('-15 mmol/L') || out.includes('−15 mmol/L')) && out.includes('not interpretable') && !out.includes('Gastrointestinal bicarbonate loss') ? 'PASS' : 'FAIL', 'Implementation warning logic only; not a diagnostic rule approval.');
});
record('Q019 anion-gap-electrolyte-corrector', 'citation-and-clinical-source-review', { defaultVector: 'Na 130; Cl 100; HCO3 12; albumin 25; glucose 28; Ca 2.10', sources: 'PubMed 9824071, 10225241, 4758544; FICM; RCPA 2024 correspondence' },
  'Verify each coefficient and journal citation; do not treat corrected values or bands as clinical approval.',
  'Figge supports +0.25 mEq/L per g/L albumin decrease. Hillier abstract supports 2.4 overall and nonlinearity/>400 mg/dL. Payne original abstract gives calcium−albumin+4.0 (1.0 mg/dL coefficient), whereas the card displays a qualified later 0.8/0.02 estimate. Katz and Payne journals now match PubMed; the card no longer classifies the estimate as true calcium status.', 'REVIEW',
  'UNVERIFIED: direct Katz original equation retrieval, Payne 0.02 attribution, delta-ratio bands, osmolar-gap threshold, urine-gap interpretation, and dilutional clinical claims.');

// Q030: table/formula checks and the turnout-gear margin edge separately.
function wbgtInputs(w, overrides = {}) {
  const values = { 'wbgt-env': 'out', 'wbgt-nwb': 24, 'wbgt-globe': 32, 'wbgt-dry': 28, 'wbgt-work': 1, 'wbgt-duty': 1, 'wbgt-accl': 1, 'wbgt-cloth': 0, 'wbgt-shift': 20 };
  for (const [id, value] of Object.entries({ ...values, ...overrides })) input(w, id, value);
}
function wbgtCase(kind, overrides, expected, parts, note = '', forcedStatus = null) {
  withCard('firefighter-rehab-wbgt-heat-stress', w => {
    wbgtInputs(w, overrides);
    const out = text(w, 'wbgt-out');
    const pass = hasAll(out, parts) && (kind !== 'turnout-SCBA-margin' ||
      !/below limit|OVER LIMIT|Margin[+−-]\d|work can continue/.test(out));
    record('Q030 firefighter-rehab-wbgt-heat-stress', kind, overrides, expected, out, forcedStatus || (pass ? 'PASS' : 'FAIL'), note);
  });
}
wbgtCase('outdoor-normal', {}, 'WBGT=26.0 °C; screening TLV=30.0 °C; margin=+4.0 °C; below limit', ['WBGT26 °C', 'Screening TLV30 °C', 'Margin+4 °C', 'below limit'], 'Formula/table arithmetic only.');
wbgtCase('indoor', { 'wbgt-env': 'in' }, 'WBGT=26.4 °C', ['WBGT26.4 °C'], 'Formula only.');
wbgtCase('unacclimatised', { 'wbgt-accl': 0 }, 'Action limit=27.0 °C; margin=+1.0 °C; thin-margin warning', ['Action Limit27 °C', 'Margin+1 °C', 'Only 1 °C of margin'], 'Table lookup only.');
wbgtCase('heavy-work', { 'wbgt-work': 2 }, 'TLV=29.0 °C; margin=+3.0 °C', ['Screening TLV29 °C', 'Margin+3 °C'], 'Table lookup only.');
wbgtCase('no-published-cell', { 'wbgt-work': 3, 'wbgt-duty': 3 }, 'No threshold; not sustainable; no invented limit', ['not sustainable', 'no threshold at all'], 'Source table has no value; this is an implementation guard, not safety approval.');
wbgtCase('over-limit', { 'wbgt-nwb': 30 }, 'WBGT=30.2 °C; OVER LIMIT; stop work cycle', ['WBGT30.2 °C', 'OVER LIMIT', 'Stop the work cycle'], 'Implementation warning only.');
wbgtCase('turnout-SCBA-margin', { 'wbgt-cloth': -2 }, 'No adjusted WBGT, table threshold, numerical margin or clearance in turnout gear.', ['Adjusted WBGTnot valid', 'Screening TLVnot applicable', 'Marginnot applicable', 'Statusnot assessed', 'cannot establish a safe work period'], 'Implementation guard only; no heat-strain or department SOP approval.');
record('Q030 firefighter-rehab-wbgt-heat-stress', 'ACGIH-edition-and-rehab-source-review', { tableSource: 'CCOHS 2026 fact sheet, revised 2026-06-30; DIR-hosted ACGIH heat-tlv.pdf', originalACGIHBooklet: 'not directly fetched' },
  'Record exact ACGIH edition/table and separately verify any remaining NFPA/SOP claims.',
  'CCOHS Table 1 reproduces the screening grid and cites ACGIH 2026 TLVs/BEIs p.242; Table 2 excludes completely encapsulating suits and says factors are not additive. DIR-hosted ACGIH text contains the same grid and exclusion. ACGIH’s own page says detailed documentation is subscriber/purchase only; NIOSH wording and ~20 °C threshold were not independently fetched.', 'REVIEW',
  'UNVERIFIED: direct original ACGIH 2026 booklet retrieval, NFPA 1584 and department-specific rehab intervals. The unsupported NIOSH/~20 °C statement was removed; the prior turnout margin failure is corrected without approving the table for PPE.');

const counts = results.reduce((a, r) => { a[r.status] = (a[r.status] || 0) + 1; return a; }, {});
console.log(JSON.stringify({ summary: { vectors: results.length, ...counts }, failed: results.filter(r => r.status === 'FAIL').map(r => ({ tool: r.tool, kind: r.kind })), review: results.filter(r => r.status === 'REVIEW').map(r => ({ tool: r.tool, kind: r.kind })) }));
