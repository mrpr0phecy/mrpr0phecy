#!/usr/bin/env python3
"""Generate twenty offline legal-operations and defensive-security cards.

Run: python3 scripts/generate-legal-security-cards.py
Writes: cards/<slug>.html, twenty files. MP_CARD_OUT redirects the output.

These are local planning and checking aids, not legal advice, a legal
determination, a vulnerability scan, or a substitute for a security team.
All input stays in the page; nothing is saved or sent automatically.
"""
import html
import os
import re

OUT = os.environ.get('MP_CARD_OUT') or os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'cards')
ADDED = '2026-12-23'
os.makedirs(OUT, exist_ok=True)

# This is the repository's instrument design contract (DESIGN.md §§3–6).
# Keep the card scoped and use the same tokens as the other generated tools.
BASE_CSS = r"""
#__SLUG__-root{--ae-action:var(--accent,#ffd700);--ae-readout:var(--readout,#d4af37);--ae-ink:var(--text,#d6d6d6);--ae-secondary:var(--text-secondary,#a3a3a3);--ae-muted:var(--text-muted,#8a8a8a);--ae-line:var(--grey-soft,rgba(85,85,85,.82));--ae-panel:var(--bg-secondary,#0b1219);--ae-mono:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);color:var(--ae-ink);font-family:var(--font-sans,'Inter',system-ui,sans-serif)}
#__SLUG__-title{color:var(--text,#d6d6d6);font-family:var(--font-sans,'Inter',system-ui,sans-serif);font-size:1.35rem;line-height:1.25;letter-spacing:-.01em;margin:0 0 8px}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root .desc{max-width:70ch;margin:0 0 12px;color:var(--ae-secondary);font-size:.875rem;line-height:1.55}
#__SLUG__-root .ae-hero{padding:10px 12px;margin:0 0 12px;border:1px solid var(--ae-line);border-left:3px solid var(--ae-action);border-radius:0;background:transparent}
#__SLUG__-root .ae-hero strong{display:block;color:var(--ae-ink);font-size:.875rem;line-height:1.45}
#__SLUG__-root .ae-hero span{display:block;margin-top:4px;color:var(--ae-secondary);font-size:.78rem;line-height:1.5}
#__SLUG__-root .ae-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px;margin:12px 0}
#__SLUG__-root .ae-field{min-width:0;overflow-wrap:anywhere}
#__SLUG__-root .ae-wide{grid-column:1/-1}
#__SLUG__-root label{display:block;margin:0 0 5px;color:var(--ae-readout);font-family:var(--ae-mono);font-size:.68rem;font-weight:700;letter-spacing:.04em;line-height:1.35}
#__SLUG__-root input,#__SLUG__-root select,#__SLUG__-root textarea{display:block;box-sizing:border-box;width:100%;min-width:0;min-height:44px;padding:9px 10px;border:1px solid var(--ae-line);border-radius:0;background:var(--ae-panel);color:var(--ae-ink);font:inherit;font-size:.875rem;line-height:1.45}
#__SLUG__-root input::placeholder,#__SLUG__-root textarea::placeholder{color:var(--ae-muted);opacity:1}
#__SLUG__-root textarea{min-height:96px;resize:vertical}
#__SLUG__-root input:focus,#__SLUG__-root select:focus,#__SLUG__-root textarea:focus,#__SLUG__-root button:focus-visible{outline:3px solid var(--ae-action);outline-offset:2px}
#__SLUG__-root .ae-help{margin:7px 0;color:var(--ae-muted);font-size:.75rem;line-height:1.5}
#__SLUG__-root .ae-checks{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin:12px 0}
#__SLUG__-root .ae-check{display:flex;align-items:flex-start;gap:8px;min-height:44px;margin:0;padding:8px 10px;border:1px solid var(--ae-line);border-radius:0;background:transparent;color:var(--ae-ink);font-family:var(--font-sans,'Inter',system-ui,sans-serif);font-size:.79rem;font-weight:400;letter-spacing:normal;line-height:1.4;cursor:pointer}
#__SLUG__-root .ae-check input{flex:0 0 18px;width:18px;height:18px;min-height:18px;margin:2px 0 0;padding:0;accent-color:var(--ae-action)}
#__SLUG__-root .ae-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#__SLUG__-root button{min-height:44px;min-width:44px;padding:9px 13px;border:1px solid var(--ae-action);border-radius:0;background:var(--ae-action);color:#04070a;font:inherit;font-size:.8rem;font-weight:700;line-height:1.3;cursor:pointer;touch-action:manipulation}
#__SLUG__-root button:hover{background:var(--ae-readout);border-color:var(--ae-readout)}
#__SLUG__-root button.secondary{border-color:var(--ae-line);background:transparent;color:var(--ae-ink)}
#__SLUG__-root button.secondary:hover{border-color:var(--ae-action);background:rgba(255,215,0,.06);color:var(--ae-action)}
#__SLUG__-root .ae-status{min-height:1.4em;margin:7px 0;color:var(--ae-secondary);font-size:.8rem;line-height:1.45}
#__SLUG__-root .ae-result{margin:11px 0 0;border:1px solid var(--ae-line);border-radius:0;background:var(--ae-panel)}
#__SLUG__-root .ae-result-label{display:block;padding:6px 10px;border-bottom:1px solid var(--ae-line);color:var(--ae-readout);font-family:var(--ae-mono);font-size:.68rem;font-weight:700;letter-spacing:.12em;line-height:1.4}
#__SLUG__-root .ae-out{margin:0;padding:12px;border:0;border-radius:0;background:transparent;color:var(--ae-ink);font-family:var(--ae-mono);font-size:.8rem;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;min-height:3em}
#__SLUG__-root .ae-note{margin:13px 0 0;color:var(--ae-muted);font-size:.75rem;line-height:1.55}
@media (max-width:520px){#__SLUG__-root .ae-grid{grid-template-columns:1fr}#__SLUG__-root .ae-wide{grid-column:1/-1}#__SLUG__-root .ae-checks{grid-template-columns:1fr}#__SLUG__-root input:not([type="checkbox"]),#__SLUG__-root select,#__SLUG__-root textarea{font-size:16px}#__SLUG__-root .ae-actions{display:grid;grid-template-columns:1fr 1fr}#__SLUG__-root .ae-actions button{width:100%}}
@media (prefers-contrast:more){#__SLUG__-root{--ae-secondary:var(--text-secondary,#d6d6d6);--ae-muted:var(--text-secondary,#d6d6d6);--ae-line:rgba(255,255,255,.55)}}
@media (prefers-reduced-motion:reduce){#__SLUG__-root *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
@media (forced-colors:active){#__SLUG__-root,#__SLUG__-root .ae-hero,#__SLUG__-root input,#__SLUG__-root select,#__SLUG__-root textarea,#__SLUG__-root .ae-check,#__SLUG__-root .ae-result{background:Canvas;color:CanvasText;border-color:CanvasText;box-shadow:none}#__SLUG__-root button{background:ButtonFace;color:ButtonText;border-color:ButtonText}#__SLUG__-root label,#__SLUG__-root .ae-result-label,#__SLUG__-root .ae-status{color:CanvasText}#__SLUG__-root input:focus,#__SLUG__-root select:focus,#__SLUG__-root textarea:focus,#__SLUG__-root button:focus-visible{outline-color:Highlight}}
"""

HELPERS = r"""
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function lines(id) { return val(id).split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function required(id, label) { var v = val(id); if (!v) throw new Error(label + ' is required.'); return v; }
  function num(id, label, min, max, integer) {
    var raw = val(id), n = Number(raw);
    if (raw === '' || !isFinite(n)) throw new Error(label + ' is required.');
    if (min !== undefined && n < min) throw new Error(label + ' must be at least ' + min + '.');
    if (max !== undefined && n > max) throw new Error(label + ' must be at most ' + max + '.');
    if (integer && Math.floor(n) !== n) throw new Error(label + ' must be a whole number.');
    return n;
  }
  function dateValue(raw, label) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(label + ' must be a valid YYYY-MM-DD date.');
    var d = new Date(raw + 'T00:00:00Z');
    if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== raw) throw new Error(label + ' must be a valid YYYY-MM-DD date.');
    return raw;
  }
  function isoDate(id, label) { return dateValue(required(id, label), label); }
  function addDays(raw, days) {
    var d = new Date(raw + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }
  function addYears(raw, years) {
    var d = new Date(raw + 'T00:00:00Z'), month = d.getUTCMonth();
    d.setUTCFullYear(d.getUTCFullYear() + years);
    if (d.getUTCMonth() !== month) d.setUTCDate(0);
    return d.toISOString().slice(0, 10);
  }
  function clock(minutes) {
    var h = Math.floor(minutes / 60), m = minutes % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }
  function money(n) { return (Math.round((n + Number.EPSILON) * 100) / 100).toFixed(2); }
  function records(id, label) {
    var raw = lines(id);
    if (!raw.length) throw new Error('Add at least one ' + label + ' row.');
    return raw.map(function (row) { return row.split('|').map(function (s) { return s.trim(); }); });
  }
  function table(id, label, minFields) {
    return records(id, label).map(function (p, i) {
      var missing = p.slice(0, minFields).some(function (s) { return !s; });
      if (p.length < minFields || missing) throw new Error('Check ' + label + ' row ' + (i + 1) + ': expected at least ' + minFields + ' pipe-separated fields.');
      return p;
    });
  }
  function output(text) { var e = $('OUT'); if (e) e.textContent = text || ''; }
  function joinLines(items) { return items.join(String.fromCharCode(10)); }
  function copyOutput() {
    var e = $('OUT'), text = e ? e.textContent : '';
    if (!text) { status('Build the report first.'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (document.getElementById('__SLUG__-root')) status('Copied locally. Review it before sharing.');
      }, function () {
        if (document.getElementById('__SLUG__-root')) status('Clipboard unavailable; select and copy the report.');
      });
    } else { status('Clipboard unavailable; select and copy the report.'); }
  }
  function downloadOutput() {
    var e = $('OUT'), text = e ? e.textContent : '';
    if (!text) { status('Build the report first.'); return; }
    try {
      var url = URL.createObjectURL(new Blob([text], {type: 'text/plain;charset=utf-8'}));
      var a = document.createElement('a'); a.href = url; a.download = '__SLUG__-report.txt';
      root.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      status('Download created locally. Review it before sharing.');
    } catch (e) { status('Download unavailable; select and copy the report.'); }
  }
  function clearWorkspace() {
    var controls = root.querySelectorAll('input,textarea,select');
    controls.forEach(function (e) {
      if (e.type === 'checkbox') e.checked = e.getAttribute('data-default-checked') === 'true';
      else if (e.hasAttribute('data-default-value')) e.value = e.getAttribute('data-default-value');
      else e.value = '';
    });
    output(''); status('Reset to the starting values. Nothing was saved elsewhere.');
  }
  function wire(build) {
    root.querySelectorAll('input,textarea,select').forEach(function (e) {
      if (e.type === 'checkbox') e.setAttribute('data-default-checked', e.checked ? 'true' : 'false');
      else e.setAttribute('data-default-value', e.value);
    });
    function run() {
      try { var result = build(); if (typeof result === 'string') output(result); status('Updated locally. Nothing was uploaded.'); return result; }
      catch (e) { output(''); status(e && e.message ? e.message : 'Check the entries and try again.'); return ''; }
    }
    var b = $('BUILD'); if (b) b.addEventListener('click', run);
    var c = $('COPY'); if (c) c.addEventListener('click', copyOutput);
    var d = $('DOWNLOAD'); if (d) d.addEventListener('click', downloadOutput);
    var x = $('CLEAR'); if (x) x.addEventListener('click', clearWorkspace);
    run();
  }
"""


def ids(text, slug):
    text = re.sub(r'id="([A-Z][A-Z0-9_]*)"', lambda m: 'id="' + slug + '-' + m.group(1) + '"', text)
    text = re.sub(r'for="([A-Z][A-Z0-9_]*)"', lambda m: 'for="' + slug + '-' + m.group(1) + '"', text)
    text = re.sub(r'aria-controls="([A-Z][A-Z0-9_]*)"', lambda m: 'aria-controls="' + slug + '-' + m.group(1) + '"', text)
    return text


def field(label, name, value='', kind='text', placeholder='', minimum=None, maximum=None, step=None, wide=False):
    cls = 'ae-field ae-wide' if wide else 'ae-field'
    attrs = ''
    if placeholder:
        attrs += f' placeholder="{html.escape(placeholder, quote=True)}"'
    if value != '':
        attrs += f' value="{html.escape(str(value), quote=True)}"'
    if kind == 'number':
        attrs += ' type="number" inputmode="decimal"'
        if minimum is not None:
            attrs += f' min="{minimum}"'
        if maximum is not None:
            attrs += f' max="{maximum}"'
        if step is not None:
            attrs += f' step="{step}"'
    else:
        attrs += f' type="{html.escape(kind, quote=True)}"'
    attrs += ' maxlength="500"' if kind == 'text' else ''
    return f'<div class="{cls}"><label for="{name}">{html.escape(label)}</label><input id="{name}"{attrs}></div>'


def area(label, name, value='', placeholder='', rows=4, wide=True):
    cls = 'ae-field ae-wide' if wide else 'ae-field'
    ph = f' placeholder="{html.escape(placeholder, quote=True)}"' if placeholder else ''
    return f'<div class="{cls}"><label for="{name}">{html.escape(label)}</label><textarea id="{name}" rows="{rows}" maxlength="12000"{ph}>{html.escape(value)}</textarea></div>'


def choose(label, name, options, selected=0):
    opts = []
    for i, option in enumerate(options):
        value, text = option if isinstance(option, tuple) else (option, option)
        chosen = ' selected' if i == selected else ''
        opts.append(f'<option value="{html.escape(str(value), quote=True)}"{chosen}>{html.escape(str(text))}</option>')
    return f'<div class="ae-field"><label for="{name}">{html.escape(label)}</label><select id="{name}">' + ''.join(opts) + '</select></div>'


def check(name, label, checked=False):
    chosen = ' checked' if checked else ''
    return f'<label class="ae-check" for="{name}"><input id="{name}" type="checkbox"{chosen}><span>{html.escape(label)}</span></label>'


def checks(items, checked=False):
    return '<div class="ae-checks">' + ''.join(check('C' + str(i + 1), label, checked) for i, label in enumerate(items)) + '</div>'


def hero(title, text):
    return f'<div class="ae-hero"><strong>{html.escape(title)}</strong><span>{html.escape(text)}</span></div>'


def actions(label='Build report'):
    return (f'<div class="ae-actions"><button type="button" id="BUILD" aria-controls="OUT">{html.escape(label)}</button>'
            '<button type="button" id="COPY" class="secondary" aria-controls="OUT">Copy report</button>'
            '<button type="button" id="DOWNLOAD" class="secondary" aria-controls="OUT">Download .txt</button>'
            '<button type="button" id="CLEAR" class="secondary" aria-controls="OUT">Reset page</button></div>'
            '<p id="STATUS" class="ae-status" role="status" aria-live="polite"></p>'
            '<div class="ae-result"><span class="ae-result-label" aria-hidden="true">RESULT</span>'
            '<pre id="OUT" class="ae-out" tabindex="0" role="region" aria-label="Generated result"></pre></div>')


LEGAL_NOTE = 'Offline legal-operations planning aid, not legal advice or a determination of validity, privilege or compliance. Use synthetic or appropriately authorised information and have a qualified professional review the result.'
SECURITY_NOTE = 'Offline defensive-security planning aid. Use synthetic or authorised information; do not enter credentials, secrets or exploit instructions. Validate the result with your security team.'


def note(text):
    return f'<p class="ae-note">{html.escape(text)}</p>'


def card(slug, title, desc, body, action_html, js, caveat=LEGAL_NOTE):
    body = ids(body, slug)
    action_html = ids(action_html, slug)
    css = BASE_CSS.replace('__SLUG__', slug)
    helpers = HELPERS.replace('__SLUG__', slug)
    source = f'''<!-- added: {ADDED} -->
<h2 id="{slug}-title">{html.escape(title)}</h2>
<div id="{slug}-root">
<p id="{slug}-desc" class="desc">{html.escape(desc)}</p>
{body}
{action_html}
{note(caveat)}
<style>{css}</style>
<script>
(function () {{
  'use strict';
  var root = document.getElementById('{slug}-root');
  if (!root || root.getAttribute('data-ready') === 'true') return;
  root.setAttribute('data-ready', 'true');
  var $ = function (id) {{ return root.querySelector('#{slug}-' + id); }};
  var STATUS = $('STATUS');
  function status(msg) {{ if (STATUS) STATUS.textContent = msg || ''; }}
{helpers}
{js}
  var started = false;
  function start() {{
    if (started || !document.getElementById('{slug}-root')) return;
    started = true;
    wire(build);
  }}
  if (document.readyState === 'loading') {{ document.addEventListener('DOMContentLoaded', start, {{ once: true }}); }} else {{ start(); }}
}})();
</script>
</div>
'''
    with open(os.path.join(OUT, slug + '.html'), 'w', encoding='utf-8') as f:
        f.write(source)
    print('wrote', slug)


# 21 — contract clause cross-reference checker.
card(
    'contract-clause-cross-reference-checker', 'Contract Clause Cross-Reference Checker',
    'Map clause references and flag missing targets, self-references and duplicate clause IDs.',
    hero('Trace every reference before review.', 'One row per clause: clause_id | title | referenced clause IDs. Separate references with commas; use — for none.') +
    area('Clauses and references', 'CLAUSES',
         '1.1 | Payment | 1.2\n1.2 | Confidentiality | 1.1, 1.3\n1.3 | Termination | —', rows=6),
    actions('Check clause references'),
    r"""
  function build() {
    var rows = table('CLAUSES', 'clause', 3), ids = Object.create(null), missing = [], self = [], out = ['CONTRACT CLAUSE CROSS-REFERENCE CHECK', 'Clauses reviewed: ' + rows.length, ''];
    rows.forEach(function (p) {
      var id = p[0];
      if (ids[id]) throw new Error('Duplicate clause ID: ' + id + '.');
      ids[id] = true;
    });
    rows.forEach(function (p) {
      var refs = p[2] === '—' || p[2] === '-' ? [] : p[2].split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      refs.forEach(function (ref) {
        if (ref === p[0]) self.push(p[0] + ' → ' + ref);
        else if (!ids[ref]) missing.push(p[0] + ' → ' + ref);
      });
      out.push(p[0] + ' | ' + p[1] + ' | references: ' + (refs.length ? refs.join(', ') : 'none'));
    });
    out.push('', missing.length ? 'MISSING TARGETS\n' + missing.map(function (s) { return '- ' + s; }).join('\n') : 'All named reference targets are present.');
    out.push('', self.length ? 'SELF-REFERENCES\n' + self.map(function (s) { return '- ' + s; }).join('\n') : 'No self-references detected.');
    out.push('', 'Review the contract text and cross-references with a qualified professional.');
    return joinLines(out);
  }
""")

# 22 — court bundle pagination planner.
card(
    'court-bundle-pagination-planner', 'Court Bundle Pagination Planner',
    'Calculate continuous start and end pages for a synthetic court bundle and check page totals.',
    hero('Give every bundle item a page range.', 'One row per item: item | page_count. Page counts must be positive whole numbers.') +
    '<div class="ae-grid">' + field('First page', 'START_PAGE', '1', 'number', minimum=1, step=1) + '</div>' +
    area('Bundle items', 'ITEMS', 'Cover sheet | 2\nWitness statement | 12\nExhibit A | 8', rows=6),
    actions('Calculate bundle pagination'),
    r"""
  function build() {
    var start = num('START_PAGE', 'First page', 1, undefined, true), rows = table('ITEMS', 'bundle item', 2), cursor = start, total = 0, out = ['COURT BUNDLE PAGINATION PLAN', 'First page: ' + start, ''];
    rows.forEach(function (p, i) {
      var pages = Number(p[1]);
      if (!isFinite(pages) || pages < 1 || Math.floor(pages) !== pages) throw new Error('Page count must be a positive whole number on row ' + (i + 1) + '.');
      var end = cursor + pages - 1;
      out.push(p[0] + ' | ' + cursor + '–' + end + ' | ' + pages + ' pages');
      cursor = end + 1; total += pages;
    });
    out.push('', 'Total bundle pages: ' + total, 'Last page: ' + (cursor - 1), '', 'Confirm bundle order, exhibit labels and pagination against the court’s requirements.');
    return joinLines(out);
  }
""", LEGAL_NOTE)

# 23 — legal citation format checker.
card(
    'legal-citation-format-checker', 'Legal Citation Format Checker',
    'Check that citation rows contain the basic fields needed for professional review.',
    hero('Check completeness, not legal validity.', 'One row per citation: type | citation | year | court_or_issuer. Types: case, statute, regulation or contract.') +
    area('Citation records', 'CITATIONS',
         'case | Smith v Jones | 2024 | EWCA Civ\nstatute | Consumer Rights Act 2015 | 2015 | UK Parliament', rows=6),
    actions('Check citation fields'),
    r"""
  function build() {
    var rows = table('CITATIONS', 'citation', 3), allowed = ['case', 'statute', 'regulation', 'contract'], seen = Object.create(null), issues = [], out = ['LEGAL CITATION FIELD CHECK', 'Citations reviewed: ' + rows.length, ''];
    rows.forEach(function (p, i) {
      var type = p[0].toLowerCase(), year = Number(p[2]), key = p[1].toLowerCase();
      if (allowed.indexOf(type) < 0) issues.push('Row ' + (i + 1) + ': unsupported type ' + p[0] + '.');
      if (!/^\d{4}$/.test(p[2]) || year < 1000 || year > 2100) issues.push('Row ' + (i + 1) + ': year must be four digits between 1000 and 2100.');
      if (!p[3]) issues.push('Row ' + (i + 1) + ': court or issuer is required.');
      if (seen[key]) issues.push('Duplicate citation: ' + p[1] + '.'); else seen[key] = true;
      out.push(type + ' | ' + p[1] + ' | ' + p[2] + ' | ' + (p[3] || 'missing issuer'));
    });
    out.push('', issues.length ? 'REVIEW\n' + issues.map(function (s) { return '- ' + s; }).join('\n') : 'No basic field issues detected.');
    out.push('', 'This checks row completeness only. Confirm the required citation style and authority with a qualified professional.');
    return joinLines(out);
  }
""", LEGAL_NOTE)

# 24 — conflict-of-interest disclosure worksheet.
card(
    'conflict-of-interest-disclosure-worksheet', 'Conflict-of-Interest Disclosure Worksheet',
    'Record relationships, interests and mitigation actions while keeping open reviews visible.',
    hero('Make the disclosure and the next step visible.', 'One row per person: person | relationship_or_interest | mitigation. Leave mitigation blank if review is still open.') +
    area('Disclosures', 'DISCLOSURES',
         'A. Reviewer | Business partner | Recuse from the decision\nB. Chair | Personal financial interest | ', rows=6),
    actions('Prepare disclosure worksheet'),
    r"""
  function build() {
    var rows = table('DISCLOSURES', 'disclosure', 2), seen = Object.create(null), open = [], out = ['CONFLICT-OF-INTEREST DISCLOSURE WORKSHEET', 'People reviewed: ' + rows.length, ''];
    rows.forEach(function (p) {
      var key = p[0].toLowerCase();
      if (seen[key]) throw new Error('Duplicate person: ' + p[0] + '.');
      seen[key] = true;
      var mitigation = p[2] || '';
      if (!mitigation) open.push(p[0]);
      out.push(p[0] + ' | ' + p[1] + ' | mitigation: ' + (mitigation || 'OPEN'));
    });
    out.push('', open.length ? 'OPEN MITIGATION / REVIEW\n' + open.map(function (s) { return '- ' + s; }).join('\n') : 'Every row has a mitigation action recorded.');
    out.push('', 'Record the authorised reviewer and decision separately. This worksheet does not decide whether a conflict exists.');
    return joinLines(out);
  }
""", LEGAL_NOTE)

# 25 — legal hold scope recorder.
card(
    'legal-hold-scope-recorder', 'Legal Hold Scope Recorder',
    'Record custodians, systems, date range and reason for a synthetic legal hold scope.',
    hero('Define the hold before changing any data.', 'One row per custodian: custodian | systems. Leave systems blank to flag a scope question.') +
    '<div class="ae-grid">' + field('Matter', 'MATTER', 'Synthetic matter 2026-01') + field('Reason', 'REASON', 'Synthetic litigation hold') +
    field('Start date', 'START_DATE', '2026-01-01', 'date') + field('End date', 'END_DATE', '2026-12-31', 'date') + '</div>' +
    area('Custodians and systems', 'CUSTODIANS', 'Alice | Email, Drive\nBob | Email\nCarol | ', rows=6),
    actions('Record hold scope'),
    r"""
  function build() {
    var matter = required('MATTER', 'Matter'), reason = required('REASON', 'Reason');
    var start = isoDate('START_DATE', 'Start date'), end = isoDate('END_DATE', 'End date');
    if (end < start) throw new Error('End date cannot be before the start date.');
    var rows = table('CUSTODIANS', 'custodian', 1), missingSystems = [], out = ['LEGAL HOLD SCOPE RECORD', 'Matter: ' + matter, 'Reason: ' + reason, 'Date range: ' + start + ' to ' + end, ''];
    rows.forEach(function (p) {
      var systems = p[1] || '';
      if (!systems) missingSystems.push(p[0]);
      out.push(p[0] + ' | systems: ' + (systems || 'NOT RECORDED'));
    });
    out.push('', missingSystems.length ? 'SCOPE QUESTIONS\n' + missingSystems.map(function (s) { return '- Confirm systems for ' + s + '.'; }).join('\n') : 'Every custodian has systems recorded.');
    out.push('', 'Confirm the authorised hold, custodians, systems and date range before preserving or changing information.');
    return joinLines(out);
  }
""", LEGAL_NOTE)

# 26 — legal document retention schedule planner.
card(
    'legal-document-retention-schedule-planner', 'Legal Document Retention Schedule Planner',
    'Calculate review dates from retention periods and keep legal holds ahead of disposal.',
    hero('Calculate review dates, not automatic disposal.', 'One row per document type: document_type | retention_years | trigger_date | legal_hold yes/no.') +
    '<div class="ae-grid">' + field('As-of date', 'AS_OF', '2026-12-23', 'date') + '</div>' +
    area('Retention records', 'DOCUMENTS', 'Contracts | 7 | 2019-12-31 | no\nCorrespondence | 2 | 2024-06-30 | yes', rows=6),
    actions('Calculate retention reviews'),
    r"""
  function build() {
    var asOf = isoDate('AS_OF', 'As-of date'), rows = table('DOCUMENTS', 'retention', 4), out = ['LEGAL DOCUMENT RETENTION SCHEDULE', 'As of: ' + asOf, ''];
    rows.forEach(function (p, i) {
      var years = Number(p[1]), hold = p[3].toLowerCase(), trigger = dateValue(p[2], 'Trigger date on row ' + (i + 1));
      if (!isFinite(years) || years < 0 || Math.floor(years) !== years) throw new Error('Retention years must be a non-negative whole number on row ' + (i + 1) + '.');
      if (!/^(yes|no)$/i.test(p[3])) throw new Error('Use yes or no for legal hold on row ' + (i + 1) + '.');
      var review = addYears(trigger, years), state = hold === 'yes' ? 'LEGAL HOLD — RETAIN' : (review < asOf ? 'REVIEW OVERDUE' : 'scheduled review');
      out.push(p[0] + ' | review ' + review + ' | trigger date: ' + trigger + ' | ' + state);
    });
    out.push('', 'A legal hold overrides scheduled disposal. Confirm the retention policy, trigger and authorised release with a qualified professional.');
    return joinLines(out);
  }
""", LEGAL_NOTE)

# 27 — matter budget and time-entry reconciliation.
card(
    'matter-budget-time-entry-reconciliation', 'Matter Budget & Time-Entry Reconciliation',
    'Reconcile time entries against a matter budget and flag over-budget or duplicate entries.',
    hero('Reconcile hours, rates and remaining budget.', 'One row per entry: date | person | hours | rate. Amounts use the same currency as the budget.') +
    '<div class="ae-grid">' + field('Matter budget', 'BUDGET', '1000', 'number', minimum=0, step='0.01') + '</div>' +
    area('Time entries', 'ENTRIES', '2026-12-01 | Alice | 2 | 100\n2026-12-02 | Bob | 1.5 | 100', rows=6),
    actions('Reconcile matter budget'),
    r"""
  function build() {
    var budget = num('BUDGET', 'Matter budget', 0), rows = table('ENTRIES', 'time entry', 4), seen = Object.create(null), duplicates = [], total = 0, out = ['MATTER BUDGET & TIME-ENTRY RECONCILIATION', 'Budget: ' + money(budget), ''];
    rows.forEach(function (p, i) {
      var date = dateValue(p[0], 'Time entry date on row ' + (i + 1));
      var hours = Number(p[2]), rate = Number(p[3]);
      if (!isFinite(hours) || hours <= 0 || !isFinite(rate) || rate < 0) throw new Error('Use positive hours and a non-negative rate on row ' + (i + 1) + '.');
      var amount = hours * rate, key = [date, p[1], p[2], p[3]].join('|').toLowerCase();
      if (seen[key]) duplicates.push(p[1] + ' on ' + date); else seen[key] = true;
      total += amount;
      out.push(date + ' | ' + p[1] + ' | ' + hours + ' h × ' + money(rate) + ' = ' + money(amount));
    });
    total = Math.round((total + Number.EPSILON) * 100) / 100;
    var remaining = Math.round((budget - total) * 100) / 100;
    out.push('', 'Total entered: ' + money(total), 'Remaining: ' + money(remaining), remaining < 0 ? 'OVER BUDGET by ' + money(Math.abs(remaining)) : 'Within the entered budget.');
    out.push('', duplicates.length ? 'POSSIBLE DUPLICATES\n' + duplicates.map(function (s) { return '- ' + s; }).join('\n') : 'No exact duplicate entries detected.');
    out.push('', 'Reconcile against approved time records and matter instructions before invoicing.');
    return joinLines(out);
  }
""", LEGAL_NOTE)

# 28 — signature and execution completeness checker.
card(
    'signature-completeness-checker', 'Signature & Execution Completeness Checker',
    'Track required signatures, dates and witness fields without treating the checklist as legal validation.',
    hero('Make missing execution steps visible.', 'One row per signatory: name | requirement | status | signed_date | witness_required yes/no | witness_or_notary. Status: signed, pending or not required.') +
    '<div class="ae-grid">' + field('Document', 'DOCUMENT', 'Synthetic agreement') + '</div>' +
    area('Signatories', 'SIGNATORIES',
         'Alice | required | signed | 2026-12-01 | no |\nBob | required | pending |  | yes |', rows=6),
    actions('Check execution completeness'),
    r"""
  function build() {
    var documentName = required('DOCUMENT', 'Document'), rows = table('SIGNATORIES', 'signatory', 3), issues = [], out = ['SIGNATURE & EXECUTION COMPLETENESS CHECK', 'Document: ' + documentName, ''];
    rows.forEach(function (p) {
      var name = p[0], requirement = p[1].toLowerCase(), status = p[2].toLowerCase(), signed = p[3] || '', witnessRequired = (p[4] || '').toLowerCase(), witness = p[5] || '';
      if (!/^(required|optional|not required)$/.test(requirement)) issues.push(name + ': unsupported requirement ' + p[1] + '.');
      if (!/^(signed|pending|not required)$/.test(status)) issues.push(name + ': unsupported status ' + p[2] + '.');
      if (!/^(yes|no)$/.test(witnessRequired)) issues.push(name + ': witness_required must be yes or no.');
      if (requirement === 'required' && status !== 'signed') issues.push(name + ': required signature is not signed.');
      if (status === 'signed' && !signed) issues.push(name + ': signed date is missing.');
      if (status === 'signed' && signed) {
        try { dateValue(signed, name + ': signed date'); }
        catch (e) { issues.push(e.message); }
      }
      if (witnessRequired === 'yes' && !witness) issues.push(name + ': witness or notary is missing.');
      out.push(name + ' | ' + requirement + ' | ' + status + ' | date: ' + (signed || 'missing') + ' | witness required: ' + (witnessRequired || 'missing') + ' | witness: ' + (witness || 'not recorded'));
    });
    out.push('', issues.length ? 'EXECUTION REVIEW\n' + issues.map(function (s) { return '- ' + s; }).join('\n') : 'No basic execution fields are missing.');
    out.push('', 'Confirm signing authority, witnesses and execution formalities with a qualified professional.');
    return joinLines(out);
  }
""", LEGAL_NOTE)

# 29 — legal document version supersession checker.
card(
    'legal-document-version-supersession-checker', 'Legal Document Version Supersession Checker',
    'Trace version supersession links, identify current versions and detect missing targets or cycles.',
    hero('Find the current version without losing the trail.', 'One row per version: version | date | supersedes. Use — when a version has no predecessor.') +
    area('Document versions', 'VERSIONS', 'v1 | 2026-01-01 | —\nv2 | 2026-02-01 | v1\nv3 | 2026-03-01 | v2', rows=6),
    actions('Check version supersession'),
    r"""
  function build() {
    var rows = table('VERSIONS', 'version', 3), nodes = Object.create(null), edges = Object.create(null), superseded = Object.create(null), state = Object.create(null), cycles = [], missing = [], out = ['LEGAL DOCUMENT VERSION SUPERSESSION CHECK', 'Versions reviewed: ' + rows.length, ''];
    rows.forEach(function (p) {
      var id = p[0];
      if (nodes[id]) throw new Error('Duplicate version: ' + id + '.');
      dateValue(p[1], 'Version date for ' + id);
      nodes[id] = p[1]; edges[id] = p[2] === '—' || p[2] === '-' || !p[2] ? [] : [p[2]];
    });
    Object.keys(edges).forEach(function (id) {
      edges[id].forEach(function (target) {
        if (target === id) cycles.push(id + ' → ' + target);
        else if (!nodes[target]) missing.push(id + ' → ' + target);
        else superseded[target] = true;
      });
    });
    function visit(id, path) {
      if (state[id] === 1) { if (cycles.indexOf(path.join(' → ')) < 0) cycles.push(path.concat(id).join(' → ')); return; }
      if (state[id] === 2) return;
      state[id] = 1;
      edges[id].forEach(function (target) { if (nodes[target]) visit(target, path.concat(id)); });
      state[id] = 2;
    }
    Object.keys(nodes).forEach(function (id) { visit(id, []); });
    Object.keys(nodes).forEach(function (id) { out.push(id + ' | ' + nodes[id] + ' | supersedes: ' + (edges[id].length ? edges[id].join(', ') : 'none')); });
    var current = Object.keys(nodes).filter(function (id) { return !superseded[id]; });
    out.push('', 'Current version(s): ' + (current.length ? current.join(', ') : 'none — review the chain'));
    out.push('', missing.length ? 'MISSING SUPERSESSION TARGETS\n' + missing.map(function (s) { return '- ' + s; }).join('\n') : 'All supersession targets are present.');
    out.push('', cycles.length ? 'CIRCULAR DEPENDENCY\n' + cycles.map(function (s) { return '- ' + s; }).join('\n') : 'No circular dependency detected.');
    out.push('', 'Confirm the authoritative version and approval history with a qualified professional.');
    return joinLines(out);
  }
""", LEGAL_NOTE)

# 30 — legal privilege label consistency checker.
card(
    'legal-privilege-label-consistency-checker', 'Legal Privilege Label Consistency Checker',
    'Review privilege labels, stated bases and distribution flags without deciding privilege.',
    hero('Flag labels that need professional review.', 'One row per document: document | label | basis | distribution. Labels: privileged, not privileged or review.') +
    area('Document labels', 'DOCUMENTS',
         'Contract draft | privileged | solicitor-client | internal only\nEmail to client | not privileged | — | external', rows=6),
    actions('Check privilege labels'),
    r"""
  function build() {
    var rows = table('DOCUMENTS', 'document', 4), seen = Object.create(null), issues = [], out = ['LEGAL PRIVILEGE LABEL CONSISTENCY CHECK', 'Documents reviewed: ' + rows.length, ''];
    rows.forEach(function (p, i) {
      var label = p[1].toLowerCase(), basis = p[2], distribution = p[3], key = p[0].toLowerCase();
      if (['privileged', 'not privileged', 'review'].indexOf(label) < 0) issues.push('Row ' + (i + 1) + ': unsupported label ' + p[1] + '.');
      if ((label === 'privileged' || label === 'review') && (!basis || basis === '—')) issues.push(p[0] + ': privilege basis is missing.');
      if ((label === 'privileged' || label === 'review') && /external/i.test(distribution)) issues.push(p[0] + ': external distribution requires review.');
      if (seen[key]) issues.push('Duplicate document: ' + p[0] + '.'); else seen[key] = true;
      out.push(p[0] + ' | ' + label + ' | basis: ' + (basis || 'missing') + ' | distribution: ' + distribution);
    });
    out.push('', issues.length ? 'PROFESSIONAL REVIEW\n' + issues.map(function (s) { return '- ' + s; }).join('\n') : 'No basic label consistency flags detected.');
    out.push('', 'A label alone does not establish privilege. Confirm basis, recipients and distribution with a qualified professional.');
    return joinLines(out);
  }
""", LEGAL_NOTE)

# 31 — security incident tabletop facilitator.
card(
    'security-incident-tabletop-facilitator', 'Security Incident Tabletop Facilitator',
    'Build a synthetic incident exercise timeline with objectives, injects and evidence prompts.',
    hero('Run a discussion, not a live attack.', 'One row per inject: elapsed_time | discussion_prompt. Use synthetic scenarios only.') +
    '<div class="ae-grid">' + field('Scenario', 'SCENARIO', 'Synthetic ransomware tabletop') + field('Participants', 'PARTICIPANTS', 'Security lead, IT, communications') + '</div>' +
    area('Objectives', 'OBJECTIVES', 'Test decision making\nRecord evidence', rows=4) +
    area('Injects', 'INJECTS', 'Hour 0 | Initial alert\nHour 30 | Containment decision', rows=5),
    actions('Build tabletop exercise'),
    r"""
  function build() {
    var scenario = required('SCENARIO', 'Scenario'), participants = required('PARTICIPANTS', 'Participants');
    var objectives = lines('OBJECTIVES'), injects = table('INJECTS', 'inject', 2);
    if (!objectives.length) throw new Error('Add at least one objective.');
    var out = ['SECURITY INCIDENT TABLETOP FACILITATOR', 'Scenario: ' + scenario, 'Participants: ' + participants, '', 'OBJECTIVES'];
    objectives.forEach(function (s, i) { out.push((i + 1) + '. ' + s); });
    out.push('', 'INJECT TIMELINE');
    injects.forEach(function (p) { out.push(p[0] + ' | ' + p[1]); });
    out.push('', 'EVIDENCE TO CAPTURE', '- Decisions, timestamps and owners', '- Communications and approvals', '- Actions taken and unresolved questions', '', 'Use a synthetic scenario and a facilitated debrief. Do not perform live testing without authorisation.');
    return joinLines(out);
  }
""", SECURITY_NOTE)

# 32 — security awareness lesson planner.
card(
    'security-awareness-lesson-planner', 'Security Awareness Lesson Planner',
    'Build a timed security-awareness lesson and check that topic durations match the session.',
    hero('Make the session fit the available time.', 'One row per topic: topic | minutes. Topic durations must add up to the session length.') +
    '<div class="ae-grid">' + field('Audience', 'AUDIENCE', 'All staff') + field('Session minutes', 'MINUTES', '45', 'number', minimum=5, maximum=480, step=5) + '</div>' +
    area('Topics and durations', 'TOPICS', 'Phishing | 15\nPasswords | 15\nIncident reporting | 15', rows=5) +
    area('Assessment prompt', 'ASSESSMENT', 'What should you do if you spot a suspicious email?', rows=3),
    actions('Build awareness lesson'),
    r"""
  function build() {
    var audience = required('AUDIENCE', 'Audience'), minutes = num('MINUTES', 'Session minutes', 5, 480, true), rows = table('TOPICS', 'topic', 2), assessment = required('ASSESSMENT', 'Assessment prompt'), cursor = 0, total = 0, out = ['SECURITY AWARENESS LESSON PLAN', 'Audience: ' + audience, 'Session length: ' + minutes + ' minutes', ''];
    rows.forEach(function (p, i) {
      var duration = Number(p[1]);
      if (!isFinite(duration) || duration <= 0) throw new Error('Topic duration must be positive on row ' + (i + 1) + '.');
      var end = cursor + duration;
      out.push(p[0] + ' | ' + clock(cursor) + '–' + clock(end) + ' | ' + duration + ' minutes');
      cursor = end; total += duration;
    });
    out.push('', 'Scheduled time: ' + total + ' minutes', total === minutes ? 'Topic durations match the session.' : 'REVIEW: topic durations do not match the session length.', '', 'ASSESSMENT', assessment, '', 'Use a synthetic example and record questions for follow-up.');
    return joinLines(out);
  }
""", SECURITY_NOTE)

# 33 — security asset ownership and criticality register.
card(
    'security-asset-ownership-criticality-register', 'Security Asset Ownership & Criticality Register',
    'Register asset owners, criticality and data classification while flagging ownership gaps.',
    hero('Every critical asset needs an owner.', 'One row per asset: asset | owner | criticality | data_class | dependencies. Criticality: low, medium, high or critical.') +
    area('Asset register', 'ASSETS',
         'Email platform | IT Operations | high | confidential | MFA provider\nLaptop fleet | Endpoint team | medium | internal | MDM', rows=6),
    actions('Review asset register'),
    r"""
  function build() {
    var rows = records('ASSETS', 'asset'), allowed = ['low', 'medium', 'high', 'critical'], unowned = [], high = [], out = ['SECURITY ASSET OWNERSHIP & CRITICALITY REGISTER', 'Assets reviewed: ' + rows.length, ''];
    rows.forEach(function (p, i) {
      var criticality = (p[2] || '').toLowerCase(), dataClass = p[3] || '';
      if (!p[0]) throw new Error('Asset name is required on row ' + (i + 1) + '.');
      if (!dataClass) throw new Error('Data class is required for ' + p[0] + '.');
      if (allowed.indexOf(criticality) < 0) throw new Error('Use low, medium, high or critical for ' + p[0] + '.');
      if (!p[1]) unowned.push(p[0]);
      if (criticality === 'high' || criticality === 'critical') high.push(p[0] + ' (' + criticality + ')');
      out.push(p[0] + ' | owner: ' + (p[1] || 'UNASSIGNED') + ' | ' + criticality + ' | data: ' + dataClass + ' | dependencies: ' + (p[4] || 'not recorded'));
    });
    out.push('', 'Unowned assets: ' + (unowned.length ? unowned.join(', ') : 'none'));
    out.push('High/critical assets: ' + (high.length ? high.join(', ') : 'none'));
    out.push('', 'Confirm ownership, dependencies and data classification with the asset owner and security team.');
    return joinLines(out);
  }
""", SECURITY_NOTE)

# 34 — security patch exception register.
card(
    'security-patch-exception-register', 'Security Patch Exception Register',
    'Track patch exceptions, expiry dates and compensating controls without replacing a vulnerability scan.',
    hero('Make expired exceptions visible.', 'One row per exception: asset | vulnerability | risk | expiry | compensating_controls. Risk: low, medium, high or critical.') +
    '<div class="ae-grid">' + field('As-of date', 'AS_OF', '2026-12-23', 'date') + '</div>' +
    area('Patch exceptions', 'EXCEPTIONS',
         'Server A | CVE-2026-0001 | high | 2026-12-31 | Isolated network\nServer B | CVE-2026-0002 | medium | 2026-11-30 | MFA', rows=6),
    actions('Review patch exceptions'),
    r"""
  function build() {
    var asOf = isoDate('AS_OF', 'As-of date'), rows = table('EXCEPTIONS', 'exception', 4), allowed = ['low', 'medium', 'high', 'critical'], issues = [], out = ['SECURITY PATCH EXCEPTION REGISTER', 'As of: ' + asOf, ''];
    rows.forEach(function (p, i) {
      var risk = p[2].toLowerCase(), expiry = p[3], controls = p[4] || '';
      if (allowed.indexOf(risk) < 0) throw new Error('Use low, medium, high or critical on row ' + (i + 1) + '.');
      dateValue(expiry, 'Expiry date on row ' + (i + 1));
      var state = expiry < asOf ? 'EXPIRED' : (expiry <= addDays(asOf, 30) ? 'EXPIRES WITHIN 30 DAYS' : 'ACTIVE');
      if (state === 'EXPIRED') issues.push(p[0] + ': exception expired ' + expiry + '.');
      if (!controls) issues.push(p[0] + ': compensating control is missing.');
      out.push(p[0] + ' | ' + p[1] + ' | ' + risk + ' | expiry ' + expiry + ' | ' + state + ' | controls: ' + (controls || 'MISSING'));
    });
    out.push('', issues.length ? 'REVIEW\n' + issues.map(function (s) { return '- ' + s; }).join('\n') : 'No expiry or control gaps detected.');
    out.push('', 'Exceptions require an owner, approval and review date. This register is not a vulnerability scan.');
    return joinLines(out);
  }
""", SECURITY_NOTE)

# 35 — vulnerability remediation rollout planner.
card(
    'vulnerability-remediation-rollout-planner', 'Vulnerability Remediation Rollout Planner',
    'Prioritise remediation by severity and target date, then group work into rollout waves.',
    hero('Sequence remediation by risk and ownership.', 'One row per vulnerability: vulnerability | severity | asset_count | target_date | owner.') +
    '<div class="ae-grid">' + field('As-of date', 'AS_OF', '2026-12-23', 'date') + '</div>' +
    area('Remediation items', 'VULNERABILITIES',
         'CVE-2026-0001 | critical | 2 | 2026-12-30 | Security team\nCVE-2026-0002 | medium | 1 | 2027-01-15 | IT team', rows=6),
    actions('Build remediation rollout'),
    r"""
  function build() {
    var asOf = isoDate('AS_OF', 'As-of date'), rows = table('VULNERABILITIES', 'vulnerability', 5), rank = {critical: 4, high: 3, medium: 2, low: 1}, totalAssets = 0, out = ['VULNERABILITY REMEDIATION ROLLOUT', 'As of: ' + asOf, ''];
    rows.forEach(function (p, i) {
      var severity = p[1].toLowerCase(), assets = Number(p[2]);
      if (!rank[severity]) throw new Error('Use low, medium, high or critical on row ' + (i + 1) + '.');
      if (!isFinite(assets) || assets < 1 || Math.floor(assets) !== assets) throw new Error('Asset count must be a positive whole number on row ' + (i + 1) + '.');
      dateValue(p[3], 'Target date on row ' + (i + 1));
      if (!p[4]) throw new Error('Owner is required on row ' + (i + 1) + '.');
      p.push(rank[severity]); totalAssets += assets;
    });
    rows.sort(function (a, b) { return b[5] - a[5] || a[3].localeCompare(b[3]); });
    rows.forEach(function (p) {
      var wave = p[5] >= 3 ? 1 : (p[5] === 2 ? 2 : 3), overdue = p[3] < asOf ? ' | OVERDUE' : '';
      out.push('Wave ' + wave + ' | ' + p[0] + ' | ' + p[1] + ' | assets: ' + p[2] + ' | target: ' + p[3] + ' | owner: ' + p[4] + overdue);
    });
    out.push('', 'Total affected assets entered: ' + totalAssets, '', 'Confirm severity, asset scope and target dates with the remediation owner.');
    return joinLines(out);
  }
""", SECURITY_NOTE)

# 36 — security incident stakeholder update builder.
card(
    'security-incident-stakeholder-update-builder', 'Security Incident Stakeholder Update Builder',
    'Prepare a factual stakeholder update with known impact, actions and a next-update time.',
    hero('Separate confirmed facts from open questions.', 'Use synthetic incident details and avoid stating impact or cause until confirmed.') +
    '<div class="ae-grid">' + field('Incident', 'INCIDENT', 'Synthetic incident INC-001') + field('Audience', 'AUDIENCE', 'Customers and staff') +
    choose('Severity', 'SEVERITY', ['Critical', 'High', 'Medium', 'Low'], 1) + choose('Status', 'INCIDENT_STATUS', ['Investigating', 'Contained', 'Resolved'], 0) +
    field('Next update', 'NEXT_UPDATE', '2026-12-24', 'date') + '</div>' +
    area('Known impact', 'IMPACT', 'Service degraded; no confirmed data loss', rows=4) +
    area('Actions underway', 'ACTIONS', 'Contain affected system\nNotify support team', rows=4),
    actions('Build stakeholder update'),
    r"""
  function build() {
    var incident = required('INCIDENT', 'Incident'), audience = required('AUDIENCE', 'Audience'), impact = required('IMPACT', 'Known impact'), actionsText = required('ACTIONS', 'Actions underway'), next = isoDate('NEXT_UPDATE', 'Next update');
    return joinLines(['SECURITY INCIDENT STAKEHOLDER UPDATE', 'Incident: ' + incident, 'Severity: ' + val('SEVERITY') + ' | Status: ' + val('INCIDENT_STATUS'), 'Audience: ' + audience, '', 'KNOWN IMPACT', impact, '', 'ACTIONS UNDERWAY', actionsText, '', 'NEXT UPDATE', next, '', 'Open questions: confirm scope, cause and any affected data before making further claims.']);
  }
""", SECURITY_NOTE)

# 37 — access recertification campaign planner.
card(
    'access-recertification-campaign-planner', 'Access Recertification Campaign Planner',
    'Batch access reviews by due date and flag missing managers or stale review evidence.',
    hero('Give every access review an owner and a batch.', 'One row per user: user | role | manager | last_review. Manager may be blank to flag a campaign gap.') +
    '<div class="ae-grid">' + field('Campaign', 'CAMPAIGN', 'Q1 access review') + field('Due date', 'DUE_DATE', '2027-01-31', 'date') + field('Users per batch', 'BATCH_SIZE', '2', 'number', minimum=1, maximum=100, step=1) + '</div>' +
    area('Users and access reviews', 'USERS', 'Alice | Finance | Alice Manager | 2026-10-01\nBob | Engineering |  | 2026-09-01', rows=6),
    actions('Build recertification campaign'),
    r"""
  function build() {
    var campaign = required('CAMPAIGN', 'Campaign'), due = isoDate('DUE_DATE', 'Due date'), size = num('BATCH_SIZE', 'Users per batch', 1, 100, true), rows = records('USERS', 'user'), missingManagers = [], stale = [], out = ['ACCESS RECERTIFICATION CAMPAIGN', 'Campaign: ' + campaign, 'Due date: ' + due, 'Batch size: ' + size, ''];
    rows.forEach(function (p, i) {
      if (!p[0] || !p[1]) throw new Error('User and role are required on row ' + (i + 1) + '.');
      var lastReview = dateValue(p[3], 'Last review date on row ' + (i + 1));
      if (!p[2]) missingManagers.push(p[0]);
      if (due > addDays(lastReview, 365)) stale.push(p[0]);
      out.push(p[0] + ' | ' + p[1] + ' | manager: ' + (p[2] || 'MISSING') + ' | last review: ' + lastReview);
    });
    out.push('', 'BATCHES');
    for (var i = 0; i < rows.length; i += size) out.push('Batch ' + (Math.floor(i / size) + 1) + ' | ' + rows.slice(i, i + size).map(function (p) { return p[0]; }).join(', '));
    out.push('', 'Missing managers: ' + (missingManagers.length ? missingManagers.join(', ') : 'none'));
    out.push('Reviews over one year old at the campaign due date: ' + (stale.length ? stale.join(', ') : 'none'));
    out.push('', 'Confirm access, manager approval and evidence with the access owner.');
    return joinLines(out);
  }
""", SECURITY_NOTE)

# 38 — security control test evidence recorder.
card(
    'security-control-test-evidence-recorder', 'Security Control Test Evidence Recorder',
    'Record control test results and flag missing evidence or failed controls.',
    hero('A result needs evidence behind it.', 'One row per test: control | test_date | tester | result | evidence_reference. Result: pass, fail or not tested.') +
    area('Control tests', 'CONTROL_TESTS',
         'MFA enforcement | 2026-12-01 | Alice | pass | MFA report #42\nAccess review | 2026-11-15 | Bob | fail | ', rows=6),
    actions('Record control evidence'),
    r"""
  function build() {
    var rows = table('CONTROL_TESTS', 'control test', 4), passed = 0, failed = 0, missingEvidence = [], out = ['SECURITY CONTROL TEST EVIDENCE RECORD', 'Tests reviewed: ' + rows.length, ''];
    rows.forEach(function (p, i) {
      var result = p[3].toLowerCase(), evidence = p[4] || '';
      dateValue(p[1], 'Test date on row ' + (i + 1));
      if (['pass', 'fail', 'not tested'].indexOf(result) < 0) throw new Error('Use pass, fail or not tested on row ' + (i + 1) + '.');
      if (result === 'pass') passed++; if (result === 'fail') failed++;
      if (result !== 'not tested' && !evidence) missingEvidence.push(p[0]);
      out.push(p[0] + ' | ' + p[1] + ' | tester: ' + p[2] + ' | ' + result + ' | evidence: ' + (evidence || 'MISSING'));
    });
    out.push('', 'Passed: ' + passed + ' | Failed: ' + failed + ' | Not tested: ' + (rows.length - passed - failed));
    out.push('', missingEvidence.length ? 'EVIDENCE MISSING\n' + missingEvidence.map(function (s) { return '- ' + s; }).join('\n') : 'Every completed test has an evidence reference.');
    out.push('', 'Keep evidence references, not secrets or sensitive payloads. Confirm results with the control owner.');
    return joinLines(out);
  }
""", SECURITY_NOTE)

# 39 — vulnerability disclosure coordinator.
card(
    'security-vulnerability-disclosure-coordinator', 'Vulnerability Disclosure Coordinator',
    'Coordinate synthetic disclosure milestones and keep report handling details in one place.',
    hero('Coordinate the timeline, not the exploit details.', 'Use a synthetic report and keep technical vulnerability details in an authorised system.') +
    '<div class="ae-grid">' + field('Report', 'REPORT', 'Synthetic report VR-001') + field('Product', 'PRODUCT', 'Example product') +
    choose('Severity', 'SEVERITY', ['Critical', 'High', 'Medium', 'Low'], 1) + field('Reporter', 'REPORTER', 'Synthetic researcher') +
    field('Received date', 'RECEIVED', '2026-12-01', 'date') + field('Disclosure date', 'DISCLOSURE', '2027-01-15', 'date') +
    choose('Status', 'DISCLOSURE_STATUS', ['Triage', 'Remediation', 'Ready to disclose', 'Published'], 0) + '</div>',
    actions('Build disclosure timeline'),
    r"""
  function build() {
    var report = required('REPORT', 'Report'), product = required('PRODUCT', 'Product'), reporter = required('REPORTER', 'Reporter'), received = isoDate('RECEIVED', 'Received date'), disclosure = isoDate('DISCLOSURE', 'Disclosure date');
    if (disclosure < received) throw new Error('Disclosure date cannot be before the received date.');
    var severity = val('SEVERITY').toLowerCase(), triage = addDays(received, 1), remediation = addDays(received, (severity === 'critical' || severity === 'high') ? 7 : 14);
    return joinLines(['VULNERABILITY DISCLOSURE COORDINATION', 'Report: ' + report, 'Product: ' + product, 'Severity: ' + val('SEVERITY') + ' | Status: ' + val('DISCLOSURE_STATUS'), 'Reporter: ' + reporter, '', 'TRIAGE TARGET', triage, 'REMEDIATION TARGET', remediation, 'DISCLOSURE DATE', disclosure, '', 'Coordinate with the security, product and legal teams. Keep technical details in the authorised report system.']);
  }
""", SECURITY_NOTE)

# 40 — security metrics definition checker.
card(
    'security-metrics-definition-checker', 'Security Metrics Definition Checker',
    'Check metric formulas, owners and denominators, and calculate a simple rate for review.',
    hero('Make every metric reproducible.', 'One row per metric: metric | numerator_value | denominator_value | definition | owner | cadence.') +
    area('Metric definitions', 'METRICS',
         'Mean time to respond | 120 | 10 | Sum of response minutes divided by incident count | Security operations | Monthly\nAccess review completion | 18 | 20 | Approved reviews divided by assigned reviews | IAM team | Quarterly', rows=6),
    actions('Check metric definitions'),
    r"""
  function build() {
    var rows = table('METRICS', 'metric', 3), seen = Object.create(null), issues = [], cadences = ['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'one-off'], out = ['SECURITY METRICS DEFINITION CHECK', 'Metrics reviewed: ' + rows.length, ''];
    rows.forEach(function (p, i) {
      var numerator = Number(p[1]), denominator = Number(p[2]), key = p[0].toLowerCase(), definition = p[3] || '', owner = p[4] || '', cadence = (p[5] || '').toLowerCase();
      if (!isFinite(numerator) || numerator < 0 || !isFinite(denominator) || denominator < 0) throw new Error('Metric values must be non-negative numbers on row ' + (i + 1) + '.');
      if (!definition) issues.push(p[0] + ': definition is missing.');
      if (denominator === 0) issues.push(p[0] + ': denominator is zero; rate is undefined.');
      if (cadences.indexOf(cadence) < 0) issues.push(p[0] + ': unsupported cadence ' + (p[5] || 'missing') + '.');
      if (!owner) issues.push(p[0] + ': owner is missing.');
      if (seen[key]) issues.push('Duplicate metric: ' + p[0] + '.'); else seen[key] = true;
      out.push(p[0] + ' | rate: ' + (denominator === 0 ? 'undefined' : (numerator / denominator).toFixed(2)) + ' | ' + (definition || 'MISSING') + ' | owner: ' + (owner || 'MISSING') + ' | ' + (cadence || 'missing'));
    });
    out.push('', issues.length ? 'DEFINITION REVIEW\n' + issues.map(function (s) { return '- ' + s; }).join('\n') : 'No basic metric definition issues detected.');
    out.push('', 'Confirm the population, time window, source and owner before publishing a metric.');
    return joinLines(out);
  }
""", SECURITY_NOTE)
