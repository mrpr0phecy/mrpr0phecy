'use strict';
// Guard against future sitemap <lastmod> values when Git or the build host
// reports timestamps later than the chosen release date.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');
const ROOT = path.join(__dirname, '..', '..');

test('sitemap builder clamps commit dates to the requested as-of date', () => {
  const py = String.raw`
import datetime, importlib.util, xml.etree.ElementTree as ET
spec=importlib.util.spec_from_file_location('sitemap_builder', 'scripts/build-sitemap.py')
mod=importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
as_of=datetime.date.fromisoformat('2026-12-18')
xml=mod.build(as_of)
root=ET.fromstring(xml)
dates=[datetime.date.fromisoformat(n.text) for n in root.findall('.//{*}lastmod')]
assert dates and max(dates) <= as_of, f'future lastmod found: {max(dates)} > {as_of}'
`;
  const out = execFileSync('python3', ['-c', py], { cwd:ROOT, encoding:'utf8' });
  assert.match(out, /sitemap: \d+ URLs/);
});
