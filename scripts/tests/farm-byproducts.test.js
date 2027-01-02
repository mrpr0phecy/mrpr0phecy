#!/usr/bin/env node
'use strict';

// Exercise the static, source-linked farm by-product page and its local-only
// enhancements. Tests use jsdom fixtures and never call live sources.
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
let JSDOM;
try { ({ JSDOM } = require('jsdom')); }
catch (_) { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }

const ROOT = path.join(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'farm-byproducts.html');
const PAGE_SOURCE = fs.readFileSync(PAGE, 'utf8');
const SCRIPT_SOURCE = fs.readFileSync(path.join(ROOT, 'assets', 'farm-byproducts.js'), 'utf8');

function pageWithInlineAssets() {
  let html = PAGE_SOURCE;
  for (const asset of ['integrated-farming-country-support.js', 'integrated-farming-translation.js', 'farm-byproducts.js']) {
    const source = fs.readFileSync(path.join(ROOT, 'assets', asset), 'utf8');
    const pattern = new RegExp('<script defer src="assets/' + asset.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&') + '(?:\\?v=[^\"]+)?"><\\/script>');
    const updated = html.replace(pattern, () => '<script>' + source + '</script>');
    assert.notEqual(updated, html, 'test must inline ' + asset);
    html = updated;
  }
  return html;
}

const TEST_HTML = pageWithInlineAssets();

function mount(options = {}) {
  return new JSDOM(TEST_HTML, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'https://farm.test/farm-byproducts.html',
    beforeParse(window) {
      if (options.language) Object.defineProperty(window.navigator, 'language', { configurable: true, value: options.language });
      if (options.languages) Object.defineProperty(window.navigator, 'languages', { configurable: true, value: options.languages });
      if (options.timeZone) {
        const resolvedOptions = window.Intl.DateTimeFormat.prototype.resolvedOptions;
        window.Intl.DateTimeFormat.prototype.resolvedOptions = function () {
          return Object.assign({}, resolvedOptions.call(this), { timeZone: options.timeZone });
        };
      }
      window.__fetches = [];
      window.fetch = async (resource) => { window.__fetches.push(String(resource)); throw new Error('Live requests are not allowed in this test'); };
      window.__downloadCaptured = null;
      window.__downloadContent = null;
      window.URL.createObjectURL = (blob) => {
        window.__downloadBlobType = blob.type;
        return 'blob:https://farm.test/local-worksheet';
      };
      window.URL.revokeObjectURL = () => {};
      window.Blob = class {
        constructor(parts, options = {}) {
          window.__downloadContent = Array.from(parts, (part) => String(part)).join('');
          this.type = options.type || '';
        }
      };
      window.HTMLAnchorElement.prototype.click = function () {
        if (this.hasAttribute('download')) {
          window.__downloadCaptured = { href: this.href, filename: this.download };
          return;
        }
      };
    }
  });
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
async function until(window, predicate, message) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (predicate()) return;
    await tick();
  }
  assert.fail(message || 'timed out waiting for the page');
}
function field(window, id, value, eventName = 'input') {
  const node = window.document.getElementById(id);
  assert.ok(node, 'missing #' + id);
  node.value = String(value);
  node.dispatchEvent(new window.Event(eventName, { bubbles: true }));
}
function submit(window) {
  const form = window.document.getElementById('opportunityForm');
  assert.ok(form, 'worksheet form is present');
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
}
function visibleCards(document) {
  return Array.from(document.querySelectorAll('[data-material-card]')).filter((card) => !card.hidden);
}
function enterScreeningValues(window, overrides = {}) {
  const values = Object.assign({
    assessmentMaterial: 'Rice straw',
    assessmentRoute: 'Local collection after soil and current-use checks',
    assessmentQuantity: '3.5',
    assessmentUnit: 'tonne',
    assessmentUnitValue: '100',
    assessmentCurrency: 'kes',
    assessmentCollection: '40',
    assessmentProcessing: '20',
    assessmentQuality: '10',
    assessmentLogistics: '30',
    assessmentCurrentUse: '25',
    assessmentAvoidedCost: '5'
  }, overrides);
  for (const [id, value] of Object.entries(values)) field(window, id, value, id === 'assessmentUnit' ? 'change' : 'input');
}

test('the by-product page is indexable, source-linked, caveated and cross-linked without entering the home catalogue', () => {
  const dom = new JSDOM(PAGE_SOURCE, { url: 'https://farm.test/farm-byproducts.html' });
  const d = dom.window.document;
  assert.equal(d.title, 'Farm By-Product Uses & Local Value Checker | FIELDWORK');
  assert.equal(d.querySelector('link[rel="canonical"]')?.href, 'https://www.themostusefulsiteintheworld.com/farm-byproducts.html');
  assert.equal(d.querySelector('meta[name="robots"]')?.content, 'index, follow');
  assert.ok(d.querySelector('meta[name="description"]')?.content.length <= 160, 'search description stays concise');

  const graph = JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent);
  assert.equal(graph['@context'], 'https://schema.org');
  assert.ok(graph['@graph'].some((item) => item['@type'] === 'WebPage' && item.dateModified === '2026-12-11'));
  assert.ok(graph['@graph'].some((item) => item['@type'] === 'WebApplication' && /no account/.test(item.browserRequirements)));

  const materialFigure = d.querySelector('.materials-context-figure');
  assert.ok(materialFigure, 'the materials library has a clear visual section marker');
  const materialImage = materialFigure.querySelector('img');
  assert.match(materialImage.alt, /straw, fibres and dark compost-like material/);
  assert.equal(materialImage.getAttribute('loading'), 'lazy', 'the contextual image loads as readers approach the library');
  assert.match(materialFigure.querySelector('figcaption').textContent, /AI-generated.*not a quality or market assessment/);
  const materialImagePath = path.join(ROOT, materialImage.getAttribute('src'));
  assert.ok(fs.existsSync(materialImagePath), 'the materials image asset exists');
  assert.ok(fs.statSync(materialImagePath).size < 200_000, 'the materials image stays below 200 KB');

  const decisionSection = d.querySelector('.decision-section');
  const decisionSteps = Array.from(decisionSection.querySelectorAll('.decision-grid > li'));
  assert.equal(decisionSteps.length, 6, 'the decision path is a six-stop process infographic');
  assert.deepEqual(decisionSteps.map((step) => step.querySelector('span').textContent), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(decisionSteps.map((step) => step.querySelector('h3').textContent), [
    'Prevent avoidable loss', 'Map current uses', 'Describe the stream',
    'Ask a likely user', 'Price the whole route', 'Pilot, measure, decide'
  ]);
  assert.match(decisionSection.querySelector('.section-heading > p:last-child').textContent, /who already depends on it/);
  assert.match(decisionSection.querySelector('.decision-source-note').textContent, /do not create a local buyer or prove a farm-level business case/);

  const cards = Array.from(d.querySelectorAll('[data-material-card]'));
  assert.equal(cards.length, 9, 'nine source-linked examples are available without JavaScript');
  assert.equal(new Set(cards.map((card) => card.dataset.category)).size, 4, 'examples span field residues, crop processing, livestock/aquatic systems and edible food loss');
  for (const card of cards) {
    const sources = Array.from(card.querySelectorAll('.source-line > a'));
    assert.ok(sources.length > 0, card.querySelector('h3').textContent + ' has a citation');
    for (const source of sources) {
      assert.equal(new URL(source.href).protocol, 'https:');
      assert.equal(source.target, '_blank');
      assert.match(source.rel, /noopener/);
    }
    assert.ok(card.querySelector('.source-line > span'), 'citation scope is labelled');
    assert.ok(card.querySelector('.guardrail'), 'each material includes practical safeguards');
    const handoff = card.querySelector('[data-assess-material]');
    assert.ok(handoff, 'each material has a route handoff');
    assert.ok(handoff.getAttribute('aria-label'), 'each route handoff has a descriptive accessible name');
  }
  const routeNames = cards.map((card) => card.querySelector('[data-assess-material]').getAttribute('aria-label'));
  assert.equal(new Set(routeNames).size, cards.length, 'route handoffs have distinct accessible names');
  assert.match(cards.find((card) => /Cherry stones/.test(card.textContent)).textContent, /not a result established by the cited study/);
  assert.match(cards.find((card) => /Coconut husk/.test(card.textContent)).textContent, /mattress padding and upholstery/);
  assert.ok(cards.find((card) => /Coconut husk/.test(card.textContent)).querySelector('a[href*="purdue.edu"]'), 'coir substrate testing is linked to a clearly scoped extension reference');
  assert.match(cards.find((card) => /Coffee pulp/.test(card.textContent)).textContent, /Do not discharge untreated pulp/);
  assert.match(cards.find((card) => /Fish and aquatic/.test(card.textContent)).textContent, /FAO · Fish by-products utilization/);
  assert.match(d.body.textContent, /No named agronomist, engineer, regulator or financial adviser has reviewed this page/);
  assert.match(d.body.textContent, /We do not list buyers, sellers, live prices, collection routes or verified demand/);
  assert.match(d.body.textContent, /No quantities, prices or costs are assumed/);
  const schema = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'farm-byproducts-screening.schema.json'), 'utf8'));
  assert.equal(schema.properties.schemaId.const, 'fieldwork.farm-byproduct-screening');
  assert.equal(schema.properties.schemaVersion.const, '1.0.0');
  assert.equal(schema.properties.privacy.properties.uploadedByThisPage.const, false);
  assert.equal(d.querySelector('a[href="assets/farm-byproducts-screening.schema.json"]')?.hasAttribute('download'), true);

  const farming = fs.readFileSync(path.join(ROOT, 'intergratedfarming.html'), 'utf8');
  const guides = fs.readFileSync(path.join(ROOT, 'guides.html'), 'utf8');
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.html'), 'utf8');
  const sitemapXml = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(farming, /href="farm-byproducts\.html"/);
  assert.match(guides, /href="farm-byproducts\.html"/);
  // The curated index now includes the learning hub and the later guides.
  assert.equal((guides.match(/class="gcard"/g) || []).length, 21);
  assert.match(guides, /Guides &amp; learning paths · 21 practical routes/);
  assert.match(guides, /href="guides\/learning-paths\.html"/);
  assert.match(sitemap, /href="farm-byproducts\.html"/);
  assert.match(sitemapXml, /<loc>https:\/\/www\.themostusefulsiteintheworld\.com\/farm-byproducts\.html<\/loc>/);
  assert.doesNotMatch(home, /farm-byproducts|by-product discovery/i, 'the home page stays a list-only catalogue');
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'scripts/tests/no-live-tools.test.js'), 'utf8'), /farm-byproducts/i, 'the catalogue guard is not repurposed or weakened');
  dom.window.close();
});

test('search and stream filters narrow the static material library and report empty results', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  await until(w, () => !d.getElementById('materialFilters').hidden && !d.getElementById('opportunityForm').hidden, 'page enhancements did not initialize');
  assert.equal(visibleCards(d).length, 9);
  assert.match(d.getElementById('materialCount').textContent, /9 source-linked examples shown/);

  field(w, 'materialSearch', 'coconut fibre');
  assert.equal(visibleCards(d).length, 1);
  assert.match(visibleCards(d)[0].querySelector('h3').textContent, /Coconut husk/);
  assert.match(d.getElementById('materialCount').textContent, /1 of 9/);

  field(w, 'materialSearch', '');
  field(w, 'materialCategory', 'field-residue', 'change');
  assert.equal(visibleCards(d).length, 2, 'field-residue filter selects rice straw and sugarcane bagasse');
  field(w, 'materialSearch', 'panel');
  assert.equal(visibleCards(d).length, 0, 'search and category combine rather than overwrite one another');
  assert.equal(d.getElementById('materialEmpty').hidden, false);
  assert.match(d.getElementById('materialCount').textContent, /No source-linked examples match/);

  field(w, 'materialSearch', '');
  field(w, 'materialCategory', 'all', 'change');
  assert.equal(visibleCards(d).length, 9);
  dom.window.close();
});

test('a material handoff clears old quantities and costs before pre-filling the local checker', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  await until(w, () => !d.getElementById('opportunityForm').hidden, 'checker did not initialize');
  field(w, 'assessmentCurrency', 'KES');
  field(w, 'assessmentUnit', 'tonne', 'change');
  field(w, 'assessmentQuantity', '8');
  field(w, 'assessmentUnitValue', '150');
  field(w, 'assessmentCollection', '50');
  d.getElementById('assessmentPrivacyConfirmed').checked = true;
  d.querySelector('[data-assess-material="Cherry stones / pits"]').click();
  assert.equal(d.getElementById('assessmentMaterial').value, 'Cherry stones / pits');
  assert.equal(d.getElementById('assessmentRoute').value, 'Research-stage engineered particle panel');
  assert.equal(d.getElementById('assessmentCurrency').value, 'KES', 'the user-selected currency code is retained');
  assert.equal(d.getElementById('assessmentUnit').value, 'kg', 'the quantity unit resets rather than carrying an assumption across materials');
  for (const id of ['assessmentQuantity', 'assessmentUnitValue', 'assessmentCollection', 'assessmentProcessing', 'assessmentQuality', 'assessmentLogistics', 'assessmentCurrentUse', 'assessmentAvoidedCost']) {
    assert.equal(d.getElementById(id).value, '', '#' + id + ' is cleared rather than silently reused for another material');
  }
  assert.equal(d.getElementById('assessmentPrivacyConfirmed').checked, false);
  assert.equal(d.getElementById('netbackValue').textContent, '—');
  assert.match(d.getElementById('assessmentStatus').textContent, /old estimates are not carried across/);
  dom.window.close();
});

test('local screening arithmetic uses only entered values and invalidates stale or unsafe estimates', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  await until(w, () => !d.getElementById('opportunityForm').hidden, 'checker did not initialize');
  for (const id of ['assessmentQuantity', 'assessmentUnitValue', 'assessmentCollection', 'assessmentProcessing', 'assessmentQuality', 'assessmentLogistics', 'assessmentCurrentUse', 'assessmentAvoidedCost', 'assessmentCurrency']) {
    assert.equal(d.getElementById(id).value, '', '#' + id + ' has no invented default');
  }
  assert.equal(w.localStorage.length, 0);
  assert.equal(w.sessionStorage.length, 0);

  enterScreeningValues(w, { assessmentCurrentUse: '' });
  submit(w);
  assert.match(d.getElementById('assessmentStatus').textContent, /Enter the value of your best current use/);
  assert.equal(d.getElementById('netbackValue').textContent, '—', 'the calculator will not silently treat a blank current use as worthless');

  enterScreeningValues(w, { assessmentAvoidedCost: '' });
  submit(w);
  assert.match(d.getElementById('avoidedCostValue').textContent, /KES\s*0/);
  assert.match(d.getElementById('netbackValue').textContent, /KES\s*225/, 'a blank optional disposal-cost field gives no positive credit');

  enterScreeningValues(w);
  submit(w);
  assert.match(d.getElementById('netbackValue').textContent, /KES\s*230/);
  assert.match(d.getElementById('grossValue').textContent, /KES\s*350/);
  assert.match(d.getElementById('routeCosts').textContent, /KES\s*100/);
  assert.match(d.getElementById('currentUseValue').textContent, /KES\s*25/);
  assert.match(d.getElementById('avoidedCostValue').textContent, /KES\s*5/);
  assert.match(d.getElementById('assessmentStatus').textContent, /not proof of a buyer or profit/);

  field(w, 'assessmentUnitValue', '200');
  assert.equal(d.getElementById('netbackValue').textContent, '—', 'a changed assumption clears the old estimate');
  assert.match(d.getElementById('assessmentStatus').textContent, /Inputs changed/);

  field(w, 'assessmentQuantity', '-1');
  submit(w);
  assert.match(d.getElementById('assessmentStatus').textContent, /at least 0\.000001/);
  assert.equal(d.getElementById('netbackValue').textContent, '—');

  field(w, 'assessmentQuantity', '0.0000005');
  submit(w);
  assert.match(d.getElementById('assessmentStatus').textContent, /at least 0\.000001/, 'positive quantities below the stated minimum are rejected clearly');

  field(w, 'assessmentQuantity', '1000000000000');
  field(w, 'assessmentUnitValue', '1000000000000');
  submit(w);
  assert.match(d.getElementById('assessmentStatus').textContent, /reliable arithmetic range/);
  assert.equal(w.localStorage.length, 0, 'the worksheet does not persist assessment fields');
  assert.equal(w.sessionStorage.length, 0);
  assert.deepEqual(w.__fetches, [], 'the guide and calculator do not fetch market data or send form values');
  dom.window.close();
});

test('a failed recalculation cannot leave a stale result in a downloaded worksheet', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  await until(w, () => !d.getElementById('opportunityForm').hidden, 'checker did not initialize');
  enterScreeningValues(w);
  submit(w);
  assert.equal(d.getElementById('netbackValue').textContent, 'KES 230');

  d.getElementById('assessmentPrivacyConfirmed').checked = true;
  d.getElementById('assessmentPrivacyConfirmed').dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('assessmentCurrentUse').value = '';
  submit(w);
  assert.match(d.getElementById('assessmentStatus').textContent, /Enter the value of your best current use/);
  assert.equal(d.getElementById('netbackValue').textContent, '—');

  d.getElementById('downloadAssessment').click();
  const record = JSON.parse(w.__downloadContent);
  assert.equal(record.calculation, null, 'an invalid recalculation must not export a previously valid estimate');
  assert.equal(record.inputs.valueOfCurrentUseForgone, null);
  dom.window.close();
});

test('local worksheet download requires a privacy review, exports entered data and clears the form', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  await until(w, () => !d.getElementById('opportunityForm').hidden, 'checker did not initialize');
  enterScreeningValues(w, { assessmentMaterial: 'Banana pseudostem — Test buyer name: Example Person', assessmentRoute: 'Example local fibre route' });
  submit(w);
  assert.equal(w.__downloadCaptured, null);
  d.getElementById('downloadAssessment').click();
  assert.match(d.getElementById('assessmentStatus').textContent, /Before downloading, review/);
  assert.equal(w.__downloadCaptured, null, 'the download is blocked until the visitor confirms the free-text review');

  assert.match(d.getElementById('netbackValue').textContent, /KES\s*230/, 'a blocked download leaves the local estimate visible');
  d.getElementById('assessmentPrivacyConfirmed').checked = true;
  d.getElementById('assessmentPrivacyConfirmed').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('netbackValue').textContent, /KES\s*230/, 'confirming the privacy review does not invalidate numeric results');
  field(w, 'assessmentMaterial', 'Banana pseudostem — Test buyer name: Example Person revised');
  assert.equal(d.getElementById('assessmentPrivacyConfirmed').checked, false, 'editing free text after confirmation requires a fresh privacy review');
  assert.equal(d.getElementById('netbackValue').textContent, '—', 'editing the material also invalidates the previous calculation');
  submit(w);
  assert.match(d.getElementById('netbackValue').textContent, /KES\s*230/);
  d.getElementById('downloadAssessment').click();
  assert.equal(w.__downloadCaptured, null, 'a changed free-text field blocks download until it is reviewed again');
  d.getElementById('assessmentPrivacyConfirmed').checked = true;
  d.getElementById('assessmentPrivacyConfirmed').dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('downloadAssessment').click();
  assert.ok(w.__downloadCaptured, 'a browser-local JSON download is created after confirmation');
  assert.match(w.__downloadCaptured.filename, /^farm-byproduct-screening-\d{4}-\d{2}-\d{2}\.json$/);
  assert.equal(w.__downloadBlobType, 'application/json');
  assert.match(w.__downloadCaptured.href, /^blob:/);
  const record = JSON.parse(w.__downloadContent);
  assert.equal(record.schemaId, 'fieldwork.farm-byproduct-screening');
  assert.equal(record.schemaVersion, '1.0.0');
  assert.equal(record.inputs.material, 'Banana pseudostem — Test buyer name: Example Person revised', 'the page does not claim to detect or redact free text');
  assert.equal(record.inputs.quantity, 3.5);
  assert.equal(record.inputs.currencyCode, 'KES');
  assert.equal(record.calculation.screeningEstimate, 230);
  assert.equal(record.privacy.personalDetailsReviewedByUserBeforeDownload, true);
  assert.equal(record.privacy.automaticPersonalInformationDetectionOrRedaction, false);
  assert.equal(record.privacy.uploadedByThisPage, false);
  assert.equal(d.getElementById('assessmentMaterial').value, '', 'the input fields clear after a successful download');
  assert.equal(d.getElementById('assessmentQuantity').value, '');
  assert.equal(d.getElementById('assessmentPrivacyConfirmed').checked, false);
  assert.equal(d.getElementById('netbackValue').textContent, '—');
  assert.match(d.getElementById('assessmentStatus').textContent, /form has been cleared; nothing was uploaded or stored/);
  assert.equal(w.localStorage.length, 0);
  assert.equal(w.sessionStorage.length, 0);
  assert.deepEqual(w.__fetches, []);
  dom.window.close();
});

test('Google Translate remains unloaded until the visitor opts in on this page', async () => {
  const dom = mount({ language: 'es-ES', languages: ['es-ES', 'en-GB'] }); const w = dom.window; const d = w.document;
  await until(w, () => !d.getElementById('opportunityForm').hidden, 'page did not initialize');
  assert.match(d.getElementById('translationStatus').textContent, /browser language \(es-ES\)/);
  assert.equal(d.querySelector('script[src*="translate.google.com"]'), null, 'no external translation script loads before consent');
  assert.equal(d.documentElement.lang, 'en-GB');
  assert.match(d.getElementById('translationPrivacyNote').textContent, /does not automatically detect or redact/);

  d.getElementById('chooseLanguageButton').click();
  assert.equal(w.localStorage.getItem('fieldwork-google-translate-consent-v1'), 'google');
  assert.equal(d.querySelector('script[src*="translate.google.com"]')?.src, 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit');
  assert.match(d.getElementById('translationStatus').textContent, /Loading Google Translate/);
  assert.deepEqual(w.__fetches, [], 'the third-party script is consent-gated and no farm form value is sent by this app');
  dom.window.close();
});

test('an Indonesian device time-zone hint exposes an opt-in language suggestion on the by-product page', async () => {
  const dom = mount({ language: 'en-GB', languages: ['en-GB'], timeZone: 'Asia/Jakarta' });
  const w = dom.window; const d = w.document;
  await until(w, () => !d.getElementById('opportunityForm').hidden, 'page did not initialize');

  const suggestedButton = d.getElementById('translateSuggestedButton');
  assert.equal(suggestedButton.hidden, false);
  assert.equal(suggestedButton.textContent, 'Translate to Indonesian (Bahasa Indonesia)');
  assert.match(d.getElementById('translationStatus').textContent, /device time zone \(Asia\/Jakarta\) suggests Indonesia, so Indonesian is suggested/);
  assert.match(d.getElementById('translationStatus').textContent, /no pop-up appears automatically/);
  assert.match(d.getElementById('translationStatus').textContent, /no GPS or IP lookup is used/);
  assert.equal(d.querySelector('script[src*="translate.google.com"]'), null, 'a time-zone hint does not load the third-party translator');
  assert.equal(d.documentElement.lang, 'en-GB');

  suggestedButton.click();
  assert.equal(w.localStorage.getItem('fieldwork-google-translate-consent-v1'), 'google');
  assert.equal(d.querySelector('script[src*="translate.google.com"]')?.src, 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit');
  assert.match(d.getElementById('translationStatus').textContent, /Loading Google Translate/);
  dom.window.close();
});

test('the value checker adds no browser-location inference, exchange-rate lookup or persistent storage', () => {
  assert.doesNotMatch(SCRIPT_SOURCE, /fetch\s*\(|XMLHttpRequest|navigator\.geolocation|sendBeacon|localStorage|sessionStorage/i);
  assert.doesNotMatch(PAGE_SOURCE, /api\.worldbank\.org|api\.open-meteo\.com|navigator\.geolocation/);
  assert.match(PAGE_SOURCE, /Use the same currency for all values; there is no exchange-rate lookup/);
  assert.match(PAGE_SOURCE, /no assumed prices/i);
  assert.match(PAGE_SOURCE, /not detect or redact them/);
});

test('FIELDWORK brand text is marked non-translatable in the by-products page', () => {
  const dom = mount(); const d = dom.window.document;
  const brandWords = Array.from(d.querySelectorAll('.brand-word'));
  assert.equal(d.querySelector('title').getAttribute('translate'), 'no');
  assert.match(d.title, /\| FIELDWORK$/);
  assert.equal(brandWords.length, 3, 'header, translation disclosure and footer protect FIELDWORK');
  for (const word of brandWords) {
    assert.equal(word.textContent, 'FIELDWORK');
    assert.equal(word.getAttribute('translate'), 'no');
    assert.ok(word.classList.contains('notranslate'));
  }
  dom.window.close();
});
