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
    { type: 'Feature', properties: { ISO_A3_EH: 'IND', ADM0_A3: 'IND', NAME_EN: 'India', LABEL_X: 79, LABEL_Y: 22 }, geometry: { type: 'Polygon', coordinates: [[[68,8],[97,8],[97,35],[68,35],[68,8]]] } }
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
      { countryiso3code: 'IND', value: 20 + length, date: '2024' }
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

 test('crop calculator uses sellable yield and the gross-margin floor formula', async () => {
  const dom = mount(); const w = dom.window;
  assert.match(w.document.getElementById('outCost').textContent, /£0\.267 \/ kg/);
  assert.match(w.document.getElementById('outFloor').textContent, /£0\.333 \/ kg/);
  assert.match(w.document.getElementById('outNet').textContent, /-£1,050/);

  input(w, 'targetMargin', 40);
  input(w, 'offerPrice', 0.5);
  assert.match(w.document.getElementById('outFloor').textContent, /£0\.444 \/ kg/);
  assert.match(w.document.getElementById('priceStatus').textContent, /covers costs and reaches your target margin/);

  input(w, 'currency', 'USD');
  assert.match(w.document.getElementById('outCost').textContent, /\$0\.267 \/ kg/);
  input(w, 'targetMargin', 91);
  assert.equal(w.document.getElementById('outFloor').textContent, '—', 'out-of-range margin is not silently accepted');
  dom.window.close();
});

test('food planner saves locally, counts distinct partners and renders imported names as text', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  assert.equal(d.querySelectorAll('#farmList .farm-card').length, 4, 'a clearly marked demo plan is available by default');
  assert.equal(d.getElementById('planFarm').disabled, true, 'example farms cannot be mistaken for real partners');
  assert.equal(d.querySelectorAll('#farmList .remove-farm').length, 0, 'the example network cannot be edited in place');
  assert.equal(d.querySelectorAll('#monthChoices input:checked').length, 0, 'monthly availability starts unselected');
  input(w, 'farmName', 'Test <farm>'); submit(w, 'addFarmForm');
  assert.equal(d.querySelectorAll('#farmList .farm-card').length, 1, 'adding a real partner replaces the untouched example plan');
  input(w, 'cropName', '<img src=x onerror=alert(1)>'); input(w, 'cropKg', 100); setMonth(w, 0); submit(w, 'cropForm');
  assert.equal(d.getElementById('selectedMonthCount').textContent, '0 / 12 selected', 'adding supply clears availability before the next crop');
  assert.equal(d.querySelector('#farmList .farm-card-name').textContent, 'Test <farm>');
  assert.equal(d.querySelector('#farmList .crop-items').textContent.includes('<img src=x onerror=alert(1)>'), true);
  assert.equal(d.querySelectorAll('#farmList img, #farmList script').length, 0, 'user-entered text never becomes markup');
  assert.equal(d.querySelector('#fullMonths').textContent, '0 / 12');

  input(w, 'farmName', 'Second partner'); submit(w, 'addFarmForm');
  const select = d.getElementById('planFarm'); select.value = select.options[1].value;
  input(w, 'cropName', 'Turnips'); input(w, 'cropKg', 100); setMonth(w, 0); submit(w, 'cropForm');
  const january = d.querySelector('#coverageBody tr:first-child td:nth-child(2)');
  assert.match(january.getAttribute('aria-label'), /2 farms, 200 kilograms/);
  const stored = JSON.parse(w.localStorage.getItem('fieldwork-integrated-farming-plan-v1'));
  assert.equal(stored.farms.length, 2);
  assert.equal(stored.farms[1].crops[0].name, 'Turnips');
  dom.window.close();
});

test('crop guide and price calculator hand a crop into a deliberate seasonal plan', () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  const guide = d.getElementById('cropGuideSelect');
  assert.equal(d.getElementById('priceToPlanner').disabled, true, 'an unnamed crop cannot be sent to the planner');
  guide.value = 'carrot'; guide.dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('priceCropAction').click();
  assert.equal(d.getElementById('priceCropName').value, 'Carrots');
  assert.match(d.getElementById('outCrop').textContent, /^Carrots ·/);
  assert.equal(d.getElementById('area').value, '5', 'crop handoff does not invent a new area');
  assert.equal(d.getElementById('yield').value, '5000', 'crop handoff leaves example yield visible for review');

  d.getElementById('priceToPlanner').click();
  assert.equal(d.getElementById('cropName').value, 'Carrots');
  assert.equal(d.getElementById('foodGroup').value, '2', 'carrots get a suggested roots category that can still be changed');
  assert.equal(d.getElementById('cropKg').value, '', 'no monthly quantity is carried or invented');
  assert.equal(d.querySelectorAll('#monthChoices input:checked').length, 0, 'no seasonal availability is assumed');
  assert.equal(d.getElementById('planFarm').disabled, true, 'the sample network remains read-only');
  assert.equal(d.querySelectorAll('#farmList .farm-card').length, 4, 'the example network remains untouched until a real farm is added');

  input(w, 'farmName', 'North Field'); submit(w, 'addFarmForm');
  assert.equal(d.querySelectorAll('#farmList .farm-card').length, 1, 'starting a real plan replaces example partners');
  assert.equal(d.getElementById('cropName').value, 'Carrots', 'crop context survives creating a real farm');
  submit(w, 'cropForm');
  assert.match(d.getElementById('plannerMessage').textContent, /planned monthly amount greater than zero/);
  input(w, 'cropKg', 25); submit(w, 'cropForm');
  assert.match(d.getElementById('plannerMessage').textContent, /Select at least one available month/);
  assert.equal(d.querySelectorAll('#farmList .crop-items li').length, 0, 'a crop is not saved with guessed availability');
  setMonth(w, 2); setMonth(w, 3); submit(w, 'cropForm');
  const saved = JSON.parse(w.localStorage.getItem('fieldwork-integrated-farming-plan-v1'));
  assert.equal(saved.farms[0].crops[0].name, 'Carrots');
  assert.equal(saved.farms[0].crops[0].group, 2);
  assert.deepEqual(saved.farms[0].crops[0].months.map((selected, index) => selected ? index : -1).filter((index) => index >= 0), [2, 3]);

  guide.value = 'sweetcorn'; guide.dispatchEvent(new w.Event('change', { bubbles: true }));
  d.getElementById('planCropAction').click();
  assert.equal(d.getElementById('cropName').value, 'Sweetcorn', 'the guide can also pass a crop directly into the planner');
  assert.equal(d.getElementById('foodGroup').value, '2');
  assert.equal(d.querySelectorAll('#monthChoices input:checked').length, 0, 'each handoff clears stale month choices');
  dom.window.close();
});

test('map data, country detail and the optional weather overlay use bounded public-data fixtures', async () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  await until(w, () => d.querySelectorAll('#countrySelect option').length === 4 && d.querySelectorAll('#topCountries .rank-button').length === 3, 'map and country indicator did not load');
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

test('a saved plan from the previous page version migrates without losing crop months', () => {
  const months = Array(12).fill(false); months[0] = true; months[11] = true;
  const dom = mount({ legacyPlan: [{ id: 'farm-old-1', name: 'Old farm', ex: 0, crops: [{ n: 'Kale', g: 0, k: 75, m: months }] }] });
  const d = dom.window.document;
  assert.equal(d.querySelectorAll('#farmList .farm-card').length, 1);
  assert.equal(d.querySelector('#farmList .farm-card-name').textContent, 'Old farm');
  assert.match(d.querySelector('#farmList .crop-items').textContent, /Kale/);
  assert.match(d.querySelector('#farmList .crop-items').textContent, /75 kg × 2 mo/);
  dom.window.close();
});

test('growing guide covers sustainable practices and soil/companion notes for every listed crop', () => {
  const dom = mount(); const w = dom.window; const d = w.document;
  const selector = d.getElementById('cropGuideSelect');
  assert.ok(selector, 'crop selector is present');
  assert.equal(selector.options.length, 12, 'the guide lists twelve common crops');
  assert.equal(d.querySelectorAll('.practice-card').length, 4, 'four sustainable farming principles are described');

  for (const option of selector.options) {
    selector.value = option.value;
    selector.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.ok(d.getElementById('guideCropName').textContent.length > 0, option.value + ' has a crop title');
    assert.ok(d.getElementById('guidePH').textContent.length > 0, option.value + ' has a pH starting range');
    assert.ok(d.getElementById('guideTexture').textContent.length > 0, option.value + ' has a soil texture note');
    assert.ok(d.getElementById('guideMoisture').textContent.length > 0, option.value + ' has a moisture/drainage note');
    assert.ok(d.querySelectorAll('#guideCompanions .companion-item').length > 0, option.value + ' has companion ideas');
    assert.ok(d.getElementById('guideCaution').textContent.length > 0, option.value + ' has a limitation or planning caveat');
  }

  selector.value = 'carrot'; selector.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.querySelector('#guideCompanions').textContent, /Onions or leeks/);
  assert.match(d.getElementById('guideCaution').textContent, /fork/);
  selector.value = 'sweetcorn'; selector.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.match(d.getElementById('guideCaution').textContent, /not automatically more productive/);
  assert.ok(d.querySelectorAll('.guide-reading a[target="_blank"][rel~="noopener"]').length >= 5, 'guide sources open safely');
  dom.window.close();
});
