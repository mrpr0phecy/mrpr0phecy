'use strict';
// Behavioral coverage for JJRetroH's offline Creator Lab asset exports.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const skip = !JSDOM && 'jsdom is not installed (see AGENTS.md §2)';

function mount() {
  const html = fs.readFileSync(path.join(ROOT, 'jjretrohworld', 'index.html'), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://www.themostusefulsiteintheworld.com/jjretrohworld/' });
  const { window } = dom, document = window.document, noop = () => {};
  const context = { fillRect: noop, clearRect: noop, strokeRect: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, stroke: noop, fill: noop, fillText: noop };
  window.HTMLCanvasElement.prototype.getContext = () => context;
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  window.HTMLCanvasElement.prototype.toBlob = callback => callback(new Blob([png], { type: 'image/png' }));
  window.Blob = Blob;
  window.TextEncoder = TextEncoder;
  const blobs = new Map(), downloads = [];
  let nextId = 0;
  window.URL.createObjectURL = blob => { const url = 'blob:creator-' + (++nextId); blobs.set(url, blob); return url; };
  window.URL.revokeObjectURL = noop;
  window.HTMLAnchorElement.prototype.click = function () { downloads.push({ name: this.download, blob: blobs.get(this.href) }); };
  window.requestAnimationFrame = () => 1;
  window.cancelAnimationFrame = noop;
  document.querySelectorAll('script').forEach(script => window.eval(script.textContent));
  document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return {
    dom, window, document, downloads,
    $: id => document.getElementById(id),
    click(id) { document.getElementById(id).click(); },
    change(id, value) { const control = document.getElementById(id); control.value = String(value); control.dispatchEvent(new window.Event('change', { bubbles: true })); },
    key(id, key) { document.getElementById(id).dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); },
    async flush() { await new Promise(resolve => setTimeout(resolve, 0)); },
    close() { dom.window.close(); },
  };
}

function storedZipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), decoder = new TextDecoder(), entries = new Map();
  let offset = 0;
  while (offset + 30 <= bytes.length && view.getUint32(offset, true) === 0x04034b50) {
    const nameLength = view.getUint16(offset + 26, true), extraLength = view.getUint16(offset + 28, true), size = view.getUint32(offset + 18, true);
    const nameStart = offset + 30, dataStart = nameStart + nameLength + extraLength;
    const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));
    entries.set(name, bytes.subarray(dataStart, dataStart + size));
    offset = dataStart + size;
  }
  return entries;
}

test('Quest progress is local, exportable and resettable', { skip }, async () => {
  const t = mount();
  try {
    t.document.querySelector('[data-portal-link="comet"]').dispatchEvent(new t.window.Event('click', { bubbles: true, cancelable: true }));
    const saved = JSON.parse(t.window.localStorage.getItem('jj-retroh-quest-v2'));
    assert.deepEqual(saved.visited, ['comet']);
    t.click('quest-log-download');
    await t.flush();
    const log = t.downloads.find(file => file.name === 'jjretroh-quest-log.json');
    assert.ok(log);
    assert.deepEqual(JSON.parse(await log.blob.text()).visited, ['comet']);
    t.click('quest-reset');
    assert.equal(t.$('quest-progress').textContent, '0 / 8 portals explored');
    assert.deepEqual(JSON.parse(t.window.localStorage.getItem('jj-retroh-quest-v2')).visited, []);
  } finally { t.close(); }
});

test('Creator Lab edits pixels, regenerates textures and exports OBJ, MTL, PNG and JSON', { skip }, async () => {
  const t = mount();
  try {
    assert.ok(t.$('creator-lab'));
    assert.equal(t.document.querySelectorAll('.creator-card').length, 5);
    assert.equal(t.document.querySelectorAll('#creator-lab canvas').length, 4);
    assert.match(t.$('jj-texture-status').textContent, /Brick · 32 × 32/);

    t.click('jj-sprite-clear');
    t.key('jj-sprite-canvas', 'ArrowRight');
    t.key('jj-sprite-canvas', 'Enter');
    assert.match(t.$('jj-sprite-status').textContent, /1 pixels/);
    t.click('jj-sprite-clear');
    assert.match(t.$('jj-sprite-status').textContent, /cleared/);
    t.click('jj-sprite-undo');
    assert.match(t.$('jj-sprite-status').textContent, /undone/);
    t.click('jj-sprite-starter');
    assert.match(t.$('jj-sprite-status').textContent, /comet starter/);
    t.click('jj-sprite-flip');
    assert.match(t.$('jj-sprite-status').textContent, /flipped/);
    t.click('jj-sprite-rotate');
    assert.match(t.$('jj-sprite-status').textContent, /rotated/);
    t.click('jj-sprite-undo');
    t.click('jj-sprite-redo');
    assert.match(t.$('jj-sprite-status').textContent, /restored/);

    t.click('jj-animator-duplicate');
    assert.equal(t.$('jj-animator-frame').options.length, 2);
    t.click('jj-animator-play');
    assert.equal(t.$('jj-animator-play').getAttribute('aria-pressed'), 'true');
    t.click('jj-animator-play');
    assert.equal(t.$('jj-animator-play').getAttribute('aria-pressed'), 'false');

    t.change('jj-texture-material', 'wood');
    t.change('jj-texture-seed', 42);
    t.change('jj-texture-size', 16);
    t.change('jj-texture-scale', 4);
    assert.equal(t.$('jj-texture-canvas').width, 16);
    assert.match(t.$('jj-texture-status').textContent, /Wood · 16 × 16 · seed 42 · PNG 64 × 64/);

    t.change('jj-model-preset', 'gem');
    t.click('jj-model-wire');
    assert.match(t.$('jj-model-status').textContent, /Gem ready · 6 vertices · 8 faces · wireframe/);
    assert.equal(t.$('jj-model-wire').getAttribute('aria-pressed'), 'true');

    t.click('jj-model-obj');
    t.click('jj-model-mtl');
    t.click('jj-model-stl');
    t.click('jj-sprite-png');
    t.click('jj-texture-png');
    t.click('jj-texture-sheet');
    t.click('jj-animator-sheet');
    t.click('jj-animator-json');
    t.click('jj-kit-json');
    await t.flush();
    const obj = t.downloads.find(file => file.name === 'jjretroh-gem.obj');
    const mtl = t.downloads.find(file => file.name === 'jjretroh-gem.mtl');
    const stl = t.downloads.find(file => file.name === 'jjretroh-gem.stl');
    const project = t.downloads.find(file => file.name === 'jjretroh-project.json');
    const animation = t.downloads.find(file => file.name === 'jjretroh-animation.json');
    assert.ok(obj && mtl && stl && project && animation);
    const objText = await obj.blob.text(), mtlText = await mtl.blob.text(), stlText = await stl.blob.text(), projectData = JSON.parse(await project.blob.text()), animationData = JSON.parse(await animation.blob.text());
    assert.match(objText, /mtllib jjretroh-gem\.mtl/);
    assert.equal((objText.match(/^v /gm) || []).length, 6);
    assert.equal((objText.match(/^vt /gm) || []).length, 24);
    assert.equal((objText.match(/^f /gm) || []).length, 8);
    assert.match(objText, /usemtl GemBlue/);
    assert.match(mtlText, /newmtl GemBlue/);
    assert.match(stlText, /solid jjretroh_gem/);
    assert.match(stlText, /facet normal/);
    assert.match(stlText, /endsolid jjretroh_gem/);
    assert.equal(projectData.sprite.size, 16);
    assert.equal(projectData.texture.material, 'wood');
    assert.equal(projectData.texture.seed, 42);
    assert.equal(projectData.model.preset, 'gem');
    assert.equal(projectData.version, 2);
    assert.equal(projectData.animation.frames.length, 2);
    assert.equal(animationData.frames.length, 2);
    assert.equal(animationData.size, 16);
    assert.ok(t.downloads.some(file => file.name === 'jjretroh-sprite.png' && file.blob.type === 'image/png'));
    assert.ok(t.downloads.some(file => file.name === 'jjretroh-wood.png' && file.blob.type === 'image/png'));
    assert.ok(t.downloads.some(file => file.name === 'jjretroh-wood-tiles.png' && file.blob.type === 'image/png'));
    assert.ok(t.downloads.some(file => file.name === 'jjretroh-animation-sheet.png' && file.blob.type === 'image/png'));
  } finally { t.close(); }
});

test('Creator Lab imports a local project and adds animation assets to its ZIP', { skip }, async () => {
  const t = mount();
  try {
    t.click('jj-sprite-starter');
    t.click('jj-animator-duplicate');
    t.click('jj-kit-json');
    await t.flush();
    const exported = t.downloads.find(file => file.name === 'jjretroh-project.json');
    assert.ok(exported);
    const data = JSON.parse(await exported.blob.text());
    data.texture.material = 'stone';
    data.model.preset = 'pyramid';
    data.animation.frames.push(data.animation.frames[0].slice());
    const file = new t.window.File([JSON.stringify(data)], 'project.json', { type: 'application/json' });
    Object.defineProperty(t.$('jj-kit-import'), 'files', { configurable: true, value: [file] });
    t.$('jj-kit-import').dispatchEvent(new t.window.Event('change', { bubbles: true }));
    for (let attempt = 0; attempt < 50 && !/loaded locally|Could not/.test(t.$('jj-kit-status').textContent); attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.match(t.$('jj-kit-status').textContent, /loaded locally/);
    assert.equal(t.$('jj-texture-material').value, 'stone');
    assert.equal(t.$('jj-model-preset').value, 'pyramid');
    assert.equal(t.$('jj-animator-frame').options.length, 3);

    t.click('jj-kit-zip');
    await t.flush();
    const zip = t.downloads.find(file => file.name === 'jjretroh-creator-kit.zip');
    assert.ok(zip);
    const bytes = new Uint8Array(await zip.blob.arrayBuffer()), entries = storedZipEntries(bytes);
    assert.deepEqual([...entries.keys()].sort(), ['README.txt', 'animation-sheet.png', 'animation.json', 'jjretroh-pyramid.mtl', 'jjretroh-pyramid.obj', 'project.json', 'sprite.png', 'texture.png'].sort());
    const project = JSON.parse(new TextDecoder().decode(entries.get('project.json')));
    const animation = JSON.parse(new TextDecoder().decode(entries.get('animation.json')));
    assert.equal(project.animation.frames.length, 3);
    assert.equal(animation.frames.length, 3);
    assert.match(new TextDecoder().decode(entries.get('README.txt')), /animation\.json/);
  } finally { t.close(); }
});

test('Creator Lab project ZIP contains readable assets and matching model files', { skip }, async () => {
  const t = mount();
  try {
    t.click('jj-sprite-starter');
    t.change('jj-texture-material', 'stone');
    t.change('jj-model-preset', 'pyramid');
    t.click('jj-kit-zip');
    await t.flush();
    const zip = t.downloads.find(file => file.name === 'jjretroh-creator-kit.zip');
    assert.ok(zip, 'ZIP download was not created');
    const bytes = new Uint8Array(await zip.blob.arrayBuffer()), entries = storedZipEntries(bytes);
    assert.deepEqual([...entries.keys()].sort(), ['README.txt', 'jjretroh-pyramid.mtl', 'jjretroh-pyramid.obj', 'project.json', 'sprite.png', 'texture.png'].sort());
    const project = JSON.parse(new TextDecoder().decode(entries.get('project.json')));
    assert.equal(project.model.preset, 'pyramid');
    assert.equal(project.texture.material, 'stone');
    assert.equal(project.sprite.pixels.length, 256);
    assert.match(new TextDecoder().decode(entries.get('jjretroh-pyramid.obj')), /mtllib jjretroh-pyramid\.mtl/);
    assert.match(new TextDecoder().decode(entries.get('jjretroh-pyramid.mtl')), /newmtl PyramidGold/);
    assert.match(new TextDecoder().decode(entries.get('README.txt')), /Import the OBJ and MTL together/);
    for (const name of ['sprite.png', 'texture.png']) assert.deepEqual([...entries.get(name).subarray(0, 4)], [137, 80, 78, 71]);
  } finally { t.close(); }
});
