#!/usr/bin/env python3
"""Generate twenty offline intelligence-analyst workspace cards.

Run: python3 scripts/generate-intelligence-analyst-cards.py
Writes: cards/<slug>.html, twenty files. MP_CARD_OUT redirects the output.

The tools are deliberately defensive and documentary: they organise material
the analyst has already authorised and entered, keep assumptions separate from
facts, and make review/retention checks visible. They do not collect, surveil,
target, identify, or predict anything. All state is in memory; exports are only
created when the visitor asks for them.
"""
import html
import os
import re

OUT = os.environ.get('MP_CARD_OUT') or os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'cards')
ADDED = '2026-12-23'
os.makedirs(OUT, exist_ok=True)

BASE_CSS = r"""
#__SLUG__-root{--ia-a:#67e8f9;--ia-b:#fbbf24;--ia-danger:#fb7185;--ia-ink:var(--text,#e6faff);--ia-muted:var(--text-secondary,rgba(230,250,255,.7));--ia-line:rgba(103,232,249,.28)}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root .ia-hero{padding:14px 15px;margin:0 0 14px;border:1px solid var(--ia-line);border-radius:13px;background:linear-gradient(135deg,rgba(103,232,249,.12),rgba(251,191,36,.07))}
#__SLUG__-root .ia-hero strong{display:block;color:var(--ia-ink);font-size:.94rem;line-height:1.4}
#__SLUG__-root .ia-hero span{display:block;margin-top:4px;color:var(--ia-muted);font-size:.77rem;line-height:1.5}
#__SLUG__-root .ia-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:11px;margin:12px 0}
#__SLUG__-root .ia-field{min-width:0;overflow-wrap:anywhere}
#__SLUG__-root .ia-wide{grid-column:1/-1}
#__SLUG__-root label{display:block;margin:0 0 5px;color:var(--ia-a);font-size:.76rem;font-weight:700;line-height:1.35}
#__SLUG__-root input,#__SLUG__-root select,#__SLUG__-root textarea{display:block;box-sizing:border-box;width:100%;min-width:0;padding:9px 10px;border:1px solid rgba(255,255,255,.19);border-radius:8px;background:rgba(0,0,0,.25);color:var(--ia-ink);font:inherit;font-size:.86rem;line-height:1.45}
#__SLUG__-root textarea{min-height:82px;resize:vertical}
#__SLUG__-root input:focus,#__SLUG__-root select:focus,#__SLUG__-root textarea:focus,#__SLUG__-root button:focus-visible{outline:3px solid var(--ia-b);outline-offset:2px}
#__SLUG__-root .ia-help{margin:7px 0;color:var(--ia-muted);font-size:.75rem;line-height:1.5}
#__SLUG__-root .ia-checks{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin:12px 0}
#__SLUG__-root .ia-check{display:flex;align-items:flex-start;gap:8px;margin:0;padding:9px 10px;border:1px solid rgba(255,255,255,.11);border-radius:8px;background:rgba(255,255,255,.025);color:var(--ia-ink);font-size:.79rem;font-weight:400;line-height:1.4;cursor:pointer}
#__SLUG__-root .ia-check input{flex:0 0 auto;width:17px;height:17px;margin:1px 0 0;accent-color:var(--ia-a)}
#__SLUG__-root .ia-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#__SLUG__-root button{min-height:40px;padding:8px 13px;border:1px solid rgba(103,232,249,.42);border-radius:8px;background:rgba(103,232,249,.14);color:var(--ia-ink);font:inherit;font-size:.8rem;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:rgba(103,232,249,.24)}
#__SLUG__-root button.secondary{border-color:rgba(251,191,36,.4);background:rgba(251,191,36,.08)}
#__SLUG__-root .ia-status{min-height:1.4em;margin:7px 0;color:var(--ia-a);font-size:.8rem;line-height:1.45}
#__SLUG__-root .ia-out{margin:11px 0 0;padding:14px 15px;border:1px solid rgba(255,255,255,.12);border-radius:11px;background:rgba(0,0,0,.25);color:var(--ia-ink);font:inherit;font-size:.84rem;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;min-height:3em}
#__SLUG__-root .ia-note{margin:13px 0 0;color:var(--ia-muted);font-size:.73rem;line-height:1.55}
@media (max-width:520px){#__SLUG__-root .ia-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#__SLUG__-root .ia-wide{grid-column:1/-1}#__SLUG__-root .ia-checks{grid-template-columns:1fr}}
"""

HELPERS = r"""
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function lines(id) { return val(id).split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function required(id, label) { var v = val(id); if (!v) throw new Error(label + ' is required.'); return v; }
  function checked(id) { var e = $(id); return !!(e && e.checked); }
  function output(text) { var e = $('OUT'); if (e) e.textContent = text || ''; }
  function joinLines(items) { return items.join(String.fromCharCode(10)); }
  function copyOutput() {
    var e = $('OUT'), text = e ? e.textContent : '';
    if (!text) { status('Build the report first.'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { status('Copied locally. Review it before sharing.'); }, function () { status('Clipboard unavailable; select and copy the report.'); });
    } else { status('Clipboard unavailable; select and copy the report.'); }
  }
  function downloadOutput() {
    var e = $('OUT'), text = e ? e.textContent : '';
    if (!text) { status('Build the report first.'); return; }
    try {
      var url = URL.createObjectURL(new Blob([text], {type: 'text/plain;charset=utf-8'}));
      var a = document.createElement('a'); a.href = url; a.download = '__SLUG__-report.txt'; a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      status('Download created locally. Review it before sharing.');
    } catch (e) { status('Download unavailable; select and copy the report.'); }
  }
  function clearWorkspace() {
    root.querySelectorAll('input,textarea,select').forEach(function (e) {
      if (e.type === 'checkbox') e.checked = false; else e.value = '';
    });
    output(''); status('Cleared from this page. Nothing was saved elsewhere.');
  }
  function wire(build) {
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
    return text


def field(label, name, value='', placeholder='', wide=False):
    cls = 'ia-field ia-wide' if wide else 'ia-field'
    ph = f' placeholder="{html.escape(placeholder, quote=True)}"' if placeholder else ''
    val = f' value="{html.escape(str(value), quote=True)}"' if value != '' else ''
    return f'<div class="{cls}"><label for="{name}">{html.escape(label)}</label><input id="{name}" type="text" maxlength="500"{ph}{val}></div>'


def area(label, name, value='', placeholder='', rows=4, wide=True):
    cls = 'ia-field ia-wide' if wide else 'ia-field'
    ph = f' placeholder="{html.escape(placeholder, quote=True)}"' if placeholder else ''
    return f'<div class="{cls}"><label for="{name}">{html.escape(label)}</label><textarea id="{name}" rows="{rows}" maxlength="12000"{ph}>{html.escape(value)}</textarea></div>'


def choose(label, name, options, selected=0):
    opts = []
    for i, option in enumerate(options):
        chosen = ' selected' if i == selected else ''
        opts.append(f'<option value="{html.escape(option, quote=True)}"{chosen}>{html.escape(option)}</option>')
    return f'<div class="ia-field"><label for="{name}">{html.escape(label)}</label><select id="{name}">' + ''.join(opts) + '</select></div>'


def check(name, label, checked=False):
    chosen = ' checked' if checked else ''
    return f'<label class="ia-check" for="{name}"><input id="{name}" type="checkbox"{chosen}><span>{html.escape(label)}</span></label>'


def checks(items):
    return '<div class="ia-checks">' + ''.join(check('C' + str(i + 1), label) for i, label in enumerate(items)) + '</div>'


def hero(title, text):
    return f'<div class="ia-hero"><strong>{html.escape(title)}</strong><span>{html.escape(text)}</span></div>'


def actions(label='Build workspace report'):
    return (f'<div class="ia-actions"><button type="button" id="BUILD">{html.escape(label)}</button>'
            '<button type="button" id="COPY" class="secondary">Copy report</button>'
            '<button type="button" id="DOWNLOAD" class="secondary">Download .txt</button>'
            '<button type="button" id="CLEAR" class="secondary">Clear page</button></div>'
            '<p id="STATUS" class="ia-status" role="status" aria-live="polite"></p>'
            '<pre id="OUT" class="ia-out" tabindex="0" role="region" aria-label="Generated workspace report"></pre>')


def note(text='Offline workspace aid. Use synthetic or properly authorised material only; nothing is uploaded or saved automatically. Do not use it to surveil, target, or identify a person. Review exports under your organisation’s rules.'):
    return f'<p class="ia-note">{html.escape(text)}</p>'


def card(slug, title, desc, body, action_html, js):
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
{note()}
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
  start();
  if (document.readyState === 'loading') {{ document.addEventListener('DOMContentLoaded', start); }} else {{ start(); }}
}})();
</script>
</div>
'''
    with open(os.path.join(OUT, slug + '.html'), 'w', encoding='utf-8') as f:
        f.write(source)
    print('wrote', slug)


# Each tool has a deliberately different job. The shared shell only supplies
# local form handling, copy, download and clearing; the build function is the
# tool's actual analysis/documentation logic.

card(
    'analyst-case-brief', '🗂️ Analyst Case Brief Builder',
    'Turn authorised notes into a case brief that separates facts, assumptions and limitations.',
    hero('A brief for review, not a conclusion.', 'Enter synthetic or authorised material. The tool formats your entries; it does not investigate them.') +
    '<div class="ia-grid">' +
    field('Case or exercise label', 'CASE', 'Synthetic training case') +
    field('Decision question', 'QUESTION', 'Compare two public reports') +
    field('Authorised scope', 'SCOPE', 'Approved open-source material only', wide=True) + '</div>' +
    area('Recorded facts', 'FACTS', '2026-01-10 | Public report A mentions an event\n2026-01-12 | Public report B refers to the same event') +
    area('Assumptions — not findings', 'ASSUMPTIONS', 'The reports may be incomplete or describe different events.') +
    area('Limitations and open questions', 'LIMITS', 'No independent verification has been completed.'),
    actions(),
    r"""
  function build() {
    var facts = required('FACTS', 'Recorded facts');
    return joinLines([
      'ANALYST CASE BRIEF', 'Case: ' + required('CASE', 'Case label'),
      'Decision question: ' + required('QUESTION', 'Decision question'),
      'Authorised scope: ' + required('SCOPE', 'Authorised scope'),
      '', 'RECORDED FACTS (as entered)', facts,
      '', 'ASSUMPTIONS — NOT FINDINGS', val('ASSUMPTIONS') || 'None recorded',
      '', 'LIMITATIONS / OPEN QUESTIONS', val('LIMITS') || 'None recorded',
      '', 'Review source provenance and authorisation before using this brief.'
    ]);
  }
""")

card(
    'intelligence-notebook', '📓 Structured Intelligence Notebook',
    'Capture dated observations, assessments and actions in separate sections for later review.',
    hero('Keep observation separate from interpretation.', 'A local notebook layout; entries disappear when the page is closed unless you export them.') +
    '<div class="ia-grid">' +
    field('Note date', 'DATE', '2026-12-23') + field('Analyst code', 'AUTHOR', 'AN-01') +
    field('Topic', 'TOPIC', 'Synthetic case', wide=True) + '</div>' +
    area('Direct observation / recorded fact', 'OBSERVATION', 'Report A was received through the approved source on 2026-12-23.') +
    area('Analyst assessment — label as interpretation', 'ASSESSMENT', 'The report may be incomplete; corroboration is needed.') +
    area('Action, owner and due date', 'ACTION', 'Review source provenance — AN-01 — 2026-12-24'),
    actions('Format notebook entry'),
    r"""
  function build() {
    var observation = required('OBSERVATION', 'Direct observation');
    return joinLines([
      'INTELLIGENCE NOTEBOOK ENTRY', 'Date: ' + required('DATE', 'Note date'),
      'Analyst code: ' + required('AUTHOR', 'Analyst code'), 'Topic: ' + required('TOPIC', 'Topic'),
      '', 'DIRECT OBSERVATION / FACT', observation,
      '', 'ASSESSMENT — INTERPRETATION, NOT FACT', val('ASSESSMENT') || 'None recorded',
      '', 'ACTION / OWNER / DUE DATE', val('ACTION') || 'None recorded',
      '', 'This entry does not verify the observation or establish a conclusion.'
    ]);
  }
""")

card(
    'chronology-conflict-reviewer', '🕒 Chronology Conflict Reviewer',
    'Sort ISO-dated events and keep source conflicts and date uncertainty visible beside them.',
    hero('One line per event: date | event | source', 'Dates use YYYY-MM-DD. Sorting does not resolve contradictory accounts.') +
    area('Events', 'EVENTS', '2026-01-12 | Report published | SRC-A\n2026-01-10 | Earlier report | SRC-B\n2026-01-15 | Follow-up | SRC-C', rows=6) +
    area('Conflicts / uncertainty to preserve', 'CONFLICTS', 'SRC-A and SRC-B use different event labels; verify against the originals.', rows=3),
    actions('Sort and review chronology'),
    r"""
  function build() {
    var rows = lines('EVENTS').map(function (raw, i) {
      var p = raw.split('|').map(function (s) { return s.trim(); });
      if (p.length < 3 || !/^\d{4}-\d{2}-\d{2}$/.test(p[0])) throw new Error('Use date | event | source on every event line (line ' + (i + 1) + ').');
      return {date: p[0], event: p.slice(1, -1).join(' | '), source: p[p.length - 1], order: i};
    });
    if (!rows.length) throw new Error('Add at least one event.');
    rows.sort(function (a, b) { return a.date.localeCompare(b.date) || a.order - b.order; });
    var out = ['CHRONOLOGY CONFLICT REVIEW', 'Sorted by the dates you entered; this is not verification.'];
    rows.forEach(function (r) { out.push(r.date + ' | ' + r.event + ' | ' + r.source); });
    out.push('', 'CONFLICTS / UNCERTAINTY', val('CONFLICTS') || 'None recorded', '', 'Check invalid or approximate dates against the source; do not silently fill them in.');
    return joinLines(out);
  }
""")

card(
    'source-provenance-register', '🧾 Source Provenance Register',
    'Record where an authorised source came from, how it was acquired and what has not been verified.',
    hero('Provenance before reliability.', 'A register of your entries, not an authenticity certificate or chain-of-custody proof.') +
    '<div class="ia-grid">' +
    field('Source ID', 'SOURCE', 'SRC-A') + field('Origin / publisher', 'ORIGIN', 'Public training report') +
    field('Acquisition method', 'ACQUIRED', 'Authorised open-source download') + field('Custodian / analyst code', 'CUSTODIAN', 'AN-01') +
    field('Acquisition date', 'DATE', '2026-12-23') + choose('Form of material', 'FORM', ['Original', 'Copy / extract', 'Secondary summary'], 1) + '</div>' +
    area('Provenance notes and unresolved questions', 'NOTES', 'Original location and acquisition details recorded; authenticity has not been independently verified.'),
    actions('Create provenance record'),
    r"""
  function build() {
    return joinLines([
      'SOURCE PROVENANCE REGISTER', 'Source ID: ' + required('SOURCE', 'Source ID'),
      'Origin / publisher: ' + required('ORIGIN', 'Origin'), 'Acquisition: ' + required('ACQUIRED', 'Acquisition method'),
      'Custodian: ' + required('CUSTODIAN', 'Custodian'), 'Date: ' + required('DATE', 'Acquisition date'), 'Form: ' + val('FORM'),
      '', 'PROVENANCE NOTES', val('NOTES') || 'None recorded', '',
      'The tool records user-entered provenance. It does not authenticate the source or prove custody.'
    ]);
  }
""")

card(
    'source-reliability-worksheet', '🔎 Source Reliability Worksheet',
    'Review provenance, timing, independence and possible bias without turning them into a fake credibility score.',
    hero('Factors to examine, not a score.', 'Check only factors you have actually reviewed and explain your reasoning.') +
    '<div class="ia-grid">' + field('Source ID', 'SOURCE', 'SRC-A') +
    choose('Directness', 'DIRECTNESS', ['Direct observation', 'Reported by another', 'Secondary summary'], 0) +
    choose('Independence', 'INDEPENDENCE', ['Independent', 'Shared origin', 'Unknown'], 2) + '</div>' +
    checks(['Origin and publisher reviewed', 'Acquisition timing reviewed', 'Possible shared source checked', 'Potential bias reviewed', 'Corroboration sought']) +
    area('Rationale and unresolved concerns', 'RATIONALE', 'The source is useful for training, but its independence is unknown.'),
    actions('Summarise reliability review'),
    r"""
  function build() {
    var labels = ['Origin and publisher reviewed', 'Acquisition timing reviewed', 'Possible shared source checked', 'Potential bias reviewed', 'Corroboration sought'];
    var done = labels.filter(function (_, i) { return checked('C' + (i + 1)); });
    return joinLines(['SOURCE RELIABILITY WORKSHEET', 'Source: ' + required('SOURCE', 'Source ID'), 'Directness: ' + val('DIRECTNESS'), 'Independence: ' + val('INDEPENDENCE'), '', 'Factors checked (' + done.length + ' of 5):', done.length ? done.map(function (x) { return '✓ ' + x; }).join('\n') : 'None checked', '', 'RATIONALE', val('RATIONALE') || 'None recorded', '', 'This is a review worksheet, not a credibility rating or proof of reliability.']);
  }
""")

card(
    'entity-alias-cross-reference', '🔗 Entity & Alias Cross-Reference',
    'Organise user-supplied labels and aliases while keeping identity matching explicitly unresolved.',
    hero('One mapping per line: label | alias / identifier | source | note', 'No automatic entity resolution: similar names are not treated as the same entity.') +
    area('Mappings', 'MAPPINGS', 'Example organisation | Example Org | SRC-A | Synthetic alias\nExample organisation | Example Org Ltd | SRC-B | Verify separately', rows=5) +
    area('Unresolved identity questions', 'QUESTIONS', 'Do not merge labels without an authorised basis.'),
    actions('Organise cross-reference'),
    r"""
  function build() {
    var rows = lines('MAPPINGS').map(function (raw, i) {
      var p = raw.split('|').map(function (s) { return s.trim(); });
      if (p.length < 3) throw new Error('Use label | alias / identifier | source | note on line ' + (i + 1) + '.');
      return p;
    });
    if (!rows.length) throw new Error('Add at least one mapping.');
    var out = ['ENTITY & ALIAS CROSS-REFERENCE', 'User-supplied mappings only — no identity matching performed.'];
    rows.forEach(function (p) { out.push(p[0] + ' | ' + p[1] + ' | ' + p[2] + ' | ' + (p[3] || 'No note')); });
    out.push('', 'UNRESOLVED QUESTIONS', val('QUESTIONS') || 'None recorded', '', 'Keep possible aliases separate until an authorised review resolves them.');
    return joinLines(out);
  }
""")

card(
    'requirements-coverage-matrix', '🧩 Requirements Coverage Matrix',
    'Compare intelligence questions with approved sources and expose uncovered or partially covered requirements.',
    hero('One requirement per line: question | source(s) | status', 'Statuses are your judgement: covered, partial, gap or not applicable.') +
    area('Requirements', 'REQUIREMENTS', 'What happened? | SRC-A | covered\nWho is responsible? | — | gap\nWhat changed afterwards? | SRC-B | partial', rows=6),
    actions('Calculate coverage review'),
    r"""
  function build() {
    var rows = lines('REQUIREMENTS').map(function (raw, i) {
      var p = raw.split('|').map(function (s) { return s.trim(); });
      if (p.length < 3) throw new Error('Use question | source(s) | status on line ' + (i + 1) + '.');
      return {q: p[0], source: p[1], status: p[2].toLowerCase()};
    });
    if (!rows.length) throw new Error('Add at least one requirement.');
    var counts = {covered: 0, partial: 0, gap: 0, other: 0};
    rows.forEach(function (r) { if (counts[r.status] !== undefined) counts[r.status]++; else counts.other++; });
    var out = ['REQUIREMENTS COVERAGE REVIEW', 'Covered: ' + counts.covered, 'Partial: ' + counts.partial, 'Gap: ' + counts.gap, 'Other / unclear: ' + counts.other, '', 'REQUIREMENT DETAIL'];
    rows.forEach(function (r) { out.push(r.q + ' | ' + (r.source || 'No source entered') + ' | ' + r.status); });
    out.push('', 'Prioritise gaps for authorised collection; do not treat a source citation as verification.');
    return joinLines(out);
  }
""")

card(
    'corroboration-independence-grid', '🤝 Corroboration Independence Grid',
    'Record whether two sources are independent, shared-origin or unresolved before treating them as corroboration.',
    hero('Two sources are not automatically two independent proofs.', 'Record the relationship you have established; the tool does not infer it.') +
    '<div class="ia-grid">' + field('Source A', 'SOURCE_A', 'SRC-A') + field('Source B', 'SOURCE_B', 'SRC-B') +
    choose('Relationship', 'RELATION', ['Independent', 'Shared source / collector', 'Unknown'], 2) + '</div>' +
    checks(['Common origin checked', 'Common collector checked', 'Direct observations compared', 'Accounts compared for conflict']) +
    area('Comparison notes', 'NOTES', 'Both entries may derive from the same underlying report.'),
    actions('Record independence review'),
    r"""
  function build() {
    var labels = ['Common origin checked', 'Common collector checked', 'Direct observations compared', 'Accounts compared for conflict'];
    var done = labels.filter(function (_, i) { return checked('C' + (i + 1)); });
    var relation = val('RELATION');
    var warning = relation === 'Independent' ? 'Independence is still your judgement, not a guarantee.' : 'Do not count this pair as independent corroboration without further review.';
    return joinLines(['CORROBORATION INDEPENDENCE REVIEW', required('SOURCE_A', 'Source A') + ' compared with ' + required('SOURCE_B', 'Source B'), 'Relationship entered: ' + relation, 'Checks completed: ' + (done.length ? done.join('; ') : 'none'), '', 'NOTES', val('NOTES') || 'None recorded', '', warning]);
  }
""")

card(
    'confidence-calibration-log', '🎚️ Confidence Calibration Log',
    'Record the confidence you choose, its rationale and disconfirming evidence for a later calibration review.',
    hero('Confidence is an analyst judgement, not a probability.', 'Keep the reasoning and evidence that could change your mind.') +
    '<div class="ia-grid">' + field('Assessment', 'ASSESSMENT', 'Synthetic assessment') + choose('Your confidence label', 'CONFIDENCE', ['Low', 'Medium', 'High', 'Unclear'], 3) + field('Review date', 'REVIEW', '2026-12-30', wide=True) + '</div>' +
    area('Rationale and evidence references', 'RATIONALE', 'Based on one approved report; corroboration is pending.') +
    area('Disconfirming evidence / what would change this?', 'DISCONFIRM', 'A conflicting account from an independent source.', rows=3),
    actions('Create calibration record'),
    r"""
  function build() {
    var confidence = required('CONFIDENCE', 'Confidence label');
    var out = ['CONFIDENCE CALIBRATION RECORD', 'Assessment: ' + required('ASSESSMENT', 'Assessment'), 'Confidence label entered by analyst: ' + confidence, 'Review date: ' + required('REVIEW', 'Review date'), '', 'RATIONALE / EVIDENCE', val('RATIONALE') || 'None recorded', '', 'DISCONFIRMING EVIDENCE / TRIGGERS', val('DISCONFIRM') || 'None recorded', '', 'No numerical probability is inferred. Revisit this label when new evidence arrives.'];
    if (confidence === 'High' && !val('DISCONFIRM')) out.push('Warning: high confidence was entered without disconfirming evidence or change conditions.');
    return joinLines(out);
  }
""")

card(
    'red-team-review-checklist', '🛡️ Red Team Review Checklist',
    'Challenge assumptions, alternatives, missing evidence and decision impacts before an analyst brief is approved.',
    hero('A review checklist, not an automatic verdict.', 'Tick only items you have actually challenged.') +
    field('Assessment under review', 'ASSESSMENT', 'Synthetic assessment', wide=True) +
    checks(['Assumptions are explicit', 'At least one plausible alternative considered', 'Missing evidence identified', 'Source bias and dependence reviewed', 'Decision impact explained']) +
    area('Challenge notes / unresolved issues', 'CHALLENGES', 'The alternative explanation has not been tested against another source.'),
    actions('Summarise red-team review'),
    r"""
  function build() {
    var labels = ['Assumptions are explicit', 'At least one plausible alternative considered', 'Missing evidence identified', 'Source bias and dependence reviewed', 'Decision impact explained'];
    var done = labels.filter(function (_, i) { return checked('C' + (i + 1)); });
    var missing = labels.filter(function (_, i) { return !checked('C' + (i + 1)); });
    return joinLines(['RED TEAM REVIEW', 'Assessment: ' + required('ASSESSMENT', 'Assessment'), 'Checks completed: ' + done.length + ' of 5', done.length ? done.map(function (x) { return '✓ ' + x; }).join('\n') : 'None checked', '', 'STILL OPEN', missing.length ? missing.map(function (x) { return '• ' + x; }).join('\n') : 'No unchecked review items', '', 'CHALLENGE NOTES', val('CHALLENGES') || 'None recorded', '', 'This checklist supports review; it does not certify the assessment.']);
  }
""")

card(
    'indicator-warning-log', '📡 Indicator & Warning Log',
    'Track user-entered indicators and their status without presenting observations as predictions.',
    hero('One indicator per line: indicator | status | source', 'Use observed, not observed or unresolved. This is a log, not a warning system.') +
    area('Indicators', 'INDICATORS', 'Approved report received | observed | SRC-A\nIndependent corroboration received | unresolved | —\nContradictory account received | observed | SRC-B', rows=6) +
    area('Context / alternative explanation', 'CONTEXT', 'An indicator may have an innocent or administrative explanation.'),
    actions('Summarise indicator log'),
    r"""
  function build() {
    var rows = lines('INDICATORS').map(function (raw, i) {
      var p = raw.split('|').map(function (s) { return s.trim(); });
      if (p.length < 3) throw new Error('Use indicator | status | source on line ' + (i + 1) + '.');
      return {name: p[0], status: p[1], source: p[2]};
    });
    if (!rows.length) throw new Error('Add at least one indicator.');
    var observed = rows.filter(function (r) { return r.status.toLowerCase() === 'observed'; }).length;
    var out = ['INDICATOR & WARNING LOG', 'Observed entries: ' + observed + ' of ' + rows.length, 'This log does not predict an event or issue a warning.'];
    rows.forEach(function (r) { out.push(r.name + ' | ' + r.status + ' | ' + (r.source || 'No source')); });
    out.push('', 'CONTEXT / ALTERNATIVE EXPLANATION', val('CONTEXT') || 'None recorded', '', 'Escalate through your authorised review process when required.');
    return joinLines(out);
  }
""")

card(
    'risk-assessment-matrix', '🎯 Risk Assessment Matrix',
    'Calculate an illustrative likelihood × impact score from ratings you enter and record the rationale.',
    hero('A transparent planning aid, not a probability.', 'Likelihood and impact use a 1–5 scale. Bands are illustrative; adjust them to your authorised framework.') +
    '<div class="ia-grid">' + choose('Likelihood (1–5)', 'LIKELIHOOD', ['1', '2', '3', '4', '5'], 2) + choose('Impact (1–5)', 'IMPACT', ['1', '2', '3', '4', '5'], 3) + field('Risk / scenario', 'RISK', 'Synthetic records exposure', wide=True) + '</div>' +
    area('Controls and rationale', 'RATIONALE', 'Access review and retention check are recorded in the authorised plan.'),
    actions('Calculate illustrative risk score'),
    r"""
  function build() {
    var l = Number(required('LIKELIHOOD', 'Likelihood')), i = Number(required('IMPACT', 'Impact'));
    if (l < 1 || l > 5 || i < 1 || i > 5) throw new Error('Use ratings from 1 to 5.');
    var score = l * i;
    var band = score <= 4 ? 'Low (illustrative)' : score <= 9 ? 'Moderate (illustrative)' : score <= 15 ? 'High (illustrative)' : 'Critical (illustrative)';
    return joinLines(['RISK ASSESSMENT MATRIX', 'Scenario: ' + required('RISK', 'Risk / scenario'), 'Likelihood: ' + l + ' × impact: ' + i + ' = score ' + score, 'Illustrative band: ' + band, '', 'CONTROLS / RATIONALE', val('RATIONALE') || 'None recorded', '', 'The score is not a probability, risk acceptance or a substitute for your authorised risk framework.']);
  }
""")

card(
    'threat-model-worksheet', '🧱 Threat Model Worksheet',
    'Map defensive scenarios, controls and residual questions for an authorised system without attack instructions.',
    hero('Defensive scenarios only.', 'Describe assets and protective controls; do not enter instructions for attacking or accessing systems.') +
    field('System / asset', 'ASSET', 'Synthetic training system', wide=True) +
    area('Scenarios: scenario | likelihood | impact | mitigation', 'SCENARIOS', 'Unauthorised access attempt | Medium | High | Enforce access review\nRecords retained too long | Medium | Medium | Apply retention review', rows=5) +
    area('Assumptions / residual questions', 'ASSUMPTIONS', 'Controls are assumed to be operating; verify through authorised testing.'),
    actions('Build defensive threat model'),
    r"""
  function build() {
    var rows = lines('SCENARIOS').map(function (raw, i) {
      var p = raw.split('|').map(function (s) { return s.trim(); });
      if (p.length < 4) throw new Error('Use scenario | likelihood | impact | mitigation on line ' + (i + 1) + '.');
      return p;
    });
    if (!rows.length) throw new Error('Add at least one defensive scenario.');
    var out = ['DEFENSIVE THREAT MODEL', 'System / asset: ' + required('ASSET', 'System / asset')];
    rows.forEach(function (p) { out.push(p[0] + ' | likelihood: ' + p[1] + ' | impact: ' + p[2] + ' | mitigation: ' + p[3]); });
    out.push('', 'ASSUMPTIONS / RESIDUAL QUESTIONS', val('ASSUMPTIONS') || 'None recorded', '', 'No attack method is provided. Validate controls through authorised defensive processes.');
    return joinLines(out);
  }
""")

card(
    'cyber-risk-readiness-checklist', '🛡️ Cyber Risk Readiness Checklist',
    'Review inventory, updates, access, backups, logging and incident contacts for an authorised defensive system.',
    hero('Readiness checks, not an attack guide.', 'Use this for systems you are authorised to protect and review.') +
    field('System', 'SYSTEM', 'Synthetic training system', wide=True) +
    checks(['Asset inventory is current', 'Security updates are planned', 'Access rights are reviewed', 'Backups are tested', 'Logging and alert ownership are assigned', 'Incident contacts are confirmed']) +
    area('Gaps and authorised follow-up', 'GAPS', 'Backup test evidence is pending.'),
    actions('Summarise readiness review'),
    r"""
  function build() {
    var labels = ['Asset inventory is current', 'Security updates are planned', 'Access rights are reviewed', 'Backups are tested', 'Logging and alert ownership are assigned', 'Incident contacts are confirmed'];
    var done = labels.filter(function (_, i) { return checked('C' + (i + 1)); });
    var missing = labels.filter(function (_, i) { return !checked('C' + (i + 1)); });
    return joinLines(['CYBER RISK READINESS REVIEW', 'System: ' + required('SYSTEM', 'System'), 'Checks completed: ' + done.length + ' of ' + labels.length, done.length ? done.map(function (x) { return '✓ ' + x; }).join('\n') : 'None checked', '', 'OPEN GAPS', missing.length ? missing.map(function (x) { return '• ' + x; }).join('\n') : 'None unchecked', '', 'FOLLOW-UP', val('GAPS') || 'None recorded', '', 'This is not a security certification or a source of attack instructions.']);
  }
""")

card(
    'data-minimisation-planner', '🧹 Data Minimisation Planner',
    'Review whether each proposed data field is necessary, and record retention decisions before collection.',
    hero('One field per line: field | purpose | necessary? | retention', 'Necessary? entries are your decision: yes, no or review.') +
    area('Proposed fields', 'FIELDS', 'Case reference | Training case | Yes | 30 days\nPersonal identifier | Not required | No | Do not collect\nSource reference | Provenance review | Review | Authorised retention period', rows=6),
    actions('Review data minimisation'),
    r"""
  function build() {
    var rows = lines('FIELDS').map(function (raw, i) {
      var p = raw.split('|').map(function (s) { return s.trim(); });
      if (p.length < 4) throw new Error('Use field | purpose | necessary? | retention on line ' + (i + 1) + '.');
      return p;
    });
    if (!rows.length) throw new Error('Add at least one proposed field.');
    var omit = rows.filter(function (p) { return p[2].toLowerCase() === 'no'; }).length;
    var review = rows.filter(function (p) { return p[2].toLowerCase() === 'review'; }).length;
    var out = ['DATA MINIMISATION REVIEW', 'Fields marked not necessary: ' + omit, 'Fields needing review: ' + review, '', 'FIELD DECISIONS'];
    rows.forEach(function (p) { out.push(p[0] + ' | purpose: ' + p[1] + ' | necessary: ' + p[2] + ' | retention: ' + p[3]); });
    out.push('', 'Apply your authorised retention policy. Do not collect a field merely because this form lists it.');
    return joinLines(out);
  }
""")

card(
    'information-handling-review', '🔐 Information Handling Review',
    'Check authorisation, access, storage, retention and deletion before handling an intelligence workspace dataset.',
    hero('Handling checks are not a classification decision.', 'Your authorised policy and information owner determine the classification.') +
    field('Dataset / workspace', 'DATASET', 'Synthetic training dataset', wide=True) +
    choose('Entered handling status', 'HANDLING_STATUS', ['Internal training', 'Authorised material', 'Unclassified training', 'Needs review'], 1) +
    checks(['Authorisation confirmed', 'Access is limited to authorised users', 'Storage location is approved', 'Retention and deletion dates are set']) +
    area('Handling notes', 'NOTES', 'Use approved storage and record the retention decision.'),
    actions('Summarise handling review'),
    r"""
  function build() {
    var labels = ['Authorisation confirmed', 'Access is limited to authorised users', 'Storage location is approved', 'Retention and deletion dates are set'];
    var done = labels.filter(function (_, i) { return checked('C' + (i + 1)); });
    var out = ['INFORMATION HANDLING REVIEW', 'Dataset: ' + required('DATASET', 'Dataset'), 'Handling status entered: ' + required('HANDLING_STATUS', 'Handling status'), 'Checks completed: ' + done.length + ' of ' + labels.length, done.length ? done.map(function (x) { return '✓ ' + x; }).join('\n') : 'None checked', '', 'HANDLING NOTES', val('NOTES') || 'None recorded', ''];
    if (done.length < labels.length) out.push('NOT A HANDLING CLEARANCE: complete and verify every applicable check with the information owner.');
    else out.push('Checks are recorded, not independently verified. Follow your authorised handling policy.');
    return joinLines(out);
  }
""")

card(
    'disclosure-release-review', '📤 Disclosure & Release Review',
    'Review authority, recipient, minimisation and sensitive-data removal before an authorised disclosure.',
    hero('Do not treat this checklist as release approval.', 'An authorised information owner must make the release decision.') +
    field('Item to review', 'ITEM', 'Synthetic training extract', wide=True) + field('Intended recipient', 'RECIPIENT', 'Authorised reviewer') + field('Purpose', 'PURPOSE', 'Training') +
    checks(['Disclosure authority confirmed', 'Recipient identity and authorisation verified', 'Only necessary material included', 'Sensitive data removed or protected', 'Retention / return instructions recorded']) +
    area('Release notes / remaining concerns', 'NOTES', 'Authority and recipient verification remain to be confirmed.'),
    actions('Summarise release review'),
    r"""
  function build() {
    var labels = ['Disclosure authority confirmed', 'Recipient identity and authorisation verified', 'Only necessary material included', 'Sensitive data removed or protected', 'Retention / return instructions recorded'];
    var done = labels.filter(function (_, i) { return checked('C' + (i + 1)); });
    var missing = labels.filter(function (_, i) { return !checked('C' + (i + 1)); });
    var out = ['DISCLOSURE & RELEASE REVIEW', 'Item: ' + required('ITEM', 'Item'), 'Recipient: ' + required('RECIPIENT', 'Recipient'), 'Purpose: ' + required('PURPOSE', 'Purpose'), 'Checks completed: ' + done.length + ' of ' + labels.length];
    if (missing.length) out.push('NOT CLEARED: outstanding checks: ' + missing.join('; '));
    else out.push('All boxes are checked, but release still requires authorised approval.');
    out.push('', 'NOTES', val('NOTES') || 'None recorded', '', 'Do not disclose real personal or operational material from this offline page.');
    return joinLines(out);
  }
""")

card(
    'analysis-quality-gate', '✅ Analysis Quality Gate',
    'Run a peer-review checklist for fact/assumption separation, citations, alternatives and uncertainty.',
    hero('A quality gate for human review.', 'Checking a box records your review; it does not certify analytical quality.') +
    field('Assessment', 'ASSESSMENT', 'Synthetic assessment', wide=True) + field('Reviewer code', 'REVIEWER', 'REVIEW-01') +
    checks(['Facts and assumptions are separated', 'Sources are cited and traceable', 'Alternative explanations are considered', 'Uncertainty and limitations are stated', 'Independent review is completed']) +
    area('Review notes', 'NOTES', 'Source traceability needs a second reviewer.'),
    actions('Summarise quality gate'),
    r"""
  function build() {
    var labels = ['Facts and assumptions are separated', 'Sources are cited and traceable', 'Alternative explanations are considered', 'Uncertainty and limitations are stated', 'Independent review is completed'];
    var done = labels.filter(function (_, i) { return checked('C' + (i + 1)); });
    var missing = labels.filter(function (_, i) { return !checked('C' + (i + 1)); });
    return joinLines(['ANALYSIS QUALITY GATE', 'Assessment: ' + required('ASSESSMENT', 'Assessment'), 'Reviewer: ' + required('REVIEWER', 'Reviewer'), 'Checks completed: ' + done.length + ' of ' + labels.length, done.length ? done.map(function (x) { return '✓ ' + x; }).join('\n') : 'None checked', '', 'OPEN ITEMS', missing.length ? missing.map(function (x) { return '• ' + x; }).join('\n') : 'None unchecked', '', 'REVIEW NOTES', val('NOTES') || 'None recorded', '', 'This gate supports human review; it is not a certification.']);
  }
""")

card(
    'collection-requirements-brief', '🎯 Collection Requirements Brief',
    'Frame questions for approved sources and identify gaps without providing collection or tasking instructions.',
    hero('Approved sources only.', 'This brief does not task people, direct surveillance or select targets.') +
    field('Decision question', 'QUESTION', 'What does the approved report establish?', wide=True) +
    choose('Authorised source environment', 'SOURCES', ['Approved open sources', 'Internal authorised collection', 'Mixed approved sources', 'Needs authorisation'], 0) +
    area('Requirements: question | approved source | priority', 'REQUIREMENTS', 'What is directly stated? | Public report A | High\nWhat is independently corroborated? | Approved source B | Medium', rows=5),
    actions('Build requirements brief'),
    r"""
  function build() {
    var environment = required('SOURCES', 'Authorised source environment');
    if (environment === 'Needs authorisation') throw new Error('Obtain authorisation before using collection requirements.');
    var rows = lines('REQUIREMENTS').map(function (raw, i) {
      var p = raw.split('|').map(function (s) { return s.trim(); });
      if (p.length < 3) throw new Error('Use question | approved source | priority on line ' + (i + 1) + '.');
      return p;
    });
    if (!rows.length) throw new Error('Add at least one requirement.');
    var out = ['COLLECTION REQUIREMENTS BRIEF', 'Decision question: ' + required('QUESTION', 'Decision question'), 'Source environment entered: ' + environment, ''];
    rows.forEach(function (p) { out.push(p[0] + ' | approved source: ' + p[1] + ' | priority: ' + p[2]); });
    out.push('', 'Only approved sources and authorised processes may be used. This page provides no surveillance, targeting or collection instructions.');
    return joinLines(out);
  }
""")

card(
    'analyst-handover-brief', '📋 Analyst Handover Brief',
    'Pass on the current assessment, decisions, open questions and review dependencies without losing context.',
    hero('A handover preserves context and uncertainty.', 'Use a case label and analyst codes rather than unnecessary personal details.') +
    '<div class="ia-grid">' + field('Case label', 'CASE', 'Synthetic training case') + field('Analyst code', 'ANALYST', 'AN-01') + choose('Status', 'HANDOVER_STATUS', ['Open', 'Under review', 'Closed'], 1) + field('Next review', 'REVIEW', '2026-12-30', wide=True) + '</div>' +
    area('Current assessment / status', 'CURRENT', 'One approved report has been logged; corroboration is pending.') +
    area('Decisions made', 'DECISIONS', 'The case remains under review; no conclusion has been approved.') +
    area('Open questions', 'OPEN', 'Can an independent source confirm the event?') +
    area('Dependencies / next actions', 'DEPENDENCIES', 'Source provenance review — AN-01 — before next review.'),
    actions('Build handover brief'),
    r"""
  function build() {
    return joinLines([
      'ANALYST HANDOVER BRIEF', 'Case: ' + required('CASE', 'Case label'), 'Analyst: ' + required('ANALYST', 'Analyst code'),
      'Status: ' + required('HANDOVER_STATUS', 'Status'), 'Next review: ' + required('REVIEW', 'Next review'),
      '', 'CURRENT ASSESSMENT / STATUS', val('CURRENT') || 'None recorded',
      '', 'DECISIONS MADE', val('DECISIONS') || 'None recorded',
      '', 'OPEN QUESTIONS', val('OPEN') || 'None recorded',
      '', 'DEPENDENCIES / NEXT ACTIONS', val('DEPENDENCIES') || 'None recorded',
      '', 'Handover does not transfer or verify evidence. Confirm authorisation and retention with the receiving owner.'
    ]);
  }
""")

print('Generated 20 intelligence-analyst workspace cards in', OUT)
