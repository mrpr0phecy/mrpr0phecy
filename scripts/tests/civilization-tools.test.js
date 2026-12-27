'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const slugs = ['indus-city-and-water-systems-explorer','kush-nubia-kingdoms-and-chronology','caral-supe-monument-and-community-explorer','olmec-monuments-and-interpretation-lab','lapita-pacific-voyaging-and-pottery','jomon-sedentary-life-and-ceramics','nok-terracotta-archaeology-context-lab','tiwanaku-andean-landscape-explorer','dilmun-trade-and-archaeological-layers','aksumite-kingdom-trade-and-monuments'];
test('ten sourced ancient-civilization tools appear across catalogue, pages, archive and sitemap', () => {
  const cards = JSON.parse(fs.readFileSync(path.join(root, 'cards/cards.json'), 'utf8'));
  const archive = fs.readFileSync(path.join(root, 'new.html'), 'utf8');
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  for (const slug of slugs) {
    const fragment = fs.readFileSync(path.join(root, `cards/${slug}.html`), 'utf8');
    const spec = JSON.parse(fs.readFileSync(path.join(root, `api/tools/${slug}.json`), 'utf8'));
    assert.ok(cards.some(card => card.name === slug && card.category === 'Museum & Collection'), slug);
    assert.ok(fs.readFileSync(path.join(root, `tool/${slug}.html`), 'utf8').includes('data-civilization-tool'), slug);
    assert.ok(archive.includes(`tool/${slug}.html`), `${slug} archive`);
    assert.ok(sitemap.includes(`/tool/${slug}.html`), `${slug} sitemap`);
    assert.match(fragment, /aria-live="polite"/, `${slug} live result`);
    assert.ok(spec.inputs.length > 0 && spec.sources.length > 0, `${slug} spec inputs/sources`);
  }
});
test('Indus and Nok tools make key evidence limits explicit', () => {
  const indus = fs.readFileSync(path.join(root, 'cards/indus-city-and-water-systems-explorer.html'), 'utf8');
  const nok = fs.readFileSync(path.join(root, 'cards/nok-terracotta-archaeology-context-lab.html'), 'utf8');
  assert.match(indus, /undeciphered/i);
  assert.match(nok, /illicit digging|disturbed contexts/i);
});
