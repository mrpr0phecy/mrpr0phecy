#!/usr/bin/env python3
"""Generate twenty offline accessibility and classroom planning cards.

Run: python3 scripts/generate-accessibility-education-cards.py
Writes: cards/<slug>.html, twenty files. MP_CARD_OUT redirects the output.

The first ten cards help people inspect and plan accessible interactions. The
next ten help teachers plan, moderate and reflect on their own classroom work.
They are local planning aids, not conformance certifications, diagnoses or
official assessment decisions. All input stays in the page; nothing is saved
or sent automatically.
"""
import html
import os
import re

OUT = os.environ.get('MP_CARD_OUT') or os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'cards')
ADDED = '2026-12-23'
os.makedirs(OUT, exist_ok=True)

BASE_CSS = r"""
/* The Most Useful Site design contract (DESIGN.md §§3–6): black/gold/grey,
   gold for actions, deep gold for readouts, grey for structure. Keep this
   shared by every card in the batch; do not introduce a second cyan theme. */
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
  function num(id, label, min, max) {
    var raw = val(id), n = Number(raw);
    if (raw === '' || !isFinite(n)) throw new Error(label + ' is required.');
    if (min !== undefined && n < min) throw new Error(label + ' must be at least ' + min + '.');
    if (max !== undefined && n > max) throw new Error(label + ' must be at most ' + max + '.');
    return n;
  }
  function checked(id) { var e = $(id); return !!(e && e.checked); }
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
      var a = document.createElement('a'); a.href = url; a.download = '__SLUG__-report.txt'; a.click();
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


def checks(items):
    return '<div class="ae-checks">' + ''.join(check('C' + str(i + 1), label) for i, label in enumerate(items)) + '</div>'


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


def note(text='Offline planning aid. Entries stay in this page and are not saved automatically. Review before sharing; use synthetic or appropriately authorised information.'):
    return f'<p class="ae-note">{html.escape(text)}</p>'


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


# 1 — turn an error into a visible recovery path.
card(
    'accessible-error-recovery-map', '♿ Accessible Error Recovery Map',
    'Turn form or interface errors into a clear recovery map with the field, the problem and the next action.',
    hero('Make the next step visible.', 'One row per error: field | problem | recovery action. Use synthetic examples while planning.') +
    field('Context', 'CONTEXT', 'Synthetic sign-in form', wide=True) +
    area('Errors and recovery actions', 'ERRORS',
         'Password field | The password was not recognised | Check the spelling and try again\n'
         'Email field | The address is incomplete | Enter a complete email address\n'
         'Form button | Nothing happened | Review the field errors and try again', rows=6),
    actions('Map recovery steps'),
    r"""
  function build() {
    var context = required('CONTEXT', 'Context');
    var raw = lines('ERRORS');
    if (!raw.length) throw new Error('Add at least one error row.');
    var seen = {}, duplicates = [];
    var rows = raw.map(function (row, i) {
      var p = row.split('|').map(function (s) { return s.trim(); });
      if (p.length < 3 || !p[0] || !p[1] || !p[2]) throw new Error('Use field | problem | recovery on row ' + (i + 1) + '.');
      var key = p[0].toLowerCase();
      if (seen[key]) duplicates.push(p[0]); else seen[key] = true;
      return {field: p[0], problem: p.slice(1, p.length - 1).join(' | '), recovery: p[p.length - 1]};
    });
    var out = ['ACCESSIBLE ERROR RECOVERY MAP', 'Context: ' + context, ''];
    rows.forEach(function (r, i) {
      out.push((i + 1) + '. Field: ' + r.field, '   Problem: ' + r.problem, '   Recovery: ' + r.recovery, '');
    });
    out.push(duplicates.length ? 'Review repeated fields: ' + duplicates.join(', ') : 'No repeated field names detected.');
    out.push('Keep the error text associated with its field and announce it to the user.');
    return joinLines(out);
  }
""")

# 2 — inspect a pasted markup sample without inserting it into the document.
card(
    'screen-reader-landmark-inspector', '🧭 Screen-Reader Landmark Inspector',
    'Inspect a pasted HTML sample for landmarks, headings, named navigation regions and duplicate IDs.',
    hero('Inspect the structure before testing with a screen reader.', 'The sample is parsed in memory only; it is not inserted into this page.') +
    area('HTML sample', 'MARKUP',
         '<header><h1>Example</h1></header>\n'
         '<nav aria-label="Main"><a href="#main">Skip to content</a></nav>\n'
         '<main id="main"><h2>Content</h2></main>\n'
         '<footer>Footer</footer>', rows=8),
    actions('Inspect landmarks'),
    r"""
  function build() {
    var markup = required('MARKUP', 'HTML sample');
    var doc = new DOMParser().parseFromString(markup, 'text/html');
    var landmarks = Array.from(doc.querySelectorAll('header,nav,main,aside,footer,[role="banner"],[role="navigation"],[role="main"],[role="complementary"],[role="contentinfo"]'));
    var headings = Array.from(doc.querySelectorAll('h1,h2,h3,h4,h5,h6'));
    var mains = doc.querySelectorAll('main,[role="main"]').length;
    var unnamedNav = Array.from(doc.querySelectorAll('nav,[role="navigation"]')).filter(function (n) {
      return !n.hasAttribute('aria-label') && !n.hasAttribute('aria-labelledby');
    }).length;
    var ids = {}, duplicates = [];
    Array.from(doc.querySelectorAll('[id]')).forEach(function (n) {
      if (ids[n.id]) duplicates.push(n.id); else ids[n.id] = true;
    });
    var out = ['SCREEN-READER LANDMARK INSPECTION', 'Landmarks found: ' + landmarks.length,
      'Headings found: ' + headings.length, 'Main landmarks: ' + mains,
      'Navigation regions without an accessible name: ' + unnamedNav,
      'Duplicate IDs: ' + (duplicates.length ? duplicates.join(', ') : 'none'), ''];
    headings.forEach(function (h) { out.push(h.tagName.toLowerCase() + ': ' + h.textContent.trim()); });
    out.push('', mains === 1 ? 'One main landmark is present.' : 'Review the number of main landmarks; one main landmark is the usual starting point.',
      'This is a static inspection, not a screen-reader test. Test keyboard and assistive-technology behaviour separately.');
    return joinLines(out);
  }
""")

# 3 — simple switch-access timing estimates.
card(
    'switch-access-dwell-planner', '⌨️ Switch-Access Dwell-Time Planner',
    'Estimate dwell and movement time for a switch-access layout and flag targets that need more spacing.',
    hero('Plan the interaction before testing it.', 'These are simple planning estimates, not clinical or assistive-technology settings.') +
    '<div class="ae-grid">' +
    field('Number of targets', 'TARGETS', '6', 'number', minimum=1, maximum=100) +
    field('Dwell time (ms)', 'DWELL', '1500', 'number', minimum=100, maximum=10000, step=100) +
    field('Movement distance (px)', 'DISTANCE', '120', 'number', minimum=1) +
    field('Movement speed (px/s)', 'SPEED', '800', 'number', minimum=1) +
    field('Gap between targets (px)', 'GAP', '24', 'number', minimum=0) + '</div>',
    actions('Estimate switch timing'),
    r"""
  function build() {
    var targets = num('TARGETS', 'Number of targets', 1, 100);
    var dwell = num('DWELL', 'Dwell time', 100, 10000);
    var distance = num('DISTANCE', 'Movement distance', 1);
    var speed = num('SPEED', 'Movement speed', 1);
    var gap = num('GAP', 'Gap between targets', 0);
    var dwellSeconds = targets * dwell / 1000;
    var movementSeconds = distance / speed * 1000 / 1000;
    var spacing = gap >= 8 ? 'Gap is at least 8 px; confirm with the user.' : 'Gap is below 8 px; consider more separation.';
    return joinLines(['SWITCH-ACCESS DWELL-TIME PLAN', 'Targets: ' + targets,
      'Dwell time per target: ' + dwell + ' ms', 'Total dwell time: ' + dwellSeconds.toFixed(2) + ' seconds',
      'Estimated movement time: ' + movementSeconds.toFixed(2) + ' seconds', 'Target spacing: ' + spacing, '',
      'Planning estimate only. Test dwell, movement and switching with the person using the interface.']);
  }
""")

# 4 — target size and spacing checks.
card(
    'one-handed-target-layout-checker', '👆 One-Handed Touch Target Checker',
    'Check touch-target dimensions and spacing against a simple planning guideline for one-handed interfaces.',
    hero('Check the target, not just the icon.', 'A 24 × 24 CSS-pixel planning guideline is used here; user testing and context still matter.') +
    '<div class="ae-grid">' +
    field('Target width (px)', 'WIDTH', '44', 'number', minimum=1) +
    field('Target height (px)', 'HEIGHT', '44', 'number', minimum=1) +
    field('Gap to nearby target (px)', 'GAP', '12', 'number', minimum=0) +
    field('Viewport width (px)', 'VIEWPORT', '360', 'number', minimum=1) + '</div>',
    actions('Check target layout'),
    r"""
  function build() {
    var width = num('WIDTH', 'Target width', 1), height = num('HEIGHT', 'Target height', 1);
    var gap = num('GAP', 'Gap to nearby target', 0), viewport = num('VIEWPORT', 'Viewport width', 1);
    var sizeOK = width >= 24 && height >= 24;
    var spacingOK = gap >= 8;
    return joinLines(['ONE-HANDED TOUCH TARGET CHECK', 'Target size: ' + width + ' × ' + height + ' CSS px',
      '24 px planning guideline: ' + (sizeOK ? 'met' : 'not met'),
      'Gap: ' + gap + ' px; ' + (spacingOK ? 'at least 8 px' : 'below 8 px'),
      'Target width as a share of viewport: ' + (width / viewport * 100).toFixed(1) + '%', '',
      sizeOK && spacingOK ? 'The basic size and spacing checks pass.' : 'Review the flagged target or spacing before testing.',
      'This is not a conformance certification. Check one-handed reach, accidental activation and user preference.']);
  }
""")

# 5 — media control planning checklist.
card(
    'accessible-media-player-controls-planner', '🎧 Accessible Media Player Controls Planner',
    'Plan keyboard, naming, caption, description and motion controls for an audio or video player.',
    hero('Review every control before release.', 'Tick the provisions you have planned; the report lists the remaining review items.') +
    '<div class="ae-grid">' + choose('Media type', 'MEDIA', ['Video', 'Audio']) + '</div>' +
    checks(['Keyboard-operable play, pause, seek and volume controls', 'Visible keyboard focus', 'Accessible names for every control',
            'Captions or a transcript', 'Audio description where needed', 'Reduced-motion alternative',
            'Mute and volume controls', 'Play/pause state is announced']),
    actions('Review media controls'),
    r"""
  function build() {
    var labels = ['Keyboard-operable play, pause, seek and volume controls', 'Visible keyboard focus',
      'Accessible names for every control', 'Captions or a transcript', 'Audio description where needed',
      'Reduced-motion alternative', 'Mute and volume controls', 'Play/pause state is announced'];
    var missing = [];
    labels.forEach(function (label, i) { if (!checked('C' + (i + 1))) missing.push(label); });
    return joinLines(['ACCESSIBLE MEDIA PLAYER CONTROL PLAN', 'Media type: ' + required('MEDIA', 'Media type'),
      'Provisions planned: ' + (labels.length - missing.length) + ' of ' + labels.length, '',
      missing.length ? 'STILL TO REVIEW\n' + missing.map(function (s) { return '- ' + s; }).join('\n') : 'All planning boxes are ticked.',
      '', 'This checklist is not an accessibility conformance certification. Test with keyboard and assistive technology.']);
  }
""")

# 6 — low-vision reading geometry estimates.
card(
    'low-vision-reading-distance-planner', '🔎 Low-Vision Reading Distance Planner',
    'Estimate reading-line width and flag small text, long lines and low contrast for low-vision planning.',
    hero('Plan the reading experience with the reader.', 'Width is an estimate based on average character width; it is not a measurement of a real font.') +
    '<div class="ae-grid">' +
    field('Font size (CSS px)', 'FONT', '18', 'number', minimum=1) +
    field('Characters per line', 'LINE', '60', 'number', minimum=1) +
    field('Viewport width (CSS px)', 'VIEWPORT', '800', 'number', minimum=1) +
    field('Contrast ratio', 'CONTRAST', '7', 'number', minimum=1, maximum=21, step=0.1) +
    field('Viewing distance (cm)', 'DISTANCE', '50', 'number', minimum=1) + '</div>',
    actions('Estimate reading layout'),
    r"""
  function build() {
    var font = num('FONT', 'Font size', 1), line = num('LINE', 'Characters per line', 1);
    var viewport = num('VIEWPORT', 'Viewport width', 1), contrast = num('CONTRAST', 'Contrast ratio', 1, 21);
    var distance = num('DISTANCE', 'Viewing distance', 1);
    var estimatedWidth = line * font * 0.5;
    var issues = [];
    if (font < 16) issues.push('Font size is below the 16 px planning baseline.');
    if (line < 45 || line > 75) issues.push('Line length is outside the 45–75 character planning range.');
    if (estimatedWidth > viewport) issues.push('Estimated line width exceeds the viewport; reflow may be needed.');
    if (contrast < 4.5) issues.push('Contrast ratio is below 4.5:1.');
    return joinLines(['LOW-VISION READING DISTANCE PLAN', 'Font size: ' + font + ' CSS px',
      'Estimated line width: ' + estimatedWidth.toFixed(0) + ' CSS px (viewport: ' + viewport + ')',
      'Contrast ratio: ' + contrast + ':1', 'Viewing distance recorded: ' + distance + ' cm', '',
      issues.length ? 'REVIEW\n' + issues.map(function (s) { return '- ' + s; }).join('\n') : 'No basic planning flags raised.',
      'Test with the reader. Font metrics, magnification and personal preference can change the result.']);
  }
""")

# 7 — zoom/reflow arithmetic.
card(
    'screen-magnification-reflow-checker', '🔍 Screen Magnification Reflow Checker',
    'Estimate the CSS viewport at magnification and flag content that may need horizontal scrolling.',
    hero('Check reflow at magnification.', 'This estimates available CSS width; it does not replace testing the rendered page.') +
    '<div class="ae-grid">' +
    field('Viewport width (CSS px)', 'VIEWPORT', '320', 'number', minimum=1) +
    field('Content width (CSS px)', 'CONTENT', '800', 'number', minimum=1) +
    field('Magnification (%)', 'ZOOM', '400', 'number', minimum=100, maximum=500, step=50) +
    field('Text size (CSS px)', 'TEXT', '16', 'number', minimum=1) + '</div>',
    actions('Check magnification reflow'),
    r"""
  function build() {
    var viewport = num('VIEWPORT', 'Viewport width', 1), content = num('CONTENT', 'Content width', 1);
    var zoom = num('ZOOM', 'Magnification', 100, 500), text = num('TEXT', 'Text size', 1);
    var available = viewport / (zoom / 100);
    var scroll = content > available;
    return joinLines(['SCREEN MAGNIFICATION REFLOW CHECK', 'Viewport at ' + zoom + '% magnification: approximately ' + available.toFixed(1) + ' CSS px',
      'Content width: ' + content + ' CSS px', 'Text size: ' + text + ' CSS px', '',
      scroll ? 'REVIEW: content is wider than the estimated available viewport; horizontal scrolling may be needed.' : 'Content fits the estimated available viewport.',
      'Test at the intended magnification with real content, including text resizing and keyboard navigation.']);
  }
""")

# 8 — reduced-motion review.
card(
    'reduced-motion-preference-auditor', '🎬 Reduced-Motion Preference Auditor',
    'Review animation durations, essential motion and pause controls for a reduced-motion alternative.',
    hero('Make motion optional and explain essential motion.', 'One row per animation: element | duration_ms | essential yes/no.') +
    area('Animations', 'MOTION',
         'Hero animation | 1200 | no\nLoading spinner | 800 | yes\nParallax banner | 2500 | no', rows=5) +
    checks(['A pause or stop control is available', 'The visitor can dismiss non-essential motion', 'Essential motion is explained']),
    actions('Audit reduced motion'),
    r"""
  function build() {
    var raw = lines('MOTION');
    if (!raw.length) throw new Error('Add at least one animation row.');
    var nonessential = 0, rows = raw.map(function (row, i) {
      var p = row.split('|').map(function (s) { return s.trim(); });
      if (p.length !== 3 || !p[0] || !/^\d+$/.test(p[1]) || !/^(yes|no)$/i.test(p[2])) throw new Error('Use element | duration_ms | essential yes/no on row ' + (i + 1) + '.');
      var essential = p[2].toLowerCase() === 'yes', duration = Number(p[1]);
      if (!essential) nonessential++;
      return {name: p[0], duration: duration, essential: essential};
    });
    var controls = ['A pause or stop control is available', 'The visitor can dismiss non-essential motion', 'Essential motion is explained'];
    var missing = controls.filter(function (label, i) { return !checked('C' + (i + 1)); });
    var out = ['REDUCED-MOTION PREFERENCE AUDIT', 'Animations reviewed: ' + rows.length, 'Non-essential animations: ' + nonessential, ''];
    rows.forEach(function (r) { out.push(r.name + ' | ' + r.duration + ' ms | ' + (r.essential ? 'essential' : 'non-essential')); });
    out.push('', missing.length ? 'STILL TO REVIEW\n' + missing.map(function (s) { return '- ' + s; }).join('\n') : 'All planning boxes are ticked.');
    out.push('', 'When reduced motion is requested, remove or replace non-essential motion and preserve any essential information.');
    return joinLines(out);
  }
""")

# 9 — shortcut collision detection.
card(
    'keyboard-shortcut-conflict-checker', '⌨️ Keyboard Shortcut Conflict Checker',
    'Find duplicate keyboard shortcuts within the same context and prepare a conflict report.',
    hero('Check shortcuts before they are documented.', 'One row per shortcut: shortcut | action | context.') +
    area('Keyboard shortcuts', 'SHORTCUTS',
         'Ctrl+K | Search | Editor\nCtrl+K | Command palette | Editor\nAlt+Left | Back | Browser', rows=6),
    actions('Check shortcut conflicts'),
    r"""
  function build() {
    var raw = lines('SHORTCUTS');
    if (!raw.length) throw new Error('Add at least one shortcut row.');
    var seen = {}, conflicts = [], rows = raw.map(function (row, i) {
      var p = row.split('|').map(function (s) { return s.trim(); });
      if (p.length !== 3 || !p[0] || !p[1] || !p[2]) throw new Error('Use shortcut | action | context on row ' + (i + 1) + '.');
      var key = p[0].toLowerCase() + '|' + p[2].toLowerCase();
      var item = {shortcut: p[0], action: p[1], context: p[2]};
      if (seen[key]) conflicts.push({first: seen[key], second: item}); else seen[key] = item;
      return item;
    });
    var out = ['KEYBOARD SHORTCUT CONFLICT CHECK', 'Shortcuts reviewed: ' + rows.length, ''];
    rows.forEach(function (r) { out.push(r.shortcut + ' | ' + r.action + ' | ' + r.context); });
    out.push('', conflicts.length ? 'CONFLICTS\n' + conflicts.map(function (c) {
      return '- ' + c.second.shortcut + ' in ' + c.second.context + ': ' + c.first.action + ' vs ' + c.second.action;
    }).join('\n') : 'No duplicate shortcut/context pairs detected.');
    out.push('', 'Check platform conventions and avoid conflicting with browser or assistive-technology shortcuts.');
    return joinLines(out);
  }
""")

# 10 — table header semantics review.
card(
    'accessible-table-header-checker', '📊 Accessible Table Header Checker',
    'Review column and row header scopes, blank headers and duplicate labels in a table-planning list.',
    hero('Check the header relationships.', 'One row per header: header | scope | example. Scope can be col, row, colgroup or rowgroup.') +
    area('Table headers', 'HEADERS',
         'Name | col | Ada\nRole | row | Teacher\nNotes |  | Review', rows=6),
    actions('Check table headers'),
    r"""
  function build() {
    var raw = lines('HEADERS');
    if (!raw.length) throw new Error('Add at least one header row.');
    var allowed = ['col', 'row', 'colgroup', 'rowgroup'], seen = {}, issues = [];
    var rows = raw.map(function (row, i) {
      var p = row.split('|').map(function (s) { return s.trim(); });
      if (p.length < 2 || !p[0]) throw new Error('Use header | scope | example on row ' + (i + 1) + '.');
      var scope = (p[1] || '').toLowerCase(), example = p.slice(2).join(' | ');
      if (!scope) issues.push('Row ' + (i + 1) + ' has no scope.');
      else if (allowed.indexOf(scope) < 0) issues.push('Row ' + (i + 1) + ' has an unsupported scope: ' + scope + '.');
      var key = p[0].toLowerCase();
      if (seen[key]) issues.push('Duplicate header label: ' + p[0] + '.'); else seen[key] = true;
      return {header: p[0], scope: scope || 'missing', example: example};
    });
    var out = ['ACCESSIBLE TABLE HEADER CHECK', 'Headers reviewed: ' + rows.length, ''];
    rows.forEach(function (r) { out.push(r.header + ' | ' + r.scope + (r.example ? ' | ' + r.example : '')); });
    out.push('', issues.length ? 'REVIEW\n' + issues.map(function (s) { return '- ' + s; }).join('\n') : 'No basic header issues detected.');
    out.push('', 'Confirm that each header is programmatically associated with its cells; this list is not a rendered-table test.');
    return joinLines(out);
  }
""")

# 11 — prerequisite graph with cycle detection.
card(
    'concept-prerequisite-graph', '🕸️ Concept Prerequisite Graph',
    'Order concepts by their prerequisites and surface missing or circular dependencies.',
    hero('See what must come before what.', 'One row per concept: concept | prerequisite(s) | level. Separate multiple prerequisites with commas.') +
    area('Concepts and prerequisites', 'CONCEPTS',
         'Fractions | — | 1\nEquivalent fractions | Fractions | 2\nCommon denominators | Equivalent fractions | 3\nDecimals | — | 1\nDecimal fractions | Decimals, Fractions | 2', rows=7),
    actions('Build prerequisite order'),
    r"""
  function build() {
    var raw = lines('CONCEPTS');
    if (!raw.length) throw new Error('Add at least one concept.');
    var nodes = {}, edges = {}, state = {}, order = [], cycles = [], external = [], names = {};
    raw.forEach(function (row, i) {
      var p = row.split('|').map(function (s) { return s.trim(); });
      if (p.length < 2 || !p[0]) throw new Error('Use concept | prerequisite(s) | level on row ' + (i + 1) + '.');
      if (names[p[0].toLowerCase()]) throw new Error('Duplicate concept: ' + p[0] + '.');
      names[p[0].toLowerCase()] = true;
      var prereqs = p[1] === '—' || p[1] === '-' ? [] : p[1].split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      nodes[p[0]] = true; edges[p[0]] = prereqs;
    });
    Object.keys(nodes).forEach(function (name) {
      (edges[name] || []).forEach(function (prereq) {
        if (!nodes[prereq] && external.indexOf(prereq) < 0) external.push(prereq);
      });
    });
    function visit(name) {
      if (state[name] === 1) { if (cycles.indexOf(name) < 0) cycles.push(name); return; }
      if (state[name] === 2) return;
      state[name] = 1;
      (edges[name] || []).forEach(function (prereq) { if (nodes[prereq]) visit(prereq); });
      state[name] = 2; order.push(name);
    }
    Object.keys(nodes).forEach(visit);
    var out = ['CONCEPT PREREQUISITE GRAPH', 'Concepts: ' + Object.keys(nodes).length, ''];
    out.push(cycles.length ? 'CIRCULAR DEPENDENCY: ' + cycles.join(' → ') : 'Suggested teaching order:');
    order.forEach(function (name, i) { out.push((i + 1) + '. ' + name); });
    out.push('', external.length ? 'Prerequisites not defined as concepts: ' + Array.from(new Set(external)).join(', ') : 'All named prerequisites are defined.');
    out.push('If there is a cycle, revise the prerequisite relationships before using this order.');
    return joinLines(out);
  }
""")

# 12 — assessment weighting and item allocation.
card(
    'assessment-blueprint-matrix', '🗺️ Assessment Blueprint Matrix',
    'Check assessment weights against total items and show the item allocation for each topic.',
    hero('Make the assessment blueprint add up.', 'One row per topic: topic | weight_pct | items | objective. Weights should total 100.') +
    field('Total assessment items', 'TOTAL_ITEMS', '10', 'number', minimum=1, maximum=1000) +
    area('Assessment blueprint', 'BLUEPRINT',
         'Algebra | 40 | 4 | Solve equations\nGeometry | 35 | 3 | Apply properties\nStatistics | 25 | 3 | Interpret data', rows=6),
    actions('Check assessment blueprint'),
    r"""
  function build() {
    var total = num('TOTAL_ITEMS', 'Total assessment items', 1, 1000);
    var raw = lines('BLUEPRINT');
    if (!raw.length) throw new Error('Add at least one topic row.');
    var weight = 0, items = 0, rows = raw.map(function (row, i) {
      var p = row.split('|').map(function (s) { return s.trim(); });
      if (p.length < 4 || !p[0] || !p[3]) throw new Error('Use topic | weight_pct | items | objective on row ' + (i + 1) + '.');
      var w = Number(p[1]), n = Number(p[2]);
      if (!isFinite(w) || w < 0 || w > 100 || !isFinite(n) || n < 0 || Math.floor(n) !== n) throw new Error('Use a weight from 0 to 100 and a whole item count on row ' + (i + 1) + '.');
      weight += w; items += n;
      return {topic: p[0], weight: w, items: n, objective: p.slice(3).join(' | ')};
    });
    var out = ['ASSESSMENT BLUEPRINT MATRIX', 'Total items: ' + total, 'Weight total: ' + weight + '%',
      'Items entered: ' + items, ''];
    rows.forEach(function (r) {
      var allocated = total * r.weight / 100;
      out.push(r.topic + ' | weight ' + r.weight + '% | entered items ' + r.items + ' | weighted allocation ' + allocated.toFixed(1) + ' | objective: ' + r.objective);
    });
    out.push('', weight === 100 ? 'Weights total 100%.' : 'REVIEW: weights do not total 100%.');
    out.push(items === total ? 'Entered item count matches the total.' : 'REVIEW: entered item count does not match the total.');
    out.push('Use the weighted allocation as a discussion aid, not as a substitute for assessment design.');
    return joinLines(out);
  }
""")

# 13 — misconception-based multiple-choice worksheet.
card(
    'misconception-distractor-workshop', '🧩 Misconception Distractor Workshop',
    'Build multiple-choice questions whose wrong options target specific misconceptions and include an answer key.',
    hero('Make each wrong option do a job.', 'One row per question: question | correct | distractor 1 | distractor 2 | misconception.') +
    area('Question bank', 'QUESTIONS',
         'What is 1/2 + 1/4? | 3/4 | 2/6 | 2/4 | Adding numerators and denominators', rows=6),
    actions('Build distractor worksheet'),
    r"""
  function build() {
    var raw = lines('QUESTIONS');
    if (!raw.length) throw new Error('Add at least one question row.');
    var out = ['MISCONCEPTION DISTRACTOR WORKSHOP', ''];
    raw.forEach(function (row, i) {
      var p = row.split('|').map(function (s) { return s.trim(); });
      if (p.length !== 5 || p.some(function (s) { return !s; })) throw new Error('Use question | correct | distractor 1 | distractor 2 | misconception on row ' + (i + 1) + '.');
      var options = [p[1], p[2], p[3]];
      if (new Set(options.map(function (s) { return s.toLowerCase(); })).size !== 3) throw new Error('Options must be different on row ' + (i + 1) + '.');
      out.push((i + 1) + '. ' + p[0]);
      out.push('A. ' + p[1], 'B. ' + p[2], 'C. ' + p[3], 'Answer: A', 'Misconception feedback: ' + p[4], '');
    });
    out.push('Teacher key: each question uses option A as the correct answer. Shuffle options for learners if needed, then update the key.');
    return joinLines(out);
  }
""")

# 14 — revision error pattern analysis.
card(
    'revision-mistake-pattern-analyser', '📈 Revision Mistake Pattern Analyser',
    'Aggregate revision error counts by topic and prioritise support without treating patterns as a diagnosis.',
    hero('Find patterns to discuss, not labels to apply.', 'One row per topic: topic | error_count | support_needed. Repeat a topic to combine its entries.') +
    area('Revision errors', 'ERRORS',
         'Fractions | 8 | Worked examples\nDecimals | 3 | Number line\nAlgebra | 5 | Symbol notation', rows=6),
    actions('Analyse mistake patterns'),
    r"""
  function build() {
    var raw = lines('ERRORS');
    if (!raw.length) throw new Error('Add at least one error row.');
    var topics = {}, total = 0;
    raw.forEach(function (row, i) {
      var p = row.split('|').map(function (s) { return s.trim(); });
      if (p.length < 3 || !p[0]) throw new Error('Use topic | error_count | support_needed on row ' + (i + 1) + '.');
      var count = Number(p[1]);
      if (!isFinite(count) || count < 0 || Math.floor(count) !== count) throw new Error('Error count must be a whole number on row ' + (i + 1) + '.');
      var key = p[0].toLowerCase();
      if (!topics[key]) topics[key] = {name: p[0], count: 0, support: []};
      topics[key].count += count; total += count;
      if (p.slice(2).join(' | ') && topics[key].support.indexOf(p.slice(2).join(' | ')) < 0) topics[key].support.push(p.slice(2).join(' | '));
    });
    var ordered = Object.keys(topics).map(function (k) { return topics[k]; }).sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
    var out = ['REVISION MISTAKE PATTERN ANALYSIS', 'Total recorded errors: ' + total, 'Topics: ' + ordered.length, ''];
    ordered.forEach(function (t, i) { out.push((i + 1) + '. ' + t.name + ' | ' + t.count + ' errors | support: ' + t.support.join('; ')); });
    out.push('', ordered.length && ordered[0].count > 0 ? 'Largest recorded pattern: ' + ordered[0].name + '. Review the underlying work before choosing support.' : 'No errors recorded.');
    out.push('This summarises entered counts; it does not diagnose a learning difficulty or replace teacher judgement.');
    return joinLines(out);
  }
""")

# 15 — evidence-first lesson reflection.
card(
    'lesson-reflection-evidence-log', '🪞 Lesson Reflection Evidence Log',
    'Record a lesson reflection while keeping observed evidence separate from interpretation and next steps.',
    hero('Evidence first, interpretation second.', 'Use a pupil code or synthetic example rather than unnecessary personal information.') +
    '<div class="ae-grid">' + field('Lesson date', 'DATE', '2026-12-23', 'date') + field('Lesson', 'LESSON', 'Fractions introduction', wide=True) + '</div>' +
    area('Observed evidence', 'EVIDENCE', 'Two pupils explained equivalent fractions using counters.') +
    area('Interpretation — a hypothesis to test', 'INTERPRETATION', 'The counters may have helped those pupils see equivalence.') +
    area('Next step', 'NEXT', 'Try a bar model in the next lesson.'),
    actions('Write reflection log'),
    r"""
  function build() {
    var date = required('DATE', 'Lesson date'), lesson = required('LESSON', 'Lesson');
    var evidence = required('EVIDENCE', 'Observed evidence');
    return joinLines(['LESSON REFLECTION EVIDENCE LOG', 'Date: ' + date, 'Lesson: ' + lesson, '',
      'OBSERVED EVIDENCE', evidence, '', 'INTERPRETATION — HYPOTHESIS, NOT FACT',
      val('INTERPRETATION') || 'None recorded', '', 'NEXT STEP', val('NEXT') || 'None recorded', '',
      'Keep the evidence visible when reviewing the interpretation.']);
  }
""")

# 16 — round-robin small-group rotations.
card(
    'small-group-rotation-scheduler', '🔀 Small-Group Rotation Scheduler',
    'Create a round-robin rotation for groups and activities with a time for every round.',
    hero('Give every group a visible next activity.', 'Enter one group or activity per line. The plan rotates each group through the activities.') +
    area('Groups', 'GROUPS', 'Group A\nGroup B\nGroup C\nGroup D', rows=5, wide=False) +
    area('Activities', 'ACTIVITIES', 'Reading\nMaths\nWriting\nScience', rows=5, wide=False) +
    field('Minutes per rotation', 'MINUTES', '15', 'number', minimum=1, maximum=180),
    actions('Build rotation schedule'),
    r"""
  function build() {
    var groups = lines('GROUPS'), activities = lines('ACTIVITIES');
    if (groups.length < 2 || activities.length < 2) throw new Error('Add at least two groups and two activities.');
    var minutes = num('MINUTES', 'Minutes per rotation', 1, 180);
    function clock(total) { var h = Math.floor(total / 60), m = total % 60; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
    var out = ['SMALL-GROUP ROTATION SCHEDULE', 'Rounds: ' + activities.length, 'Minutes per rotation: ' + minutes, ''];
    for (var round = 0; round < activities.length; round++) {
      out.push('Round ' + (round + 1) + ' | ' + clock(round * minutes) + '–' + clock((round + 1) * minutes));
      groups.forEach(function (group, gi) {
        var activity = activities[(gi + round) % activities.length];
        out.push('  ' + group + ' → ' + activity);
      });
      out.push('');
    }
    out.push('Coverage check: each group visits ' + activities.length + ' activity slots; adjust the plan for accessibility and group needs.');
    return joinLines(out);
  }
""")

# 17 — marker consistency review.
card(
    'assessment-moderation-consistency-checker', '🤝 Assessment Moderation Consistency Checker',
    'Compare two marker scores, calculate their average and flag differences for review.',
    hero('Make differences visible for moderation.', 'One row per candidate: candidate code | marker_a | marker_b. Scores use 0–100.') +
    area('Marker scores', 'SCORES',
         'Candidate A | 72 | 76\nCandidate B | 85 | 85\nCandidate C | 60 | 74', rows=6),
    actions('Check marker consistency'),
    r"""
  function build() {
    var raw = lines('SCORES');
    if (!raw.length) throw new Error('Add at least one score row.');
    var flags = 0, rows = raw.map(function (row, i) {
      var p = row.split('|').map(function (s) { return s.trim(); });
      if (p.length !== 3 || !p[0]) throw new Error('Use candidate code | marker_a | marker_b on row ' + (i + 1) + '.');
      var a = Number(p[1]), b = Number(p[2]);
      if (!isFinite(a) || !isFinite(b) || a < 0 || a > 100 || b < 0 || b > 100) throw new Error('Scores must be between 0 and 100 on row ' + (i + 1) + '.');
      var difference = Math.abs(a - b), flagged = difference > 10;
      if (flagged) flags++;
      return {name: p[0], a: a, b: b, average: (a + b) / 2, difference: difference, flagged: flagged};
    });
    var out = ['ASSESSMENT MODERATION CONSISTENCY CHECK', 'Candidates reviewed: ' + rows.length, 'Differences over 10 points: ' + flags, ''];
    rows.forEach(function (r) { out.push(r.name + ' | A ' + r.a + ' | B ' + r.b + ' | average ' + r.average.toFixed(1) + ' | difference ' + r.difference + (r.flagged ? ' | REVIEW' : '')); });
    out.push('', flags ? 'Discuss flagged differences using the marking criteria and evidence.' : 'No differences over 10 points were entered.');
    out.push('This is an illustrative consistency check, not an official moderation decision.');
    return joinLines(out);
  }
""")

# 18 — formative item quality review.
card(
    'formative-item-quality-reviewer', '🧪 Formative Item Quality Reviewer',
    'Review item difficulty, discrimination and ambiguity flags before using formative questions.',
    hero('Review the question, not just the answer.', 'One row per item: item | difficulty_0_to_1 | discrimination_-1_to_1 | ambiguity_yes/no.') +
    area('Formative items', 'ITEMS',
         'Q1 | 0.65 | 0.35 | no\nQ2 | 0.95 | 0.10 | no\nQ3 | 0.45 | 0.25 | yes', rows=6),
    actions('Review item quality'),
    r"""
  function build() {
    var raw = lines('ITEMS');
    if (!raw.length) throw new Error('Add at least one item row.');
    var flags = 0, rows = raw.map(function (row, i) {
      var p = row.split('|').map(function (s) { return s.trim(); });
      if (p.length !== 4 || !p[0]) throw new Error('Use item | difficulty | discrimination | ambiguity_yes/no on row ' + (i + 1) + '.');
      var difficulty = Number(p[1]), discrimination = Number(p[2]);
      if (!isFinite(difficulty) || difficulty < 0 || difficulty > 1 || !isFinite(discrimination) || discrimination < -1 || discrimination > 1 || !/^(yes|no)$/i.test(p[3])) throw new Error('Check the numeric ranges or yes/no value on row ' + (i + 1) + '.');
      var itemFlags = [];
      if (difficulty < 0.2 || difficulty > 0.8) itemFlags.push('difficulty outside 0.2–0.8');
      if (discrimination < 0.2) itemFlags.push('discrimination below 0.2');
      if (p[3].toLowerCase() === 'yes') itemFlags.push('ambiguity marked yes');
      if (itemFlags.length) flags++;
      return {name: p[0], difficulty: difficulty, discrimination: discrimination, ambiguity: p[3], flags: itemFlags};
    });
    var out = ['FORMATIVE ITEM QUALITY REVIEW', 'Items reviewed: ' + rows.length, 'Items with review flags: ' + flags, ''];
    rows.forEach(function (r) { out.push(r.name + ' | difficulty ' + r.difficulty + ' | discrimination ' + r.discrimination + ' | ambiguity ' + r.ambiguity + (r.flags.length ? ' | ' + r.flags.join('; ') : ' | no basic flags')); });
    out.push('', 'Review flagged items with content and assessment expertise. These thresholds are planning prompts, not a validity claim.');
    return joinLines(out);
  }
""")

# 19 — feedback turnaround capacity planner.
card(
    'teacher-feedback-turnaround-planner', '⏱️ Teacher Feedback Turnaround Planner',
    'Estimate feedback workload and working days needed to return it by a chosen date.',
    hero('Make the feedback workload visible.', 'Working-day estimates exclude weekends; holidays and other commitments need separate planning.') +
    '<div class="ae-grid">' +
    field('Submitted date', 'SUBMITTED', '2026-12-21', 'date') + field('Return by', 'DUE', '2026-12-23', 'date') +
    field('Pieces of work', 'ITEMS', '12', 'number', minimum=1) + field('Minutes per piece', 'MIN_EACH', '8', 'number', minimum=1) +
    field('Available feedback minutes per day', 'DAILY', '60', 'number', minimum=1) + '</div>',
    actions('Plan feedback turnaround'),
    r"""
  function build() {
    function isoDate(id, label) {
      var value = required(id, label);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(Date.parse(value + 'T00:00:00Z'))) throw new Error(label + ' must be a valid YYYY-MM-DD date.');
      return value;
    }
    var submitted = isoDate('SUBMITTED', 'Submitted date'), due = isoDate('DUE', 'Return by');
    var start = Date.parse(submitted + 'T00:00:00Z'), end = Date.parse(due + 'T00:00:00Z');
    if (end < start) throw new Error('Return by date cannot be before the submitted date.');
    var items = num('ITEMS', 'Pieces of work', 1), each = num('MIN_EACH', 'Minutes per piece', 1), daily = num('DAILY', 'Available feedback minutes per day', 1);
    var total = items * each, needed = Math.ceil(total / daily), available = 0;
    for (var d = start; d <= end; d += 86400000) {
      var day = new Date(d).getUTCDay(); if (day !== 0 && day !== 6) available++;
    }
    return joinLines(['TEACHER FEEDBACK TURNAROUND PLAN', 'Submitted: ' + submitted, 'Return by: ' + due,
      'Pieces: ' + items + ' × ' + each + ' minutes = ' + total + ' minutes',
      'Available feedback time: ' + daily + ' minutes per working day',
      'Working days from submission to return date (weekends excluded): ' + available,
      'Working days of feedback needed: ' + needed, '',
      needed <= available ? 'The entered workload fits the available working days.' : 'REVIEW: more capacity, fewer items or a later return date may be needed.',
      'This estimate does not account for holidays or other commitments.']);
  }
""")

# 20 — evidence pack for a parent conference.
card(
    'teacher-parent-conference-evidence-pack', '🤝 Teacher Parent Conference Evidence Pack',
    'Prepare a concise conference pack with strengths, evidence, support actions and a review date.',
    hero('Prepare evidence, not a verdict.', 'Use a pupil code and only the information appropriate for the conference.') +
    '<div class="ae-grid">' + field('Conference date', 'DATE', '2026-12-23', 'date') + field('Pupil code', 'STUDENT', 'Learner A') +
    field('Context', 'CONTEXT', 'Synthetic conference example', wide=True) + '</div>' +
    area('Strengths', 'STRENGTHS', 'Asks questions and explains reasoning clearly.') +
    area('Evidence to discuss', 'EVIDENCE', 'Two recent pieces of work show secure use of equivalent fractions.') +
    area('Support actions', 'SUPPORT', 'Try a bar model and check understanding next lesson.') +
    area('Next review', 'NEXT', 'Review after the next lesson.'),
    actions('Prepare conference pack'),
    r"""
  function build() {
    var date = required('DATE', 'Conference date'), student = required('STUDENT', 'Pupil code');
    var evidence = required('EVIDENCE', 'Evidence to discuss');
    return joinLines(['TEACHER PARENT CONFERENCE EVIDENCE PACK', 'Date: ' + date, 'Pupil code: ' + student,
      'Context: ' + (val('CONTEXT') || 'Not recorded'), '', 'STRENGTHS', val('STRENGTHS') || 'None recorded',
      '', 'EVIDENCE TO DISCUSS', evidence, '', 'SUPPORT ACTIONS', val('SUPPORT') || 'None recorded',
      '', 'NEXT REVIEW', val('NEXT') || 'None recorded', '',
      'Use a pseudonym where appropriate and share only authorised, relevant information.']);
  }
""")
