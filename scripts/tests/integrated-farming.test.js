#!/usr/bin/env node
'use strict';

// The integrated-farming page is a standalone static app. Exercise its real
// inline UI with jsdom and small, deterministic fixtures for its public APIs;
// no production dependencies or live network calls are needed.
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('/tmp/tenv/node_modules/jsdom');

const ROOT = path.join(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'intergratedfarming.html');
let html = fs.readFileSync(PAGE, 'utf8');
for (const asset of ['integrated-farming-country-support.js', 'integrated-farming-legal-sources.js', 'integrated-farming-knowledge.js', 'integrated-farming-translation.js', 'integrated-farming-guide-tools.js']) {
  const source = fs.readFileSync(path.join(ROOT, 'assets', asset), 'utf8');
  const pattern = new RegExp('<script src="assets/' + asset.replace(/\./g, '\\.') + '(?:\\?v=[^\"]+)?"></script>');
  const updated = html.replace(pattern, () => '<script>' + source + '</script>');
  assert.notEqual(updated, html, 'test must inline ' + asset);
  html = updated;
}
const geo = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { ISO_A3_EH: 'GBR', ADM0_A3: 'GBR', NAME_EN: 'United Kingdom', LABEL_X: -2.5, LABEL_Y: 54 }, geometry: { type: 'Polygon', coordinates: [[[-8,49],[2,49],[2,60],[-8,60],[-8,49]]] } },
    { type: 'Feature', properties: { ISO_A3_EH: 'USA', ADM0_A3: 'USA', NAME_EN: 'United States', LABEL_X: -98, LABEL_Y: 39 }, geometry: { type: 'Polygon', coordinates: [[[-125,24],[-66,24],[-66,49],[-125,49],[-125,24]]] } },
    { type: 'Feature', properties: { ISO_A3_EH: 'IND', ADM0_A3: 'IND', NAME_EN: 'India', LABEL_X: 79, LABEL_Y: 22 }, geometry: { type: 'Polygon', coordinates: [[[68,8],[97,8],[97,35],[68,35],[68,8]]] } },
    { type: 'Feature', properties: { ISO_A3_EH: 'IDN', ADM0_A3: 'IDN', NAME_EN: 'Indonesia', LABEL_X: 118, LABEL_Y: -2 }, geometry: { type: 'Polygon', coordinates: [[[94,-11],[141,-11],[141,6],[94,6],[94,-11]]] } }
  ]
};

function apiResponse(url) {
  if (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'raw.githubusercontent.com') return geo;
  if (url.hostname === 'api.worldbank.org') {
    const indicator = url.pathname.split('/').pop();
    const length = indicator.length;
    return [null, [
      { countryiso3code: 'GBR', value: 10 + length, date: '2024' },
      { countryiso3code: 'USA', value: 30 + length, date: '2024' },
      { countryiso3code: 'IND', value: 20 + length, date: '2024' },
      { countryiso3code: 'IDN', value: 15 + length, date: '2024' }
    ]];
  }
  if (url.hostname === 'api.open-meteo.com') {
    const locations = Math.max(url.searchParams.get('latitude').split(',').length, url.searchParams.get('longitude').split(',').length);
    const sample = () => ({
      current: { temperature_2m: 18.4, relative_humidity_2m: 62, cloud_cover: 30, precipitation: 0.3, wind_speed_10m: 13 },
      daily: { precipitation_sum: [0,1,2,0,4,1,3], temperature_2m_max: [20,21,19,22,24,23,21], temperature_2m_min: [12,13,11,14,15,14,12] }
    });
    return locations > 1 ? Array.from({ length: locations }, sample) : sample();
  }
  throw new Error('Unexpected test request: ' + url.href);
}

function mount(options = {}) {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'https://farm.test/intergratedfarming.html',
    beforeParse(window) {
      if (options.countryContext !== false) {
        const context = options.countryContext || { alpha2: 'ID', countryCode: 'IDN' };
        window.localStorage.setItem('fieldwork-country-context-v1', JSON.stringify(context));
      }
      if (options.legacyPlan) window.localStorage.setItem('intfarm-share-v2', JSON.stringify(options.legacyPlan));
      if (options.language) Object.defineProperty(window.navigator, 'language', { configurable: true, value: options.language });
      if (options.languages) Object.defineProperty(window.navigator, 'languages', { configurable: true, value: options.languages });
      if (options.timeZone) {
        const resolvedOptions = window.Intl.DateTimeFormat.prototype.resolvedOptions;
        window.Intl.DateTimeFormat.prototype.resolvedOptions = function () {
          return Object.assign({}, resolvedOptions.call(this), { timeZone: options.timeZone });
        };
      }
      if (options.translationConsent) window.localStorage.setItem('fieldwork-google-translate-consent-v1', 'google');
      if (options.manualTranslation) window.localStorage.setItem('fieldwork-google-translate-language-v1', options.manualTranslation);
      if (options.mockGoogleTranslate) {
        window.google = { translate: { TranslateElement: function (config, elementId) {
          window.__googleTranslateConfig = config;
          const container = window.document.getElementById(elementId);
          const select = window.document.createElement('select');
          select.className = 'goog-te-combo';
          const languageOptions = options.googleTranslateLanguages || [
            ['', 'Select language'], ['ar', 'Arabic'], ['en', 'English'], ['es', 'Spanish'],
            ['fr', 'French'], ['hi', 'Hindi'], ['id', 'Indonesian'], ['zh-CN', 'Chinese (Simplified)']
          ];
          for (const [value, label] of languageOptions) {
            const option = window.document.createElement('option'); option.value = value; option.textContent = label; select.append(option);
          }
          container.append(select);
        } } };
      }
      window.HTMLAnchorElement.prototype.click = function () {
        if (this.hasAttribute('download')) {
          window.__downloadCaptured = { href: this.href, filename: this.download };
          return;
        }
      };
      if (options.captureDownloads) {
        window.URL.createObjectURL = undefined;
        window.URL.revokeObjectURL = undefined;
      }
      window.fetch = async (resource) => {
        const url = new URL(String(resource), window.location.href);
        return { ok: true, status: 200, json: async () => apiResponse(url) };
      };
      window.HTMLCanvasElement.prototype.getContext = () => null;
      window.ResizeObserver = class { observe() {} disconnect() {} };
      window.IntersectionObserver = class {
        constructor(callback) { this.callback = callback; }
        observe(target) { this.callback([{ target, isIntersecting: true }]); }
        disconnect() {}
      };
    }
  });
  return dom;
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
async function until(window, predicate, message) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (predicate()) return;
    await tick();
  }
  assert.fail(message || 'timed out waiting for the page');
}
function input(window, id, value) {
  const field = window.document.getElementById(id);
  assert.ok(field, 'missing #' + id);
  field.value = String(value);
  field.dispatchEvent(new window.Event('input', { bubbles: true }));
}
function submit(window, id) {
  const form = window.document.getElementById(id);
  assert.ok(form, 'missing #' + id);
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
}
function setMonth(window, index, checked = true) {
  const checkbox = window.document.querySelector('#monthChoices input[value="' + index + '"]');
  assert.ok(checkbox, 'missing month checkbox ' + index);
  checkbox.checked = checked;
  checkbox.dispatchEvent(new window.Event('change', { bubbles: true }));
}
function addFarm(window, name, location) {
  input(window, 'farmName', name);
  input(window, 'farmLocation', location);
  submit(window, 'addFarmForm');
}

test('guide reading position, isometric atlas and contextual photos stay legible and clearly illustrative', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  const progress = d.getElementById('guideProgress');
  assert.equal(progress.getAttribute('role'), 'progressbar');
  assert.equal(progress.getAttribute('aria-valuenow'), '0');
  assert.equal(d.getElementById('navCurrentSection').textContent, 'Start here');
  assert.equal(d.getElementById('navCurrentCount').textContent, '01 / 10');

  const atlas = d.querySelector('.farm-diorama');
  assert.ok(atlas, 'the decision sequence is introduced with an original field-systems atlas');
  const atlasSvg = atlas.querySelector('svg[role="img"]');
  assert.ok(atlasSvg.querySelector('title')?.textContent.includes('Illustrative isometric mixed-farm'));
  assert.match(atlasSvg.querySelector('desc').textContent, /not measured flows or a recommended layout/);
  assert.deepEqual(Array.from(atlasSvg.querySelectorAll('text'), (marker) => marker.textContent), ['01', '02', '03', '04', '05', '06']);
  assert.match(atlas.querySelector('figcaption').textContent, /not measured flows, instructions or a site-specific plan/);
  const guideStops = Array.from(d.querySelectorAll('.workflow-grid .workflow-step'));
  assert.deepEqual(guideStops.map((stop) => stop.querySelector('.workflow-number').textContent), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(guideStops.map((stop) => stop.getAttribute('href')), ['#global', '#growing', '#field-guide', '#livestock', '#pricing', '#planner']);

  const figures = Array.from(d.querySelectorAll('.section-opener .context-figure'));
  assert.equal(figures.length, 3, 'soil, animal-care and seasonal-planning sections each have one scene-setting image');
  for (const figure of figures) {
    const image = figure.querySelector('img');
    assert.ok(image.alt.length > 20, 'each contextual image has a useful alternative text');
    assert.equal(image.getAttribute('loading'), 'lazy', 'below-the-fold scenes do not compete with the hero for first-screen loading');
    assert.match(figure.querySelector('figcaption').textContent, /AI-generated/);
    const imagePath = path.join(ROOT, image.getAttribute('src'));
    assert.ok(fs.existsSync(imagePath), 'the contextual image exists at ' + image.getAttribute('src'));
    assert.ok(fs.statSync(imagePath).size < 400_000, 'the responsive image asset stays below 400 KB');
  }

  Object.defineProperty(d.documentElement, 'scrollHeight', { configurable: true, value: 2000 });
  Object.defineProperty(w, 'innerHeight', { configurable: true, value: 500 });
  Object.defineProperty(w, 'scrollY', { configurable: true, value: 700 });
  d.getElementById('siteHeader').getBoundingClientRect = () => ({ height: 76 });
  const sectionTops = { top: -1600, global: -700, growing: 70, rhythms: 260, 'equipment-safety': 400, 'field-guide': 500, livestock: 900, pricing: 1200, planner: 1450, sources: 1750 };
  for (const id of Object.keys(sectionTops)) d.getElementById(id).getBoundingClientRect = () => ({ top: sectionTops[id] });
  w.dispatchEvent(new w.Event('scroll'));
  await new Promise((resolve) => setTimeout(resolve, 25));
  assert.equal(d.getElementById('navCurrentSection').textContent, 'Crops & water');
  assert.equal(d.getElementById('navCurrentCount').textContent, '03 / 10');
  assert.equal(progress.getAttribute('aria-valuenow'), '47');
  assert.equal(d.querySelector('.site-nav a[href="#growing"]').getAttribute('aria-current'), 'location');
  assert.equal(d.querySelector('.site-nav .nav-cta').hasAttribute('aria-current'), false, 'the duplicate planner call-to-action is not marked as a second current section');
  assert.equal(d.querySelectorAll('.site-nav a[aria-current="location"]').length, 1);
  sectionTops['equipment-safety'] = 100;
  w.dispatchEvent(new w.Event('scroll'));
  await new Promise((resolve) => setTimeout(resolve, 25));
  assert.equal(d.getElementById('navCurrentSection').textContent, 'Equipment & safety');
  assert.equal(d.getElementById('navCurrentCount').textContent, '05 / 10');
  assert.equal(d.querySelector('.guide-tool-shortcuts a[href="#equipment-safety"]').getAttribute('aria-current'), 'location');
  dom.window.close();
});

/* Optional page translation ----------------------------------------------- */
test('browser language is suggested first and Google Translate stays unloaded until the visitor opts in', () => {
  const dom = mount({ countryContext: { alpha2: 'ID', countryCode: 'IDN' }, language: 'es-ES', languages: ['es-ES', 'id-ID'] });
  const w = dom.window; const d = w.document;
  assert.match(d.getElementById('translationStatus').textContent, /browser language \(es-ES\): .+Google Translate stays off/);
  assert.equal(d.querySelector('script[src*="translate.google.com"]'), null, 'the external translation script is not loaded before consent');
  assert.equal(d.documentElement.lang, 'en-GB', 'the source stays English until the visitor opts in');
  assert.match(d.getElementById('translateSuggestedButton').textContent, /^Translate to /);
  assert.match(d.getElementById('translationPrivacyNote').textContent, /including details entered in farm forms/);

  d.getElementById('translateSuggestedButton').click();
  assert.equal(w.localStorage.getItem('fieldwork-google-translate-consent-v1'), 'google');
  assert.equal(d.querySelector('script[src*="translate.google.com"]').src, 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit');
  assert.match(d.getElementById('translationStatus').textContent, /Loading Google Translate/);
  dom.window.close();
});

test('an Indonesian country hint offers Bahasa Indonesia to English browsers without loading translation automatically', async () => {
  const dom = mount({
    countryContext: { alpha2: 'ID', countryCode: 'IDN' },
    language: 'en-GB', languages: ['en-GB'], mockGoogleTranslate: true
  });
  const w = dom.window; const d = w.document;
  const suggestedButton = d.getElementById('translateSuggestedButton');
  assert.equal(suggestedButton.hidden, false);
  assert.equal(suggestedButton.textContent, 'Translate to Indonesian (Bahasa Indonesia)');
  assert.match(d.getElementById('translationStatus').textContent, /saved country preference is Indonesia, so Indonesian is suggested/);
  assert.equal(d.querySelector('#chooseLanguageButton [data-language-label]').textContent, 'Choose another language');
  assert.ok(d.querySelector('#chooseLanguageButton svg'), 'a changing suggestion label preserves the language icon');
  assert.match(d.getElementById('translationStatus').textContent, /no pop-up appears automatically/);
  assert.match(d.getElementById('translationStatus').textContent, /no GPS or IP lookup is used/);
  assert.equal(d.querySelector('script[src*="translate.google.com"]'), null, 'the country hint never loads Google Translate by itself');
  assert.equal(d.documentElement.lang, 'en-GB', 'the original English page remains unchanged until the visitor opts in');

  suggestedButton.click();
  assert.equal(w.localStorage.getItem('fieldwork-google-translate-consent-v1'), 'google');
  await until(w, () => d.getElementById('googleTranslateSelect')?.value === 'id', 'Indonesian was not selected after opting in');
  assert.equal(w.__googleTranslateConfig.autoDisplay, false);
  assert.equal(d.documentElement.lang, 'id-Latn-ID');
  dom.window.close();

  const savedEnglishDom = mount({
    countryContext: { alpha2: 'ID', countryCode: 'IDN' },
    language: 'en-GB', languages: ['en-GB'], translationConsent: true,
    manualTranslation: 'en', mockGoogleTranslate: true
  });
  const savedEnglishWindow = savedEnglishDom.window; const savedEnglishDoc = savedEnglishWindow.document;
  assert.equal(savedEnglishDoc.querySelector('script[src*="translate.google.com"]'), null, 'a saved English preference is not changed without a click');
  savedEnglishDoc.getElementById('translateSuggestedButton').click();
  await until(savedEnglishWindow, () => savedEnglishDoc.getElementById('googleTranslateSelect')?.value === 'id', 'the visitor could not replace saved English with Indonesian');
  assert.equal(savedEnglishWindow.localStorage.getItem('fieldwork-google-translate-language-v1'), null, 'using the country suggestion clears the saved English override');
  savedEnglishDom.window.close();
});

test('Google fallback uses the selected country when browser language is unavailable; manual choice then wins', async () => {
  const dom = mount({
    countryContext: { alpha2: 'ID', countryCode: 'IDN' },
    language: 'zz-ZZ', languages: ['zz-ZZ'], translationConsent: true, mockGoogleTranslate: true
  });
  const w = dom.window; const d = w.document;
  await until(w, () => d.querySelector('#google_translate_element select.goog-te-combo')?.value === 'id', 'country fallback was not applied');
  const combo = d.getElementById('googleTranslateSelect');
  assert.equal(combo.getAttribute('aria-label'), 'Choose the language for this page', 'the injected control has its own accessible name');
  assert.equal(d.querySelector('.language-menu label[for="googleTranslateSelect"]'), null, 'a label does not point at a control that exists only after opt-in');
  assert.equal(w.__googleTranslateConfig.pageLanguage, 'en');
  assert.equal(w.__googleTranslateConfig.autoDisplay, false);
  assert.equal(d.documentElement.lang, 'id-Latn-ID');
  assert.match(d.getElementById('translationStatus').textContent, /browser language \(zz-ZZ\).*Indonesian/);

  combo.value = 'fr'; combo.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(w.localStorage.getItem('fieldwork-google-translate-language-v1'), 'fr');
  assert.equal(d.documentElement.lang, 'fr');
  await until(w, () => Array.from(d.getElementById('countrySelect').options).some((option) => option.value === 'GBR'), 'UK country option was not added');
  d.getElementById('countrySelect').value = 'GBR';
  d.getElementById('countrySelect').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(combo.value, 'fr', 'a manual language choice is not replaced by a country change');

  d.getElementById('showEnglishOriginalButton').click();
  assert.equal(combo.value, '', 'the original-language control restores the English source');
  assert.equal(w.localStorage.getItem('fieldwork-google-translate-language-v1'), 'en');
  assert.equal(d.documentElement.lang, 'en-GB');
  d.getElementById('turnGoogleTranslationOffButton').click();
  assert.equal(w.localStorage.getItem('fieldwork-google-translate-consent-v1'), null);
  assert.equal(w.localStorage.getItem('fieldwork-google-translate-language-v1'), null);
  assert.equal(d.getElementById('translationMenu').hidden, true);
  dom.window.close();
});

test('saved language choice is restored on this browser before browser and country suggestions', async () => {
  const dom = mount({
    countryContext: { alpha2: 'GB', countryCode: 'GBR' },
    language: 'en-GB', languages: ['en-GB'], translationConsent: true,
    manualTranslation: 'fr', mockGoogleTranslate: true
  });
  const w = dom.window; const d = w.document;
  await until(w, () => d.getElementById('googleTranslateSelect')?.value === 'fr', 'saved manual language was not restored');
  assert.equal(d.documentElement.lang, 'fr');
  assert.match(d.getElementById('translationStatus').textContent, /French/);
  dom.window.close();
});

/* Research-led field guide and structured local evidence ----------------- */
test('field guide filters by topic and only shows regional links for the selected country', () => {
  const dom = mount({ countryContext: { alpha2: 'US', countryCode: 'USA' } });
  const w = dom.window; const d = w.document;
  assert.equal(d.querySelectorAll('#knowledgeCards .knowledge-topic-card').length, 10, 'the guide covers ten connected farm topics');
  const renderedSources = Array.from(d.querySelectorAll('#knowledgeCards .knowledge-source-item > a'));
  assert.ok(renderedSources.length > 0);
  for (const link of renderedSources) {
    assert.equal(new URL(link.href).protocol, 'https:', 'every source uses HTTPS');
    assert.equal(link.target, '_blank');
    assert.match(link.rel, /noopener/);
    assert.ok(link.closest('.knowledge-source-item').querySelector('.knowledge-source-limit'), 'every citation includes an explicit limitation');
  }
  assert.match(d.getElementById('knowledgeCoverageStatus').textContent, /one Maryland state-extension soil reference/);
  assert.equal(d.querySelectorAll('#knowledgeCards a[href*="extension.umd.edu"]').length, 1);
  assert.equal(d.querySelectorAll('#knowledgeCards a[href*="rhs.org"], #knowledgeCards a[href*="cybex.pertanian.go.id"]').length, 0, 'other-region resources are not presented as local');

  const topic = d.getElementById('knowledgeTopicFilter');
  topic.value = 'hydroponics'; topic.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(d.querySelectorAll('#knowledgeCards .knowledge-topic-card').length, 1);
  assert.match(d.querySelector('#knowledgeCards').textContent, /water quality|water chemistry/i);
  d.getElementById('knowledgeSearch').value = 'residue';
  d.getElementById('knowledgeSearch').dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(d.querySelectorAll('#knowledgeCards .knowledge-topic-card').length, 0, 'search and topic filters can narrow the guide');
  assert.match(d.getElementById('knowledgeResultCount').textContent, /No topic or source matches/);

  d.getElementById('knowledgeSearch').value = '';
  d.getElementById('knowledgeSearch').dispatchEvent(new w.Event('input', { bubbles: true }));
  topic.value = 'all'; topic.dispatchEvent(new w.Event('change', { bubbles: true }));
  const country = d.getElementById('countrySelect');
  country.value = 'GBR'; country.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('knowledgeCoverageStatus').textContent, /UK horticultural references and England-only government guidance/);
  assert.equal(d.querySelectorAll('#knowledgeCards a[href*="rhs.org"]').length, 2);
  assert.equal(d.querySelectorAll('#knowledgeCards a[href*="extension.umd.edu"]').length, 0);

  country.value = 'IDN'; country.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('knowledgeCoverageStatus').textContent, /three Indonesia crop-extension references for ginger, turmeric and banana/);
  const idExtensionLinks = Array.from(d.querySelectorAll('#knowledgeCards a[href*="cybex.pertanian.go.id"]'));
  assert.equal(idExtensionLinks.length, 4, 'turmeric appears in both soil-preparation and crop-calendar topics');
  assert.equal(new Set(idExtensionLinks.map((link) => link.href)).size, 3, 'there are three unique crop-extension references');
  dom.window.close();
});

test('evidence export creates a de-identified, country-tagged JSON record and rejects non-HTTPS sources', () => {
  const dom = mount({ countryContext: { alpha2: 'KE', countryCode: 'KEN' }, captureDownloads: true });
  const w = dom.window; const d = w.document;
  const fields = {
    evidenceArea: 'Kisumu County', evidenceZone: 'Lake Victoria basin',
    evidenceCrop: 'Maize', evidenceScientific: 'Zea mays', evidenceCultivar: 'Local field variety',
    evidenceSystem: 'irrigated-field', evidenceTopic: 'soil', evidenceType: 'local-extension',
    evidenceDescription: 'A composite 0–20 cm sample was tested before nutrient decisions.',
    evidenceMeasuredValue: '6.4', evidenceUnit: 'pH units', evidenceMethod: 'Composite sample; local extension laboratory method recorded separately.',
    evidenceObservedOn: '2026-10-18', evidenceReviewStatus: 'local-advisor-reviewed',
    evidenceSourceTitle: 'District soil sampling note', evidencePublisher: 'County agriculture extension',
    evidenceSourceUrl: 'https://example.test/soil-note', evidenceSourceDate: '2026-06-20',
    evidenceReviewerRole: 'County agronomist', evidenceConfidence: 'medium'
  };
  for (const [id, value] of Object.entries(fields)) input(w, id, value);
  const localStorageBeforeExport = Object.keys(w.localStorage).sort();
  const sessionStorageBeforeExport = Object.keys(w.sessionStorage).sort();
  w.__downloadCaptured = null;
  d.getElementById('evidenceSharePermission').checked = false;
  d.getElementById('downloadEvidenceRecord').click();
  assert.equal(w.__downloadCaptured, null, 'no record downloads until the visitor reviews the free-text privacy fields');
  assert.match(d.getElementById('evidenceRecordStatus').textContent, /Review every free-text field/);

  d.getElementById('evidenceDeidentificationConfirmed').checked = true;
  d.getElementById('downloadEvidenceRecord').click();
  assert.ok(w.__downloadCaptured, 'the browser receives a local file download after confirmation');
  assert.match(w.__downloadCaptured.filename, /^fieldwork-evidence-ke-\d{4}-\d{2}-\d{2}\.json$/);
  const encoded = w.__downloadCaptured.href.slice(w.__downloadCaptured.href.indexOf(',') + 1);
  const record = JSON.parse(decodeURIComponent(encoded));
  assert.equal(record.schemaId, 'fieldwork.farming-evidence');
  assert.equal(record.schemaVersion, '1.0.0');
  assert.equal(record.jurisdiction.countryCode, 'KE');
  assert.equal(record.jurisdiction.administrativeArea, 'Kisumu County');
  assert.equal(record.crop.scientificName, 'Zea mays');
  assert.equal(record.observation.measuredValue, 6.4);
  assert.equal(record.observation.unit, 'pH units');
  assert.equal(record.source.url, 'https://example.test/soil-note');
  assert.equal(record.source.retrievedOn, record.recordedAt.slice(0, 10));
  assert.equal(record.privacy.personalNamesIncluded, false);
  assert.equal(record.privacy.preciseCoordinatesIncluded, false);
  assert.equal(record.privacy.permissionToShareConfirmed, false);
  assert.doesNotMatch(JSON.stringify(record), /farmName|latitude|longitude|email/i);
  assert.match(d.getElementById('evidenceRecordStatus').textContent, /form has been cleared.*Nothing was uploaded or stored/);
  assert.equal(d.getElementById('evidenceCrop').value, '', 'the open form clears after a successful record download');
  assert.equal(d.getElementById('evidenceDeidentificationConfirmed').checked, false);
  assert.deepEqual(Object.keys(w.localStorage).sort(), localStorageBeforeExport, 'the evidence record is not written to local storage');
  assert.deepEqual(Object.keys(w.sessionStorage).sort(), sessionStorageBeforeExport, 'the evidence record is not written to session storage');

  w.__downloadCaptured = null;
  input(w, 'evidenceCrop', 'Maize');
  input(w, 'evidenceSystem', 'irrigated-field');
  input(w, 'evidenceTopic', 'soil');
  input(w, 'evidenceType', 'local-extension');
  input(w, 'evidenceDescription', 'A second record with an intentionally insecure source URL.');
  input(w, 'evidenceSourceUrl', 'http://not-secure.example/record');
  d.getElementById('evidenceDeidentificationConfirmed').checked = true;
  d.getElementById('downloadEvidenceRecord').click();
  assert.equal(w.__downloadCaptured, null, 'non-HTTPS source URLs are not accepted');
  assert.match(d.getElementById('evidenceRecordStatus').textContent, /HTTPS source link/);
  d.getElementById('clearEvidenceRecord').click();
  assert.equal(d.getElementById('evidenceCrop').value, '', 'the visitor can clear an incomplete form without downloading');
  assert.equal(d.getElementById('evidenceDeidentificationConfirmed').checked, false);
  assert.match(d.getElementById('evidenceRecordStatus').textContent, /Form entries cleared/);
  dom.window.close();
});

test('blank data template and JSON Schema are versioned, with no automatic sharing', () => {
  const dom = mount({ countryContext: { alpha2: 'ID', countryCode: 'IDN' }, captureDownloads: true });
  const w = dom.window; const d = w.document;
  d.getElementById('downloadEvidenceTemplate').click();
  assert.equal(w.__downloadCaptured.filename, 'fieldwork-farming-evidence-template-v1.json');
  const encoded = w.__downloadCaptured.href.slice(w.__downloadCaptured.href.indexOf(',') + 1);
  const template = JSON.parse(decodeURIComponent(encoded));
  assert.equal(template.schemaId, 'fieldwork.farming-evidence');
  assert.equal(template.schemaVersion, '1.0.0');
  assert.equal(template.recordId, null, 'the blank template is not a fabricated farm observation');
  assert.equal(template.privacy.personalNamesIncluded, false);
  assert.equal(template.privacy.preciseCoordinatesIncluded, false);
  assert.equal(d.querySelector('#evidenceRecordForm a[download]').getAttribute('href'), 'assets/integrated-farming-evidence.schema.json');

  const schema = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'integrated-farming-evidence.schema.json'), 'utf8'));
  assert.equal(schema.properties.schemaId.const, 'fieldwork.farming-evidence');
  assert.equal(schema.properties.schemaVersion.const, '1.0.0');
  assert.equal(schema.properties.jurisdiction.properties.countryCode.pattern, '^[A-Z]{2}$');
  assert.equal(schema.properties.privacy.properties.personalNamesIncluded.const, false);
  assert.equal(schema.properties.privacy.properties.preciseCoordinatesIncluded.const, false);
  assert.match(d.getElementById('knowledgeCoverageStatus').textContent, /three Indonesia crop-extension references/);
  dom.window.close();
});

/* Currency-aware calculator ---------------------------------------------- */
test('Indonesia defaults to IDR; the calculator starts blank, models entered assumptions and clears cleanly', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  const numericIds = ['area','yield','loss','seedCost','labourCost','overheadCost','targetMargin','offerPrice','competitorPrice','localPremium','directUplift'];
  assert.equal(d.getElementById('currency').value, 'IDR', 'rupiah is the local default');
  for (const id of numericIds) assert.equal(d.getElementById(id).value, '', '#' + id + ' has no invented starting value');
  assert.equal(d.getElementById('outCost').textContent, '—');
  assert.match(d.getElementById('priceStatus').textContent, /No quantity or price is assumed/);

  input(w, 'priceCropName', 'Bananas');
  input(w, 'area', 5); input(w, 'yield', 5000); input(w, 'loss', 10);
  input(w, 'seedCost', 4500000); input(w, 'labourCost', 3000000); input(w, 'overheadCost', 4500000);
  input(w, 'targetMargin', 20); input(w, 'offerPrice', 3500); input(w, 'competitorPrice', 2000);
  input(w, 'localPremium', 10); input(w, 'directUplift', 30);
  assert.match(d.getElementById('outCost').textContent, /Rp\s?2\.667 \/ kg/);
  assert.match(d.getElementById('outFloor').textContent, /Rp\s?3\.333 \/ kg/);
  assert.match(d.getElementById('outNet').textContent, /Rp\s?18\.750\.000/);
  assert.match(d.getElementById('outMarket').textContent, /Rp\s?2\.200 \/ kg/);
  assert.match(d.getElementById('outDirect').textContent, /Rp\s?2\.860 \/ kg/);
  assert.match(d.getElementById('priceStatus').textContent, /covers costs and reaches your target margin/);

  input(w, 'targetMargin', 91);
  assert.equal(d.getElementById('outFloor').textContent, '—', 'out-of-range margin is not accepted');
  assert.match(d.getElementById('priceStatus').textContent, /within their stated ranges/);
  d.querySelector('#priceCalculator button[type="reset"]').click();
  await tick();
  assert.equal(d.getElementById('currency').value, 'IDR');
  for (const id of numericIds) assert.equal(d.getElementById(id).value, '', 'reset clears #' + id);
  assert.equal(d.getElementById('outCost').textContent, '—');
  dom.window.close();
});

/* Farmer-entered farms and seasonal commitments ------------------------- */
test('planner starts empty and saves only farmer-entered partners and seasonal supply', () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  assert.equal(d.querySelectorAll('#farmList .farm-card').length, 0, 'no farms or fictional examples are preloaded');
  assert.equal(d.getElementById('planFarm').disabled, true);
  assert.equal(d.getElementById('linkFarm').disabled, true);
  assert.equal(d.querySelectorAll('#monthChoices input:checked').length, 0, 'availability starts unselected');
  assert.equal(d.getElementById('cropKg').value, '', 'monthly kilograms start blank');
  assert.equal(d.querySelectorAll('#coverageBody tr').length, 5, 'the planner has vegetables, fruit, spices, staples and protein foods');

  addFarm(w, 'Test <farm>', 'Kabupaten Sleman, DI Yogyakarta');
  assert.equal(d.querySelectorAll('#farmList .farm-card').length, 1);
  assert.equal(d.querySelector('#farmList .farm-card-name').textContent, 'Test <farm>');
  assert.match(d.querySelector('#farmList .farm-card-location').textContent, /Kabupaten Sleman/);
  input(w, 'cropName', '<img src=x onerror=alert(1)>'); input(w, 'cropKg', 100); setMonth(w, 0); submit(w, 'cropForm');
  assert.equal(d.getElementById('selectedMonthCount').textContent, '0 / 12 selected', 'saving one product clears choices before the next');
  assert.equal(d.querySelector('#farmList .crop-items').textContent.includes('<img src=x onerror=alert(1)>'), true);
  assert.equal(d.querySelectorAll('#farmList img, #farmList script').length, 0, 'user text never becomes markup');
  assert.equal(d.querySelector('#fullMonths').textContent, '0 / 12');

  let stored = JSON.parse(w.localStorage.getItem('fieldwork-integrated-farming-plan-v1'));
  assert.equal(stored.version, 2);
  assert.equal(stored.farms.length, 1);
  assert.equal(stored.farms[0].location, 'Kabupaten Sleman, DI Yogyakarta');
  assert.equal(stored.farms[0].crops[0].name, '<img src=x onerror=alert(1)>');
  assert.equal(stored.farms[0].crops[0].kg, 100);

  addFarm(w, 'Second partner', 'Kabupaten Bantul, DI Yogyakarta');
  const select = d.getElementById('planFarm'); select.value = select.options[2].value;
  input(w, 'cropName', 'Turnips'); input(w, 'cropKg', 100); setMonth(w, 0); submit(w, 'cropForm');
  const january = d.querySelector('#coverageBody tr:first-child td:nth-child(2)');
  assert.match(january.getAttribute('aria-label'), /2 farms, 200 kilograms/);
  stored = JSON.parse(w.localStorage.getItem('fieldwork-integrated-farming-plan-v1'));
  assert.equal(stored.farms.length, 2);
  assert.equal(stored.farms[1].crops[0].name, 'Turnips');
  dom.window.close();
});

/* Crop/pricing handoffs -------------------------------------------------- */
test('crop guide and price handoffs preserve a deliberate, amount-free farm plan', () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  const guide = d.getElementById('cropGuideSelect');
  assert.equal(d.getElementById('priceToPlanner').disabled, true, 'an unnamed crop cannot be handed off');
  guide.value = 'carrot'; guide.dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('priceCropAction').click();
  assert.equal(d.getElementById('priceCropName').value, 'Carrots');
  assert.match(d.getElementById('outCrop').textContent, /Enter your own area, yield and cost assumptions/);
  for (const id of ['area','yield','loss','seedCost','labourCost','overheadCost','targetMargin','offerPrice','competitorPrice','localPremium','directUplift']) {
    assert.equal(d.getElementById(id).value, '', '#' + id + ' stays blank after crop handoff');
  }

  d.getElementById('priceToPlanner').click();
  assert.equal(d.getElementById('cropName').value, 'Carrots');
  assert.equal(d.getElementById('foodGroup').value, '0', 'carrots get a changeable vegetable suggestion');
  assert.equal(d.getElementById('cropKg').value, '', 'no monthly quantity is carried');
  assert.equal(d.querySelectorAll('#monthChoices input:checked').length, 0, 'no seasonal availability is assumed');
  assert.equal(d.getElementById('planFarm').disabled, true);
  assert.equal(d.querySelectorAll('#farmList .farm-card').length, 0);

  addFarm(w, 'North Field', 'Kota Batu, Jawa Timur');
  assert.equal(d.getElementById('cropName').value, 'Carrots', 'crop context survives creating a real farm');
  submit(w, 'cropForm');
  assert.match(d.getElementById('plannerMessage').textContent, /monthly amount greater than zero/);
  input(w, 'cropKg', 25); submit(w, 'cropForm');
  assert.match(d.getElementById('plannerMessage').textContent, /Select at least one month/);
  assert.equal(d.querySelectorAll('#farmList .crop-items li').length, 0, 'a crop is not saved with guessed availability');
  setMonth(w, 2); setMonth(w, 3); submit(w, 'cropForm');
  const saved = JSON.parse(w.localStorage.getItem('fieldwork-integrated-farming-plan-v1'));
  assert.equal(saved.farms[0].crops[0].name, 'Carrots');
  assert.equal(saved.farms[0].crops[0].group, 0);
  assert.deepEqual(saved.farms[0].crops[0].months.map((selected, index) => selected ? index : -1).filter((index) => index >= 0), [2, 3]);

  guide.value = 'sweetcorn'; guide.dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('planCropAction').click();
  assert.equal(d.getElementById('cropName').value, 'Sweetcorn');
  assert.equal(d.getElementById('foodGroup').value, '3', 'maize gets a changeable staple-crop suggestion');
  assert.equal(d.querySelectorAll('#monthChoices input:checked').length, 0);
  guide.value = 'ginger'; guide.dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('planCropAction').click();
  assert.equal(d.getElementById('foodGroup').value, '2', 'spice suggestions remain farmer-changeable');
  guide.value = 'banana'; guide.dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('planCropAction').click();
  assert.equal(d.getElementById('foodGroup').value, '1', 'fruit suggestions remain farmer-changeable');
  dom.window.close();
});

/* Country context and continuity ---------------------------------------- */
test('saved Indonesia context and map selection keep broad indicators and weather separate from farm locations', async () => {
  const dom = mount({ countryContext: { alpha2: 'ID', countryCode: 'IDN' } }); const w = dom.window; const d = w.document;
  await until(w, () => d.querySelectorAll('#countrySelect option').length >= 200 && d.querySelectorAll('#topCountries .rank-button').length === 4, 'map and country indicators did not load');
  const countrySelect = d.getElementById('countrySelect');
  assert.equal(countrySelect.value, 'IDN', 'the saved Indonesia context is selected');
  assert.ok(countrySelect.options.length >= 200, 'the selector includes a broad ISO country and territory list');
  assert.equal(new Set(Array.from(countrySelect.options).map((option) => option.value)).size, countrySelect.options.length, 'country options have unique ISO codes');
  assert.ok(Array.from(countrySelect.options).some((option) => option.value === 'GBR' && option.textContent === 'United Kingdom'));
  assert.ok(Array.from(countrySelect.options).some((option) => option.value === 'USA'));
  assert.match(d.getElementById('countryInfo').textContent, /Indonesia/);
  assert.equal(d.getElementById('currency').value, 'IDR');
  assert.match(d.querySelector('#topCountries').textContent, /United States/);

  countrySelect.value = 'GBR';
  d.getElementById('countrySelect').dispatchEvent(new w.Event('change', { bubbles: true }));
  await until(w, () => d.getElementById('countryInfo').textContent.includes('18.4°C'), 'selected-country forecast did not load');
  assert.match(d.querySelector('#countryInfo').textContent, /United Kingdom/);
  assert.equal(d.getElementById('currency').value, 'GBP', 'currency default follows the UK context');
  input(w, 'area', 1); input(w, 'yield', 1000); input(w, 'loss', 0);
  input(w, 'seedCost', 100); input(w, 'labourCost', 0); input(w, 'overheadCost', 0);
  input(w, 'targetMargin', 20); input(w, 'offerPrice', 1); input(w, 'competitorPrice', 1);
  input(w, 'localPremium', 0); input(w, 'directUplift', 0);
  assert.match(d.getElementById('outCost').textContent, /£0\.10 \/ kg/, 'currency output uses the selected-country convention');
  assert.equal(d.getElementById('legalStatus').textContent, 'UK · nation selection required');
  assert.equal(d.getElementById('legalJurisdictionSelect').hidden, false);
  assert.equal(d.querySelectorAll('#legalJurisdictionList .legal-jurisdiction-item').length, 4);
  assert.equal(d.querySelectorAll('#guideReading a[data-region="GB"]:not([hidden])').length, 5);
  assert.equal(d.querySelectorAll('#guideReading a[data-region="ID"]:not([hidden])').length, 0);
  const nationSelect = d.getElementById('legalJurisdictionSelect');
  nationSelect.value = 'england';
  nationSelect.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('legalStatus').textContent, /Limited references · England/);
  assert.equal(d.querySelectorAll('#legalSourceList li').length, 3);
  assert.match(d.getElementById('legalScopeNote').textContent, /England/);
  d.getElementById('legalAnimalSelect').value = 'fish';
  d.getElementById('legalAnimalSelect').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('legalScopeNote').textContent, /not verified how the 2007 England Regulations apply to farmed fish/);
  d.getElementById('legalActivitySelect').value = 'aquaculture';
  d.getElementById('legalActivitySelect').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('legalScopeNote').textContent, /do not establish fish-farm duties/);
  assert.equal(d.getElementById('localSourceCardTitle').textContent, 'UK · England');
  assert.equal(JSON.parse(w.localStorage.getItem('fieldwork-country-context-v1')).jurisdiction, 'england');
  d.getElementById('weatherSelect').value = 'rain';
  d.getElementById('weatherSelect').dispatchEvent(new w.Event('change', { bubbles: true }));
  await until(w, () => d.getElementById('weatherStatus').textContent.includes('broad global context'), 'weather overlay did not load');
  assert.equal(d.getElementById('retryWeather').hidden, true);
  dom.window.close();
});

test('browser time-zone hints suggest a country, then explicit currency and country choices stay under user control', () => {
  const dom = mount({ countryContext: false, timeZone: 'Europe/London', language: 'en-US' });
  const w = dom.window; const d = w.document;
  assert.equal(d.getElementById('countrySelect').value, 'GBR', 'the time-zone country hint wins over the conflicting language region');
  assert.equal(d.getElementById('currency').value, 'GBP');
  assert.match(d.getElementById('countryContextStatus').textContent, /browser time zone \(Europe\/London\)/);
  assert.equal(d.querySelectorAll('#farmList .farm-card').length, 0, 'country detection does not create farms');
  assert.equal(d.getElementById('farmLocation').value, '', 'country detection does not invent a farm location');

  const currency = d.getElementById('currency');
  currency.value = 'USD'; currency.dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('countrySelect').value = 'IDN';
  d.getElementById('countrySelect').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(d.getElementById('countrySelect').value, 'IDN');
  assert.equal(currency.value, 'USD', 'a manually chosen currency is not silently changed');
  assert.match(d.getElementById('currencyHint').textContent, /previous currency was retained/);
  assert.match(d.getElementById('localSourceCardText').textContent, /Kementan \(Ministry of Agriculture\) JDIH/);
  const saved = JSON.parse(w.localStorage.getItem('fieldwork-country-context-v1'));
  assert.equal(saved.alpha2, 'ID');
  assert.equal(saved.countryCode, 'IDN');
  dom.window.close();
});

test('browser language is a secondary hint and an editorial fallback is labelled, never treated as location', () => {
  const localeDom = mount({ countryContext: false, timeZone: 'Etc/UTC', language: 'en-GB', languages: ['en-GB'] });
  const localeDoc = localeDom.window.document;
  assert.equal(localeDoc.getElementById('countrySelect').value, 'GBR');
  assert.match(localeDoc.getElementById('countryContextStatus').textContent, /browser regional language/);
  localeDom.window.close();

  const fallbackDom = mount({ countryContext: false, timeZone: 'Etc/UTC', language: 'en', languages: ['en'] });
  const fallbackDoc = fallbackDom.window.document;
  assert.equal(fallbackDoc.getElementById('countrySelect').value, 'IDN');
  assert.match(fallbackDoc.getElementById('countryContextStatus').textContent, /editorial starting view, not an inferred location/);
  assert.equal(fallbackDoc.getElementById('translateSuggestedButton').hidden, true, 'the editorial Indonesia fallback is not treated as a location-based language hint');
  assert.match(fallbackDoc.getElementById('translationStatus').textContent, /browser language is English/);
  fallbackDom.window.close();
});

test('unreviewed countries get an explicit legal unknown and do not inherit Indonesian guidance', () => {
  const dom = mount({ countryContext: false, timeZone: 'Etc/UTC', language: 'en-US', languages: ['en-US'] });
  const d = dom.window.document;
  assert.equal(d.getElementById('countrySelect').value, 'USA');
  assert.equal(d.getElementById('currency').value, 'USD');
  assert.match(d.getElementById('legalStatus').textContent, /Not reviewed for this country/);
  assert.match(d.getElementById('legalSummary').textContent, /unknown, not evidence that no law applies/);
  assert.equal(d.getElementById('legalStatus').classList.contains('is-unknown'), true);
  assert.equal(d.querySelectorAll('#guideReading a[data-region="ID"]:not([hidden])').length, 0);
  assert.equal(d.querySelectorAll('#guideReading a[data-region="US"]:not([hidden])').length, 1);
  d.getElementById('cropGuideSelect').value = 'turmeric';
  d.getElementById('cropGuideSelect').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.match(d.getElementById('guidePH').textContent, /No United States-specific pH range is verified here/);
  dom.window.close();
});

test('a saved country choice takes precedence over conflicting browser hints', () => {
  const dom = mount({ countryContext: { alpha2: 'ID', countryCode: 'IDN' }, timeZone: 'Europe/London', language: 'en-GB' });
  const d = dom.window.document;
  assert.equal(d.getElementById('countrySelect').value, 'IDN');
  assert.equal(d.getElementById('currency').value, 'IDR');
  assert.match(d.getElementById('countryContextStatus').textContent, /previously chose/);
  dom.window.close();
});

test('legacy plans preserve genuine farms and crop months while dropping marked examples', () => {
  const months = Array(12).fill(false); months[0] = true; months[11] = true;
  const dom = mount({ legacyPlan: [
    { id: 'farm-old-1', name: 'Old farm', ex: 0, crops: [{ n: 'Kale', g: 0, k: 75, m: months }] },
    { id: 'farm-example-1', name: 'Demonstration farm', ex: 1, crops: [{ n: 'Example crop', g: 0, k: 999, m: Array(12).fill(true) }] }
  ] });
  const d = dom.window.document;
  assert.equal(d.querySelectorAll('#farmList .farm-card').length, 1, 'marked example partners are omitted during migration');
  assert.equal(d.querySelector('#farmList .farm-card-name').textContent, 'Old farm');
  assert.equal(d.querySelector('#farmList .farm-card-location').textContent, 'Location not recorded');
  assert.match(d.querySelector('#farmList .crop-items').textContent, /Kale/);
  assert.match(d.querySelector('#farmList .crop-items').textContent, /75 kg × 2 mo/);
  assert.doesNotMatch(d.querySelector('#farmList').textContent, /Demonstration farm|Example crop/);
  assert.match(d.querySelector('#farmList .farm-location-details').textContent, /Add saved location/);
  const locationForm = d.querySelector('#farmList form[data-location-farm]');
  locationForm.querySelector('input').value = 'Desa X, Kabupaten Sleman, DI Yogyakarta';
  locationForm.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  assert.match(d.querySelector('#farmList .farm-card-location').textContent, /Kabupaten Sleman/);
  dom.window.close();
});

test('backup imports omit example farms and retain farmer-entered locations and connections', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  const backup = {
    version: 2,
    farms: [
      { id: 'farm-real', name: 'Real farmer co-op', location: 'Kabupaten Sleman, DI Yogyakarta', crops: [], connections: [{ id: 'link-real', species: 'cattle', cropArea: 'Vegetable beds', method: 'compost' }] },
      { id: 'farm-example', name: 'Example partner', location: 'Sample location', example: true, crops: [], connections: [] }
    ]
  };
  const file = { size: JSON.stringify(backup).length, text: async () => JSON.stringify(backup) };
  const input = d.getElementById('importPlanFile');
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  input.dispatchEvent(new w.Event('change', { bubbles: true }));
  await until(w, () => d.querySelectorAll('#farmList .farm-card').length === 1, 'backup import did not finish');
  assert.equal(d.querySelector('#farmList .farm-card-name').textContent, 'Real farmer co-op');
  assert.match(d.querySelector('#farmList .farm-card-location').textContent, /Kabupaten Sleman/);
  assert.match(d.querySelector('#farmList .farm-link-list').textContent, /Vegetable beds/);
  assert.doesNotMatch(d.querySelector('#farmList').textContent, /Example partner|Sample location/);
  assert.match(d.getElementById('plannerMessage').textContent, /Any example farms were omitted/);
  const stored = JSON.parse(w.localStorage.getItem('fieldwork-integrated-farming-plan-v1'));
  assert.equal(stored.farms.length, 1);
  assert.equal(stored.farms[0].name, 'Real farmer co-op');
  dom.window.close();
});

/* Agronomy --------------------------------------------------------------- */
test('growing guide covers soil, irrigation, light and caveats for all fifteen crops', () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  const selector = d.getElementById('cropGuideSelect');
  assert.ok(selector, 'crop selector is present');
  assert.equal(selector.options.length, 15, 'the guide includes vegetables, fruit and spice crops');
  assert.equal(d.querySelectorAll('#growing .practice-card').length, 4, 'four sustainable farming principles are described');

  for (const option of selector.options) {
    selector.value = option.value;
    selector.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.ok(d.getElementById('guideCropName').textContent.length > 0, option.value + ' has a crop title');
    assert.ok(d.getElementById('guidePH').textContent.length > 0, option.value + ' has a pH starting point or caveat');
    assert.ok(d.getElementById('guideTexture').textContent.length > 0, option.value + ' has a soil texture note');
    assert.ok(d.getElementById('guideMoisture').textContent.length > 0, option.value + ' has a moisture/drainage note');
    assert.ok(d.getElementById('guideIrrigation').textContent.length > 0, option.value + ' has an irrigation cue');
    assert.ok(d.getElementById('guidePosition').textContent.length > 0, option.value + ' has a light/site note');
    assert.ok(d.querySelectorAll('#guideCompanions .companion-item').length > 0, option.value + ' has context-dependent companion ideas');
    assert.ok(d.getElementById('guideCaution').textContent.length > 0, option.value + ' has a limitation or planning caveat');
  }

  selector.value = 'carrot'; selector.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.querySelector('#guideCompanions').textContent, /Onions or leeks/);
  assert.match(d.getElementById('guideCaution').textContent, /fork/);
  selector.value = 'sweetcorn'; selector.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('guideCaution').textContent, /not automatically more productive/);
  selector.value = 'ginger'; selector.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('guidePH').textContent, /vary widely/);
  selector.value = 'turmeric'; selector.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('guideMoisture').textContent, /standing water/);
  assert.match(d.querySelector('.guide-method-note').textContent, /test local soil/i);
  assert.ok(d.querySelectorAll('.guide-reading a[target="_blank"][rel~="noopener"]').length >= 8, 'guide sources open safely');
  dom.window.close();
});

/* Livestock and farmer-defined links ------------------------------------ */
test('livestock welfare, fish-pond safeguards and housing prompts adapt to species and climate', () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  assert.equal(d.querySelectorAll('#livestock .care-card').length, 4, 'fish, cattle, sheep and chicken guidance is present');
  assert.match(d.getElementById('livestock').textContent, /clean drinking water available at all times/);
  assert.match(d.getElementById('livestock').textContent, /dissolved oxygen/);
  assert.match(d.getElementById('livestock').textContent, /deplete dissolved oxygen and kill fish/);
  assert.match(d.getElementById('livestock').textContent, /Regulation No\. 32 of 2025/);
  assert.match(d.querySelector('.manure-safety-panel').textContent, /does not prescribe manure rates/);
  assert.match(d.querySelector('.manure-safety-panel').textContent, /relevant local agriculture or environment authority/);
  assert.match(d.getElementById('livestockMethodNote').textContent, /Kementan \/ KKP extension staff/);
  assert.doesNotMatch(d.getElementById('livestock').textContent, /compound/);
  assert.ok(Array.from(d.querySelectorAll('.livestock-reading a')).some((link) => link.href.includes('kkp.go.id')), 'local KKP fish guidance is linked');

  d.getElementById('housingSpecies').value = 'cattle';
  d.getElementById('housingClimate').value = 'wet-flood';
  d.getElementById('housingSpecies').dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('housingClimate').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('housingGuidance').textContent, /flood|runoff/i);
  assert.match(d.getElementById('housingGuidance').textContent, /non-slip|drain/i);

  d.getElementById('housingSpecies').value = 'fish';
  d.getElementById('housingClimate').value = 'warm-humid';
  d.getElementById('housingSpecies').dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('housingClimate').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('housingGuidance').textContent, /dissolved oxygen/i);
  assert.match(d.getElementById('housingGuidance').textContent, /aeration/i);
});

test('farmers choose crop–livestock links and fish options exclude raw-manure pathways', () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  addFarm(w, 'Farmer-chosen farm', 'Kabupaten Sleman, DI Yogyakarta');
  const farmId = d.getElementById('linkFarm').value;
  assert.ok(farmId, 'a real farm is available for a link');

  d.getElementById('linkSpecies').value = 'cattle';
  d.getElementById('linkSpecies').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.ok(Array.from(d.getElementById('linkMethod').options).some((option) => option.value === 'compost'));
  d.getElementById('linkMethod').value = 'compost';
  input(w, 'linkCropArea', 'Vegetable beds east');
  submit(w, 'linkForm');
  assert.equal(d.querySelectorAll('#farmList .farm-link-list li').length, 1);
  assert.match(d.querySelector('#farmList .farm-link-list').textContent, /Cows \/ cattle → Vegetable beds east/);

  d.getElementById('linkSpecies').value = 'fish';
  d.getElementById('linkSpecies').dispatchEvent(new w.Event('change', { bubbles: true }));
  const fishMethods = Array.from(d.getElementById('linkMethod').options).map((option) => option.value);
  assert.ok(fishMethods.includes('aquaponics'));
  assert.ok(fishMethods.includes('treated-water'));
  assert.ok(!fishMethods.includes('compost'), 'fish systems never get a raw manure link option');
  assert.match(d.getElementById('linkSafety').textContent, /raw manure/);
  d.getElementById('linkMethod').value = 'aquaponics';
  input(w, 'linkCropArea', 'Pond-side greens');
  submit(w, 'linkForm');
  assert.equal(d.querySelectorAll('#farmList .farm-link-list li').length, 2);
  const stored = JSON.parse(w.localStorage.getItem('fieldwork-integrated-farming-plan-v1'));
  assert.equal(stored.farms[0].connections.length, 2);
  assert.equal(stored.farms[0].connections[1].species, 'fish');
  assert.equal(stored.farms[0].connections[1].method, 'aquaponics');

  d.querySelector('#farmList .remove-link').click();
  const afterRemoval = JSON.parse(w.localStorage.getItem('fieldwork-integrated-farming-plan-v1'));
  assert.equal(afterRemoval.farms[0].connections.length, 1, 'the farmer can remove a chosen link');
  dom.window.close();
});

test('FIELDWORK brand text is marked non-translatable in the farming guide', () => {
  const dom = mount(); const d = dom.window.document;
  const brandWords = Array.from(d.querySelectorAll('.brand-word'));
  assert.equal(brandWords.length, 2, 'header and footer both contain the visible brand');
  assert.equal(d.querySelector('footer .brand').getAttribute('translate'), 'no', 'the footer wordmark and its accessible label are excluded from translation');
  for (const word of brandWords) {
    assert.equal(word.textContent, 'FIELDWORK');
    assert.equal(word.getAttribute('translate'), 'no');
    assert.ok(word.classList.contains('notranslate'));
  }
  dom.window.close();
});

test('guide tools expose local full-guide search and keep translation inside an opt-in menu', () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  const toggle = d.getElementById('guideToolsToggle');
  const menu = d.getElementById('guideToolsMenu');
  assert.equal(menu.hidden, true, 'the tools drawer starts closed');
  toggle.click();
  assert.equal(menu.hidden, false);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  assert.equal(d.getElementById('translationStartActions').closest('#guideToolsMenu'), menu);
  assert.equal(d.getElementById('translationMenu').hidden, true, 'the Google language selector stays consent-gated');
  assert.match(d.getElementById('translationPrivacyNote').textContent, /if you opt in/);

  const input = d.getElementById('guideSearchInput');
  input.value = 'fertilizer';
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.match(d.getElementById('guideSearchStatus').textContent, /matching passage/i);
  assert.ok(d.querySelectorAll('#guideSearchResults li').length > 0, 'American spelling finds the British guide copy');
  for (const link of d.querySelectorAll('#guideSearchResults a')) {
    assert.ok(d.getElementById(decodeURIComponent(link.hash.slice(1))), 'each result points into the guide');
  }
  input.value = 'vaccination';
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.ok(d.querySelectorAll('#guideSearchResults li').length > 0, 'search finds vaccine and vaccination wording');
  d.getElementById('clearGuideSearch').click();
  assert.equal(input.value, '');
  assert.equal(d.getElementById('guideSearchResults').hidden, true);
  assert.match(d.getElementById('guideSearchStatus').textContent, /Search crop stages/);
  w.print = () => { w.__printCalled = true; };
  d.getElementById('printGuideButton').click();
  assert.equal(w.__printCalled, true, 'the print shortcut invokes the browser print dialog');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(menu.hidden, true, 'Escape closes the tools menu');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  dom.window.close();
});

test('equipment, safety, clothing and protected-growing guidance is practical and locally caveated', () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  const guide = d.getElementById('equipment-safety');
  assert.ok(guide, 'the new guide is part of the main reading path');
  assert.equal(d.getElementById('navCurrentCount').textContent, '01 / 10');
  assert.ok(d.querySelector('.guide-tool-shortcuts a[href="#equipment-safety"]'), 'the tools menu offers a direct route to the new guide');
  assert.equal(d.querySelectorAll('#equipment-library .equipment-grid > article').length, 8, 'the equipment guide covers manual, powered, water, crop, animal and digital tools');
  assert.equal(d.querySelectorAll('#clothing-guide .clothing-grid > article').length, 6, 'clothing guidance distinguishes common task hazards');
  assert.equal(d.querySelectorAll('#protected-growing .protected-system-grid > article').length, 7, 'protected-growing options include field microclimates through indoor systems');
  assert.equal(d.querySelectorAll('#farm-safety .season-stage-grid > li').length, 5, 'hazard controls are ordered before PPE');
  assert.equal(d.querySelectorAll('#protected-growing .season-stage-grid > li').length, 7, 'greenhouse planning has a clear seven-step sequence');

  const equipment = d.getElementById('equipment-library').textContent;
  assert.match(equipment, /animal traction|animal-drawn/i);
  assert.match(equipment, /cooperative|custom hire/i);
  assert.match(equipment, /PTO/i);
  assert.match(equipment, /local service|spare parts/i);
  const safety = d.getElementById('farm-safety').textContent;
  assert.match(d.querySelector('#farm-safety .season-runbook ol').getAttribute('aria-label'), /hierarchy of hazard controls/i);
  assert.match(safety, /isolate all energy/i);
  assert.match(safety, /current local label/i);
  assert.match(safety, /confined-space plan/i);
  assert.match(safety, /not a compliance certificate/i);
  const clothing = d.getElementById('clothing-guide').textContent;
  assert.match(clothing, /loose sleeves/i);
  assert.match(clothing, /Gloves may protect/i);
  assert.match(clothing, /right filter or cartridge, fit, maintenance and training/i);
  assert.match(clothing, /Ordinary fabric is not a substitute/i);
  const protectedGrowing = d.getElementById('protected-growing').textContent;
  assert.match(protectedGrowing, /Do not copy dimensions from a photo or generic plan/i);
  assert.match(protectedGrowing, /Warmth cannot create sunlight/i);
  assert.match(protectedGrowing, /Aquaponics & vertical systems/i);
  assert.match(protectedGrowing, /quarantine and invasive-species rules/i);
  assert.ok(d.querySelector('a[href="https://openknowledge.fao.org/handle/20.500.14283/cd2358en"]'));
  assert.ok(d.querySelector('a[href="https://www.osha.gov/agricultural-operations"]'));
  for (const link of guide.querySelectorAll('a[target="_blank"]')) assert.match(link.rel, /noopener/);

  const toggle = d.getElementById('guideToolsToggle');
  toggle.click();
  const search = d.getElementById('guideSearchInput');
  search.value = 'greenhouse';
  search.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.ok(Array.from(d.querySelectorAll('#guideSearchResults .guide-search-section')).some((node) => /Extend the season/.test(node.textContent)), 'local search finds the protected-growing section');
  search.value = 'PPE';
  search.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.ok(d.querySelectorAll('#guideSearchResults li').length > 0, 'PPE searches return task-specific clothing and safety guidance');
  dom.window.close();
});

test('field-pass sketch adapts to shape and width while stopping on wet or unknown ground', () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  const passes = d.getElementById('fieldPlanPasses');
  assert.match(d.getElementById('fieldPlanPassCount').textContent, /20 lanes/);
  assert.equal(passes.children.length, 20, 'the example estimates 60 metres across a 3 metre implement');

  d.getElementById('fieldShape').value = 'lshape';
  d.getElementById('fieldShape').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('fieldPlanStatus').textContent, /L-shaped boundary/);
  assert.ok(passes.children.length > 0);
  d.getElementById('fieldDirection').value = 'across-long-axis';
  d.getElementById('fieldDirection').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('fieldPlanPassCount').textContent, /40 lanes/);

  d.getElementById('fieldCondition').value = 'wet';
  d.getElementById('fieldCondition').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(d.getElementById('fieldPlanPassCount').textContent, 'PAUSE');
  assert.equal(passes.children.length, 0);
  assert.match(d.getElementById('fieldPlanStatus').textContent, /wet|workable/i);
  d.getElementById('fieldCondition').value = 'workable';
  d.getElementById('fieldSlope').value = 'unknown';
  d.getElementById('fieldSlope').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(d.getElementById('fieldPlanPassCount').textContent, 'SURVEY');
  assert.equal(passes.children.length, 0, 'unknown slope pauses planning pending a site-specific survey');

  d.getElementById('resetFieldPlan').click();
  assert.equal(d.getElementById('fieldPlanTag').textContent, 'ILLUSTRATIVE EXAMPLE');
  assert.match(d.getElementById('fieldPlanPassCount').textContent, /20 lanes/);
  assert.ok(d.getElementById('fieldPlanSvg').getAttribute('aria-label').includes('not a surveyed'));
  dom.window.close();
});

test('the seasonal guide includes adaptable stages, animal-health triage and commodity-specific storage', () => {
  const dom = mount(); const d = dom.window.document;
  assert.equal(d.getElementById('navCurrentCount').textContent, '01 / 10');
  assert.ok(d.getElementById('rhythms'));
  assert.match(d.getElementById('rhythms').textContent, /local season, soil, weather, labour and market/i);
  assert.match(d.getElementById('rhythms').textContent, /Early · before field work/);
  assert.match(d.getElementById('rhythms').textContent, /recheck at peak heat/i);
  assert.match(d.getElementById('rhythms').textContent, /not a universal timetable/i);
  assert.match(d.getElementById('rhythms').textContent, /FAO Crop Calendar/i);
  assert.match(d.getElementById('rhythms').textContent, /PPE, weather, drift/);
  assert.match(d.getElementById('livestock').textContent, /no safe universal vaccine date/i);
  assert.match(d.getElementById('livestock').textContent, /contact a veterinarian promptly/i);
  assert.match(d.getElementById('livestock').textContent, /More is not always better/i);
  assert.match(d.querySelector('.postharvest-panel').textContent, /Tomatoes|Romaine lettuce|Green bananas/);
  assert.match(d.getElementById('rhythms').textContent, /plough only when soil, crop system and local advice support it/i);
  assert.match(d.getElementById('rhythms').textContent, /surveyed safe contour/i);
  assert.ok(d.querySelector('a[href="https://postharvest.ucdavis.edu/produce-facts-sheets/tomato"]'));
  assert.ok(d.querySelector('a[href="https://postharvest.ucdavis.edu/produce-facts-sheets/lettuce-romaine"]'));
  assert.ok(d.querySelector('a[href="https://postharvest.ucdavis.edu/produce-facts-sheets/banana"]'));
  dom.window.close();
});
