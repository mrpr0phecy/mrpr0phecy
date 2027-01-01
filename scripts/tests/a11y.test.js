#!/usr/bin/env node
'use strict';
// Run: node --test scripts/tests/a11y.test.js
//
// `scripts/check-a11y.py` grew a fourth rule on 2026-09-23: a click handler
// belongs on something the keyboard can reach. A `<div>` or `<span>` with
// `onclick=` and no `role=`/`tabindex=` cannot be focused, so it cannot be
// activated without a mouse at all — the visitor using a keyboard sees a row
// that does nothing, and a screen reader is told nothing is there. Eighteen of
// these were live: trigonometry's six quick-nav pills (one of which pointed at
// a section id the card never had), ai-toolbox's four trending rows (a click
// threw on a block that does not exist), linux-regex-tester's five pattern
// chips, xmas-card-writer-assistant's three alternative tiles, and
// opensourcenews.html's volume button and three presenter badges.
//
// Pinned here: the unreachable shapes fail with the line, the reachable shapes
// (a real button, a div that declares role= and tabindex=, an element with no
// handler) stay quiet, and the catalogue is clean.
//
// Fixtures are .card, not .html: the sitemap lists every tracked .html file, so
// a fixture with that extension would be published to the live site.

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const CHECKER = path.join(ROOT, 'scripts', 'check-a11y.py');
const f = name => path.join('scripts', 'tests', 'fixtures', name);

function run(...files) {
  try {
    return { code: 0, out: execFileSync('python3', [CHECKER, ...files], { cwd: ROOT, encoding: 'utf8' }) };
  } catch (e) {
    return { code: e.status, out: `${e.stdout || ''}${e.stderr || ''}` };
  }
}

const tests = [];
function test(name, fn) { tests.push([name, fn]); }

test('a div or span with a click handler fails, naming the line', () => {
  const r = run(f('a11y-click-unreachable.card'));
  assert.strictEqual(r.code, 1, 'the keyboard cannot reach either element');
  assert.match(r.out, /a11y-click-unreachable\.card:4: <div> has a click handler but cannot be focused/);
  assert.match(r.out, /a11y-click-unreachable\.card:5: <span> has a click handler but cannot be focused/);
  assert.match(r.out, /use <button type="button">/, 'and says what to use instead');
});

test('a real button, and a div that declares itself, stay quiet', () => {
  const r = run(f('a11y-click-reachable.card'));
  assert.strictEqual(r.code, 0, `both shapes are reachable — ${r.out}`);
  assert.doesNotMatch(r.out, /FAIL/);
});

test('fixed high-risk cards keep accessible names on every form control', () => {
  for (const slug of [
    'astronomy', 'mortgage', 'networth', 'rent',
    'currency', 'discount', 'fuelcost', 'grocerybudget', 'idealweight', 'inflation',
    'leanbodymass', 'loan', 'macros', 'retirement', 'roi', 'tip-calculator',
    'uk-parking-appeal-builder', 'unit-price-comparator',
    'essential-oil-dilution-calc', 'fire-escape-smoke-safety-planner', 'poison-chemical-exposure-response',
    'differential-equations', 'magnetic-eddy-current-brake',
    'boxing-three-judge-simulator', 'hash-generator',
    'inverter-sizing', 'resistor-color-code', 'pro-invoice-recurring-studio',
    'pro-form-builder-studio', 'pro-flashcard-spaced-repetition-studio',
    'transformer-calculator', 'melting-point-finder',
    'magic-background-eraser-pro', 'pro-database-grid-studio', 'pro-image-compressor-studio',
    'physics', 'quantum-wave-packet-tunneling', 'thermodynamics',
    'b2b-cold-email-sequence-generator', 'cookie-consent-banner-builder',
    'email-signature-generator', 'image-optimiser-studio', 'meeting-cost-live-ticker',
    'photo-watermark-studio', 'pro-audio-studio', 'pro-design-canvas-studio',
    'pro-doc-scanner-studio', 'pro-email-visual-builder-studio',
    'pro-landing-page-builder-studio', 'pro-password-vault-studio',
    'pro-video-toolkit', 'pro-whiteboard-studio', 'secure-file-vault-encryptor',
    'transcribe-subtitle-studio-pro',
    'atmospheric-plasma-globe', 'chaotic-magnetic-pendulum', 'cosmic-ray-cloud-chamber',
    'edu-country-data', 'energy', 'fluid-vortex-smoke-tunnel', 'nature-id-trainer',
    'physics-unit-converter-matrix', 'lighting-design', 'optomechanical-laser-tweezer',
    'bernoulli-levitating-air-stream', 'circuit-calculator',
    'diffraction-grating-laser-spectrometer', 'double-slit-quantum-eraser',
    'foucault-pendulum-earth-spin', 'gravitational-lensing-black-hole',
    'microbiology', 'motor-startup', 'seed-germination-calculator', 'wire-gauge',
    'cymatic-sound-sculpture-3d', 'ferrofluid-spike-sculpture',
    'fiber-optic-total-internal-reflection', 'gravitational-n-body-galaxy-collision',
    'kelvin-helmholtz-cloud-instability', 'magnetic-levitation-meissner-lab',
    'moire-interference-lattice', 'newton-cradle-momentum-mesh',
    'optical-soliton-wave-tank', 'prism-optics-ray-refraction',
    'capacitor-calculator', 'color-palette-extractor', 'conduit-sizing',
    'edu-dna-translator', 'geology', 'inductance-calculator', 'lab-planner',
    'lab-safety', 'materials-science', 'optics', 'pendulum-wave-harmonograph',
    'photon-quantum-energy', 'reaction-diffusion-turing-patterns', 'reality-dimensions',
    'reality-fundamental-constants', 'reality-scale-of-reality', 'reality-spacetime-curvature',
    'reality-universe-timeline', 'reality-what-is-consciousness',
    'reality-why-something-rather-than-nothing', 'schlier-flow-thermal-shadow',
    'science-quiz', 'solar-system-simulator',
    'spontaneous-synchronization-kuramoto', 'van-de-graaff-electrostatic-generator',
    'cv-builder', 'palette-swapper', 'go-outsideometer', 'css-glassmorphism-gradient-generator',
    'color-contrast-checker', 'compoundinterest', 'ancient-egypt-quiz', 'multilingual-phrase-matrix', 'bank-complaint-tracker', 'birding-life-list-tally', 'dog-safe-toxic-food-checker', 'chemistry', 'edu-timeline-builder', 'bmr', 'bodyfat', 'percentages', 'youtube-dj'
  ]) {
    const out = execFileSync('node', ['scripts/test-card.js', `cards/${slug}.html`, '--nameless'], {
      cwd: ROOT,
      encoding: 'utf8'
    });
    assert.match(out, /no control or field without an accessible name\./, slug);
    assert.doesNotMatch(out, /field\(s\) with no accessible name/, slug);
  }
});

test('multilingual phrase matrix scroll region is keyboard reachable and named', () => {
  const card = fs.readFileSync(path.join(ROOT, 'cards', 'multilingual-phrase-matrix.html'), 'utf8');
  assert.match(card, /id="polyglot-languages-grid"[^>]*role="region"[^>]*aria-label="Language phrase cards"[^>]*tabindex="0"/);
});

test('scrollable card regions have names and can receive keyboard focus', () => {
  const contracts = [
    ['anime-japanese-phrases-tropes', 'aj-phrase-grid', 'Phrase cards'],
    ['bank-dispute-letter', 'bd-letter', 'Generated dispute letter'],
    ['biology-tools', 'bt-quick-guide', 'Biology quick guide'],
    ['room-layout-planner', 'roomlay-canvas-wrap', 'Room layout drawing area; scroll to view the full plan'],
    ['chemistry', 'periodic-table-container', 'Scrollable periodic table'],
    ['dog-safe-toxic-food-checker', 'food-results-container', 'Food safety results'],
    ['edu-timeline-builder', 'tl-canvas', 'Timeline events'],
    ['anime-filler-canon-guide', 'af-ranges-list', 'Episode ranges'],
    ['anime-recommendation-mood-engine', 'am-results-list', 'Anime recommendations'],
    ['bank-credit-score-dispute', 'bcr-letter', 'Generated credit-report dispute letter'],
    ['bank-fos-complaint', 'bf-letter', 'Generated Financial Ombudsman complaint'],
    ['bank-interest-reclaim', 'bi-letter', 'Generated overdraft reclaim letter'],
    ['bank-sar-request', 'bsar-letter', 'Generated subject access request letter'],
    ['bank-section75-claim', 'bs75-letter', 'Generated Section 75 claim letter'],
    ['cartographers-world-forge', 'cwf-realms', 'Generated realms'],
    ['cartographers-world-forge', 'cwf-history', 'Generation history'],
    ['chi-square-lab', 'csl-ind-wrap', 'Contingency table inputs'],
    ['clientflow-pro', 'cfpro-items-scroll', 'Scrollable invoice line items'],
    ['constellation-chronicle-star-weaver', 'cc-lore-list', 'Constellation lore'],
    ['electrical-standards', 'standards-details', 'Selected standard details'],
    ['electrical-standards', 'standards-comparison-wrap', 'International standards comparison table'],
  ];
  for (const [slug, id, label] of contracts) {
    const card = fs.readFileSync(path.join(ROOT, 'cards', `${slug}.html`), 'utf8');
    const element = new RegExp(`<[^>]+id="${id}"[^>]*role="region"[^>]*aria-label="${label}"[^>]*tabindex="0"`);
    assert.match(card, element, `${slug} ${id} must be named and keyboard-focusable`);
  }
});

test('every labelled preformatted output across the catalogue uses an allowed landmark role', () => {
  const cardsDir = path.join(ROOT, 'cards');
  for (const filename of fs.readdirSync(cardsDir).filter(name => name.endsWith('.html'))) {
    const card = fs.readFileSync(path.join(cardsDir, filename), 'utf8');
    for (const match of card.matchAll(/<pre\b[^>]*aria-label=["'][^"']+["'][^>]*>/gi)) {
      assert.match(match[0], /\brole=["'][^"']+["']/i, `${filename}: labelled preformatted outputs need a valid role`);
    }
  }
});

test('generated plain-text reports use labelled regions rather than prohibited pre aria-labels', () => {
  const slugs = [
    'ai-agent-action-preflight', 'ai-agent-consent-receipt', 'ai-agent-delegation-contract',
    'ai-agent-handoff-packet', 'ai-tool-permission-matrix',
    'aquarium-feeding-observation-log', 'aquarium-outage-response-plan',
    'ai-claim-citation-and-confidence-auditor', 'ai-evidence-uncertainty-ledger',
    'ai-output-source-lineage-auditor', 'ai-permission-scope-review', 'ai-prompt-injection-triage',
    'ai-data-memory-retention-map', 'aquarium-filter-service-history', 'aquarium-fish-care-handover',
    'aquarium-fish-observation-log', 'aquarium-livestock-transfer-checklist',
    'aquarium-maintenance-due-planner', 'aquarium-quarantine-setup-checklist',
    'aquarium-water-source-change-log', 'aquarium-water-test-trend-ledger'
  ];
  for (const slug of slugs) {
    const card = fs.readFileSync(path.join(ROOT, 'cards', `${slug}.html`), 'utf8');
    assert.match(card, new RegExp(`<pre id="${slug}-output" role="region" tabindex="0" aria-label="[^"]+"`), `${slug} output must be a named focusable region`);
  }
});

test('recently audited selects are named and chemistry inputs shrink within mobile columns', () => {
  const birding = fs.readFileSync(path.join(ROOT, 'cards', 'birding-life-list-tally.html'), 'utf8');
  const dog = fs.readFileSync(path.join(ROOT, 'cards', 'dog-safe-toxic-food-checker.html'), 'utf8');
  const chemistry = fs.readFileSync(path.join(ROOT, 'cards', 'chemistry.html'), 'utf8');
  const dreamSigns = fs.readFileSync(path.join(ROOT, 'cards', 'dream-sign-frequency-matrix.html'), 'utf8');
  const collaboration = fs.readFileSync(path.join(ROOT, 'cards', 'collaboration.html'), 'utf8');
  const aquariumScape = fs.readFileSync(path.join(ROOT, 'cards', 'aquarium-substrate-hardscape-calculator.html'), 'utf8');
  assert.match(birding, /id="life-habitat-input" aria-label="Habitat for sighting"/);
  assert.match(dog, /id="food-filter-select" aria-label="Filter foods by safety"/);
  assert.match(dreamSigns, /id="ds-input-cat" aria-label="Dream sign category"/);
  assert.match(aquariumScape, /id="as2-scape-style" aria-label="Hardscape stone and wood style"/);
  assert.match(collaboration, /data-task-status data-id="\$\{tpEscapeHtml\(task\.id\)\}" aria-label="Status for/);
  assert.doesNotMatch(collaboration, /onchange="tpUpdateTaskStatus\('\$\{task\.id\}'/);
  assert.match(chemistry, /grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
  assert.match(chemistry, /id="chem-input"[^>]*style="width:100%;min-width:0;"/);
});

test('the shared voice button accessible name includes its visible label', () => {
  const boot = fs.readFileSync(path.join(ROOT, 'voice-boot.js'), 'utf8');
  const full = fs.readFileSync(path.join(ROOT, 'voice.js'), 'utf8');
  const visible = boot.match(/label\.textContent\s*=\s*'([^']+)'/);
  const bootName = boot.match(/fab\.setAttribute\('aria-label',\s*'([^']+)'\)/);
  const fullName = full.match(/fab\.setAttribute\('aria-label',\s*'([^']+)'\)/);
  assert.ok(visible && bootName && fullName, 'both shared voice-button implementations must define visible and accessible names');
  assert.ok(bootName[1].includes(visible[1]), 'boot button aria-label must contain its visible label');
  assert.ok(fullName[1].includes(visible[1]), 'full engine button aria-label must contain its visible label');
});

test('the tax card keeps its section heading order intact', () => {
  const tax = fs.readFileSync(path.join(ROOT, 'cards', 'tax.html'), 'utf8');
  assert.match(tax, /<h3[^>]*>📋 Tax Settings<\/h3>/);
  assert.doesNotMatch(tax, /<h4[^>]*>📋 Tax Settings<\/h4>/);
});

test('mortgage chart controls can wrap and debt sliders retain a 24px target height', () => {
  const mortgage = fs.readFileSync(path.join(ROOT, 'cards', 'mortgage.html'), 'utf8');
  const debt = fs.readFileSync(path.join(ROOT, 'cards', 'debtpayoff.html'), 'utf8');
  assert.match(mortgage, /flex-wrap:wrap[^>]*gap:8px;margin-bottom:16px/);
  assert.match(debt, /input\[type="range"\]\s*\{\s*height:\s*24px;/);
});

test('the net-worth dashboard constrains its mobile grid, targets, and status notifications', () => {
  const source = fs.readFileSync(path.join(ROOT, 'cards', 'networth.html'), 'utf8');
  assert.match(source, /@media \(max-width: 760px\)\s*\{\s*#nw-dashboard-grid\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(source, /\.nw-entry-fields \.nw-remove-btn\s*\{\s*min-width:\s*44px;\s*min-height:\s*44px;/);
  assert.match(source, /notification\.setAttribute\('role',\s*'status'\)/);
  assert.match(source, /closest\('main'\).*\|\| document\.querySelector\('main'\)/);
  assert.match(source, /host\.appendChild\(notification\)/);
});

test('finance/health findings retain semantic headings, live regions and responsive actions', () => {
  const fuel = fs.readFileSync(path.join(ROOT, 'cards', 'fuelcost.html'), 'utf8');
  const ideal = fs.readFileSync(path.join(ROOT, 'cards', 'idealweight.html'), 'utf8');
  const inflation = fs.readFileSync(path.join(ROOT, 'cards', 'inflation.html'), 'utf8');
  const macros = fs.readFileSync(path.join(ROOT, 'cards', 'macros.html'), 'utf8');
  const tip = fs.readFileSync(path.join(ROOT, 'cards', 'tip-calculator.html'), 'utf8');
  const unitPrice = fs.readFileSync(path.join(ROOT, 'cards', 'unit-price-comparator.html'), 'utf8');
  assert.match(fuel, /<h3[^>]*>📍 Trip Information<\/h3>/);
  assert.match(ideal, /<h3[^>]*>\s*<span[^>]*>👤<\/span> Your Profile/);
  assert.match(inflation, /<h3[^>]*>\s*<span[^>]*>💰<\/span> Your Financial Scenario/);
  assert.match(macros, /notification\.setAttribute\('role',\s*'status'\)/);
  assert.match(macros, /host\.appendChild\(notification\)/);
  assert.match(macros, /mcSlideIn[\s\S]*?translateY\(-8px\)/);
  assert.match(tip, /display:flex;flex-wrap:wrap;justify-content:space-between/);
  assert.match(unitPrice, /aria-label="Multi-buy quantity for item ' \+ n \+ '"/);
});

test('the catalogue is clean', () => {
  const r = run();
  assert.strictEqual(r.code, 0, `a click target is unreachable — ${r.out}`);
  const files = fs.readdirSync(path.join(ROOT, 'cards')).filter(n => n.endsWith('.html')).length +
    fs.readdirSync(ROOT).filter(n => n.endsWith('.html')).length;
  assert.match(r.out, new RegExp(`a11y scan: ${files} files`));
});

(async () => {
  for (const [name, fn] of tests) {
    try {
      fn();
      console.log(`  ok   ${name}`);
    } catch (e) {
      console.error(`  FAIL ${name}`);
      console.error(`       ${e.message.split('\n').join('\n       ')}`);
      process.exitCode = 1;
    }
  }
  console.log('');
})();
