/* workspace-core.js — local, reusable catalogue framework primitives.
   Loaded by workspace.html and, only for ?workspace=1, by a tool shell.
   No account, backend, analytics or network request is made by this file. */
(function (global) {
  'use strict';

  var KEY = 'mp.workspace.v1';
  var PREF_KEY = 'mp.workspace.preferences.v1';
  var TOOLBOX_KEY = 'mp.toolbox.v1';
  var NAMES = ['presets', 'journeys', 'scenarios', 'history', 'journals', 'receipts', 'reminders', 'kits', 'insights', 'reports', 'shareCards'];
  var MAX = { presets: 100, journeys: 50, scenarios: 100, history: 200, journals: 200, receipts: 100, reminders: 100, kits: 30, insights: 500, reports: 50, shareCards: 100 };
  var memory = null;
  var storageOk = true;

  function blank() {
    var out = {};
    NAMES.forEach(function (name) { out[name] = []; });
    return out;
  }
  function clone(value) {
    if (value == null) return value;
    try { return JSON.parse(JSON.stringify(value)); } catch (e) { return value; }
  }
  function read() {
    if (memory && !storageOk) return clone(memory);
    try {
      var raw = global.localStorage && global.localStorage.getItem(KEY);
      if (!raw) return blank();
      var parsed = JSON.parse(raw);
      var out = blank();
      NAMES.forEach(function (name) {
        if (parsed && Array.isArray(parsed[name])) out[name] = parsed[name].slice(0, MAX[name] || 100);
      });
      return out;
    } catch (e) { return blank(); }
  }
  function write(data) {
    memory = clone(data);
    try {
      if (!global.localStorage) throw new Error('storage unavailable');
      global.localStorage.setItem(KEY, JSON.stringify(data));
      storageOk = true;
    } catch (e) { storageOk = false; }
    notify();
  }
  function notify() {
    try {
      if (typeof global.CustomEvent === 'function' && global.document) {
        global.document.dispatchEvent(new global.CustomEvent('mp:workspace-change', { detail: { key: KEY } }));
      }
    } catch (e) {}
  }
  function id(prefix) {
    return (prefix || 'item') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function list(name) { return clone(read()[name] || []); }
  function put(name, record) {
    if (NAMES.indexOf(name) === -1 || !record || typeof record !== 'object') return null;
    var data = read();
    var item = clone(record);
    if (!item.id) item.id = id(name);
    if (!item.at) item.at = new Date().toISOString();
    data[name] = [item].concat(data[name].filter(function (old) { return old && old.id !== item.id; })).slice(0, MAX[name] || 100);
    write(data);
    return clone(item);
  }
  function remove(name, recordId) {
    if (NAMES.indexOf(name) === -1) return false;
    var data = read();
    var before = data[name].length;
    data[name] = data[name].filter(function (item) { return !item || item.id !== recordId; });
    if (data[name].length === before) return false;
    write(data);
    return true;
  }
  function clear(name) {
    var data = read();
    if (name && NAMES.indexOf(name) !== -1) data[name] = [];
    else data = blank();
    write(data);
  }
  function all() { return clone(read()); }

  function preferences() {
    try { return JSON.parse((global.localStorage && global.localStorage.getItem(PREF_KEY)) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function setPreference(name, value) {
    var prefs = preferences(); prefs[name] = value;
    try { global.localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {}
    return value;
  }

  function cleanSlug(slug) { return /^[a-z0-9][a-z0-9-]{0,80}$/.test(String(slug || '')) ? String(slug) : ''; }
  function text(value, max) { return String(value == null ? '' : value).slice(0, max || 4000); }
  function nowISO() { return new Date().toISOString(); }

  function metadata(data) {
    var fields = data && Array.isArray(data.fields) ? data.fields : [];
    var rows = data && Array.isArray(data.tools) ? data.tools : [];
    var map = Object.create(null);
    var out = rows.map(function (row) {
      var item = {};
      fields.forEach(function (field, index) { item[field] = row[index]; });
      if (!item.slug && Array.isArray(row)) item.slug = row[0];
      if (item.slug) map[item.slug] = item;
      return item;
    }).filter(function (item) { return !!item.slug; });
    return { map: map, rows: out, fields: fields, counts: data && data.counts || {} };
  }

  function constraintMatches(item, constraints) {
    if (!item) return false;
    var c = constraints || {};
    function any(key) { return !c[key] || c[key] === 'any' || c[key] === ''; }
    if (!any('time') && item.time !== c.time) return false;
    if (!any('effort') && item.effort !== c.effort) return false;
    if (!any('cost') && item.cost !== c.cost) return false;
    if (!any('privacy') && item.privacy !== c.privacy) return false;
    if (!any('accessibility') && item.accessibility !== c.accessibility) return false;
    if (!any('offline') && item.offline !== c.offline) return false;
    if (!any('device')) {
      if (c.device === 'desktop' && item.device !== 'browser' && item.device !== 'desktop') return false;
      else if (c.device !== 'desktop' && item.device !== c.device) return false;
    }
    return true;
  }

  function baseFor(opts) {
    if (opts && opts.base != null) return opts.base;
    try {
      if (/(^|\/)tool\/[^/]+$/.test(global.location.pathname)) return '../';
    } catch (e) {}
    return '';
  }
  function toolUrl(slug, values, opts) {
    slug = cleanSlug(slug);
    if (!slug) return '';
    var o = opts || {};
    var params = new URLSearchParams();
    params.set('card', slug);
    if (o.workspace !== false) params.set('workspace', '1');
    Object.keys(values || {}).forEach(function (key) {
      if (!/^[A-Za-z][A-Za-z0-9_-]{1,63}$/.test(key)) return;
      var value = values[key];
      if (value == null || value === '') return;
      params.set(key, text(value, 512));
    });
    if (o.run) params.set('run', '1');
    if (o.extra) Object.keys(o.extra).forEach(function (key) { params.set(key, text(o.extra[key], 4000)); });
    return baseFor(o) + 'tool.html?' + params.toString();
  }
  function fullToolUrl(slug, opts) {
    slug = cleanSlug(slug);
    if (!slug) return '';
    var params = new URLSearchParams();
    if (!opts || opts.workspace !== false) params.set('workspace', '1');
    if (opts && opts.extra) Object.keys(opts.extra).forEach(function (key) { params.set(key, text(opts.extra[key], 4000)); });
    var query = params.toString();
    return baseFor(opts) + 'tool/' + encodeURIComponent(slug) + '.html' + (query ? '?' + query : '');
  }

  function encodeBase64(value) {
    var binary;
    try {
      if (typeof global.TextEncoder === 'function') {
        var bytes = new global.TextEncoder().encode(value), binaryParts = [];
        for (var i = 0; i < bytes.length; i++) binaryParts.push(String.fromCharCode(bytes[i]));
        binary = binaryParts.join('');
      } else binary = unescape(encodeURIComponent(value));
    } catch (e) { binary = value; }
    if (typeof global.btoa === 'function') return global.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    if (global.Buffer) return global.Buffer.from(value, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    throw new Error('base64 unavailable');
  }
  function decodeBase64(value) {
    var normalized = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
    while (normalized.length % 4) normalized += '=';
    var binary = typeof global.atob === 'function' ? global.atob(normalized) : global.Buffer.from(normalized, 'base64').toString('binary');
    try { return decodeURIComponent(escape(binary)); } catch (e) { return binary; }
  }
  function shareEncode(value) { return encodeBase64(JSON.stringify(value)); }
  function shareDecode(value) {
    try { return JSON.parse(decodeBase64(value)); } catch (e) { return null; }
  }

  function presetUrl(preset) {
    if (!preset || !preset.slug) return '';
    return toolUrl(preset.slug, preset.inputs || {}, { run: !!preset.run, extra: { preset: shareEncode({ name: preset.name, slug: preset.slug }) } });
  }
  function journeyUrl(journey, index, values, opts) {
    if (!journey || !Array.isArray(journey.steps)) return '';
    var step = journey.steps[index || 0];
    if (!step) return '';
    var carried = {};
    Object.keys(step.fills || {}).forEach(function (key) { carried[key] = step.fills[key]; });
    Object.keys(values || {}).forEach(function (key) { carried[key] = values[key]; });
    return toolUrl(step.slug, carried, {
      run: !!(index && Object.keys(carried).length), base: opts && opts.base,
      extra: { recipe: shareEncode(journey), step: String((index || 0) + 1) }
    });
  }
  function parseRecipe(value) {
    var recipe = shareDecode(value);
    if (!recipe || !Array.isArray(recipe.steps) || recipe.steps.length < 2 || recipe.steps.length > 5) return null;
    for (var i = 0; i < recipe.steps.length; i++) {
      if (!cleanSlug(recipe.steps[i] && recipe.steps[i].slug)) return null;
    }
    return recipe;
  }

  function findById(root, idValue) {
    if (!root || !idValue) return null;
    try {
      var nodes = root.querySelectorAll('[id]');
      for (var i = 0; i < nodes.length; i++) if (nodes[i].id === idValue) return nodes[i];
    } catch (e) {}
    try {
      var el = global.document && global.document.getElementById(idValue);
      if (el && root.contains && root.contains(el)) return el;
    } catch (e2) {}
    return null;
  }
  function controlValue(el) {
    if (!el) return '';
    var type = String(el.type || el.tagName || '').toLowerCase();
    if (type === 'checkbox' || type === 'radio') return el.checked ? '1' : '0';
    return String(el.value == null ? (el.textContent || '') : el.value).slice(0, 2000);
  }
  function captureInputs(root) {
    var out = {};
    if (!root || !root.querySelectorAll) return out;
    var nodes = root.querySelectorAll('input[id], select[id], textarea[id]'), count = 0;
    for (var i = 0; i < nodes.length && count < 40; i++) {
      var el = nodes[i], type = String(el.type || el.tagName || '').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'file', 'image', 'password'].indexOf(type) !== -1 || el.disabled) continue;
      if (!el.id) continue;
      out[el.id] = controlValue(el).slice(0, 512); count++;
    }
    return out;
  }
  function captureOutputs(root, spec) {
    var out = {}, outputs = spec && Array.isArray(spec.outputs) ? spec.outputs : [];
    if (!outputs.length && root && root.querySelectorAll) {
      var native = root.querySelectorAll('output, [data-output]');
      for (var n = 0; n < native.length && Object.keys(out).length < 12; n++) {
        if (native[n].id) out[native[n].id] = controlValue(native[n]);
      }
    }
    outputs.slice(0, 12).forEach(function (output) {
      if (!output || !output.name) return;
      var el = findById(root, output.name);
      if (el) out[output.name] = controlValue(el);
    });
    Object.keys(out).forEach(function (key) { out[key] = text(out[key], 2000); });
    return out;
  }
  function capture(root, slug, spec) {
    return {
      id: id('capture'), slug: cleanSlug(slug), title: spec && spec.title || cleanSlug(slug),
      at: nowISO(), inputs: captureInputs(root), outputs: captureOutputs(root, spec),
      url: global.location ? global.location.href : ''
    };
  }
  function savePreset(name, slug, inputs, run) {
    return put('presets', { name: text(name, 120) || 'Untitled preset', slug: cleanSlug(slug), inputs: clone(inputs || {}), run: !!run });
  }
  function saveScenario(name, slug, inputs) {
    return put('scenarios', { name: text(name, 120) || 'Scenario', slug: cleanSlug(slug), inputs: clone(inputs || {}) });
  }
  function recordJournal(session) {
    if (!session || !session.slug) return null;
    return put('journals', { slug: session.slug, title: session.title, at: session.at || nowISO(), inputs: session.inputs || {}, outputs: session.outputs || {} });
  }
  function recordHistory(session) {
    if (!session || !session.slug) return null;
    var item = put('history', { slug: session.slug, title: session.title, at: session.at || nowISO(), inputs: session.inputs || {} });
    recordJournal(session);
    return item;
  }
  function recordShareCard(session, spec) {
    if (!session || !session.slug) return null;
    return put('shareCards', { slug: session.slug, title: session.title, at: nowISO(), inputs: session.inputs || {}, outputs: session.outputs || {}, assumptions: sessionAssumptions(session, spec), text: shareCardText(session, spec), html: shareCardHTML(session, spec), reviewed: spec && (spec.reviewed || spec.reviewDate) || '', updated: spec && spec.updated || '' });
  }
  function recordReceipt(session, spec) {
    if (!session || !session.slug) return null;
    var item = put('receipts', { slug: session.slug, title: session.title, at: nowISO(), inputs: session.inputs || {}, outputs: session.outputs || {}, assumptions: sessionAssumptions(session, spec), reviewed: spec && (spec.reviewed || spec.reviewDate) || '', updated: spec && spec.updated || '' });
    return item;
  }
  function sessionAssumptions(session, spec) {
    var values = [], seen = Object.create(null);
    [session && session.assumptions, spec && (spec.assumptions || spec.assumption)].forEach(function (source) {
      var assumptions = typeof source === 'string' ? [source] : Array.isArray(source) ? source : [];
      assumptions.forEach(function (item) {
        if (!item || !String(item).trim()) return;
        var value = text(item, 1200), key = String(value);
        if (!seen[key]) { seen[key] = true; values.push(value); }
      });
    });
    return values.slice(0, 20);
  }
  function addReminder(slug, date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return null;
    return put('reminders', { slug: cleanSlug(slug), date: date, done: false });
  }
  function dueReminders(date) {
    var today = date || new Date().toISOString().slice(0, 10);
    return list('reminders').filter(function (item) { return item && !item.done && item.date <= today; });
  }
  function trackOutcome(slug, type) {
    if (!cleanSlug(slug) || ['open', 'result', 'export'].indexOf(type) === -1) return null;
    return put('insights', { slug: slug, type: type, at: nowISO() });
  }
  function outcomeMetrics() {
    var events = list('insights').slice().sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
    var groups = Object.create(null);
    events.forEach(function (event) {
      if (!event || !event.slug) return;
      (groups[event.slug] || (groups[event.slug] = [])).push(event);
    });
    return Object.keys(groups).map(function (slug) {
      var open = null, durations = [];
      groups[slug].forEach(function (event) {
        if (event.type === 'open') open = Date.parse(event.at);
        else if (event.type === 'export' && open && isFinite(open)) {
          var duration = Date.parse(event.at) - open;
          if (duration >= 0 && duration < 24 * 60 * 60 * 1000) durations.push(duration);
          open = null;
        }
      });
      return { slug: slug, samples: durations.length, averageMs: durations.length ? Math.round(durations.reduce(function (a, b) { return a + b; }, 0) / durations.length) : null };
    }).filter(function (item) { return item.samples; });
  }

  function fieldLabel(spec, idValue) {
    var fields = spec && Array.isArray(spec.inputs) ? spec.inputs : [];
    for (var i = 0; i < fields.length; i++) if (fields[i] && fields[i].name === idValue) return fields[i].label || fields[i].name || idValue;
    return idValue;
  }
  function fieldUnit(spec, idValue) {
    var fields = spec && Array.isArray(spec.inputs) ? spec.inputs : [];
    for (var i = 0; i < fields.length; i++) if (fields[i] && fields[i].name === idValue) return fields[i].unit || '';
    return '';
  }
  function outputLabel(spec, idValue) {
    var fields = spec && Array.isArray(spec.outputs) ? spec.outputs : [];
    for (var i = 0; i < fields.length; i++) if (fields[i] && fields[i].name === idValue) return fields[i].label || fields[i].name || idValue;
    return idValue;
  }
  function outputUnit(spec, idValue) {
    var fields = spec && Array.isArray(spec.outputs) ? spec.outputs : [];
    for (var i = 0; i < fields.length; i++) if (fields[i] && fields[i].name === idValue) return fields[i].unit || '';
    return '';
  }
  function sourceText(sources) {
    if (!Array.isArray(sources)) return '';
    return sources.map(function (source) {
      if (typeof source === 'string') return source;
      return source && (source.title || source.name || source.url || source.href) || '';
    }).filter(Boolean).join('; ');
  }
  function freshnessText(spec, session) {
    var reviewed = session && session.reviewed || spec && (spec.reviewed || spec.reviewDate);
    var updated = session && session.updated || spec && spec.updated;
    return 'Source review: ' + (reviewed ? freshness(reviewed).label : 'not published') + '\n' +
      'Spec update: ' + (updated ? freshness(updated, null, 'updated').label + ' · not a source review' : 'not published');
  }
  function receiptText(session, spec) {
    if (!session) return '';
    var lines = ['RESULT RECEIPT — ' + (session.title || session.slug || 'Tool'), 'Captured: ' + (session.at || nowISO()), 'Tool: ' + (session.slug || '')];
    var inputs = session.inputs || {}, outputs = session.outputs || {};
    lines.push('', 'Inputs');
    Object.keys(inputs).forEach(function (key) { lines.push('- ' + fieldLabel(spec, key) + ': ' + inputs[key] + (fieldUnit(spec, key) ? ' ' + fieldUnit(spec, key) : '')); });
    var assumptions = sessionAssumptions(session, spec);
    if (assumptions.length) { lines.push('', 'Assumptions'); assumptions.forEach(function (item) { lines.push('- ' + item); }); }
    else lines.push('', 'Assumptions: no separate assumptions were published or captured.');
    lines.push('', 'Outputs');
    Object.keys(outputs).forEach(function (key) { lines.push('- ' + outputLabel(spec, key) + ': ' + outputs[key]); });
    if (spec && spec.formula) lines.push('', 'Published method: ' + String(spec.formula).replace(/<[^>]*>/g, ' '));
    var sources = sourceText(spec && spec.sources);
    lines.push('', 'Sources: ' + (sources || 'not published in the API spec'));
    lines.push('', freshnessText(spec, session));
    lines.push('Limitations: informational estimate only; check assumptions, units and current sources before relying on it.');
    return lines.join('\n');
  }
  function shareCardText(session, spec) {
    if (!session) return '';
    var lines = ['⚡ ' + (session.title || session.slug || 'Tool') + ' — result summary', (session.at || '').slice(0, 10), ''];
    Object.keys(session.outputs || {}).forEach(function (key) { lines.push(outputLabel(spec, key) + ': ' + session.outputs[key]); });
    lines.push('', 'Context: ' + Object.keys(session.inputs || {}).length + ' local input value(s) captured on this device.');
    if (spec && spec.formula) lines.push('Method: ' + String(spec.formula).replace(/<[^>]*>/g, ' '));
    var assumptions = sessionAssumptions(session, spec);
    lines.push('Assumptions: ' + (assumptions.length ? assumptions.join('; ') : 'no separate assumptions published or captured'));
    var sources = sourceText(spec && spec.sources);
    if (sources) lines.push('Sources: ' + sources);
    lines.push(freshnessText(spec, session));
    lines.push('Limitations: verify assumptions and current sources; this is not professional advice.');
    return lines.join('\n');
  }
  function issueText(report) {
    var r = report || {}, lines = ['TOOL ISSUE REPORT', 'Tool: ' + (r.title || r.slug || ''), 'URL: ' + (r.url || ''), 'Reported: ' + (r.at || nowISO()), ''];
    lines.push('Steps to reproduce:', r.steps || '1. Open the tool.\n2. Enter the values below.\n3. Use the result control.');
    lines.push('', 'Inputs:', JSON.stringify(r.inputs || {}, null, 2));
    lines.push('', 'Observed result:', r.actual || 'Not supplied');
    lines.push('Expected result:', r.expected || 'Not supplied');
    lines.push('', 'Browser:', r.browser || (global.navigator && global.navigator.userAgent) || 'not available');
    lines.push('Language: ' + (global.navigator && global.navigator.language || 'not available'));
    lines.push('Online: ' + (global.navigator && global.navigator.onLine === false ? 'no' : 'yes/unknown'));
    if (r.notes) lines.push('', 'Notes:', r.notes);
    lines.push('', 'Exported locally from the catalogue workbench. Remove personal information before sending.');
    return lines.join('\n');
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function shareCardHTML(session, spec) {
    if (!session) return '';
    var title = session.title || session.slug || 'Tool result', body = shareCardText(session, spec).split('\n').map(function (line) { return '<p>' + escapeHtml(line || ' ') + '</p>'; }).join('');
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + escapeHtml(title) + ' — result summary</title><style>body{margin:0;background:#04070a;color:#d6d6d6;font:16px/1.6 system-ui,sans-serif}main{max-width:720px;margin:40px auto;padding:28px;border:1px solid #35505e;border-radius:16px;background:#0b1219}h1{color:#ffd700;font-size:1.7rem;line-height:1.2}p{margin:8px 0;white-space:pre-wrap}footer{margin-top:24px;color:#9fb0ba;font-size:.85rem}</style></head><body><main><h1>' + escapeHtml(title) + '</h1>' + body + '<footer>Generated locally by the catalogue workbench. No network request is made by this card.</footer></main></body></html>';
  }
  function freshness(review, now, kind) {
    var updated = kind === 'updated';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(review || ''))) return { label: updated ? 'No spec update date published' : 'No review date published', ageDays: null, stale: false };
    var then = Date.parse(review + 'T00:00:00Z'), current = now ? new Date(now).getTime() : Date.now();
    if (!isFinite(then)) return { label: updated ? 'Spec update date is invalid' : 'Review date is invalid', ageDays: null, stale: false };
    var days = Math.max(0, Math.floor((current - then) / 86400000));
    return { label: (updated ? 'Spec updated ' : 'Reviewed ') + review + ' · ' + days + ' day' + (days === 1 ? '' : 's') + ' ago', ageDays: days, stale: days >= 365 };
  }
  function outputNumber(value) {
    // Only a wholly numeric display (optional currency/percent decoration)
    // can contribute to an observed range. Do not turn labels, placeholders,
    // or arbitrary text containing digits into misleading numeric endpoints.
    var normalized = String(value == null ? '' : value).trim().replace(/−/g, '-');
    var match = normalized.match(/^[£$€¥₹₽₩₪]?\s*([+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+))(?:\s*%)?\s*[£$€¥₹₽₩₪]?$/);
    return match ? Number(match[1].replace(/,/g, '')) : NaN;
  }
  function rangeScenarios(inputs, fields) {
    var lower = clone(inputs || {}), upper = clone(inputs || {}), changed = [];
    (fields || []).forEach(function (field) {
      if (!field || !field.name) return;
      var value = Number(lower[field.name]);
      if (!isFinite(value)) return;
      var min = field.min == null ? value * 0.9 : Number(field.min), max = field.max == null ? value * 1.1 : Number(field.max);
      if (!isFinite(min) || !isFinite(max) || min === max) { min = value * 0.9; max = value * 1.1; }
      lower[field.name] = String(min); upper[field.name] = String(max); changed.push(field.name);
    });
    return changed.length ? [{ name: 'Lower endpoint', inputs: lower }, { name: 'Upper endpoint', inputs: upper }] : [];
  }
  function rangeSeries(min, max, count) {
    var low = Number(min), high = Number(max), n = Math.max(2, Math.min(5, parseInt(count, 10) || 2));
    if (!isFinite(low) || !isFinite(high) || low > high) return [];
    var values = [];
    for (var i = 0; i < n; i++) values.push(String(low + (high - low) * i / (n - 1)));
    return values;
  }
  function unitChain(session, spec) {
    if (!session) return [];
    var chain = [];
    // Some calculation specs publish explicit derivation steps. Preserve their
    // order and units instead of flattening them into a misleading single
    // formula line. Older specs use the honest input/method/output fallback.
    var published = spec && (Array.isArray(spec.steps) ? spec.steps : Array.isArray(spec.derivations) ? spec.derivations : null);
    if (published && published.length) {
      published.slice(0, 20).forEach(function (step, index) {
        if (!step) return;
        chain.push({ label: step.label || step.name || ('Step ' + (index + 1)), value: step.value == null ? (step.formula || step.expression || '') : step.value, unit: step.unit || step.outputUnit || 'unit not declared' });
      });
    } else {
      Object.keys(session.inputs || {}).forEach(function (key) {
        chain.push({ label: fieldLabel(spec, key), value: session.inputs[key], unit: fieldUnit(spec, key) || 'unit not declared' });
      });
      if (spec && spec.formula) chain.push({ label: 'Published method', value: String(spec.formula).replace(/<[^>]*>/g, ' '), unit: 'check units' });
    }
    Object.keys(session.outputs || {}).forEach(function (key) {
      chain.push({ label: outputLabel(spec, key), value: session.outputs[key], unit: outputUnit(spec, key) || 'output unit not declared' });
    });
    return chain;
  }

  function exportBundle() {
    var data = all(), toolbox = [];
    try { if (global.mpToolbox && global.mpToolbox.slugs) toolbox = global.mpToolbox.slugs(); } catch (e) {}
    if (!Array.isArray(toolbox) || !toolbox.length) {
      try {
        var raw = JSON.parse((global.localStorage && global.localStorage.getItem(TOOLBOX_KEY)) || '[]');
        toolbox = Array.isArray(raw) ? raw : raw && Array.isArray(raw.tools) ? raw.tools : [];
      } catch (e2) { toolbox = []; }
    }
    return { format: 'mrp-catalogue-workspace', version: 1, exportedAt: nowISO(), data: data, toolbox: Array.isArray(toolbox) ? toolbox : [] };
  }
  function importBundle(input, options) {
    var bundle = typeof input === 'string' ? JSON.parse(input) : input;
    if (!bundle || typeof bundle !== 'object') throw new Error('Not a workspace export');
    if (bundle.format && bundle.format !== 'mrp-catalogue-workspace') throw new Error('Unsupported workspace export');
    var incoming = bundle.data || bundle, data = read(), counts = {};
    NAMES.forEach(function (name) {
      if (!Array.isArray(incoming[name])) return;
      var known = Object.create(null); data[name].forEach(function (item) { if (item && item.id) known[item.id] = true; });
      var added = 0;
      incoming[name].slice(0, MAX[name] || 100).forEach(function (item) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return;
        var copy = clone(item);
        if (!copy.id) copy.id = id(name);
        if (known[copy.id]) return;
        if (JSON.stringify(copy).length > 100000) return;
        data[name].unshift(copy); known[copy.id] = true; added++;
      });
      data[name] = data[name].slice(0, MAX[name] || 100); counts[name] = added;
    });
    write(data);
    var toolboxAdded = 0;
    var incomingToolbox = Array.isArray(bundle.toolbox) ? bundle.toolbox : bundle && Array.isArray(bundle.tools) ? bundle.tools : null;
    if (options && options.toolbox && Array.isArray(incomingToolbox)) {
      var current = []; try { current = JSON.parse(global.localStorage.getItem(TOOLBOX_KEY) || '[]'); } catch (e) {}
      if (!Array.isArray(current)) current = current && Array.isArray(current.tools) ? current.tools : [];
      incomingToolbox.slice(0, 500).forEach(function (slug) {
        if (cleanSlug(slug) && current.indexOf(slug) === -1) { current.push(slug); toolboxAdded++; }
      });
      try { global.localStorage.setItem(TOOLBOX_KEY, JSON.stringify(current)); } catch (e) {}
    }
    counts.toolbox = toolboxAdded;
    return counts;
  }

  global.mpWorkspace = {
    key: KEY, names: NAMES.slice(), list: list, all: all, put: put, remove: remove, clear: clear,
    preferences: preferences, setPreference: setPreference,
    metadata: metadata, constraintMatches: constraintMatches,
    cleanSlug: cleanSlug, toolUrl: toolUrl, fullToolUrl: fullToolUrl,
    shareEncode: shareEncode, shareDecode: shareDecode, presetUrl: presetUrl,
    journeyUrl: journeyUrl, parseRecipe: parseRecipe,
    captureInputs: captureInputs, captureOutputs: captureOutputs, capture: capture,
    savePreset: savePreset, saveScenario: saveScenario, recordHistory: recordHistory, recordJournal: recordJournal, recordShareCard: recordShareCard,
    recordReceipt: recordReceipt, addReminder: addReminder, dueReminders: dueReminders,
    trackOutcome: trackOutcome, outcomeMetrics: outcomeMetrics,
    fieldLabel: fieldLabel, fieldUnit: fieldUnit, outputLabel: outputLabel, outputUnit: outputUnit,
    outputNumber: outputNumber,
    receiptText: receiptText, shareCardText: shareCardText, shareCardHTML: shareCardHTML, issueText: issueText,
    freshness: freshness, freshnessText: freshnessText, sessionAssumptions: sessionAssumptions,
    rangeScenarios: rangeScenarios, rangeSeries: rangeSeries, unitChain: unitChain,
    exportBundle: exportBundle, importBundle: importBundle
  };
})(typeof window !== 'undefined' ? window : this);
