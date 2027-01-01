#!/usr/bin/env python3
"""Generate ten local oncology-research operations cards.

Run: python3 scripts/generate-oncology-research-cards.py
Writes: cards/<slug>.html, ten files. MP_CARD_OUT redirects the output.

These tools organise research questions, evidence, methods and handoffs. They
do not search literature, diagnose patients, recommend treatment, or predict
that a cure exists. Every card asks for human review and appropriate oversight.
"""
import html
import os
import re

OUT = os.environ.get('MP_CARD_OUT') or os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'cards')
ADDED = '2026-12-23'
os.makedirs(OUT, exist_ok=True)

BASE_CSS = r"""
#__SLUG__-root{--or-a:#5eead4;--or-b:#a5b4fc;--or-c:#fbbf24;--or-ink:var(--text,#e6faff);--or-muted:var(--text-secondary,rgba(230,250,255,.68));--or-line:rgba(94,234,212,.28)}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root .or-hero{display:flex;align-items:center;gap:13px;padding:15px 16px;margin:0 0 15px;border:1px solid var(--or-line);border-radius:14px;background:linear-gradient(135deg,rgba(94,234,212,.12),rgba(165,180,252,.07))}
#__SLUG__-root .or-orb{display:grid;place-items:center;flex:0 0 42px;width:42px;height:42px;border-radius:50%;color:#07111d;background:linear-gradient(135deg,var(--or-a),var(--or-b));font-size:1.3rem}
#__SLUG__-root .or-hero strong{display:block;color:var(--or-ink);font-size:.96rem;line-height:1.35}
#__SLUG__-root .or-hero span{display:block;margin-top:4px;color:var(--or-muted);font-size:.76rem;line-height:1.45}
#__SLUG__-root .or-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:11px;margin:12px 0}
#__SLUG__-root .or-field{min-width:0;overflow-wrap:anywhere}
#__SLUG__-root .or-wide{grid-column:1/-1}
#__SLUG__-root label{display:block;margin:0 0 5px;color:var(--or-a);font-size:.76rem;font-weight:700;line-height:1.35}
#__SLUG__-root input,#__SLUG__-root select,#__SLUG__-root textarea{display:block;box-sizing:border-box;width:100%;min-width:0;padding:9px 10px;border:1px solid rgba(255,255,255,.19);border-radius:8px;background:rgba(0,0,0,.25);color:var(--or-ink);font:inherit;font-size:.86rem;line-height:1.45}
#__SLUG__-root textarea{min-height:82px;resize:vertical}
#__SLUG__-root input:focus,#__SLUG__-root select:focus,#__SLUG__-root textarea:focus,#__SLUG__-root button:focus-visible{outline:3px solid var(--or-b);outline-offset:2px}
#__SLUG__-root .or-checks{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin:12px 0}
#__SLUG__-root .or-check{display:flex;align-items:flex-start;gap:8px;margin:0;padding:9px 10px;border:1px solid rgba(255,255,255,.11);border-radius:8px;background:rgba(255,255,255,.025);color:var(--or-ink);font-size:.79rem;font-weight:400;line-height:1.4;cursor:pointer}
#__SLUG__-root .or-check input{flex:0 0 auto;width:17px;height:17px;margin:1px 0 0;accent-color:var(--or-a)}
#__SLUG__-root .or-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#__SLUG__-root button{min-height:38px;padding:8px 13px;border:1px solid rgba(94,234,212,.42);border-radius:8px;background:rgba(94,234,212,.14);color:var(--or-ink);font:inherit;font-size:.8rem;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:rgba(94,234,212,.24)}
#__SLUG__-root button.secondary{border-color:rgba(165,180,252,.4);background:rgba(165,180,252,.08)}
#__SLUG__-root .or-status{min-height:1.4em;margin:7px 0;color:var(--or-a);font-size:.8rem;line-height:1.45}
#__SLUG__-root .or-out{margin:11px 0 0;padding:14px 15px;border:1px solid rgba(255,255,255,.12);border-radius:11px;background:rgba(0,0,0,.25);color:var(--or-ink);font:inherit;font-size:.84rem;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;min-height:3em}
#__SLUG__-root .or-note{margin:13px 0 0;color:var(--or-muted);font-size:.73rem;line-height:1.55}
#__SLUG__-root .or-score{display:flex;align-items:baseline;gap:7px;margin:12px 0;padding:12px 14px;border:1px solid var(--or-line);border-radius:11px;background:rgba(94,234,212,.07);color:var(--or-a);font-size:1.65rem;font-weight:800}
#__SLUG__-root .or-score small{color:var(--or-muted);font-size:.75rem;font-weight:400}
#__SLUG__-root .or-rows{display:grid;gap:7px;margin:12px 0}
#__SLUG__-root .or-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:9px 11px;border:1px solid rgba(255,255,255,.11);border-radius:9px;background:rgba(255,255,255,.025)}
#__SLUG__-root .or-row-main{min-width:0;font-size:.82rem;font-weight:700;overflow-wrap:anywhere}
#__SLUG__-root .or-row-meta{min-width:0;color:var(--or-muted);font-size:.73rem;text-align:right;overflow-wrap:anywhere}
@media (max-width:520px){#__SLUG__-root .or-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#__SLUG__-root .or-wide{grid-column:1/-1}#__SLUG__-root .or-row{grid-template-columns:1fr}#__SLUG__-root .or-row-meta{text-align:left}}
"""

HELPERS = r"""
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function num(id, fallback) { var n = parseFloat(val(id)); return isFinite(n) ? n : fallback; }
  function lineList(id) { return val(id).split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function output(text) { var e = $('OUT'); if (e) e.textContent = text || ''; }
  function joinLines(lines) { return lines.join(String.fromCharCode(10)); }
  function renderRows(id, items) {
    var box = $(id); if (!box) return;
    box.textContent = '';
    items.forEach(function (item) {
      var row = document.createElement('div'); row.className = 'or-row'; row.setAttribute('role', 'listitem');
      var main = document.createElement('div'); main.className = 'or-row-main'; main.textContent = item[0];
      var meta = document.createElement('div'); meta.className = 'or-row-meta'; meta.textContent = item[1] || '';
      row.appendChild(main); row.appendChild(meta); box.appendChild(row);
    });
  }
  function copyOutput() {
    var e = $('OUT'); var text = e ? e.textContent : '';
    if (!text) { status('Build the report first.'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { status('Copied. Review it before sharing.'); }, function () { status('Clipboard unavailable; select and copy the output.'); });
    } else { status('Clipboard unavailable; select and copy the output.'); }
  }
  function wire(build) {
    function run() {
      try {
        var result = build();
        if (typeof result === 'string') output(result);
        return result;
      } catch (e) {
        status(e && e.message ? e.message : 'Check the inputs and try again.');
        return '';
      }
    }
    var b = $('BUILD'); if (b) b.addEventListener('click', run);
    var c = $('COPY'); if (c) c.addEventListener('click', copyOutput);
    run();
  }
"""


def ids(text, slug):
    text = re.sub(r'id="([A-Z][A-Z0-9_]*)"', lambda m: 'id="' + slug + '-' + m.group(1) + '"', text)
    text = re.sub(r'for="([A-Z][A-Z0-9_]*)"', lambda m: 'for="' + slug + '-' + m.group(1) + '"', text)
    return text


def actions(label='Build the report'):
    return f'''<div class="or-actions"><button type="button" id="BUILD">{html.escape(label)}</button><button type="button" id="COPY" class="secondary">Copy the report</button></div>'''


def note(text='Research-operations aid only. It does not diagnose patients, recommend treatment, or promise a cure. Use approved protocols, ethics oversight and qualified reviewers.'):
    return f'<p class="or-note">{html.escape(text)}</p>'


def card(slug, title, desc, body, js, extra=''):
    body = ids(body, slug)
    extra = ids(extra, slug)
    css = BASE_CSS.replace('__SLUG__', slug)
    source = f'''<!-- added: {ADDED} -->
<h2 id="{slug}-title">{html.escape(title)}</h2>
<div id="{slug}-root">
<p id="{slug}-desc" class="desc">{html.escape(desc)}</p>
{body}
{extra}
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
{HELPERS}
{js}
  var started = false;
  function start() {{
    if (started || !document.getElementById('{slug}-root')) return;
    started = true;
    wire(build);
  }}
  start();
  if (document.readyState === 'loading') {{
    document.addEventListener('DOMContentLoaded', init);
  }} else {{
    init();
  }}
  function init() {{
    start();
  }}
}})();
</script>
</div>
'''
    with open(os.path.join(OUT, slug + '.html'), 'w', encoding='utf-8') as f:
        f.write(source)
    print('wrote', slug)


# 1 — literature triage: organising supplied citations, never searching or grading efficacy.
card(
    'onco-research-literature-triage',
    '🧪 Oncology Literature Triage',
    'Organise supplied citations and abstracts into a review queue with study type, limitations and reviewer questions. Research organisation only; not medical advice.',
    r'''
<div class="or-hero"><div class="or-orb" aria-hidden="true">🧪</div><div><strong>A review queue, not a verdict.</strong><span>Paste de-identified citation notes; the card does not search databases or verify sources.</span></div></div>
<div class="or-grid">
  <div class="or-field or-wide"><label for="CITATIONS">Citations — one per line: citation | study type | key limitation</label><textarea id="CITATIONS" rows="6" maxlength="5000" placeholder="Example: DOI 10.0000/example | observational cohort | residual confounding"></textarea></div>
  <div class="or-field"><label for="REVIEWER">Reviewer or team</label><input id="REVIEWER" type="text" maxlength="120" placeholder="Optional"></div>
  <div class="or-field"><label for="QUEUE">Review queue size</label><input id="QUEUE" type="number" min="1" max="20" value="5"></div>
</div>
''' + actions('Build the triage queue') + r'''
<p id="STATUS" class="or-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="or-out" tabindex="0" role="region" aria-label="Literature triage queue"></pre>
''' + note('Citation details are user-supplied and unverified. This tool does not assess treatment efficacy or replace systematic review.'),
    r"""
  function build() {
    var rows = lineList('CITATIONS').map(function (line, i) {
      var p = line.split('|').map(function (s) { return s.trim(); });
      return { citation: p[0] || 'Citation ' + (i + 1), type: p[1] || 'unspecified', limitation: p[2] || 'not recorded' };
    });
    if (!rows.length) { status('Paste at least one citation note first.'); return ''; }
    var queue = Math.max(1, Math.min(20, Math.round(num('QUEUE', 5))));
    var lines = ['ONCOLOGY RESEARCH — LITERATURE TRIAGE', 'Reviewer: ' + (val('REVIEWER') || 'not named'), 'Entries: ' + rows.length, 'Queue: first ' + Math.min(queue, rows.length), ''];
    rows.slice(0, queue).forEach(function (r, i) {
      lines.push((i + 1) + '. ' + r.citation);
      lines.push('   Study type: ' + r.type + ' · Limitation: ' + r.limitation);
    });
    lines.push('', 'Review questions: Are sources identifiable? Is the design appropriate? What confounding remains?', 'This is a triage queue, not an efficacy assessment or medical advice.');
    return joinLines(lines);
  }
"""
)


# 2 — a hypothesis record that makes falsification criteria explicit.
card(
    'onco-hypothesis-register',
    '📋 Oncology Hypothesis Register',
    'Create a testable hypothesis record with endpoints, falsification criteria and review status. It does not establish efficacy or register an official trial.',
    r'''
<div class="or-hero"><div class="or-orb" aria-hidden="true">📋</div><div><strong>Make the question falsifiable.</strong><span>A local draft for research teams; official registration needs the appropriate system.</span></div></div>
<div class="or-grid">
  <div class="or-field or-wide"><label for="HYPOTHESIS">Hypothesis</label><textarea id="HYPOTHESIS" rows="3" maxlength="1600" placeholder="State a testable relationship without implying a result"></textarea></div>
  <div class="or-field"><label for="ENDPOINT">Primary endpoint</label><input id="ENDPOINT" type="text" maxlength="300"></div>
  <div class="or-field"><label for="OWNER">Research owner</label><input id="OWNER" type="text" maxlength="120"></div>
  <div class="or-field or-wide"><label for="FALSIFY">What result would weaken or falsify it?</label><textarea id="FALSIFY" rows="3" maxlength="1600"></textarea></div>
  <div class="or-field"><label for="STATE">Draft status</label><select id="STATE"><option>Draft</option><option>Ready for review</option><option>Registered elsewhere</option><option>Completed</option></select></div>
</div>
''' + actions('Prepare the hypothesis record') + r'''
<p id="STATUS" class="or-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="or-out" tabindex="0" role="region" aria-label="Hypothesis record"></pre>
''' + note('This is a planning record, not an official preregistration, trial approval or proof of benefit.'),
    r"""
  function build() {
    if (!val('HYPOTHESIS')) { status('Write a hypothesis first.'); return ''; }
    return joinLines([
      'ONCOLOGY RESEARCH — HYPOTHESIS RECORD',
      'Hypothesis: ' + val('HYPOTHESIS'),
      'Primary endpoint: ' + (val('ENDPOINT') || '[not specified]'),
      'Falsification criterion: ' + (val('FALSIFY') || '[must be added before review]'),
      'Research owner: ' + (val('OWNER') || '[not named]'),
      'Draft status: ' + val('STATE'),
      '',
      'Next step: have the appropriate researcher, statistician and oversight team review the question.',
      'This record does not establish efficacy, diagnose patients or provide medical advice.'
    ]);
  }
"""
)


# 3 — reproducibility checklist with an auditable count, not a validity stamp.
card(
    'onco-reproducibility-review',
    '🔬 Reproducibility Review',
    'Audit a study’s methods and reporting against a reproducibility checklist. Produces an outstanding-items list, not proof that results are valid.',
    r'''
<div class="or-hero"><div class="or-orb" aria-hidden="true">🔬</div><div><strong>Check the work before trusting the headline.</strong><span>Tick only items that are documented; unknowns remain outstanding.</span></div></div>
<div class="or-checks">
  <label class="or-check" for="DATA"><input id="DATA" type="checkbox"> Data provenance and version documented</label>
  <label class="or-check" for="CODE"><input id="CODE" type="checkbox"> Analysis code and environment recorded</label>
  <label class="or-check" for="PROTOCOL"><input id="PROTOCOL" type="checkbox"> Protocol and version available</label>
  <label class="or-check" for="RANDOM"><input id="RANDOM" type="checkbox"> Randomisation method documented</label>
  <label class="or-check" for="BLIND"><input id="BLIND" type="checkbox"> Blinding described where applicable</label>
  <label class="or-check" for="SAMPLE"><input id="SAMPLE" type="checkbox"> Sample-size rationale recorded</label>
  <label class="or-check" for="ANALYSIS"><input id="ANALYSIS" type="checkbox"> Analysis plan and missing-data handling recorded</label>
  <label class="or-check" for="ETHICS"><input id="ETHICS" type="checkbox"> Ethics/oversight reference recorded</label>
</div>
''' + actions('Calculate checklist completion') + r'''
<p id="STATUS" class="or-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="or-out" tabindex="0" role="region" aria-label="Reproducibility review"></pre>
''' + note('A checklist is a review aid, not a certification of reproducibility or a substitute for expert review.'),
    r"""
  function build() {
    var items = [
      ['DATA', 'Data provenance and version'], ['CODE', 'Analysis code and environment'],
      ['PROTOCOL', 'Protocol and version'], ['RANDOM', 'Randomisation method'],
      ['BLIND', 'Blinding description'], ['SAMPLE', 'Sample-size rationale'],
      ['ANALYSIS', 'Analysis and missing-data plan'], ['ETHICS', 'Ethics/oversight reference']
    ];
    var missing = items.filter(function (item) { return !$(item[0]).checked; });
    var pct = Math.round((items.length - missing.length) / items.length * 100);
    var rows = items.map(function (item) { return [item[1], $(item[0]).checked ? 'documented' : 'OUTSTANDING']; });
    renderRows('REVIEW_ROWS', rows);
    return joinLines([
      'ONCOLOGY RESEARCH — REPRODUCIBILITY REVIEW',
      'Documented: ' + (items.length - missing.length) + ' of ' + items.length + ' items (' + pct + '%)',
      '',
      'Outstanding: ' + (missing.length ? missing.map(function (item) { return item[1]; }).join('; ') : 'none marked'),
      '',
      'This checklist does not certify reproducibility, validity or treatment benefit.'
    ]);
  }
""",
    r'''<div id="REVIEW_ROWS" class="or-rows" role="list" aria-label="Reproducibility checklist status"></div>'''
)


# 4 — protocol readiness, kept separate from reproducibility review.
card(
    'onco-study-design-checklist',
    '🗺️ Study Design Readiness',
    'Prepare a study-readiness checklist covering protocol version, oversight, endpoints, analysis, safety and data governance. Not a clinical protocol or approval.',
    r'''
<div class="or-hero"><div class="or-orb" aria-hidden="true">🗺️</div><div><strong>Find the missing design pieces.</strong><span>A checklist for research teams, not a treatment protocol.</span></div></div>
<div class="or-checks">
  <label class="or-check" for="PROTOCOL"><input id="PROTOCOL" type="checkbox"> Approved protocol version identified</label>
  <label class="or-check" for="OVERSIGHT"><input id="OVERSIGHT" type="checkbox"> Ethics and sponsor oversight identified</label>
  <label class="or-check" for="ENDPOINTS"><input id="ENDPOINTS" type="checkbox"> Endpoints and assessment schedule defined</label>
  <label class="or-check" for="ANALYSIS"><input id="ANALYSIS" type="checkbox"> Statistical analysis plan drafted</label>
  <label class="or-check" for="SAFETY"><input id="SAFETY" type="checkbox"> Safety monitoring and escalation documented</label>
  <label class="or-check" for="DATA"><input id="DATA" type="checkbox"> Data governance and access controls defined</label>
</div>
''' + actions('Review design readiness') + r'''
<p id="STATUS" class="or-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="or-out" tabindex="0" role="region" aria-label="Study design readiness"></pre>
''' + note('This does not approve a study, determine participant eligibility or provide medical advice.'),
    r"""
  function build() {
    var items = [
      ['PROTOCOL', 'Approved protocol version'], ['OVERSIGHT', 'Ethics and sponsor oversight'],
      ['ENDPOINTS', 'Endpoints and assessment schedule'], ['ANALYSIS', 'Statistical analysis plan'],
      ['SAFETY', 'Safety monitoring and escalation'], ['DATA', 'Data governance and access controls']
    ];
    var missing = items.filter(function (item) { return !$(item[0]).checked; });
    var pct = Math.round((items.length - missing.length) / items.length * 100);
    return joinLines([
      'ONCOLOGY RESEARCH — STUDY DESIGN READINESS',
      'Checklist: ' + (items.length - missing.length) + ' of ' + items.length + ' items (' + pct + '%)',
      '',
      missing.length ? 'Resolve before review: ' + missing.map(function (item) { return item[1]; }).join('; ') : 'All checklist items are marked; independent review is still required.',
      '',
      'This is not a clinical protocol, approval or medical advice.'
    ]);
  }
"""
)


# 5 — small, dependency-free CSV audit for de-identified data only.
card(
    'onco-data-quality-audit',
    '🧹 Research Data Quality Audit',
    'Audit pasted de-identified CSV for missing cells, duplicate IDs and non-numeric entries in numeric-looking columns. No patient data should be entered.',
    r'''
<div class="or-hero"><div class="or-orb" aria-hidden="true">🧹</div><div><strong>Find data problems before analysis.</strong><span>Paste a small de-identified CSV; nothing is uploaded or saved.</span></div></div>
<div class="or-field or-wide"><label for="CSV">CSV with a header row</label><textarea id="CSV" rows="8" maxlength="12000" placeholder="id,score,group&#10;1,10,A&#10;2,20,B"></textarea></div>
<p class="or-note">Numeric-looking columns are recognised by headers containing score, value, count, size, rate or percent. The first column is treated as the row ID.</p>
''' + actions('Audit the CSV') + r'''
<p id="STATUS" class="or-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="or-out" tabindex="0" role="region" aria-label="Data quality audit"></pre>
''' + note('Use synthetic or fully de-identified data only. This audit does not validate scientific accuracy or determine clinical eligibility.'),
    r"""
  function parseCSV(text) {
    var NL = String.fromCharCode(10), CR = String.fromCharCode(13), rows = [], row = [], field = '', quoted = false;
    for (var i = 0; i < text.length; i += 1) {
      var ch = text.charAt(i);
      if (quoted) {
        if (ch === '"' && text.charAt(i + 1) === '"') { field += '"'; i += 1; }
        else if (ch === '"') quoted = false;
        else field += ch;
      } else if (ch === '"' && field === '') quoted = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === NL) { row.push(field); rows.push(row); row = []; field = ''; }
      else if (ch !== CR) field += ch;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (v) { return String(v).trim() !== ''; }); });
  }
  function build() {
    var text = val('CSV');
    if (!text) { status('Paste a de-identified CSV first.'); return ''; }
    var rows = parseCSV(text);
    if (rows.length < 2) throw new Error('Provide a header and at least one data row.');
    var header = rows[0].map(function (h) { return h.trim(); });
    if (header.length < 2) throw new Error('Provide at least two CSV columns.');
    var data = rows.slice(1), missing = 0, duplicateIds = {}, numericProblems = [];
    var numericColumns = header.map(function (h) { return /score|value|count|size|rate|percent/i.test(h); });
    data.forEach(function (r, i) {
      var id = String(r[0] || '').trim();
      if (id) duplicateIds[id] = (duplicateIds[id] || 0) + 1;
      for (var c = 0; c < header.length; c += 1) {
        var value = String(r[c] == null ? '' : r[c]).trim();
        if (!value) missing += 1;
        else if (c > 0 && numericColumns[c] && !isFinite(Number(value))) numericProblems.push('row ' + (i + 2) + ', ' + header[c]);
      }
    });
    var duplicates = Object.keys(duplicateIds).filter(function (id) { return duplicateIds[id] > 1; });
    return joinLines([
      'ONCOLOGY RESEARCH — DATA QUALITY AUDIT',
      'Data rows: ' + data.length + ' · Columns: ' + header.length,
      'Missing cells: ' + missing,
      'Duplicate IDs: ' + (duplicates.length ? duplicates.join(', ') : 'none detected'),
      'Non-numeric entries in numeric-looking columns: ' + (numericProblems.length ? numericProblems.join('; ') : 'none detected'),
      '',
      'Review these findings manually. This is not validation of scientific accuracy or clinical eligibility.'
    ]);
  }
"""
)


# 6 — an analysis-plan template, with no invented statistical result.
card(
    'onco-analysis-plan-builder',
    '📐 Statistical Analysis Plan Builder',
    'Draft the major sections of a statistical analysis plan for researcher and statistician review. It does not calculate treatment effects or provide medical advice.',
    r'''
<div class="or-hero"><div class="or-orb" aria-hidden="true">📐</div><div><strong>Write down the analysis before seeing outcomes.</strong><span>A template for a qualified statistical reviewer.</span></div></div>
<div class="or-grid">
  <div class="or-field or-wide"><label for="ENDPOINT">Primary endpoint</label><input id="ENDPOINT" type="text" maxlength="400"></div>
  <div class="or-field or-wide"><label for="HYPOTHESIS">Primary hypothesis</label><textarea id="HYPOTHESIS" rows="2" maxlength="1200"></textarea></div>
  <div class="or-field"><label for="MISSING">Missing-data approach</label><textarea id="MISSING" rows="3" maxlength="1200"></textarea></div>
  <div class="or-field"><label for="MULTIPLICITY">Multiplicity approach</label><textarea id="MULTIPLICITY" rows="3" maxlength="1200"></textarea></div>
  <div class="or-field or-wide"><label for="SAMPLE">Sample-size rationale and assumptions</label><textarea id="SAMPLE" rows="3" maxlength="1200"></textarea></div>
</div>
''' + actions('Draft the analysis plan') + r'''
<p id="STATUS" class="or-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="or-out" tabindex="0" role="region" aria-label="Statistical analysis plan draft"></pre>
''' + note('A draft plan requires statistical and oversight review. It does not provide treatment advice or guarantee a study result.'),
    r"""
  function build() {
    if (!val('ENDPOINT')) { status('Name the primary endpoint first.'); return ''; }
    return joinLines([
      'ONCOLOGY RESEARCH — STATISTICAL ANALYSIS PLAN DRAFT',
      'Primary endpoint: ' + val('ENDPOINT'),
      'Primary hypothesis: ' + (val('HYPOTHESIS') || '[to be specified]'),
      'Sample-size rationale: ' + (val('SAMPLE') || '[assumptions to be documented]'),
      'Missing data: ' + (val('MISSING') || '[approach to be specified]'),
      'Multiplicity: ' + (val('MULTIPLICITY') || '[approach to be specified]'),
      '',
      'Review with a statistician before data analysis. No treatment effect, diagnosis or medical advice is provided.'
    ]);
  }
"""
)


# 7 — critical review scaffold with a human-selected disposition.
card(
    'onco-evidence-review',
    '🔍 Critical Evidence Review',
    'Structure a critical review of a research claim with sources, limitations and a human decision. It does not independently verify evidence or judge treatment efficacy.',
    r'''
<div class="or-hero"><div class="or-orb" aria-hidden="true">🔍</div><div><strong>Keep the claim attached to its evidence.</strong><span>Record what is known, what is missing and who reviewed it.</span></div></div>
<div class="or-grid">
  <div class="or-field or-wide"><label for="CLAIM">Research claim to review</label><textarea id="CLAIM" rows="3" maxlength="1800"></textarea></div>
  <div class="or-field or-wide"><label for="SOURCES">Sources and citation details</label><textarea id="SOURCES" rows="3" maxlength="2400"></textarea></div>
  <div class="or-field or-wide"><label for="LIMITATIONS">Limitations, uncertainty and conflicting evidence</label><textarea id="LIMITATIONS" rows="3" maxlength="2400"></textarea></div>
  <div class="or-field"><label for="REVIEWER">Reviewer</label><input id="REVIEWER" type="text" maxlength="120"></div>
  <div class="or-field"><label for="DECISION">Human review disposition</label><select id="DECISION"><option>Needs more evidence</option><option>Ready for discussion</option><option>Not supported as written</option></select></div>
</div>
''' + actions('Prepare the review record') + r'''
<p id="STATUS" class="or-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="or-out" tabindex="0" role="region" aria-label="Critical evidence review"></pre>
''' + note('The reviewer must verify sources directly. This tool does not determine efficacy, diagnosis or treatment.'),
    r"""
  function build() {
    if (!val('CLAIM')) { status('Write the claim to review first.'); return ''; }
    return joinLines([
      'ONCOLOGY RESEARCH — CRITICAL EVIDENCE REVIEW',
      'Claim under review: ' + val('CLAIM'),
      'Sources supplied: ' + (val('SOURCES') || '[not supplied]'),
      'Limitations and uncertainty: ' + (val('LIMITATIONS') || '[to be completed]'),
      'Reviewer: ' + (val('REVIEWER') || '[not named]'),
      'Disposition: ' + val('DECISION'),
      '',
      'Sources have not been independently verified by this card. No efficacy, diagnosis or treatment conclusion is made.'
    ]);
  }
"""
)


# 8 — a de-identified research handoff packet.
card(
    'onco-collaboration-handoff',
    '🤝 Research Collaboration Handoff',
    'Create a handoff packet with protocol version, data location, oversight status, owner and next action. Use de-identified information only.',
    r'''
<div class="or-hero"><div class="or-orb" aria-hidden="true">🤝</div><div><strong>Pass on the work without losing the context.</strong><span>A portable research packet for a trusted collaboration channel.</span></div></div>
<div class="or-grid">
  <div class="or-field"><label for="PROTOCOL">Protocol / version</label><input id="PROTOCOL" type="text" maxlength="240"></div>
  <div class="or-field"><label for="DATA">Data location or dataset version</label><input id="DATA" type="text" maxlength="300"></div>
  <div class="or-field"><label for="OVERSIGHT">Ethics / oversight reference</label><input id="OVERSIGHT" type="text" maxlength="240"></div>
  <div class="or-field"><label for="OWNER">Receiving owner</label><input id="OWNER" type="text" maxlength="120"></div>
  <div class="or-field or-wide"><label for="NEXT">Next bounded action and blocker</label><textarea id="NEXT" rows="3" maxlength="1600"></textarea></div>
</div>
''' + actions('Build the handoff packet') + r'''
<p id="STATUS" class="or-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="or-out" tabindex="0" role="region" aria-label="Research handoff packet"></pre>
''' + note('Do not include patient identifiers or secrets. The card does not transfer files or grant access.'),
    r"""
  function build() {
    if (!val('PROTOCOL')) { status('Add the protocol or version first.'); return ''; }
    return joinLines([
      'ONCOLOGY RESEARCH — COLLABORATION HANDOFF',
      'Protocol / version: ' + val('PROTOCOL'),
      'Data location / version: ' + (val('DATA') || '[not specified]'),
      'Ethics / oversight reference: ' + (val('OVERSIGHT') || '[confirm before sharing]'),
      'Receiving owner: ' + (val('OWNER') || '[not named]'),
      'Next bounded action: ' + (val('NEXT') || '[to be agreed]'),
      '',
      'Use a trusted channel. This card does not transfer files, grant access or provide medical advice.'
    ]);
  }
"""
)


# 9 — evidence-gap mapping from user-supplied research questions.
card(
    'onco-evidence-gap-map',
    '🗺️ Evidence Gap Map',
    'Group supplied research questions by evidence type and surface missing evidence. No literature search or automatic claim verification is performed.',
    r'''
<div class="or-hero"><div class="or-orb" aria-hidden="true">🗺️</div><div><strong>See where the evidence is thin.</strong><span>Map questions you already have; the tool does not fetch studies.</span></div></div>
<div class="or-field or-wide"><label for="QUESTIONS">Questions — one per line: question | evidence type | gap</label><textarea id="QUESTIONS" rows="7" maxlength="5000" placeholder="Example: Does this biomarker predict response? | cohort study | no independent replication"></textarea></div>
''' + actions('Map the evidence gaps') + r'''
<p id="STATUS" class="or-status" role="status" aria-live="polite"></p>
<div id="GAP_ROWS" class="or-rows" role="list" aria-label="Evidence gap summary"></div>
<pre id="OUT" class="or-out" tabindex="0" role="region" aria-label="Evidence gap map"></pre>
''' + note('A gap map is not a systematic review or evidence of benefit. Qualified reviewers should verify sources and context.'),
    r"""
  function build() {
    var rows = lineList('QUESTIONS').map(function (line, i) {
      var p = line.split('|').map(function (s) { return s.trim(); });
      return { question: p[0] || 'Question ' + (i + 1), type: p[1] || 'unspecified', gap: p[2] || 'not recorded' };
    });
    if (!rows.length) { status('Add at least one research question first.'); return ''; }
    var groups = {};
    rows.forEach(function (r) { groups[r.type] = (groups[r.type] || 0) + 1; });
    var summary = Object.keys(groups).sort().map(function (key) { return [key, groups[key] + ' question(s)']; });
    renderRows('GAP_ROWS', summary);
    var lines = ['ONCOLOGY RESEARCH — EVIDENCE GAP MAP', 'Questions mapped: ' + rows.length, ''];
    rows.forEach(function (r, i) { lines.push((i + 1) + '. ' + r.question + ' | ' + r.type + ' | Gap: ' + r.gap); });
    lines.push('', 'No literature search or automatic verification was performed. Review sources and context with qualified researchers.');
    return joinLines(lines);
  }
"""
)


# 10 — transparent planning score, explicitly not a probability of success.
card(
    'onco-research-priority-matrix',
    '⚖️ Research Priority Matrix',
    'Score research questions by feasibility, novelty, impact and risk using visible weights. A planning heuristic, not a prediction of research success or clinical benefit.',
    r'''
<div class="or-hero"><div class="or-orb" aria-hidden="true">⚖️</div><div><strong>Compare questions without hiding the weights.</strong><span>Rate each component from 0 to 10; higher risk lowers the planning score.</span></div></div>
<div class="or-grid">
  <div class="or-field"><label for="FEASIBILITY">Feasibility (0–10)</label><input id="FEASIBILITY" type="number" min="0" max="10" step="0.1" value="7"></div>
  <div class="or-field"><label for="NOVELTY">Novelty (0–10)</label><input id="NOVELTY" type="number" min="0" max="10" step="0.1" value="6"></div>
  <div class="or-field"><label for="IMPACT">Potential impact (0–10)</label><input id="IMPACT" type="number" min="0" max="10" step="0.1" value="8"></div>
  <div class="or-field"><label for="RISK">Risk / uncertainty (0–10)</label><input id="RISK" type="number" min="0" max="10" step="0.1" value="5"></div>
</div>
<div id="SCORE" class="or-score" aria-live="polite">—</div>
''' + actions('Calculate the planning score') + r'''
<p id="STATUS" class="or-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="or-out" tabindex="0" role="region" aria-label="Research priority score"></pre>
''' + note('Weights: feasibility 30%, novelty 25%, impact 25%, and 10 minus risk 20%. This is not a probability of cure, efficacy or clinical benefit.'),
    r"""
  function reading(id) {
    var n = Number(val(id));
    if (val(id) === '' || !isFinite(n) || n < 0 || n > 10) throw new Error('Enter values from 0 to 10 for every component.');
    return n;
  }
  function build() {
    var feasibility = reading('FEASIBILITY'), novelty = reading('NOVELTY'), impact = reading('IMPACT'), risk = reading('RISK');
    var score = feasibility * 0.30 + novelty * 0.25 + impact * 0.25 + (10 - risk) * 0.20;
    score = Math.round(score * 10) / 10;
    var scoreBox = $('SCORE'); if (scoreBox) scoreBox.textContent = score.toFixed(1) + '/10';
    return joinLines([
      'ONCOLOGY RESEARCH — PRIORITY MATRIX',
      'Planning score: ' + score.toFixed(1) + '/10',
      'Feasibility: ' + feasibility + ' × 30% = ' + (feasibility * 0.30).toFixed(2),
      'Novelty: ' + novelty + ' × 25% = ' + (novelty * 0.25).toFixed(2),
      'Impact: ' + impact + ' × 25% = ' + (impact * 0.25).toFixed(2),
      'Risk adjustment: (10 − ' + risk + ') × 20% = ' + ((10 - risk) * 0.20).toFixed(2),
      '',
      'Use this only to discuss research priorities. It is not a probability of cure, efficacy or clinical benefit.'
    ]);
  }
"""
)


if __name__ == '__main__':
    print('Wrote ten oncology-research operations cards to', OUT)
