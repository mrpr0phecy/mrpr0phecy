'use strict';
// Behavioral coverage for the ten universe-study tools and JJRetroH's birthday universe.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const skip = !JSDOM && 'jsdom is not installed (see AGENTS.md §2)';

function mount(slug) {
  const html = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
    runScripts: 'outside-only', pretendToBeVisual: true,
    url: 'https://www.themostusefulsiteintheworld.com/tool.html',
  });
  const { window } = dom, document = window.document;
  const parsed = new window.DOMParser().parseFromString(html, 'text/html');
  const scripts = Array.from(parsed.querySelectorAll('script'));
  scripts.forEach(script => script.remove());
  const wrapper = document.createElement('div');
  while (parsed.body.firstChild) wrapper.appendChild(parsed.body.firstChild);
  document.getElementById('host').appendChild(wrapper);
  scripts.forEach(script => window.eval(script.textContent));
  document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return {
    dom, window, document,
    $: id => document.getElementById(slug + '-' + id),
    set(id, value) {
      const el = document.getElementById(slug + '-' + id);
      assert.ok(el, 'missing control ' + slug + '-' + id);
      el.value = String(value);
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    click(id) { document.getElementById(slug + '-' + id).click(); },
    text(id) { return document.getElementById(slug + '-' + id).textContent; },
  };
}
function close(t) { t.dom.window.close(); }

test('moon lab finds a full moon and explains eclipse geometry', { skip }, () => {
  const t = mount('moon-phase-eclipse-lab');
  t.click('full');
  assert.match(t.text('phase'), /Full moon/);
  t.set('mode', 'solar');
  assert.match(t.text('note'), /new Moon/);
  assert.match(t.text('status'), /not an eclipse prediction/);
  t.click('reset');
  assert.equal(t.$('date').value, '2026-12-19');
  close(t);
});

test('transit lab increases depth and resizes the stellar disc', { skip }, () => {
  const t = mount('exoplanet-transit-lab');
  const before = parseFloat(t.text('depth'));
  const disc = t.document.getElementById('exoplanet-transit-lab-star-disc');
  const initialRadius = Number(disc.getAttribute('r'));
  t.set('planet', 20);
  assert.ok(parseFloat(t.text('depth')) > before);
  t.set('star', 10);
  assert.ok(Number(disc.getAttribute('r')) > initialRadius);
  assert.equal(t.$('star').hasAttribute('r'), false);
  t.click('preset');
  assert.equal(t.$('progress').value, '50');
  assert.match(t.text('depth'), /%/);
  close(t);
});

test('stellar lab advances a massive star to a neutron-star remnant', { skip }, () => {
  const t = mount('stellar-life-cycle-lab');
  t.set('mass', 10);
  t.click('advance'); t.click('advance'); t.click('advance');
  assert.match(t.text('stage'), /Neutron star/);
  t.set('mass', 1);
  assert.match(t.text('lifetime'), /10\.0 billion years/);
  close(t);
});

test('black-hole lab scales the Schwarzschild radius with mass', { skip }, () => {
  const t = mount('black-hole-horizon-lab');
  t.set('mass', 1);
  assert.match(t.text('radius'), /2\.95 km/);
  t.click('supermassive');
  assert.match(t.text('radius'), /2,953,000 km/);
  close(t);
});

test('galaxy lab shows the dark-matter contribution to rotation', { skip }, () => {
  const t = mount('galaxy-rotation-lab');
  const withDark = parseFloat(t.text('speed'));
  t.$('dark').checked = false;
  t.$('dark').dispatchEvent(new t.window.Event('input', { bubbles: true }));
  assert.ok(parseFloat(t.text('speed')) < withDark);
  t.click('reset');
  assert.equal(t.$('dark').checked, true);
  close(t);
});

test('cosmic expansion converts redshift to scale factor', { skip }, () => {
  const t = mount('cosmic-expansion-lab');
  t.set('redshift', 1);
  assert.match(t.text('scale'), /0\.50/);
  t.set('redshift', 3);
  assert.match(t.text('scale'), /0\.25/);
  t.click('distant');
  assert.equal(t.$('redshift').value, '3');
  close(t);
});

test('pulsar lab converts period to frequency and freezes the beam', { skip }, () => {
  const t = mount('pulsar-timing-lab');
  t.set('period', 100);
  assert.match(t.text('frequency'), /10\.0 pulses per second/);
  t.click('freeze');
  assert.equal(t.text('freeze'), 'Resume beam');
  t.click('reset');
  assert.equal(t.$('period').value, '33');
  close(t);
});

test('light-travel lab converts distance to light time and sends a signal', { skip }, () => {
  const t = mount('light-travel-lab');
  t.set('destination', '23650000000000000000');
  assert.equal(t.$('distance').value, '23650000000000000000');
  assert.match(t.text('time'), /years/);
  const andromedaYears = parseFloat(t.text('time'));
  assert.ok(andromedaYears > 2000000 && andromedaYears < 3000000);
  t.set('destination', '228000000');
  assert.match(t.text('time'), /minutes/);
  t.click('send');
  assert.equal(t.$('progress').value, '100');
  t.set('distance', 299792);
  assert.match(t.text('time'), /1\.00 seconds/);
  close(t);
});

test('neutron-star lab responds to mass and radius', { skip }, () => {
  const t = mount('neutron-star-lab');
  const initial = parseFloat(t.text('density'));
  t.set('mass', 3);
  assert.ok(parseFloat(t.text('density')) > initial);
  const beforeRadius = parseFloat(t.text('density'));
  t.set('radius', 20);
  assert.ok(parseFloat(t.text('density')) < beforeRadius);
  close(t);
});

test('habitable-zone lab responds to stellar brightness and orbit', { skip }, () => {
  const t = mount('habitable-zone-lab');
  t.set('star', '0.01'); t.set('distance', '0.1');
  assert.match(t.text('note'), /simplified habitable zone/);
  t.set('distance', '1');
  assert.match(t.text('note'), /too far away/);
  t.click('earth');
  assert.equal(t.$('star').value, '1');
  assert.equal(t.$('distance').value, '1');
  close(t);
});

test('birthday universe uses the canonical JJRetroH path and keeps its quests local', { skip }, () => {
  const html = fs.readFileSync(path.join(ROOT, 'jjretrohworld', 'index.html'), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://www.themostusefulsiteintheworld.com/jjretrohworld/' });
  const { window } = dom, document = window.document;
  const context = { fillRect() {}, clearRect() {}, strokeRect() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {}, fillText() {} };
  window.HTMLCanvasElement.prototype.getContext = () => context;
  let frameId = 0;
  const frames = new Map();
  window.requestAnimationFrame = callback => { frames.set(++frameId, callback); return frameId; };
  window.cancelAnimationFrame = id => { frames.delete(id); };
  document.querySelectorAll('script').forEach(script => window.eval(script.textContent));
  document.dispatchEvent(new window.Event('DOMContentLoaded'));

  assert.match(document.querySelector('meta[name="robots"]').content, /noindex/);
  assert.equal(new URL(document.querySelector('link[rel="canonical"]').href).pathname, '/jjretrohworld/');
  assert.match(document.querySelector('h1').textContent, /JJRetroH/i);
  assert.match(document.body.textContent, /16th birthday/i);
  assert.match(document.body.textContent, /Fictional lore/i);
  assert.match(document.body.textContent, /Public gaming \+ culture archive/i);
  assert.doesNotMatch(html, /Jaiden/i);
  assert.doesNotMatch(html, /happybirthdayjaiden/i);
  for (const theme of [/Sonic the Hedgehog/i, /Dragon Ball Z/i, /Japan/i, /Japanese/i, /coffee/i, /acting/i, /newscasting/i, /3D design/i, /retro art/i]) assert.match(document.body.textContent, theme);
  assert.equal(document.querySelectorAll('.portal-card').length, 8);
  assert.equal(document.querySelectorAll('.side-quest-card').length, 6);
  const archiveLinks = [...document.querySelectorAll('.archive-card')];
  assert.equal(archiveLinks.length, 6);
  for (const link of archiveLinks) {
    assert.equal(link.target, '_blank');
    assert.match(link.rel, /noopener/);
  }
  assert.equal(document.querySelectorAll('script[src], link[rel="stylesheet"]').length, 0);

  assert.equal(document.querySelectorAll('details.secret-note').length, 8);
  assert.equal(document.querySelectorAll('#legacy-scroll .legacy-card').length, 5);
  assert.match(document.body.textContent, /Rudyard Kipling/);
  assert.match(document.body.textContent, /Uploaded lyric echoes/);
  assert.match(document.body.textContent, /Made for him with love from MrProphecy\./);
  assert.doesNotMatch(html, /\b(?:dad|father|son)\b/i);
  for (const link of document.querySelectorAll('a')) {
    assert.doesNotMatch(link.textContent, /MrProphecy/i);
    assert.doesNotMatch(link.href, /mrprophecy|listen\.html/i);
  }
  const legacyLink = document.querySelector('a[href="#legacy-scroll"]');
  legacyLink.click();
  assert.equal(document.getElementById('legacy-scroll').open, true);
  const worldLink = document.querySelector('a[href="#world-eggs"]');
  worldLink.click();
  assert.equal(document.getElementById('world-eggs').open, true);
  assert.equal(document.querySelectorAll('#world-eggs .world-egg-card').length, 3);
  assert.match(document.getElementById('world-eggs').textContent, /cryptic plaintext/);

  const input = document.getElementById('jj-wish-input'), output = document.getElementById('jj-wish-output');
  input.value = 'Build a new world';
  document.getElementById('jj-wish-form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  assert.match(output.textContent, /Build a new world/);
  document.getElementById('jj-wish-clear').click();
  assert.match(output.textContent, /Your wish stays in this page/);

  const gameStatus = document.getElementById('jj-status');
  document.getElementById('jj-start').click();
  assert.match(gameStatus.textContent, /Quest active/);
  assert.equal(frames.size, 1);
  document.getElementById('jj-pause').click();
  assert.match(gameStatus.textContent, /paused/);
  assert.equal(frames.size, 0);
  document.getElementById('jj-reset').click();
  assert.equal(document.getElementById('jj-score').textContent, '0');
  assert.equal(document.getElementById('jj-combo').textContent, 'x1');
  assert.equal(document.getElementById('jj-shield').textContent, '0');
  assert.match(gameStatus.textContent, /Press Start quest/);
  document.getElementById('jj-difficulty').value = 'hard';
  document.getElementById('jj-difficulty').dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.equal(document.getElementById('jj-difficulty').value, 'hard');

  document.getElementById('ring-start').click();
  document.getElementById('ring-dash').click();
  assert.equal(document.getElementById('ring-score').textContent, '5');
  document.getElementById('ring-reset').click();
  assert.equal(document.getElementById('ring-score').textContent, '0');
  document.getElementById('ring-start').click();
  for (let dash = 0; dash < 8; dash += 1) document.getElementById('ring-dash').click();
  assert.equal(document.getElementById('ring-score').textContent, '40');
  assert.match(document.getElementById('ring-status').textContent, /complete/);
  assert.equal(document.getElementById('ring-best').textContent, '40');
  document.getElementById('ring-reset').click();
  document.getElementById('energy-start').click();
  document.getElementById('energy-release').click();
  assert.match(document.getElementById('energy-status').textContent, /Energy released/);
  assert.equal(document.getElementById('energy-score').textContent, '10');
  document.getElementById('energy-start').click();
  document.getElementById('energy-release').click();
  assert.equal(document.getElementById('energy-score').textContent, '20');
  document.getElementById('energy-reset').click();

  assert.equal(document.querySelectorAll('#japanese-answers button').length, 3);
  document.querySelector('#japanese-answers button').click();
  assert.equal(document.getElementById('japanese-score').textContent, '1 / 6');
  document.getElementById('japanese-next').click();
  assert.equal(document.getElementById('japanese-word').textContent, '犬');
  document.querySelectorAll('#japanese-answers button')[1].click();
  assert.match(document.getElementById('japanese-status').textContent, /Not quite/);
  assert.equal(document.getElementById('japanese-streak').textContent, '0');
  document.getElementById('japanese-review').click();
  assert.match(document.getElementById('japanese-status').textContent, /Reviewing/);
  assert.equal(document.getElementById('japanese-word').textContent, '犬');

  document.getElementById('coffee-brew').click();
  assert.ok(document.getElementById('coffee-cup').classList.contains('is-brewing'));
  document.getElementById('coffee-next').click();
  assert.equal(document.getElementById('coffee-name').textContent, 'Pixel Latte');
  const firstStageLine = document.getElementById('stage-line').textContent;
  document.getElementById('stage-next').click();
  assert.notEqual(document.getElementById('stage-line').textContent, firstStageLine);
  document.getElementById('stage-applause').click();
  assert.match(document.getElementById('stage-status').textContent, /ovation/);
  document.getElementById('news-broadcast').click();
  assert.match(document.getElementById('news-status').textContent, /Fictional bulletin/);

  document.getElementById('design-spin').click();
  document.getElementById('design-color').click();
  document.getElementById('design-wireframe').click();
  assert.match(document.getElementById('design-cube').className, /is-spinning/);
  assert.match(document.getElementById('design-cube').className, /is-wireframe/);
  document.querySelector('[data-art="ring"]').click();
  assert.equal(document.getElementById('art-title').textContent, 'Ring sprite');
  const relayLight = document.getElementById('relay-light');
  assert.equal(relayLight.hidden, false);
  assert.match(relayLight.textContent, /small light.*pass onward/);
  document.getElementById('quest-reset').click();
  assert.equal(document.getElementById('quest-progress').textContent, '0 / 8 portals explored');
  assert.equal(relayLight.hidden, true);

  const legacyScroll = document.getElementById('legacy-scroll');
  legacyScroll.open = false;
  document.querySelectorAll('details.secret-note').forEach(note => { note.open = false; });
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) {
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }));
  }
  assert.equal(legacyScroll.open, true);
  assert.ok([...document.querySelectorAll('details.secret-note')].every(note => note.open));
  assert.match(document.getElementById('legacy-status').textContent, /Easter egg unlocked/);

  document.getElementById('warp-button').click();
  assert.equal(window.location.hash, '#comet');
  dom.window.close();
});

test('the published old birthday URLs redirect to the permanent world URL', () => {
  for (const file of ['happybirthdayjjretroh.html', 'happybirthdayjaiden.html']) {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.match(html, /url=\/jjretrohworld\//);
    assert.match(html, /rel="canonical" href="https:\/\/www.themostusefulsiteintheworld.com\/jjretrohworld\//);
    assert.match(html, /http-equiv="refresh"/);
    assert.match(html, /window.location.replace\('\/jjretrohworld\/'\)/);
    assert.match(html, /noindex/);
    assert.doesNotMatch(html, /Pixel Comet/);
    assert.doesNotMatch(html, /Jaiden/i);
  }
});
