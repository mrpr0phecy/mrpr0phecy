'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const slugs = [
  'ancient-egypt-period-range-explorer','egyptian-hieroglyph-reading-principles-lab','egyptian-royal-titulary-explorer',
  'egyptian-pharaoh-context-card-builder','egyptian-royal-women-context-explorer','egyptian-magic-and-protection-context-lab',
  'egyptian-funerary-texts-through-time','rosetta-stone-decipherment-timeline','egyptian-afterlife-beliefs-evidence-explorer','egyptian-pyramid-sites-comparison'
];
test('ten sourced Egypt and hieroglyphics tools are generated, catalogued and runnable', () => {
  const cards = JSON.parse(fs.readFileSync(path.join(root, 'cards/cards.json'), 'utf8'));
  const index = JSON.parse(fs.readFileSync(path.join(root, 'tools-index.json'), 'utf8'));
  const archive = fs.readFileSync(path.join(root, 'new.html'), 'utf8');
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  for (const slug of slugs) {
    const card = fs.readFileSync(path.join(root, `cards/${slug}.html`), 'utf8');
    const page = fs.readFileSync(path.join(root, `tool/${slug}.html`), 'utf8');
    const spec = JSON.parse(fs.readFileSync(path.join(root, `api/tools/${slug}.json`), 'utf8'));
    assert.ok(cards.some(x => x.name === slug && x.category === 'Museum & Collection'), `${slug} catalogue entry`);
    assert.match(card, /https:\/\//, `${slug} citations`);
    assert.match(card, /aria-live="polite"/, `${slug} accessible result`);
    assert.ok(page.includes('data-egypt-tool'), `${slug} standalone page`);
    assert.ok(archive.includes(`tool/${slug}.html`), `${slug} archive entry`);
    assert.ok(sitemap.includes(`/tool/${slug}.html`) || sitemap.includes(`tool/${slug}.html`), `${slug} sitemap entry`);
    assert.ok(spec.inputs.length && spec.sources.length, `${slug} has machine-readable fields and sources`);
  }
  assert.ok(index.categories.find(c => c.name === 'Museum & Collection').count >= 10);
});
test('published Egypt tool specs do not substitute unrelated sources', () => {
  const get = slug => JSON.parse(fs.readFileSync(path.join(root, `api/tools/${slug}.json`), 'utf8')).sources;
  assert.ok(get('rosetta-stone-decipherment-timeline').some(x => x.includes('britishmuseum.org/collection/object/Y_EA24')));
  assert.ok(get('egyptian-pharaoh-context-card-builder').some(x => x.includes('kqae')));
  assert.ok(get('egyptian-magic-and-protection-context-lab').some(x => x.includes('547767')));
  assert.ok(get('egyptian-pyramid-sites-comparison').some(x => x.includes('egypt-in-the-old-kingdom')));
});
