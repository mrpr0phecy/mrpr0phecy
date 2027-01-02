'use strict';
// Focused browser audit for the home page plus the named high-risk set in CHECKLIST.md.
// Scratch-only dependencies: puppeteer-core, @sparticuz/chromium, axe-core in /tmp/tenv.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { brotliDecompressSync } = require('node:zlib');
const { pathToFileURL } = require('node:url');
const ROOT = path.resolve(__dirname, '..');
const DEPS = '/tmp/tenv/node_modules';
const puppeteer = require(path.join(DEPS, 'puppeteer-core'));
// @sparticuz/chromium is ESM; load it dynamically inside the async runner.
const axePath = require.resolve(path.join(DEPS, 'axe-core'));
const allPages = ['index.html', 'tools-index.html',
  'tool/bmi.html', 'tool/pregnancy-due-date-calculator.html', 'tool/egfr-creatinine-clearance-calculator.html',
  'tool/news2-early-warning-score.html', 'tool/clinical-fluid-requirements-calculator.html',
  'tool/weight-based-dose-calculator.html', 'tool/iv-drip-rate-infusion-calculator.html',
  'tool/qtc-heart-interval-calculator.html', 'tool/chads2vasc-hasbled-calculator.html', 'tool/apgar-score-calculator.html',
  'tool/abg-blood-gas-interpreter.html', 'tool/mortgage.html', 'tool/salary.html', 'tool/tax.html',
  'tool/uk-stamp-duty-calculator.html', 'tool/tenancy-deposit-calculator.html', 'tool/debtpayoff.html',
  'tool/uk-court-fee-calculator.html', 'tool/uk-limitation-period-calculator.html', 'tool/redundancy-notice-calculator.html',
  'tool/networth.html', 'tool/rent.html',
  'tool/currency.html', 'tool/discount.html', 'tool/fuelcost.html', 'tool/grocerybudget.html',
  'tool/idealweight.html', 'tool/inflation.html', 'tool/leanbodymass.html', 'tool/loan.html',
  'tool/macros.html', 'tool/retirement.html', 'tool/roi.html', 'tool/tip-calculator.html',
  'tool/uk-parking-appeal-builder.html', 'tool/unit-price-comparator.html',
  'tool/essential-oil-dilution-calc.html', 'tool/fire-escape-smoke-safety-planner.html',
  'tool/poison-chemical-exposure-response.html',
  'tool/differential-equations.html', 'tool/magnetic-eddy-current-brake.html',
  'tool/boxing-three-judge-simulator.html', 'tool/hash-generator.html',
  'tool/inverter-sizing.html', 'tool/resistor-color-code.html', 'tool/pro-invoice-recurring-studio.html',
  'tool/pro-form-builder-studio.html', 'tool/pro-flashcard-spaced-repetition-studio.html',
  'tool/transformer-calculator.html', 'tool/melting-point-finder.html',
  'tool/magic-background-eraser-pro.html', 'tool/pro-database-grid-studio.html',
  'tool/pro-image-compressor-studio.html', 'tool/physics.html',
  'tool/quantum-wave-packet-tunneling.html', 'tool/thermodynamics.html',
  'tool/b2b-cold-email-sequence-generator.html', 'tool/cookie-consent-banner-builder.html',
  'tool/email-signature-generator.html', 'tool/image-optimiser-studio.html',
  'tool/meeting-cost-live-ticker.html', 'tool/photo-watermark-studio.html',
  'tool/pro-audio-studio.html', 'tool/pro-design-canvas-studio.html',
  'tool/pro-doc-scanner-studio.html', 'tool/pro-email-visual-builder-studio.html',
  'tool/pro-landing-page-builder-studio.html', 'tool/pro-password-vault-studio.html',
  'tool/pro-video-toolkit.html', 'tool/pro-whiteboard-studio.html',
  'tool/secure-file-vault-encryptor.html', 'tool/transcribe-subtitle-studio-pro.html',
  'tool/atmospheric-plasma-globe.html', 'tool/chaotic-magnetic-pendulum.html',
  'tool/cosmic-ray-cloud-chamber.html', 'tool/edu-country-data.html', 'tool/energy.html',
  'tool/fluid-vortex-smoke-tunnel.html', 'tool/nature-id-trainer.html',
  'tool/physics-unit-converter-matrix.html', 'tool/lighting-design.html',
  'tool/optomechanical-laser-tweezer.html',
  'tool/cymatic-sound-sculpture-3d.html', 'tool/ferrofluid-spike-sculpture.html',
  'tool/fiber-optic-total-internal-reflection.html', 'tool/gravitational-n-body-galaxy-collision.html',
  'tool/kelvin-helmholtz-cloud-instability.html', 'tool/magnetic-levitation-meissner-lab.html',
  'tool/moire-interference-lattice.html', 'tool/newton-cradle-momentum-mesh.html',
  'tool/optical-soliton-wave-tank.html', 'tool/prism-optics-ray-refraction.html',
  'tool/bernoulli-levitating-air-stream.html', 'tool/circuit-calculator.html',
  'tool/diffraction-grating-laser-spectrometer.html', 'tool/double-slit-quantum-eraser.html',
  'tool/foucault-pendulum-earth-spin.html', 'tool/gravitational-lensing-black-hole.html',
  'tool/microbiology.html', 'tool/motor-startup.html', 'tool/seed-germination-calculator.html',
  'tool/wire-gauge.html',
  'tool/capacitor-calculator.html', 'tool/color-palette-extractor.html',
  'tool/conduit-sizing.html', 'tool/edu-dna-translator.html', 'tool/geology.html',
  'tool/inductance-calculator.html', 'tool/lab-planner.html', 'tool/lab-safety.html',
  'tool/materials-science.html', 'tool/optics.html', 'tool/pendulum-wave-harmonograph.html',
  'tool/photon-quantum-energy.html', 'tool/reaction-diffusion-turing-patterns.html',
  'tool/reality-dimensions.html', 'tool/reality-fundamental-constants.html',
  'tool/reality-scale-of-reality.html', 'tool/reality-spacetime-curvature.html',
  'tool/reality-universe-timeline.html', 'tool/reality-what-is-consciousness.html',
  'tool/reality-why-something-rather-than-nothing.html', 'tool/schlier-flow-thermal-shadow.html',
  'tool/science-quiz.html', 'tool/solar-system-simulator.html',
  'tool/spontaneous-synchronization-kuramoto.html', 'tool/van-de-graaff-electrostatic-generator.html',
  'tool/cv-builder.html', 'tool/palette-swapper.html', 'tool/go-outsideometer.html',
  'tool/css-glassmorphism-gradient-generator.html',
  'tool/color-contrast-checker.html', 'tool/compoundinterest.html', 'tool/ancient-egypt-quiz.html', 'tool/multilingual-phrase-matrix.html', 'tool/ai-toolbox.html', 'tool/anime-japanese-phrases-tropes.html', 'tool/bank-dispute-letter.html', 'tool/biology-tools.html', 'tool/coincidence-finder.html', 'tool/csv-data-studio.html', 'tool/geography.html', 'tool/goaltracker.html', 'tool/group-expense-splitter.html', 'tool/pro-design-canvas-studio.html', 'tool/pro-database-grid-studio.html', 'tool/pro-form-builder-studio.html', 'tool/pro-flashcard-spaced-repetition-studio.html', 'tool/pro-landing-page-builder-studio.html', 'tool/pro-whiteboard-studio.html', 'tool/transcribe-subtitle-studio-pro.html', 'tool/room-layout-planner.html', 'tool/bank-complaint-tracker.html', 'tool/birding-life-list-tally.html', 'tool/chemistry.html', 'tool/cleaning.html', 'tool/cover-letter.html', 'tool/cv-builder.html', 'tool/dog-safe-toxic-food-checker.html', 'tool/edu-timeline-builder.html', 'tool/anime-filler-canon-guide.html', 'tool/anime-recommendation-mood-engine.html', 'tool/bank-credit-score-dispute.html', 'tool/bank-fos-complaint.html', 'tool/bank-interest-reclaim.html', 'tool/bank-sar-request.html', 'tool/bank-section75-claim.html', 'tool/boxing-round-timer-bell.html', 'tool/capo-calculator.html', 'tool/cartographers-world-forge.html', 'tool/censorship-monitor.html', 'tool/chi-square-lab.html', 'tool/clientflow-pro.html', 'tool/clipboard-history.html', 'tool/collaboration.html', 'tool/constellation-chronicle-star-weaver.html', 'tool/contract-sentinel-pro.html', 'tool/darts-average-and-leg-tracker.html', 'tool/discrete-math.html', 'tool/dream-sign-frequency-matrix.html', 'tool/electrical-standards.html', 'tool/event.html', 'tool/gardening.html', 'tool/gpa.html', 'tool/bmr.html',
  'tool/bodyfat.html', 'tool/age-calculator.html', 'tool/percentages.html',
  'tool/audio-tone-frequency-generator.html', 'tool/youtube-dj.html', 'tool/wifi-qr-generator.html',
  'tool/accessible-error-recovery-map.html', 'tool/accessible-table-header-checker.html',
  'tool/accessible-document-export-check.html', 'tool/accessible-event-arrival-path-check.html',
  'tool/accessible-media-player-controls-planner.html', 'tool/accessible-reading-plan-builder.html',
  'tool/accessibility-workaround-inventory.html', 'tool/accessible-user-testing-session-planner.html',
  'tool/ai-agent-action-preflight.html', 'tool/ai-agent-consent-receipt.html',
  'tool/ai-agent-delegation-contract.html', 'tool/ai-agent-handoff-packet.html',
  'tool/ai-function-call-schema-validator.html', 'tool/ai-prompt-injection-defense-lab.html',
  'tool/ai-tool-permission-matrix.html', 'tool/ai-tool-use-simulator.html',
  'tool/aquarium-co2-drop-checker-calculator.html', 'tool/aquarium-feeding-observation-log.html',
  'tool/aquarium-heater-chiller-calculator.html', 'tool/aquarium-medication-dosing-calculator.html',
  'tool/aquarium-nitrogen-cycle-tracker.html', 'tool/aquarium-outage-response-plan.html',
  'tool/aquarium-stocking-compatibility-calculator.html', 'tool/aquarium-water-change-salinity-calculator.html',
  'tool/ai-claim-citation-and-confidence-auditor.html', 'tool/ai-evidence-uncertainty-ledger.html',
  'tool/ai-output-source-lineage-auditor.html', 'tool/ai-human-oversight-and-stop-plan.html',
  'tool/ai-permission-scope-review.html', 'tool/ai-prompt-injection-triage.html',
  'tool/ai-failure-and-human-recovery-planner.html', 'tool/ai-data-memory-retention-map.html',
  'tool/aquarium-feeding-vacation-planner.html', 'tool/aquarium-filter-service-history.html',
  'tool/aquarium-fish-care-handover.html', 'tool/aquarium-fish-observation-log.html',
  'tool/aquarium-livestock-transfer-checklist.html', 'tool/aquarium-maintenance-due-planner.html',
  'tool/aquarium-quarantine-setup-checklist.html', 'tool/aquarium-substrate-hardscape-calculator.html',
  'tool/aquarium-volume-weight-calculator.html', 'tool/aquarium-water-source-change-log.html',
  'tool/aquarium-water-test-trend-ledger.html', 'tool/accessible-document-release-check.html',
  'tool/accessible-presentation-delivery-preflight.html', 'tool/accessible-gathering-checklist.html',
  'tool/accessible-journey-alternatives-planner.html', 'tool/accessible-text-prep.html',
  'tool/ai-agent-activity-receipt.html', 'tool/ai-agent-capability-offer.html',
  'tool/ai-agent-collaboration-closeout.html', 'tool/ai-agent-collaboration-proposal.html',
  'tool/ai-agent-disagreement-resolution.html', 'tool/ai-agent-interoperability-profile.html',
  'tool/ai-agent-message-envelope.html', 'tool/ai-agent-shared-glossary-map.html',
  'tool/ai-agent-turn-taking-agreement.html', 'tool/ai-agent-voluntary-contact-invitation.html',
  'tool/flood-immediate-risk-check.html', 'tool/flood-evacuation-route-check.html',
  'tool/flood-supply-planner.html', 'tool/flood-contact-tree.html',
  'tool/flood-water-safety-check.html', 'tool/flood-utility-hazard-check.html',
  'tool/flood-access-needs-planner.html', 'tool/flood-headcount-planner.html',
  'tool/flood-damage-evidence-log.html', 'tool/flood-return-home-check.html',
  'tool/onco-research-literature-triage.html', 'tool/onco-hypothesis-register.html',
  'tool/onco-reproducibility-review.html', 'tool/onco-study-design-checklist.html',
  'tool/flash-flood-lab.html', 'tool/linux-disk-analyzer.html',
  'tool/rock-cycle-mineral-id-lab.html', 'tool/sl-avatar-height-calculator.html',
  'tool/sl-mesh-upload-cost.html', 'tool/environmental-baseline-survey.html',
  'tool/lunar-tide-simulator.html', 'tool/music-quiz.html', 'tool/number-theory.html',
  'tool/sand-dune-lab.html', 'tool/solar-system-3d-orrery.html', 'tool/tsunami-runup-simulator.html',
  'tool/daylight-room-simulator.html', 'tool/earthquake-seismograph-lab.html',
  'tool/erosion-landscape-lab.html', 'tool/food-web-ecosystem-lab.html', 'tool/household.html',
  'tool/meteor-shower-sky-lab.html', 'tool/moisture-capillary-simulator.html',
  'tool/moon-phases-eclipse-geometry.html', 'tool/orbital-mechanics-playground.html',
  'tool/phenology-gdd-calendar-lab.html', 'tool/pipe-flow-simulator.html',
  'tool/planet-surface-3d-explorer.html', 'tool/room-acoustics-simulator.html',
  'tool/structural-beam-stress.html', 'tool/tornado-fujita-lab.html',
  'tool/volcanic-eruption-simulator.html', 'tool/coat-or-no-coat-weather.html',
  'tool/energy-watt-exchange.html', 'tool/cost-per-use-buy-or-not.html', 'tool/bayes-chance-hall.html', 'tool/volcanic-eruption-simulator.html',
  'tool/qr-code-generator.html', 'tool/text-to-handwriting.html', 'tool/unicode-converter.html',
  'tool/careerpath.html', 'tool/flat-pack-confidence-meter.html', 'tool/jwt-decoder.html',
  'tool/pan-size-converter.html', 'tool/second-life-visit-supadupaman.html',
  'tool/sl-land-tier-calculator.html', 'tool/sl-time-converter.html',
  'tool/mrprophecy-mix-board.html', 'tool/order-of-operations-bodmas-trainer.html',
  'tool/markdown-table-ascii-generator.html', 'tool/recipeconverter.html',
  'tool/meetingplanner.html', 'tool/text-to-image.html', 'tool/true-scale-of-space-3d.html',
  'tool/boxing-fight-decision-predictor.html', 'tool/boxing-judge-criteria-trainer.html',
  'tool/boxing-punch-stat-tracker.html', 'tool/boxing-round-by-round-analyzer.html',
  'tool/edu-music-theory.html', 'tool/flashcards.html', 'tool/geometry.html',
  'tool/hash-checker.html', 'tool/history.html', 'tool/latex-table-maths-studio.html',
  'tool/petcare.html', 'tool/prime-factorisation-trainer.html', 'tool/readability-score.html',
  'tool/readingtime.html', 'tool/snowflake-crystal-lab.html',
  'tool/garden-task.html', 'tool/quiz.html', 'tool/speed-distance-time-calculator.html',
  'tool/thermal-wall-simulator.html', 'tool/transposer.html', 'tool/trigonometry.html',
  'tool/voxel-monolith-3d-time-capsule.html', 'tool/youth-caption-generator.html', 'tool/youth-playlist-name.html',
  'tool/ascii-text-banner-art-generator.html', 'tool/base64-text-encoder-decoder.html', 'tool/birthday.html',
  'tool/business-writing.html', 'tool/caffeine-half-life-bedtime-check.html', 'tool/chord-finder.html',
  'tool/chord-progression.html', 'tool/classical-cipher-suite.html', 'tool/clip-short.html',
  'tool/clock-reading-trainer.html', 'tool/community-fridge-starter-kit.html', 'tool/complex-numbers.html',
  'tool/constant-treasury.html', 'tool/cooking-time-adjuster.html', 'tool/creative-writing.html',
  'tool/cron-expression-builder.html', 'tool/csv-to-json.html', 'tool/edu-constellation-map.html',
  'tool/equation-solver.html', 'tool/houseplant-matchmaker.html', 'tool/huffman-coding-compression.html',
  'tool/image-base64-data-url-converter.html', 'tool/image-color-picker-palette-extractor.html',
  'tool/ingredient-scaler.html', 'tool/instrument-care.html', 'tool/interval-trainer.html',
  'tool/japanese-numbers-counters.html', 'tool/json-yaml-diff-validator.html',
  'tool/keyboard-event-key-code-inspector.html', 'tool/laundry.html', 'tool/linear-algebra.html',
  'tool/linux-ssh-generator.html', 'tool/lucid-reality-check-trainer.html', 'tool/markdown-live-editor.html',
  'tool/markdown-to-html-printer.html', 'tool/math-practice.html', 'tool/mealplanner.html',
  'tool/mean-median-mode.html', 'tool/meme-generator.html', 'tool/memento-mori-life-ticker.html',
  'tool/mind-map-studio.html', 'tool/negotiation-prep-studio.html', 'tool/password.html',
  'tool/pathfinding-algorithm-visualizer.html', 'tool/prime-factor-tool.html', 'tool/prompt-architect.html',
  'tool/qr-code-reader-scanner.html', 'tool/sl-lsl-script-generator.html', 'tool/sl-outfit-planner.html',
  'tool/sl-prim-budget-planner.html', 'tool/song-writer.html', 'tool/sorting-algorithm-visualizer.html',
  'tool/svg-path-optimizer-cleaner.html', 'tool/tempo-map.html', 'tool/thumbnail-generator.html',
  'tool/timer.html', 'tool/times-tables-drill-trainer.html', 'tool/travel.html',
  'tool/truck-axle-weight-bridge-formula.html', 'tool/truck-breakdown-triage.html', 'tool/truck-cost-per-mile.html',
  'tool/truck-grade-descent-speed.html', 'tool/truck-load-offer-decider.html', 'tool/truck-load-planner.html',
  'tool/truck-stopping-distance.html', 'tool/url-encoder-decoder.html', 'tool/uuid-generator.html',
  'tool/workhours.html', 'tool/youth-color-palette.html', 'tool/ohms-law.html', 'tool/cat-photo-viewer.html', 'tool/dog-photo-viewer.html'];
const requestedPages = process.argv.slice(2);
const pages = requestedPages.length ? requestedPages : allPages;
if (pages.some(page => !allPages.includes(page))) throw new Error('Requested audit path is not in the fixed page list');
const mime = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2' };
function serve(req, res) {
  let decoded; try { decoded = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
  const target = path.resolve(ROOT, '.' + decoded);
  if (target !== ROOT && !target.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  fs.stat(target, (err, st) => {
    const file = err ? path.join(ROOT, '404.html') : (st.isDirectory() ? path.join(target, 'index.html') : target);
    fs.readFile(file, (e, data) => { if (e) { res.writeHead(404).end('Not found'); return; }
      res.writeHead(err ? 404 : 200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream', 'cache-control':'no-store' }); res.end(data);
    });
  });
}
(async () => {
  const server = http.createServer(serve);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  let browser;
  try {
    const chromium = await import(pathToFileURL(path.join(DEPS, '@sparticuz/chromium/build/index.js')).href);
    const chromiumBin = path.join(DEPS, '@sparticuz/chromium/bin');
    const libraryDir = path.join(os.tmpdir(), 'al2023');
    const libraryPath = path.join(libraryDir, 'lib');
    if (!fs.existsSync(libraryPath) && fs.existsSync(path.join(chromiumBin, 'al2023.tar.br'))) {
      fs.mkdirSync(libraryDir, { recursive:true });
      execFileSync('tar', ['-x', '-C', libraryDir], { input:brotliDecompressSync(fs.readFileSync(path.join(chromiumBin, 'al2023.tar.br'))) });
    }
    const env = { ...process.env, LD_LIBRARY_PATH:[libraryPath, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') };
    browser = await puppeteer.launch({ args: chromium.default.args, env, defaultViewport: { width:360, height:800, deviceScaleFactor:1 }, executablePath: await chromium.default.executablePath(), headless:true });
    console.log(`Browser ${await browser.version()} · axe-core ${JSON.parse(fs.readFileSync(path.join(DEPS,'axe-core/package.json'))).version} · Puppeteer ${JSON.parse(fs.readFileSync(path.join(DEPS,'puppeteer-core/package.json'))).version}`);
    let failed = 0;
    for (const pathname of pages) {
      const page = await browser.newPage();
      const consoleErrors = []; const pageErrors = []; const failedRequests = [];
      page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
      page.on('pageerror', e => pageErrors.push(e.message));
      page.on('requestfailed', r => failedRequests.push(new URL(r.url()).host + ' — ' + (r.failure()?.errorText || 'request failed')));
      const problems = [];
      try {
        const response = await page.goto(new URL(pathname, base).href, { waitUntil:'domcontentloaded', timeout:30000 });
        if (!response || response.status() >= 400) problems.push(`HTTP ${response && response.status()}`);
        const meta = await page.evaluate(() => {
          const width=document.documentElement.scrollWidth, inner=innerWidth;
          const overflow = width > inner + 1 ? Array.from(document.querySelectorAll('body *')).map(e => {
            const r=e.getBoundingClientRect(); return {tag:e.tagName.toLowerCase(),id:e.id,cls:typeof e.className==='string'?e.className:'',left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),text:(e.innerText||'').trim().slice(0,45)};
          }).filter(x => x.right > inner + 1).sort((a,b)=>b.right-a.right).slice(0,5) : [];
          return { title:document.title.trim(), description:document.querySelector('meta[name="description"]')?.content.trim() || '', width, inner, overflow };
        });
        if (!meta.title) problems.push('missing title');
        if (!meta.description) problems.push('missing meta description');
        if (meta.width > meta.inner + 1) problems.push(`horizontal overflow ${meta.width}px > ${meta.inner}px`);
        await page.addScriptTag({ path:axePath });
        const a11y = await page.evaluate(async () => await axe.run(document, { runOnly:{ type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'] } }));
        if (a11y.violations.length) problems.push(`axe ${a11y.violations.length}: ` + a11y.violations.map(v => `${v.id}(${v.nodes.length})`).join(', '));
        // Keyboard smoke only: verify Tab reaches focusable controls; this does not replace a human keyboard review.
        const tabStops=[];
        for (let i=0;i<8;i++) { await page.keyboard.press('Tab'); tabStops.push(await page.evaluate(() => { const e=document.activeElement; return e ? `${e.tagName.toLowerCase()}${e.id?'#'+e.id:''}` : 'none'; })); }
        if (!tabStops.some(x => x !== 'body' && x !== 'html')) problems.push('Tab did not reach an element in first 8 presses');
        await page.setViewport({ width:1440, height:900, deviceScaleFactor:1 });
        const desktop = await page.evaluate(() => ({ width:document.documentElement.scrollWidth, inner:innerWidth }));
        if (desktop.width > desktop.inner + 1) problems.push(`1440px horizontal overflow ${desktop.width}px > ${desktop.inner}px`);
        // Browser-generated resource-load console errors are not application errors when
        // the corresponding request was explicitly blocked by this sandbox's network.
        // Keep all script-authored console errors and uncaught exceptions fatal.
        const actionableConsoleErrors = consoleErrors.filter(message =>
          !(message.startsWith('Failed to load resource:') && failedRequests.some(request => request.includes('ERR_CONNECTION_CLOSED'))));
        if (actionableConsoleErrors.length) problems.push(`console.error ${actionableConsoleErrors.length}`);
        if (pageErrors.length) problems.push(`uncaught page errors ${pageErrors.length}`);
        const status=problems.length?'FAIL':'PASS'; if(problems.length)failed++;
        console.log(`${status} ${pathname}${problems.length?' — '+problems.join(' | '):' — title/description, 360/1440px overflow, axe and Tab smoke clear'}`);
        for (const el of meta.overflow) console.log(`  overflow: ${el.tag}${el.id?'#'+el.id:''}${el.cls?'.'+el.cls.replace(/\\s+/g,'.'):''} right=${el.right}px width=${el.width}px text=${el.text}`);
        for (const violation of a11y.violations) {
          for (const node of violation.nodes) {
            console.log(`  axe detail: ${violation.id} ${node.target.join(', ')} — ${(node.failureSummary || node.help).replace(/\\s+/g, ' ').slice(0,300)}`);
          }
        }
        for (const msg of [...actionableConsoleErrors,...pageErrors].slice(0,2)) console.log(`  detail: ${msg.slice(0,240)}`);
        if (problems.length) for (const req of failedRequests.slice(0,2)) console.log(`  request: ${req}`);
      } catch(e) { failed++; console.log(`FAIL ${pathname} — ${e.message}`); }
      await page.close();
    }

    // Exercise repeated tool navigation in one browser context. Each URL load is
    // a real document navigation (the production shell is not an SPA), so this
    // checks that warmed storage/cache and repeated back-to-back visits do not
    // strand the loader or contaminate the next tool session.
    const stressPage = await browser.newPage();
    const stressCdp = await stressPage.target().createCDPSession();
    await stressCdp.send('Network.enable');
    await stressCdp.send('Network.emulateNetworkConditions', {
      offline:false, latency:150, downloadThroughput:1_600_000 / 8, uploadThroughput:750_000 / 8,
      connectionType:'cellular3g'
    });
    await stressCdp.send('Emulation.setCPUThrottlingRate', { rate:4 });
    const stressErrors = [];
    stressPage.on('pageerror', e => stressErrors.push(e.message));
    const stressSlugs = ['bmi', 'mortgage', 'rent', 'networth', 'tax', 'salary', 'debtpayoff', 'bmi'];
    let stressPassed = 0;
    for (let cycle = 0; cycle < 3; cycle++) {
      for (const slug of stressSlugs) {
        const url = new URL(`tool.html?card=${encodeURIComponent(slug)}`, base).href;
        try {
          const response = await stressPage.goto(url, { waitUntil:'domcontentloaded', timeout:30000 });
          if (!response || response.status() >= 400) throw new Error(`HTTP ${response && response.status()}`);
          await stressPage.waitForFunction(() => {
            const container = document.getElementById('toolContainer');
            return container && container.querySelector('.card') && !container.querySelector('.cool-loader');
          }, { timeout:20000 });
          stressPassed++;
        } catch (e) {
          failed++;
          console.log(`FAIL repeat-load ${slug} cycle ${cycle + 1} — ${e.message}`);
        }
      }
    }
    if (stressErrors.length) {
      failed++;
      console.log(`FAIL repeat-load uncaught errors — ${stressErrors.slice(0,4).join(' | ')}`);
    }
    console.log(`REPEAT-LOAD ${stressPassed}/${stressSlugs.length * 3} successive tool navigations completed with the loader cleared`);
    await stressPage.close();
    console.log(`RESULT ${pages.length+stressSlugs.length*3-failed}/${pages.length+stressSlugs.length*3} passed; ${failed} failed`);
    process.exitCode = failed ? 1 : 0;
  } finally { if(browser) await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
