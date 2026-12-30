(function () {
  'use strict';
  var root = document.getElementById('__SLUG__-root');
  if (!root) return;
  var a = root.querySelector('#__SLUG__-a');
  var b = root.querySelector('#__SLUG__-b');
  var out = root.querySelector('#__SLUG__-out');
  var mode = '__MODE__';
  var lines = function (s) { return s.split(/\r\n|\n|\r/); };
  var one = function (s) { return s.length > 100 ? s.slice(0, 97) + '…' : s; };
  function csv(s) {
    s = s.replace(/^\uFEFF/, '');
    var rows = [], row = [], cell = '', quote = false, closed = false;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (quote) {
        if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') { quote = false; closed = true; }
        else cell += c;
      } else if (c === '"') {
        if (cell || closed) throw Error('Unexpected quote near character ' + (i + 1));
        quote = true;
      } else if (c === ',') { row.push(cell); cell = ''; closed = false; }
      else if (c === '\r' || c === '\n') {
        if (c === '\r' && s[i + 1] === '\n') i++;
        row.push(cell); if (row.some(function (v) { return v !== ''; })) rows.push(row);
        row = []; cell = ''; closed = false;
      } else if (closed && !/^[ \t]$/.test(c)) throw Error('Text after closing quote near character ' + (i + 1));
      else if (!closed) cell += c;
    }
    if (quote) throw Error('Unclosed quoted CSV field');
    if (row.length || cell || closed) { row.push(cell); rows.push(row); }
    if (!rows.length) throw Error('Paste CSV rows first');
    return rows;
  }
  function json(s) { try { return JSON.parse(s); } catch (e) { throw Error('Invalid JSON: ' + e.message); } }
  function headers(rows) {
    if (rows.length < 2) throw Error('Include a header and at least one data row');
    rows.forEach(function (row, i) {
      if (row.length !== rows[0].length) throw Error('CSV row ' + (i + 1) + ' has ' + row.length + ' columns; expected ' + rows[0].length);
    });
    return rows[0].map(function (x) { return x.replace(/^\uFEFF/, ''); });
  }
  function audit(x, y) {
    var rows, h, list, counts, output, i, j;
    switch (mode) {
      case 'blankruns':
        var runs = [], start = 0, length = 0;
        lines(x).forEach(function (s, n) { if (!s.trim()) { if (!length) start = n + 1; length++; } else if (length) { runs.push([start, length]); length = 0; } });
        if (length) runs.push([start, length]);
        return 'Blank-line runs: ' + runs.length + '\n' + runs.slice(0, 100).map(function (r) { return 'From line ' + r[0] + ': ' + r[1] + ' blank line(s)'; }).join('\n') + (runs.length > 100 ? '\nOnly first 100 runs shown.' : '');
      case 'trailing':
        list = lines(x).flatMap(function (s, n) { var m = s.match(/[ \t]+$/); return m ? ['Line ' + (n + 1) + ': ' + m[0].length + ' trailing space/tab character(s)'] : []; });
        return list.length ? list.join('\n') : 'No trailing spaces or tabs found.';
      case 'indent':
        counts = { spaces: 0, tabs: 0, mixed: 0 };
        lines(x).forEach(function (s) { if (!s.trim()) return; var w = (s.match(/^[ \t]*/) || [''])[0]; if (w.includes(' ') && w.includes('\t')) counts.mixed++; else if (w.includes('\t')) counts.tabs++; else if (w) counts.spaces++; });
        return 'Spaces only: ' + counts.spaces + '\nTabs only: ' + counts.tabs + '\nMixed on same line: ' + counts.mixed + '\nBlank and unindented lines excluded.';
      case 'tab':
        i = y.trim() ? Number(y) : 4;
        if (!Number.isSafeInteger(i) || i < 1 || i > 16) throw Error('Tab width must be an integer from 1 to 16');
        return lines(x).slice(0, 100).map(function (s, n) { var col = 0, expanded = ''; for (var c of s) { var width = c === '\t' ? i - col % i : 1; expanded += c === '\t' ? ' '.repeat(width) : c; col += width; } return (n + 1) + ': ' + one(expanded); }).join('\n') + (lines(x).length > 100 ? '\nOnly first 100 lines shown.' : '');
      case 'normalize':
        return ['NFC', 'NFD', 'NFKC', 'NFKD'].map(function (form) { var value = x.normalize(form); return form + ': ' + (value === x ? 'unchanged' : 'different') + ' · ' + Array.from(value).length + ' code points' + (form.startsWith('NFK') ? ' (compatibility forms can change appearance/meaning)' : ''); }).join('\n');
      case 'codepoints':
        return Array.from(x).slice(0, 100).map(function (c, n) { return (n + 1) + ': U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') + ' ' + JSON.stringify(c); }).join('\n') + (Array.from(x).length > 100 ? '\nOnly first 100 code points shown.' : '');
      case 'repeated':
        counts = new Map(); lines(x).forEach(function (s, n) { if (!counts.has(s)) counts.set(s, []); counts.get(s).push(n + 1); });
        list = Array.from(counts).filter(function (entry) { return entry[1].length > 1; });
        return list.length ? list.slice(0, 100).map(function (entry) { return 'Lines ' + entry[1].slice(0, 100).join(', ') + (entry[1].length > 100 ? '…' : '') + ': ' + JSON.stringify(one(entry[0])); }).join('\n') + (list.length > 100 ? '\nOnly first 100 repeated values shown.' : '') : 'No exact duplicate lines.';
      case 'setdiff':
        var left = new Set(lines(x).filter(Boolean)), right = new Set(lines(y).filter(Boolean));
        return 'Only in first (' + Array.from(left).filter(function (v) { return !right.has(v); }).length + '):\n' + Array.from(left).filter(function (v) { return !right.has(v); }).slice(0, 100).join('\n') + '\nOnly in second (' + Array.from(right).filter(function (v) { return !left.has(v); }).length + '):\n' + Array.from(right).filter(function (v) { return !left.has(v); }).slice(0, 100).join('\n') + '\nOrder and repeated lines are ignored.';
      case 'widths':
        i = y.trim() ? Number(y) : 80; if (!Number.isSafeInteger(i) || i < 1 || i > 10000) throw Error('Limit must be an integer from 1 to 10,000');
        list = lines(x).map(function (s, n) { return [n + 1, Array.from(s).length]; }).filter(function (p) { return p[1] > i; });
        return list.length + ' line(s) exceed ' + i + ' Unicode code points (not display columns).\n' + list.slice(0, 100).map(function (p) { return 'Line ' + p[0] + ': ' + p[1]; }).join('\n');
      case 'tokens':
        counts = new Map(); (x.toLocaleLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || []).forEach(function (v) { counts.set(v, (counts.get(v) || 0) + 1); });
        return Array.from(counts).sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0]); }).slice(0, 50).map(function (p) { return p[0] + ': ' + p[1]; }).join('\n') || 'No letter/number tokens found.';
      case 'pointer':
        output = json(x); if (y && y[0] !== '/') throw Error('JSON Pointer must be empty or start with /');
        if (y) for (var segment of y.slice(1).split('/')) {
          if (/~(?![01])/.test(segment)) throw Error('Invalid JSON Pointer escape');
          segment = segment.replace(/~1/g, '/').replace(/~0/g, '~');
          if (output === null || typeof output !== 'object' || !Object.prototype.hasOwnProperty.call(output, segment)) throw Error('Pointer segment not found: ' + segment);
          output = output[segment];
        }
        return JSON.stringify(output, null, 2);
      case 'shapes':
        rows = json(x); if (!Array.isArray(rows) || !rows.length || rows.some(function (v) { return !v || typeof v !== 'object' || Array.isArray(v); })) throw Error('Expected a non-empty JSON array of objects');
        counts = new Map(); rows.forEach(function (r) { Object.keys(r).forEach(function (key) { counts.set(key, (counts.get(key) || 0) + 1); }); });
        return 'Records: ' + rows.length + '\nField presence (not value completeness):\n' + Array.from(counts).sort(function (a, b) { return a[0].localeCompare(b[0]); }).map(function (p) { return p[0] + ': ' + p[1] + '/' + rows.length; }).join('\n');
      case 'depth':
        output = json(x); var max = 0, nodes = 0, stack = [[output, 0]];
        while (stack.length) { var p = stack.pop(); nodes++; if (nodes > 100000) throw Error('Too many JSON nodes for this tool'); max = Math.max(max, p[1]); if (p[0] && typeof p[0] === 'object') Object.keys(p[0]).forEach(function (key) { stack.push([p[0][key], p[1] + 1]); }); }
        return 'Maximum value depth: ' + max + '\nValues visited: ' + nodes + '\nRoot value has depth 0.';
      case 'csvorder':
        h = headers(csv(x)); list = y.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
        return 'Actual: ' + h.join(' | ') + '\nExpected: ' + list.join(' | ') + '\nExact order matches: ' + (h.length === list.length && h.every(function (v, n) { return v === list[n]; }));
      case 'csvempty':
        rows = csv(x); h = headers(rows); list = h.map(function (name, n) { return name + ': ' + rows.slice(1).filter(function (r) { return r[n].trim() === ''; }).length + ' blank of ' + (rows.length - 1); }); return list.join('\n');
      case 'csvheaders':
        rows = csv(x); h = headers(rows); counts = new Map(); h.forEach(function (name, n) { var key = name.trim().toLocaleLowerCase(); if (!counts.has(key)) counts.set(key, []); counts.get(key).push(n + 1); });
        list = Array.from(counts).filter(function (p) { return p[1].length > 1; }); return list.length ? list.map(function (p) { return JSON.stringify(p[0]) + ': columns ' + p[1].join(', '); }).join('\n') : 'No duplicate header names after trimming and case folding.';
      case 'urlcompare':
        var u = new URL(x), v = new URL(y); if (!/^https?:$/.test(u.protocol) || !/^https?:$/.test(v.protocol)) throw Error('Use absolute HTTP(S) URLs');
        list = new Set(Array.from(u.searchParams.keys()).concat(Array.from(v.searchParams.keys())));
        return Array.from(list).sort().filter(function (key) { return JSON.stringify(u.searchParams.getAll(key)) !== JSON.stringify(v.searchParams.getAll(key)); }).map(function (key) { return key + ': ' + JSON.stringify(u.searchParams.getAll(key)) + ' → ' + JSON.stringify(v.searchParams.getAll(key)); }).join('\n') || 'Query parameter values match in both URLs.';
      case 'urlrepeats':
        var url = new URL(x); if (!/^https?:$/.test(url.protocol)) throw Error('Use an absolute HTTP(S) URL'); counts = new Map(); url.searchParams.forEach(function (value, key) { if (!counts.has(key)) counts.set(key, []); counts.get(key).push(value); });
        list = Array.from(counts).filter(function (p) { return p[1].length > 1; }); return list.length ? list.map(function (p) { return p[0] + ': ' + JSON.stringify(p[1]); }).join('\n') : 'No repeated query parameter names.';
      case 'colonkeys':
        counts = new Map(); lines(x).forEach(function (s, n) { var p = s.indexOf(':'); if (p < 1) return; var key = s.slice(0, p).trim(); if (!key) return; if (!counts.has(key)) counts.set(key, []); counts.get(key).push(n + 1); });
        list = Array.from(counts).filter(function (p) { return p[1].length > 1; }); return list.length ? list.slice(0, 100).map(function (p) { return JSON.stringify(one(p[0])) + ': lines ' + p[1].slice(0, 100).join(', '); }).join('\n') : 'No repeated exact keys before the first colon.';
      case 'pathdepth':
        list = lines(x).map(function (s, n) { return [n + 1, s.trim()]; }).filter(function (p) { return p[1]; });
        return list.slice(0, 100).map(function (p) { var s = p[1].replace(/\\/g, '/'); return 'Line ' + p[0] + ': ' + s.split('/').filter(Boolean).length + ' segments · ' + one(p[1]); }).join('\n') + (list.length > 100 ? '\nOnly first 100 paths shown.' : '');
      default: throw Error('Unsupported inspection mode');
    }
  }
  root.querySelector('form').addEventListener('submit', function (event) {
    event.preventDefault();
    if (!a.value && (!b || !b.value)) { out.textContent = 'Paste input to inspect first.'; return; }
    if (a.value.length > 200000 || (b && b.value.length > 200000)) { out.textContent = 'Limit: 200,000 characters per input. Split larger files before inspection.'; return; }
    try { out.textContent = audit(a.value, b ? b.value : ''); }
    catch (error) { out.textContent = 'Cannot inspect: ' + error.message; }
  });
  root.querySelector('[data-clear]').addEventListener('click', function () { a.value = ''; if (b) b.value = ''; out.textContent = 'Inputs cleared.'; a.focus(); });
})();
