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

const PAGE = path.join(__dirname, '..', '..', 'intergratedfarming.html');
const html = fs.readFileSync(PAGE, 'utf8');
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
      if (options.legacyPlan) window.localStorage.setItem('intfarm-share-v2', JSON.stringify(options.legacyPlan));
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

/* IDR calculator --------------------------------------------------------- */
test('IDR price calculator starts blank, models entered assumptions and clears cleanly', async () => {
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
test('planner starts empty and saves only farmer-entered Indonesian partners and seasonal supply', () => {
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

/* Indonesia context and continuity -------------------------------------- */
test('Indonesia is the initial country context while weather and indicators remain broad samples', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  await until(w, () => d.querySelectorAll('#countrySelect option').length === 5 && d.querySelectorAll('#topCountries .rank-button').length === 4, 'map and country indicators did not load');
  assert.equal(d.getElementById('countrySelect').value, 'IDN', 'Indonesia is selected by default');
  assert.match(d.getElementById('countryInfo').textContent, /Indonesia/);
  assert.match(d.querySelector('#topCountries').textContent, /United States/);

  d.getElementById('countrySelect').value = 'GBR';
  d.getElementById('countrySelect').dispatchEvent(new w.Event('change', { bubbles: true }));
  await until(w, () => d.getElementById('countryInfo').textContent.includes('18.4°C'), 'selected-country forecast did not load');
  assert.match(d.querySelector('#countryInfo').textContent, /United Kingdom/);
  d.getElementById('weatherSelect').value = 'rain';
  d.getElementById('weatherSelect').dispatchEvent(new w.Event('change', { bubbles: true }));
  await until(w, () => d.getElementById('weatherStatus').textContent.includes('broad global context'), 'weather overlay did not load');
  assert.equal(d.getElementById('retryWeather').hidden, true);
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
  assert.match(d.querySelector('#farmList .farm-location-details').textContent, /Add Indonesian location/);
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
  assert.equal(selector.options.length, 15, 'the guide includes vegetables, fruit and Indonesian spices');
  assert.equal(d.querySelectorAll('.practice-card').length, 4, 'four sustainable farming principles are described');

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
  assert.equal(d.querySelectorAll('.care-card').length, 4, 'fish, cattle, sheep and chicken guidance is present');
  assert.match(d.getElementById('livestock').textContent, /clean drinking water available at all times/);
  assert.match(d.getElementById('livestock').textContent, /dissolved oxygen/);
  assert.match(d.getElementById('livestock').textContent, /deplete dissolved oxygen and kill fish/);
  assert.match(d.getElementById('livestock').textContent, /Regulation No\. 32 of 2025/);
  assert.match(d.querySelector('.manure-safety-panel').textContent, /does not prescribe manure rates/);
  assert.match(d.querySelector('.manure-safety-panel').textContent, /ask Indonesian extension staff/);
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
