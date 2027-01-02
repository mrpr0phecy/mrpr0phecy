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

test('role-only control names and narrow-screen defects from the latest batch stay fixed', () => {
  const contracts = {
    'flash-flood-lab': ['rfl-slider-rain', 'rfl-slider-dur', 'rfl-slider-area', 'rfl-slider-inf', 'rfl-slider-slope', 'rfl-slider-amc'],
    'linux-disk-analyzer': ['ld-total', 'ld-unit', 'ld-fs', 'ld-use', 'ld-conv-val', 'ld-conv-from'],
    'rock-cycle-mineral-id-lab': ['rck-slider-temp', 'rck-slider-press', 'rck-slider-hard', 'rck-select-streak', 'rck-select-lustre', 'rck-select-cleavage'],
    'sl-avatar-height-calculator': ['sl-av-ht', 'sl-av-thick', 'sl-av-fit', 'sl-av-head', 'sl-av-leg', 'sl-av-arm'],
    'sl-mesh-upload-cost': ['sl-mesh-hi', 'sl-mesh-med', 'sl-mesh-low', 'sl-mesh-lowest', 'sl-mesh-physics', 'sl-mesh-mats'],
    'environmental-baseline-survey': ['ebs-temp-observed', 'ebs-rh-observed', 'ebs-sound-observed', 'ebs-light-observed', 'ebs-magnetic-observed'],
    'lunar-tide-simulator': ['tid-slider-days', 'tid-slider-mdist', 'tid-slider-sdist', 'tid-slider-amp', 'tid-slider-clock'],
    'music-quiz': ['mq-category', 'mq-difficulty', 'mq-question-count', 'mq-timer', 'mq-sound'],
    'number-theory': ['nt-modular-op', 'nt-sequence-type', 'nt-sequence-limit', 'nt-from-base', 'nt-to-base'],
    'sand-dune-lab': ['dun-slider-wind', 'dun-slider-var', 'dun-slider-supply', 'dun-slider-grain', 'dun-slider-veg'],
    'solar-system-3d-orrery': ['sol-slider-zoom', 'sol-slider-speed', 'sol-slider-tilt', 'sol-slider-scale', 'sol-slider-extra'],
    'tsunami-runup-simulator': ['tsn-slider-mag', 'tsn-slider-depth', 'tsn-slider-dist', 'tsn-slider-slope', 'tsn-slider-speed'],
    'daylight-room-simulator': ['dl-time', 'dl-month', 'dl-orient', 'dl-winw'],
    'earthquake-seismograph-lab': ['eqk-slider-mag', 'eqk-slider-depth', 'eqk-slider-dist', 'eqk-slider-q'],
    'erosion-landscape-lab': ['ero-slider-rain', 'ero-slider-k', 'ero-slider-veg', 'ero-slider-speed'],
    'food-web-ecosystem-lab': ['fwb-slider-sun', 'fwb-slider-pred', 'fwb-slider-speed', 'fwb-slider-eff'],
    household: ['hh-filter-category', 'hh-filter-person', 'hh-filter-status', 'hh-reminder-time'],
    'meteor-shower-sky-lab': ['msh-slider-zhr', 'msh-slider-speed', 'msh-slider-alt', 'msh-slider-lm'],
    'moisture-capillary-simulator': ['ml-wt', 'ml-hum', 'ml-thick', 'ml-speed'],
    'moon-phases-eclipse-geometry': ['mpe-slider-u', 'mpe-slider-node', 'mpe-slider-tilt', 'mpe-slider-cam'],
    'orbital-mechanics-playground': ['orb-slider-speed', 'orb-slider-dir', 'orb-select-gm', 'orb-slider-warp'],
    'phenology-gdd-calendar-lab': ['phe-slider-lat', 'phe-slider-warm', 'phe-slider-uhi', 'phe-slider-smooth'],
    'pipe-flow-simulator': ['pfs-dia', 'pfs-flow', 'pfs-restrict', 'pfs-visc'],
    'planet-surface-3d-explorer': ['psx-slider-spin', 'psx-slider-tilt', 'psx-slider-sun', 'psx-slider-labels'],
    'room-acoustics-simulator': ['ec-w', 'ec-l', 'ec-sx', 'ec-sy'],
    'structural-beam-stress': ['sg-pos', 'sg-force', 'sg-len', 'sg-depth'],
    'tornado-fujita-lab': ['torn-slider-cape', 'torn-slider-shear', 'torn-slider-core', 'torn-slider-rough'],
    'volcanic-eruption-simulator': ['vol-slider-vis', 'vol-slider-gas', 'vol-slider-vent', 'vol-slider-slope'],
    'coat-or-no-coat-weather': ['wth-temp', 'wth-wind', 'wth-opt'],
    'energy-watt-exchange': ['we-sl-kwh', 'we-sl-mass', 'we-sl-speed'],
    'cost-per-use-buy-or-not': ['cpu-uses', 'cpu-hours', 'cpu-joy'],
    'bayes-chance-hall': ['bh-sl-pre', 'bh-sl-sens', 'bh-sl-spec']
  };
  for (const [slug, ids] of Object.entries(contracts)) {
    const card = fs.readFileSync(path.join(ROOT, 'cards', `${slug}.html`), 'utf8');
    for (const id of ids) assert.match(card, new RegExp(`<[^>]+id="${id}"[^>]*aria-label="[^"]+"`), `${slug} #${id} needs an accessible name`);
  }
  const numberTheory = fs.readFileSync(path.join(ROOT, 'cards', 'number-theory.html'), 'utf8');
  const volcano = fs.readFileSync(path.join(ROOT, 'cards', 'volcanic-eruption-simulator.html'), 'utf8');
  assert.match(volcano, /const pG = Math\.max\(0, Math\.min\(1, pressure \/ 100\)\)/, 'canvas ellipse radii must remain nonnegative when pressure drifts below zero');
  assert.match(numberTheory, /id="nt-main-layout"/);
  assert.match(numberTheory, /#nt-main-layout\{grid-template-columns:minmax\(0,1fr\)!important\}/);
  assert.match(numberTheory, /ntQuickInput\(42\).*min-width:36px;min-height:28px/s);
  for (const slug of ['sl-avatar-height-calculator', 'sl-mesh-upload-cost']) {
    const card = fs.readFileSync(path.join(ROOT, 'cards', `${slug}.html`), 'utf8');
    assert.match(card, /@media\(max-width:480px\)/, `${slug} must reduce its inset padding on phones`);
  }
});

test('accessibility names cover encoding, format, output and dynamically generated input controls', () => {
  const contracts = {
    'qr-code-generator': ['qrWifiEnc', 'qrSize', 'qrFg', 'qrBg'],
    'text-to-handwriting': ['th-font', 'th-size', 'th-color', 'th-paper'],
    'unicode-converter': ['uc-unicode', 'uc-html', 'uc-js', 'uc-css'],
    careerpath: ['careerpath-filter-industry', 'careerpath-filter-priority', 'careerpath-filter-status'],
    'flat-pack-confidence-meter': ['fpc-drinks', 'fpc-exp', 'fpc-manual'],
    'jwt-decoder': ['jwt-out-header', 'jwt-out-sig', 'jwt-out-payload'],
    'pan-size-converter': ['pc-from-dim1', 'pc-from-dim2', 'pc-to-dim1'],
    'second-life-visit-supadupaman': ['slvs-slurl', 'slvs-map', 'slvs-greet'],
    'sl-land-tier-calculator': ['sl-land-type', 'sl-land-area', 'sl-land-currency'],
    'sl-time-converter': ['sl-tz-select', 'sl-time-h', 'sl-time-m'],
    'recipeconverter': ['rc-from-unit', 'rc-to-unit']
  };
  for (const [slug, ids] of Object.entries(contracts)) {
    const card = fs.readFileSync(path.join(ROOT, 'cards', `${slug}.html`), 'utf8');
    for (const id of ids) assert.match(card, new RegExp(`<[^>]+id="${id}"[^>]*aria-label="[^"]+"`), `${slug} #${id} needs an accessible name`);
  }
  const markdown = fs.readFileSync(path.join(ROOT, 'cards', 'markdown-table-ascii-generator.html'), 'utf8');
  assert.match(markdown, /Alignment for column/);
  assert.match(markdown, /Heading for column/);
  assert.match(markdown, /Row ' \+ \(r \+ 1\) \+ ', column '/);
  assert.match(markdown, /Generated table in selected format/);
  const bodmas = fs.readFileSync(path.join(ROOT, 'cards', 'order-of-operations-bodmas-trainer.html'), 'utf8');
  assert.match(bodmas, /Answer to question ' \+ \(i \+ 1\) \+ ': ' \+ txt/);
  const mix = fs.readFileSync(path.join(ROOT, 'cards', 'mrprophecy-mix-board.html'), 'utf8');
  assert.match(mix, /aria-label=\"'\+b\+' mixer level/);
  const recipe = fs.readFileSync(path.join(ROOT, 'cards', 'recipeconverter.html'), 'utf8');
  assert.match(recipe, /rc-ing-unit" aria-label="Ingredient unit/);
  const botCard = fs.readFileSync(path.join(ROOT, 'cards', 'second-life-visit-supadupaman.html'), 'utf8');
  assert.match(botCard, /id="slvs-bot" role="region" aria-label="Visitor bot configuration" tabindex="0"/);
  const career = fs.readFileSync(path.join(ROOT, 'cards', 'careerpath.html'), 'utf8');
  assert.match(career, /background:#1b6b36/);
  assert.match(career, /background:#a84b00/);
  assert.match(career, /background:rgba\(255,255,255,0\.06\)/);
  assert.match(career, /background:#334155; color:#f8fafc/);
  const land = fs.readFileSync(path.join(ROOT, 'cards', 'sl-land-tier-calculator.html'), 'utf8');
  assert.match(land, /@media\(max-width:480px\)/);
  assert.match(land, /color:#a99bd1/);
  const time = fs.readFileSync(path.join(ROOT, 'cards', 'sl-time-converter.html'), 'utf8');
  assert.match(time, /color:#79a1b2/);
});

test('additional quiz, time, file, and workspace controls retain contextual names', () => {
  const contracts = {
    'text-to-image': ['ti-size', 'ti-width', 'ti-height'],
    'true-scale-of-space-3d': ['tsc-slider-zoom', 'tsc-slider-tilt', 'tsc-select-focus'],
    'boxing-fight-decision-predictor': ['bfdp-a', 'bfdp-b'],
    'boxing-judge-criteria-trainer': ['bjct-a', 'bjct-b'],
    'boxing-punch-stat-tracker': ['bpst-a', 'bpst-b'],
    'boxing-round-by-round-analyzer': ['brba-a', 'brba-b'],
    'edu-music-theory': ['mt-root', 'mt-type'],
    flashcards: ['fc-filter-category', 'fc-filter-difficulty'],
    geometry: ['geom-output'],
    'hash-checker': ['fh-file', 'fh-compare-algo'],
    history: ['ht-filter-category', 'ht-sort-by'],
    'latex-table-maths-studio': ['ltms-code', 'ltms-escaped'],
    petcare: ['pct-time', 'pct-filter'],
    'prime-factorisation-trainer': ['pft-n', 'pft-pf'],
    'readability-score': ['rs-audience', 'rs-content-type'],
    readingtime: ['rte-breaks', 'rte-format'],
    'snowflake-crystal-lab': ['snf-slider-temp', 'snf-slider-ss']
  };
  for (const [slug, ids] of Object.entries(contracts)) {
    const card = fs.readFileSync(path.join(ROOT, 'cards', `${slug}.html`), 'utf8');
    for (const id of ids) assert.match(card, new RegExp(`<[^>]+id="${id}"[^>]*aria-label="[^"]+"`), `${slug} #${id} needs an accessible name`);
  }
  const petcare = fs.readFileSync(path.join(ROOT, 'cards', 'petcare.html'), 'utf8');
  assert.match(petcare, /color: #555555/);
  assert.match(petcare, /'#b42318'/);
  assert.match(petcare, /'#9a5800'/);
  assert.match(petcare, /'#735000'/);
  const geometry = fs.readFileSync(path.join(ROOT, 'cards', 'geometry.html'), 'utf8');
  assert.match(geometry, /geom-precision" aria-label="Decimal precision for geometry results/);
  const meeting = fs.readFileSync(path.join(ROOT, 'cards', 'meetingplanner.html'), 'utf8');
  for (const name of ['Participant local start time', 'Participant local end time', 'Participant time zone']) assert.ok(meeting.includes(`aria-label="${name}"`));
});

test('the remaining tool batch has named controls and dynamic quiz options', () => {
  const names = {
    'garden-task': ['gtc-filter', 'gtc-output'],
    'speed-distance-time-calculator': ['sdtc-du', 'sdtc-su'],
    'thermal-wall-simulator': ['tw-tin', 'tw-tout'], transposer: ['tp-semitones', 'transptp-output'],
    trigonometry: ['angleInput', 'problemType'],
    'voxel-monolith-3d-time-capsule': ['vm-preset-select', 'vm-history-slider'],
    'youth-caption-generator': ['yc-mood', 'yc-ctx'], 'youth-playlist-name': ['yp-genre', 'yp-season'],
    'ascii-text-banner-art-generator': ['atb-font-style'], 'base64-text-encoder-decoder': ['bted-file-input'],
    birthday: ['br-filter'], 'business-writing': ['bw-output'], 'caffeine-half-life-bedtime-check': ['caf-halflife'],
    'chord-finder': ['chord-output'], 'chord-progression': ['progression-output'], 'classical-cipher-suite': ['cip-input'],
    'clip-short': ['cs-time-slider'], 'clock-reading-trainer': ['clk-sm'], 'community-fridge-starter-kit': ['cfrs-vols'],
    'complex-numbers': ['cn-output'], 'constant-treasury': ['ct-sl-d'], 'cooking-time-adjuster': ['cta-time-unit'],
    'creative-writing': ['minimalTextarea'], 'cron-expression-builder': ['csb-cron-str'], 'csv-to-json': ['cjtc-out'],
    'edu-constellation-map': ['cm-const'], 'equation-solver': ['es-output'], 'houseplant-matchmaker': ['hpm-drama'],
    'huffman-coding-compression': ['huf-input'], 'image-base64-data-url-converter': ['b64-file-input'],
    'image-color-picker-palette-extractor': ['icpk-file'], 'ingredient-scaler': ['is-baker-flour'],
    'instrument-care': ['care-last-maintenance'], 'interval-trainer': ['interval-output'],
    'japanese-numbers-counters': ['counter-num-slider'], 'json-yaml-diff-validator': ['jyd-indent'],
    'keyboard-event-key-code-inspector': ['keki-snippet-area'], laundry: ['laundry-filter'], 'linear-algebra': ['linearla-output'],
    'linux-ssh-generator': ['lssh-type'], 'lucid-reality-check-trainer': ['rc-timer-interval'],
    'markdown-live-editor': ['markdown-raw-input'], 'markdown-to-html-printer': ['mdf-theme-select'],
    'math-practice': ['ss-output'], mealplanner: ['mp-plan-template'], 'mean-median-mode': ['stats'],
    'meme-generator': ['memeg-file'], 'memento-mori-life-ticker': ['mmt-expect'], 'mind-map-studio': ['mmap-file'],
    'negotiation-prep-studio': ['ngps-brief'], password: ['pw-length-slider'], 'pathfinding-algorithm-visualizer': ['pth-algo'],
    'prime-factor-tool': ['pf-n'], 'prompt-architect': ['architected-prompt-output'], 'qr-code-reader-scanner': ['qrs-file-input'],
    'sl-lsl-script-generator': ['sl-lsl-range'], 'sl-outfit-planner': ['sl-outfit-cat'], 'sl-prim-budget-planner': ['sl-prim-budget-range'],
    'song-writer': ['sw-output'], 'sorting-algorithm-visualizer': ['srt-algo'], 'svg-path-optimizer-cleaner': ['spoc-output-svg'],
    'tempo-map': ['temp-output'], 'thumbnail-generator': ['thumbgen-file'], timer: ['timer-presets'],
    'times-tables-drill-trainer': ['ttd-ans'], travel: ['tp-currency'], 'truck-axle-weight-bridge-formula': ['axw-copy'],
    'truck-breakdown-triage': ['bdt-copy'], 'truck-cost-per-mile': ['cpm-copy'], 'truck-grade-descent-speed': ['grd-copy'],
    'truck-load-offer-decider': ['lod-copy'], 'truck-load-planner': ['tlp-copy'], 'truck-stopping-distance': ['stp-copy'],
    'url-encoder-decoder': ['urlx-res'], 'uuid-generator': ['ugbg-out'], workhours: ['wh-currency'], 'youth-color-palette': ['yp-vibe']
  };
  for (const [slug, ids] of Object.entries(names)) {
    const card = fs.readFileSync(path.join(ROOT, 'cards', `${slug}.html`), 'utf8');
    for (const id of ids) assert.match(card, new RegExp(`<[^>]+id="${id}"[^>]*aria-label="[^"]+"`), `${slug} #${id} needs a name`);
  }
  const quiz = fs.readFileSync(path.join(ROOT, 'cards', 'quiz.html'), 'utf8');
  assert.match(quiz, /aria-label="Answer option \$\{letters\[optionCount\]\}"/);
  assert.match(quiz, /aria-label="Mark option \$\{letters\[optionCount\]\} as the correct answer"/);
});

test('Ohms law validation uses an announced inline message, not console errors', () => {
  const card = fs.readFileSync(path.join(ROOT, 'cards', 'ohms-law.html'), 'utf8');
  assert.match(card, /id="ol-feedback" class="ol-feedback" role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(card, /feedback\.textContent = message/);
  assert.doesNotMatch(card, /console\.error\(`❌ \$\{message\}`\)/);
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
