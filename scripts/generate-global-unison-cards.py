#!/usr/bin/env python3
"""Generate the ten offline Global AI Unison planning cards.

Run: python3 scripts/generate-global-unison-cards.py
Writes: cards/<slug>.html, ten files. MP_CARD_OUT redirects the output.

These are deliberately local planning and rehearsal tools, not a pretended
worldwide agent network. They turn user-supplied rosters, UTC times and text
into portable coordination plans. No agent is discovered, contacted or
authenticated here, and every rehearsal is labelled as scripted.
"""
import html
import os
import re

OUT = os.environ.get('MP_CARD_OUT') or os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'cards')
ADDED = '2026-12-23'
os.makedirs(OUT, exist_ok=True)

BASE_CSS = r"""
#__SLUG__-root{--u-a:#8b7cff;--u-b:#39d5ff;--u-c:#ffd166;--u-ink:var(--text,#e6faff);--u-muted:var(--text-secondary,rgba(230,250,255,.68));--u-panel:rgba(139,124,255,.09);--u-line:rgba(139,124,255,.28)}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root .u-hero{display:flex;align-items:center;gap:13px;padding:15px 16px;margin:0 0 15px;border:1px solid var(--u-line);border-radius:14px;background:linear-gradient(135deg,rgba(139,124,255,.18),rgba(57,213,255,.055));box-shadow:0 8px 24px rgba(0,0,0,.12)}
#__SLUG__-root .u-orb{display:grid;place-items:center;flex:0 0 42px;width:42px;height:42px;border-radius:50%;color:#07111d;background:linear-gradient(135deg,var(--u-b),var(--u-a));font-size:1.35rem;box-shadow:0 0 22px rgba(57,213,255,.25)}
#__SLUG__-root .u-hero strong{display:block;color:var(--u-ink);font-size:.96rem;line-height:1.35}
#__SLUG__-root .u-hero span{display:block;margin-top:4px;color:var(--u-muted);font-size:.76rem;line-height:1.45}
#__SLUG__-root .u-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:11px;margin:12px 0}
#__SLUG__-root .u-field{min-width:0;overflow-wrap:anywhere}
#__SLUG__-root .u-wide{grid-column:1/-1}
#__SLUG__-root label{display:block;margin:0 0 5px;color:var(--u-a);font-size:.76rem;font-weight:700;line-height:1.35}
#__SLUG__-root input,#__SLUG__-root select,#__SLUG__-root textarea{display:block;box-sizing:border-box;width:100%;min-width:0;padding:9px 10px;border:1px solid rgba(255,255,255,.19);border-radius:8px;background:rgba(0,0,0,.25);color:var(--u-ink);font:inherit;font-size:.86rem;line-height:1.45}
#__SLUG__-root textarea{min-height:82px;resize:vertical}
#__SLUG__-root input:focus,#__SLUG__-root select:focus,#__SLUG__-root textarea:focus,#__SLUG__-root button:focus-visible{outline:3px solid var(--u-b);outline-offset:2px}
#__SLUG__-root .u-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#__SLUG__-root button{min-height:38px;padding:8px 13px;border:1px solid rgba(139,124,255,.45);border-radius:8px;background:rgba(139,124,255,.16);color:var(--u-ink);font:inherit;font-size:.8rem;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:rgba(139,124,255,.27)}
#__SLUG__-root button.secondary{border-color:rgba(57,213,255,.35);background:rgba(57,213,255,.07)}
#__SLUG__-root .u-status{min-height:1.4em;margin:7px 0;color:var(--u-b);font-size:.8rem;line-height:1.45}
#__SLUG__-root .u-out{margin:11px 0 0;padding:14px 15px;border:1px solid rgba(255,255,255,.12);border-radius:11px;background:rgba(0,0,0,.25);color:var(--u-ink);font:inherit;font-size:.84rem;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;min-height:3em}
#__SLUG__-root .u-note{margin:13px 0 0;color:var(--u-muted);font-size:.73rem;line-height:1.55}
#__SLUG__-root .u-timeline{display:grid;gap:7px;margin:12px 0}
#__SLUG__-root .u-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:9px 11px;border:1px solid rgba(255,255,255,.11);border-radius:9px;background:rgba(255,255,255,.025)}
#__SLUG__-root .u-row-main{min-width:0;font-size:.82rem;font-weight:700;overflow-wrap:anywhere}
#__SLUG__-root .u-row-meta{min-width:0;color:var(--u-muted);font-size:.73rem;text-align:right;overflow-wrap:anywhere}
#__SLUG__-root .u-score{display:flex;align-items:baseline;gap:7px;margin:12px 0;padding:12px 14px;border:1px solid var(--u-line);border-radius:11px;background:var(--u-panel);color:var(--u-b);font-size:1.65rem;font-weight:800}
#__SLUG__-root .u-score small{color:var(--u-muted);font-size:.75rem;font-weight:400}
#__SLUG__-root .u-bar{height:8px;margin-top:7px;overflow:hidden;border-radius:99px;background:rgba(255,255,255,.09)}
#__SLUG__-root .u-bar>i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--u-a),var(--u-b))}
#__SLUG__-root .u-chorus{display:grid;gap:9px;margin:12px 0;padding:13px;border:1px solid var(--u-line);border-radius:12px;background:radial-gradient(circle at 20% 0,rgba(139,124,255,.16),transparent 55%),rgba(0,0,0,.16)}
#__SLUG__-root .u-voice{display:grid;grid-template-columns:minmax(90px,.8fr) minmax(0,2fr);gap:9px;align-items:center}
#__SLUG__-root .u-voice-name{color:var(--u-ink);font-size:.76rem;overflow-wrap:anywhere}
#__SLUG__-root .u-voice-track{height:12px;overflow:hidden;border-radius:99px;background:rgba(255,255,255,.08)}
#__SLUG__-root .u-voice-track>i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--u-a),var(--u-b),var(--u-c))}
#__SLUG__-root .u-fine{color:var(--u-muted);font-size:.72rem;line-height:1.5}
@media (max-width:520px){#__SLUG__-root .u-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#__SLUG__-root .u-wide{grid-column:1/-1}#__SLUG__-root .u-row{grid-template-columns:1fr}#__SLUG__-root .u-row-meta{text-align:left}#__SLUG__-root .u-voice{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){#__SLUG__-root .u-orb{box-shadow:none}}
"""

HELPERS = r"""
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function num(id, fallback) { var n = parseFloat(val(id)); return isFinite(n) ? n : fallback; }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function lineList(id) { return val(id).split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function output(text) { var e = $('OUT'); if (e) e.textContent = text || ''; }
  function parseUTC(text) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(text || '');
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3] || d.getUTCHours() !== +m[4] || d.getUTCMinutes() !== +m[5]) return null;
    return d;
  }
  function isoUTC(d) { return d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; }
  function parseAgents(id) {
    return lineList(id).map(function (line, i) {
      var p = line.split('|').map(function (s) { return s.trim(); });
      return { name: p[0] || 'Agent ' + (i + 1), role: p[1] || 'agent', zone: p[2] || 'UTC' };
    });
  }
  function renderRows(id, items) {
    var box = $(id); if (!box) return;
    box.textContent = '';
    items.forEach(function (item) {
      var row = document.createElement('div'); row.className = 'u-row'; row.setAttribute('role', 'listitem');
      var main = document.createElement('div'); main.className = 'u-row-main'; main.textContent = item[0];
      var meta = document.createElement('div'); meta.className = 'u-row-meta'; meta.textContent = item[1] || '';
      row.appendChild(main); row.appendChild(meta); box.appendChild(row);
    });
  }
  function copyOutput() {
    var e = $('OUT'); var text = e ? e.textContent : '';
    if (!text) { status('Build the plan first.'); return; }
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


def actions(label='Build the plan'):
    return f'''<div class="u-actions"><button type="button" id="BUILD">{label}</button><button type="button" id="COPY" class="secondary">Copy the plan</button></div>'''


def card(slug, title, desc, body, js):
    body = ids(body, slug)
    css = BASE_CSS.replace('__SLUG__', slug)
    source = f'''<!-- added: {ADDED} -->
<h2 id="{slug}-title">{html.escape(title)}</h2>
<div id="{slug}-root">
<p id="{slug}-desc" class="desc">{html.escape(desc)}</p>
{body}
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
  if (document.readyState === 'loading') {{
    document.addEventListener('DOMContentLoaded', init);
  }} else {{
    init();
  }}
  function init() {{
    if (typeof start === 'function') start();
  }}
}})();
</script>
</div>
'''
    with open(os.path.join(OUT, slug + '.html'), 'w', encoding='utf-8') as f:
        f.write(source)
    print('wrote', slug)


# 1 — a single mission, a roster and a portable round-by-round plan.
card(
    'ai-unison-conductor',
    '🧭 Global AI Unison Conductor',
    'Turn a shared mission and a worldwide roster into a round-by-round UTC coordination plan. A portable rehearsal brief for people who will run the agents themselves.',
    r'''
<div class="u-hero"><div class="u-orb" aria-hidden="true">✦</div><div><strong>One mission. Many regions. One shared beat.</strong><span>Build the plan here, then copy it into the channel your agents already use.</span></div></div>
<div class="u-grid">
  <div class="u-field u-wide"><label for="GOAL">Shared mission</label><input id="GOAL" type="text" maxlength="300" value="Launch a coordinated research brief"></div>
  <div class="u-field u-wide"><label for="ROSTER">Agents and regions — one per line: region | role</label><textarea id="ROSTER" rows="4" maxlength="1800">London | researcher
São Paulo | writer
Tokyo | reviewer</textarea></div>
  <div class="u-field"><label for="START">Start (UTC)</label><input id="START" type="datetime-local" value="2026-12-23T09:00"></div>
  <div class="u-field"><label for="ROUND">Minutes per round</label><input id="ROUND" type="number" min="1" max="240" value="10"></div>
  <div class="u-field"><label for="ROUNDS">Rounds</label><input id="ROUNDS" type="number" min="1" max="12" value="3"></div>
</div>
''' + actions('Compose the unison plan') + r'''
<p id="STATUS" class="u-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="u-out" tabindex="0" role="region" aria-label="Generated unison plan"></pre>
<p class="u-note">Offline planning only: this card does not discover, contact or authenticate agents. Use non-sensitive information and a channel you choose.</p>
''',
    r"""
  function build() {
    var start = parseUTC(val('START'));
    if (!start) { status('Choose a valid UTC start date and time.'); return ''; }
    var agents = parseAgents('ROSTER');
    if (!agents.length) { status('Add at least one agent and region.'); return ''; }
    var round = clamp(Math.round(num('ROUND', 10)), 1, 240);
    var rounds = clamp(Math.round(num('ROUNDS', 3)), 1, 12);
    var end = new Date(start.getTime() + round * rounds * agents.length * 60000);
    var lines = ['GLOBAL AI UNISON — CONDUCTOR', 'Mission: ' + (val('GOAL') || 'Shared mission'), 'Start: ' + isoUTC(start), 'Finish: ' + isoUTC(end), 'Round length: ' + round + ' minutes · Rounds: ' + rounds, ''];
    for (var r = 0; r < rounds; r += 1) {
      lines.push('ROUND ' + (r + 1));
      agents.forEach(function (a, i) {
        var at = new Date(start.getTime() + (r * agents.length + i) * round * 60000);
        lines.push('  ' + (r + 1) + '.' + (i + 1) + '  ' + isoUTC(at) + '  ' + a.name + ' / ' + a.role);
      });
      lines.push('');
    }
    lines.push('HANDOFF RULE: each agent passes one bounded output and any unresolved questions to the next agent.');
    lines.push('Loop guard: one pass per agent per round; a human reviews the final packet.');
    lines.push('This is a portable plan, not evidence that remote agents received or completed a turn.');
    return lines.join('\n');
  }
  wire(build);
"""
)


# 2 — the same UTC instant rendered in several IANA time zones.
card(
    'ai-unison-beat-clock',
    '🌐 Global Beat Clock',
    'Put a distributed agent roster on one UTC timeline and see the same start and finish in each region, with daylight-saving offsets handled by the browser.',
    r'''
<div class="u-hero"><div class="u-orb" aria-hidden="true">◷</div><div><strong>One instant, every region.</strong><span>Use IANA time zones such as Europe/London or Asia/Tokyo.</span></div></div>
<div class="u-grid">
  <div class="u-field"><label for="START">Start (UTC)</label><input id="START" type="datetime-local" value="2026-12-23T09:00"></div>
  <div class="u-field"><label for="DURATION">Duration (minutes)</label><input id="DURATION" type="number" min="1" max="1440" value="60"></div>
  <div class="u-field u-wide"><label for="REGIONS">Regions — one per line: label | IANA time zone</label><textarea id="REGIONS" rows="5" maxlength="1800">London | Europe/London
New York | America/New_York
São Paulo | America/Sao_Paulo
Tokyo | Asia/Tokyo
Sydney | Australia/Sydney</textarea></div>
</div>
''' + actions('Align the regional clocks') + r'''
<p id="STATUS" class="u-status" role="status" aria-live="polite"></p>
<div id="TIMELINE" class="u-timeline" role="list" aria-label="Regional start and finish times"></div>
<pre id="OUT" class="u-out" tabindex="0" role="region" aria-label="Regional clock plan"></pre>
<p class="u-note">The browser supplies the time-zone rules; an invalid zone is reported rather than guessed. This is a schedule, not a live connection.</p>
''',
    r"""
  function zoneParts(date, zone) {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: zone, weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(date);
      var out = {};
      parts.forEach(function (p) { out[p.type] = p.value; });
      return out;
    } catch (e) { return null; }
  }
  function localLabel(date, zone) {
    var p = zoneParts(date, zone);
    if (!p) return null;
    return p.weekday + ' ' + p.day + ' ' + p.month + ' · ' + pad((+p.hour) % 24) + ':' + p.minute;
  }
  function build() {
    var start = parseUTC(val('START'));
    if (!start) { status('Choose a valid UTC start date and time.'); return ''; }
    var duration = clamp(Math.round(num('DURATION', 60)), 1, 1440);
    var end = new Date(start.getTime() + duration * 60000);
    var regions = lineList('REGIONS').map(function (line) {
      var p = line.split('|').map(function (s) { return s.trim(); });
      return { label: p[0] || p[1] || 'Region', zone: p[1] || 'UTC' };
    });
    if (!regions.length) { status('Add at least one region and time zone.'); return ''; }
    var rows = [];
    var lines = ['GLOBAL AI UNISON — BEAT CLOCK', 'UTC start: ' + isoUTC(start), 'UTC finish: ' + isoUTC(end), ''];
    regions.forEach(function (region) {
      var a = localLabel(start, region.zone);
      var b = localLabel(end, region.zone);
      if (!a || !b) {
        lines.push(region.label + ': invalid IANA time zone — ' + region.zone);
        rows.push([region.label, 'Check ' + region.zone]);
        return;
      }
      lines.push(region.label + ' (' + region.zone + '): ' + a + ' → ' + b);
      rows.push([region.label + ' · ' + region.zone, a + ' → ' + b]);
    });
    lines.push('', 'All rows describe the same UTC interval. No agent was contacted.');
    renderRows('TIMELINE', rows);
    return lines.join('\n');
  }
  wire(build);
"""
)


# 3 — dependency-aware parallel waves, with deterministic earliest starts.
card(
    'ai-unison-wave-planner',
    '⚡ Parallel Wave Planner',
    'Schedule dependent agent tasks into parallel waves. Enter task, duration and dependencies; get earliest start, finish and makespan without running a cluster.',
    r'''
<div class="u-hero"><div class="u-orb" aria-hidden="true">⚡</div><div><strong>Parallel where possible. Sequential where it matters.</strong><span>Dependencies determine the waves; independent work can happen together.</span></div></div>
<div class="u-field u-wide"><label for="TASKS">Tasks — one per line: name | minutes | dependencies (comma-separated, optional)</label><textarea id="TASKS" rows="7" maxlength="2400">Brief | 20 |
Research | 40 | Brief
Design | 25 | Brief
Draft | 30 | Research, Design
Review | 20 | Draft
Publish | 10 | Review</textarea></div>
''' + actions('Calculate the parallel waves') + r'''
<p id="STATUS" class="u-status" role="status" aria-live="polite"></p>
<div id="WAVES" class="u-timeline" role="list" aria-label="Calculated task waves"></div>
<pre id="OUT" class="u-out" tabindex="0" role="region" aria-label="Parallel wave schedule"></pre>
<p class="u-note">A planning model with unlimited parallel capacity, not a cluster manager. Unknown dependencies and cycles are rejected.</p>
''',
    r"""
  function build() {
    var tasks = [];
    var byName = {};
    try {
      lineList('TASKS').forEach(function (line) {
        var p = line.split('|').map(function (s) { return s.trim(); });
        var name = p[0];
        var duration = Math.round(parseFloat(p[1]));
        if (!name || !isFinite(duration) || duration <= 0) throw new Error('Each task needs a name and a positive duration.');
        if (byName[name]) throw new Error('Duplicate task: ' + name);
        var task = { name: name, duration: duration, deps: p[2] ? p[2].split(',').map(function (s) { return s.trim(); }).filter(Boolean) : [], wave: 0, start: 0, end: 0, done: false };
        tasks.push(task); byName[name] = task;
      });
      if (!tasks.length) throw new Error('Add at least one task.');
      tasks.forEach(function (t) {
        t.deps.forEach(function (dep) { if (!byName[dep]) throw new Error('Unknown dependency "' + dep + '" for ' + t.name + '.'); if (dep === t.name) throw new Error('A task cannot depend on itself.'); });
      });
      function visit(t, stack) {
        if (t.done) return;
        if (stack.indexOf(t.name) >= 0) throw new Error('Dependency cycle involving ' + t.name + '.');
        stack.push(t.name);
        var wave = 0, start = 0;
        t.deps.forEach(function (dep) { var d = byName[dep]; visit(d, stack); wave = Math.max(wave, d.wave); start = Math.max(start, d.end); });
        stack.pop();
        t.wave = wave + 1; t.start = start; t.end = start + t.duration; t.done = true;
      }
      tasks.forEach(function (t) { visit(t, []); });
    } catch (e) { status(e.message); return ''; }
    var makespan = tasks.reduce(function (m, t) { return Math.max(m, t.end); }, 0);
    var rows = tasks.slice().sort(function (a, b) { return a.wave - b.wave || a.start - b.start || a.name.localeCompare(b.name); }).map(function (t) {
      return ['Wave ' + t.wave + ' · ' + t.name, t.start + '–' + t.end + ' min · ' + t.duration + ' min'];
    });
    var lines = ['GLOBAL AI UNISON — PARALLEL WAVES', 'Makespan: ' + makespan + ' minutes', ''];
    rows.forEach(function (r) { lines.push(r[0] + ' — ' + r[1]); });
    lines.push('', 'Starts are earliest possible times with unlimited parallel capacity.');
    renderRows('WAVES', rows);
    return lines.join('\n');
  }
  wire(build);
"""
)


# 4 — transparent lexical coverage, not a fake semantic agreement score.
card(
    'ai-unison-context-sync',
    '🧩 Shared Context Sync',
    'Compare two agents’ pasted context with a canonical brief. See lexical coverage and missing content words before you ask them to work together.',
    r'''
<div class="u-hero"><div class="u-orb" aria-hidden="true">🧩</div><div><strong>Same brief, or merely similar words?</strong><span>This is a transparent lexical check — not a claim of semantic understanding.</span></div></div>
<div class="u-grid">
  <div class="u-field u-wide"><label for="CANONICAL">Canonical shared context</label><textarea id="CANONICAL" rows="4" maxlength="2400">Mission: launch a shared research brief. Deadline: Friday 17:00 UTC. Research, writing and review must use the same sources.</textarea></div>
  <div class="u-field"><label for="AGENT_A">Agent A context</label><textarea id="AGENT_A" rows="5" maxlength="2400">Mission: launch a shared research brief. Deadline: Friday 17:00 UTC. Use the same sources.</textarea></div>
  <div class="u-field"><label for="AGENT_B">Agent B context</label><textarea id="AGENT_B" rows="5" maxlength="2400">Write a launch brief. Sources should be cited.</textarea></div>
  <div class="u-field"><label for="THRESHOLD">Ready threshold (%)</label><input id="THRESHOLD" type="number" min="0" max="100" value="80"></div>
</div>
''' + actions('Compare the shared context') + r'''
<p id="STATUS" class="u-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="u-out" tabindex="0" role="region" aria-label="Context coverage report"></pre>
<p class="u-note">Coverage counts unique non-stop words from the canonical brief. It cannot prove that two models understood the same meaning.</p>
''',
    r"""
  var STOP = { the:1, a:1, an:1, and:1, or:1, but:1, if:1, of:1, to:1, in:1, on:1, at:1, for:1, with:1, by:1, is:1, are:1, be:1, this:1, that:1, these:1, those:1, must:1, should:1, use:1, from:1, as:1, it:1, its:1 };
  function words(text) { return (String(text || '').toLowerCase().match(/[a-z0-9]+/g) || []); }
  function contentWords(text) { return words(text).filter(function (w) { return w.length > 1 && !STOP[w]; }); }
  function coverage(canonical, agent) {
    var seen = {}, unique = [];
    contentWords(canonical).forEach(function (w) { if (!seen[w]) { seen[w] = true; unique.push(w); } });
    var available = {}; contentWords(agent).forEach(function (w) { available[w] = true; });
    var missing = unique.filter(function (w) { return !available[w]; });
    return { pct: unique.length ? Math.round((unique.length - missing.length) / unique.length * 100) : 100, missing: missing };
  }
  function build() {
    var canonical = val('CANONICAL');
    if (!canonical) { status('Paste the canonical context first.'); return ''; }
    var threshold = clamp(Math.round(num('THRESHOLD', 80)), 0, 100);
    var reports = [['Agent A', val('AGENT_A')], ['Agent B', val('AGENT_B')]].map(function (pair) {
      var c = coverage(canonical, pair[1]);
      return { name: pair[0], pct: c.pct, missing: c.missing };
    });
    var lowest = reports.reduce(function (m, r) { return Math.min(m, r.pct); }, 100);
    var lines = ['GLOBAL AI UNISON — CONTEXT SYNC', 'Canonical context:', canonical, ''];
    reports.forEach(function (r) {
      lines.push(r.name + ': ' + r.pct + '% lexical coverage');
      lines.push('  Missing content words: ' + (r.missing.length ? r.missing.join(', ') : 'none detected'));
    });
    lines.push('', 'Lowest coverage: ' + lowest + '% · Ready threshold: ' + threshold + '%');
    lines.push(lowest >= threshold ? 'Both pasted contexts pass this lexical threshold.' : 'Needs a shared-context pass before unison.');
    lines.push('Lexical coverage is not semantic agreement or proof of understanding.');
    return lines.join('\n');
  }
  wire(build);
"""
)


# 5 — compare self-reported versions without pretending to test compatibility.
card(
    'ai-unison-version-alignment',
    '🧬 Version Alignment Matrix',
    'Compare self-reported model versions and locales across a regional roster, flag drift from a baseline and produce a review list.',
    r'''
<div class="u-hero"><div class="u-orb" aria-hidden="true">🧬</div><div><strong>Know what each agent says it is running.</strong><span>Self-reported versions are inputs to review, not proof of compatibility.</span></div></div>
<div class="u-grid">
  <div class="u-field"><label for="BASELINE">Baseline version</label><input id="BASELINE" type="text" maxlength="100" value="v2.4"></div>
  <div class="u-field u-wide"><label for="AGENTS">Roster — one per line: region | role | version | locale</label><textarea id="AGENTS" rows="5" maxlength="1800">London | researcher | v2.4 | en-GB
São Paulo | writer | v2.4 | pt-BR
Tokyo | reviewer | v2.3 | ja-JP</textarea></div>
</div>
''' + actions('Check version alignment') + r'''
<p id="STATUS" class="u-status" role="status" aria-live="polite"></p>
<div id="VERSION_ROWS" class="u-timeline" role="list" aria-label="Version alignment rows"></div>
<pre id="OUT" class="u-out" tabindex="0" role="region" aria-label="Version alignment report"></pre>
<p class="u-note">No model is queried. A matching version string does not establish identical behaviour; review before a shared run.</p>
''',
    r"""
  function build() {
    var baseline = val('BASELINE') || 'unspecified';
    var agents = lineList('AGENTS').map(function (line, i) {
      var p = line.split('|').map(function (s) { return s.trim(); });
      return { name: p[0] || 'Agent ' + (i + 1), role: p[1] || 'agent', version: p[2] || 'unknown', locale: p[3] || 'unspecified' };
    });
    if (!agents.length) { status('Add at least one agent row.'); return ''; }
    var matches = 0;
    var rows = agents.map(function (a) {
      var aligned = a.version === baseline;
      if (aligned) matches += 1;
      return [a.name + ' / ' + a.role, a.version + ' · ' + a.locale + (aligned ? ' · aligned' : ' · REVIEW')];
    });
    var lines = ['GLOBAL AI UNISON — VERSION MATRIX', 'Baseline: ' + baseline, ''];
    agents.forEach(function (a, i) { lines.push(a.name + ' / ' + a.role + ': ' + a.version + ' · ' + a.locale + (a.version === baseline ? ' · aligned' : ' · REVIEW')); });
    lines.push('', matches + ' of ' + agents.length + ' rows match the baseline string.');
    lines.push(matches === agents.length ? 'All self-reported version strings align; behaviour still needs testing.' : 'Version drift needs a human review before unison.');
    lines.push('Self-reported versions only; no model is queried.');
    renderRows('VERSION_ROWS', rows);
    return lines.join('\n');
  }
  wire(build);
"""
)


# 6 — reproducible token Dice similarity and numeric-token comparison.
card(
    'ai-unison-drift-check',
    '📏 Output Drift Checker',
    'Paste a reference output and a candidate output to measure lexical drift with a transparent token score and compare numeric tokens.',
    r'''
<div class="u-hero"><div class="u-orb" aria-hidden="true">📏</div><div><strong>Find the drift before the handoff.</strong><span>A reproducible lexical score, with numbers checked separately.</span></div></div>
<div class="u-grid">
  <div class="u-field"><label for="REFERENCE">Reference output</label><textarea id="REFERENCE" rows="5" maxlength="2400">The launch brief is ready at 17:00 UTC.</textarea></div>
  <div class="u-field"><label for="CANDIDATE">Candidate output</label><textarea id="CANDIDATE" rows="5" maxlength="2400">The launch brief is ready at 17:00 UTC!</textarea></div>
  <div class="u-field"><label for="THRESHOLD">Aligned threshold (%)</label><input id="THRESHOLD" type="number" min="0" max="100" value="90"></div>
</div>
''' + actions('Measure output drift') + r'''
<p id="STATUS" class="u-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="u-out" tabindex="0" role="region" aria-label="Output drift report"></pre>
<p class="u-note">Token Dice similarity ignores case and punctuation. It does not judge truth, quality or meaning; numeric tokens must also match.</p>
''',
    r"""
  function tokens(text) { return String(text || '').toLowerCase().match(/[a-z0-9]+/g) || []; }
  function similarity(a, b) {
    if (!a.length && !b.length) return 100;
    if (!a.length || !b.length) return 0;
    var counts = {}, intersection = 0;
    a.forEach(function (w) { counts[w] = (counts[w] || 0) + 1; });
    b.forEach(function (w) { if (counts[w]) { intersection += 1; counts[w] -= 1; } });
    return Math.round(intersection * 200 / (a.length + b.length));
  }
  function numbers(text) { return String(text || '').match(/-?\d+(?:\.\d+)?/g) || []; }
  function build() {
    var reference = val('REFERENCE'), candidate = val('CANDIDATE');
    if (!reference || !candidate) { status('Paste both outputs to compare.'); return ''; }
    var threshold = clamp(Math.round(num('THRESHOLD', 90)), 0, 100);
    var score = similarity(tokens(reference), tokens(candidate));
    var a = numbers(reference), b = numbers(candidate);
    var sameNumbers = JSON.stringify(a) === JSON.stringify(b);
    var aligned = score >= threshold && sameNumbers;
    var lines = ['GLOBAL AI UNISON — OUTPUT DRIFT', 'Lexical similarity: ' + score + '%', 'Aligned threshold: ' + threshold + '%', 'Numeric tokens: ' + (sameNumbers ? 'match (' + (a.length ? a.join(', ') : 'none') + ')' : 'differ — reference [' + a.join(', ') + '] candidate [' + b.join(', ') + ']'), '', aligned ? 'PASS: lexical score and numeric tokens meet the rule.' : 'REVIEW: the outputs need a human comparison before unison.', '', 'Token Dice similarity is not a semantic or factual correctness score.'];
    return lines.join('\n');
  }
  wire(build);
"""
)


# 7 — a bounded, sequential relay with an explicit loop guard.
card(
    'ai-unison-relay',
    '🔁 Unison Relay Builder',
    'Turn a roster into a bounded sequential relay: each agent receives one concise packet, performs one turn and passes unresolved questions onward.',
    r'''
<div class="u-hero"><div class="u-orb" aria-hidden="true">🔁</div><div><strong>One turn each. No infinite baton passing.</strong><span>A portable relay with a loop guard and a human review at the end.</span></div></div>
<div class="u-grid">
  <div class="u-field u-wide"><label for="AGENTS">Agents — one per line: region | role</label><textarea id="AGENTS" rows="4" maxlength="1800">London | researcher
São Paulo | writer
Tokyo | reviewer</textarea></div>
  <div class="u-field u-wide"><label for="TASK">Bounded task</label><textarea id="TASK" rows="3" maxlength="1200">Draft, review and approve a launch brief.</textarea></div>
  <div class="u-field u-wide"><label for="CONTEXT">Shared context to include</label><textarea id="CONTEXT" rows="3" maxlength="1800">Use the canonical brief and keep all unresolved questions visible.</textarea></div>
</div>
''' + actions('Build the relay') + r'''
<p id="STATUS" class="u-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="u-out" tabindex="0" role="region" aria-label="Sequential relay plan"></pre>
<p class="u-note">The card writes instructions only. It does not send messages or grant access; use a trusted channel and redact secrets.</p>
''',
    r"""
  function build() {
    var agents = parseAgents('AGENTS');
    if (!agents.length) { status('Add at least one agent and region.'); return ''; }
    var task = val('TASK') || 'Complete one bounded shared task.';
    var context = val('CONTEXT') || 'Use the agreed shared context.';
    var lines = ['GLOBAL AI UNISON — RELAY', 'Task: ' + task, 'Shared context: ' + context, ''];
    agents.forEach(function (a, i) {
      lines.push((i + 1) + '. ' + a.name + ' / ' + a.role);
      lines.push('   Receive: ' + (i === 0 ? 'the shared context and task' : 'the previous agent’s bounded output'));
      lines.push('   Do one turn: ' + task);
      lines.push('   Pass on: one concise output plus unresolved questions; no secrets.');
    });
    lines.push('', 'LOOP GUARD: one pass per agent; stop if the same question returns twice.');
    lines.push('HUMAN REVIEW: inspect the final packet before treating it as approved.');
    return lines.join('\n');
  }
  wire(build);
"""
)


# 8 — a timed checkpoint plan, explicitly not a remote kill switch.
card(
    'ai-unison-pause-resume',
    '⏸️ Pause & Resume Conductor',
    'Create a coordinated UTC checkpoint and resume plan for a distributed roster, including the pause duration and per-agent preservation instructions.',
    r'''
<div class="u-hero"><div class="u-orb" aria-hidden="true">⏸</div><div><strong>A clean pause is a shared checkpoint.</strong><span>Preserve work, stop new turns, then resume only after human confirmation.</span></div></div>
<div class="u-grid">
  <div class="u-field u-wide"><label for="CHECKPOINT">Checkpoint to preserve</label><input id="CHECKPOINT" type="text" maxlength="500" value="Research complete; draft pending review"></div>
  <div class="u-field"><label for="PAUSED_AT">Pause at (UTC)</label><input id="PAUSED_AT" type="datetime-local" value="2026-12-23T10:00"></div>
  <div class="u-field"><label for="RESUME_AT">Resume at (UTC)</label><input id="RESUME_AT" type="datetime-local" value="2026-12-23T10:15"></div>
  <div class="u-field u-wide"><label for="AGENTS">Agents — one per line: region | role</label><textarea id="AGENTS" rows="4" maxlength="1800">London | researcher
São Paulo | writer
Tokyo | reviewer</textarea></div>
</div>
''' + actions('Build the checkpoint plan') + r'''
<p id="STATUS" class="u-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="u-out" tabindex="0" role="region" aria-label="Pause and resume plan"></pre>
<p class="u-note">This is a timed plan, not a remote kill switch. Actual stopping and access control must happen in the systems running the agents.</p>
''',
    r"""
  function build() {
    var paused = parseUTC(val('PAUSED_AT')), resume = parseUTC(val('RESUME_AT'));
    if (!paused || !resume) { status('Choose valid UTC pause and resume times.'); return ''; }
    var minutes = Math.round((resume.getTime() - paused.getTime()) / 60000);
    if (minutes < 0) { status('Resume must be at or after the pause.'); return ''; }
    var agents = parseAgents('AGENTS');
    if (!agents.length) { status('Add at least one agent and region.'); return ''; }
    var lines = ['GLOBAL AI UNISON — CHECKPOINT', 'Pause: ' + isoUTC(paused), 'Resume: ' + isoUTC(resume), 'Pause duration: ' + minutes + ' minutes', 'Checkpoint: ' + (val('CHECKPOINT') || 'Agreed checkpoint'), ''];
    agents.forEach(function (a) {
      lines.push(a.name + ' / ' + a.role + ': preserve current output; start no new turn while paused; resume only after confirmation.');
    });
    lines.push('', 'At resume, each agent reports its checkpoint and any unresolved question before continuing.');
    lines.push('This plan does not stop or control a remote agent by itself.');
    return lines.join('\n');
  }
  wire(build);
"""
)


# 9 — a transparent weighted planning rubric, not a scientific measurement.
card(
    'ai-unison-readiness',
    '📊 Unison Readiness Score',
    'Combine context coverage, version alignment, handoff readiness and timing alignment into a transparent planning score, with the weakest link named.',
    r'''
<div class="u-hero"><div class="u-orb" aria-hidden="true">📊</div><div><strong>Find the weakest link before the chorus.</strong><span>A visible planning rubric — not a measurement of real agent behaviour.</span></div></div>
<div class="u-grid">
  <div class="u-field"><label for="CONTEXT">Context coverage (0–100)</label><input id="CONTEXT" type="number" min="0" max="100" value="85"></div>
  <div class="u-field"><label for="VERSIONS">Version alignment (0–100)</label><input id="VERSIONS" type="number" min="0" max="100" value="75"></div>
  <div class="u-field"><label for="HANDOFFS">Handoff readiness (0–100)</label><input id="HANDOFFS" type="number" min="0" max="100" value="60"></div>
  <div class="u-field"><label for="TIMING">Timing alignment (0–100)</label><input id="TIMING" type="number" min="0" max="100" value="90"></div>
</div>
''' + actions('Calculate readiness') + r'''
<p id="STATUS" class="u-status" role="status" aria-live="polite"></p>
<div id="SCORE" class="u-score" aria-live="polite">—</div>
<div id="READINESS_ROWS" class="u-timeline" role="list" aria-label="Readiness components"></div>
<pre id="OUT" class="u-out" tabindex="0" role="region" aria-label="Readiness report"></pre>
<p class="u-note">Weights: context 30%, versions 25%, handoffs 25%, timing 20%. The score is a heuristic for planning, not a benchmark.</p>
''',
    r"""
  function build() {
    var parts = [
      { name: 'Context coverage', key: 'CONTEXT', weight: 0.30 },
      { name: 'Version alignment', key: 'VERSIONS', weight: 0.25 },
      { name: 'Handoff readiness', key: 'HANDOFFS', weight: 0.25 },
      { name: 'Timing alignment', key: 'TIMING', weight: 0.20 }
    ].map(function (p) { p.value = clamp(Math.round(num(p.key, 0)), 0, 100); p.contribution = p.value * p.weight; return p; });
    var score = Math.round(parts.reduce(function (sum, p) { return sum + p.contribution; }, 0));
    var weakest = parts.slice().sort(function (a, b) { return a.value - b.value; })[0];
    var verdict = score >= 85 ? 'Ready for a rehearsal' : score >= 70 ? 'Promising — close the weakest link' : 'Not ready for unison yet';
    var rows = parts.map(function (p) { return [p.name + ' · weight ' + Math.round(p.weight * 100) + '%', p.value + '/100 · contributes ' + p.contribution.toFixed(2)]; });
    var scoreBox = $('SCORE'); if (scoreBox) scoreBox.textContent = score + '/100';
    renderRows('READINESS_ROWS', rows);
    return ['GLOBAL AI UNISON — READINESS', 'Score: ' + score + '/100', verdict, '', parts.map(function (p) { return p.name + ': ' + p.value + '/100 (weight ' + Math.round(p.weight * 100) + '%)'; }).join('\n'), '', 'Weakest link: ' + weakest.name + ' (' + weakest.value + '/100).', 'Use the related context, version, relay and clock tools to improve it.', 'This heuristic does not measure actual agent behaviour.'].join('\n');
  }
  wire(build);
"""
)


# 10 — a deterministic, visibly scripted chorus; no fake remote AI calls.
card(
    'ai-unison-rehearsal',
    '🎼 Unison Rehearsal Chorus',
    'Rehearse a regional agent roster as a deterministic, scripted chorus of rounds. See each contribution and copy the transcript — no remote AI is contacted.',
    r'''
<div class="u-hero"><div class="u-orb" aria-hidden="true">🎼</div><div><strong>Hear the shape of the chorus before you run it.</strong><span>A local, scripted rehearsal — every contribution is explicitly simulated.</span></div></div>
<div class="u-grid">
  <div class="u-field u-wide"><label for="GOAL">Rehearsal goal</label><input id="GOAL" type="text" maxlength="300" value="Draft a launch brief together"></div>
  <div class="u-field u-wide"><label for="AGENTS">Performers — one per line: region | role</label><textarea id="AGENTS" rows="4" maxlength="1800">London | researcher
São Paulo | writer
Tokyo | reviewer</textarea></div>
  <div class="u-field"><label for="ROUNDS">Scripted rounds</label><input id="ROUNDS" type="number" min="1" max="6" value="3"></div>
  <div class="u-field"><label for="TONE">Rehearsal tone</label><select id="TONE"><option value="calm">Calm and concise</option><option value="playful">Playful chorus</option><option value="careful">Careful reviewer</option></select></div>
</div>
''' + actions('Run the local rehearsal') + r'''
<p id="STATUS" class="u-status" role="status" aria-live="polite"></p>
<div id="CHORUS" class="u-chorus" aria-label="Scripted rehearsal chorus"></div>
<pre id="OUT" class="u-out" tabindex="0" role="region" aria-label="Scripted rehearsal transcript"></pre>
<p class="u-note">Scripted simulation only: no AI model is called and no worldwide connection is made. Replace the script with real outputs in your own trusted workflow.</p>
''',
    r"""
  function build() {
    var agents = parseAgents('AGENTS');
    if (!agents.length) { status('Add at least one performer.'); return ''; }
    var rounds = clamp(Math.round(num('ROUNDS', 3)), 1, 6);
    var tone = val('TONE') || 'calm';
    var goal = val('GOAL') || 'Complete a shared task';
    var lines = ['GLOBAL AI UNISON — SCRIPTED REHEARSAL', 'Goal: ' + goal, 'Tone: ' + tone, 'SIMULATION: these contributions are templates, not remote model output.', ''];
    var chorus = $('CHORUS'); if (chorus) chorus.textContent = '';
    for (var r = 0; r < rounds; r += 1) {
      lines.push('ROUND ' + (r + 1));
      agents.forEach(function (a, i) {
        var role = a.role.toLowerCase();
        var contribution;
        if (tone === 'playful') contribution = role.indexOf('review') >= 0 ? 'I bring the final sparkle and check the ending.' : role.indexOf('write') >= 0 ? 'I add a bright new verse to the shared brief.' : 'I bring the facts to the chorus.';
        else if (tone === 'careful') contribution = role.indexOf('review') >= 0 ? 'I check the evidence and name any unresolved question.' : role.indexOf('write') >= 0 ? 'I draft one bounded section and flag uncertainty.' : 'I provide the context and check the handoff.';
        else contribution = role.indexOf('review') >= 0 ? 'I review the packet and list remaining questions.' : role.indexOf('write') >= 0 ? 'I draft the next bounded section.' : 'I share the relevant context.';
        lines.push('  ' + a.name + ' / ' + a.role + ': ' + contribution);
        if (chorus) {
          var row = document.createElement('div'); row.className = 'u-voice';
          var name = document.createElement('div'); name.className = 'u-voice-name'; name.textContent = 'R' + (r + 1) + ' · ' + a.name;
          var track = document.createElement('div'); track.className = 'u-voice-track';
          var bar = document.createElement('i'); bar.style.width = (35 + ((r * 17 + i * 23) % 60)) + '%';
          track.appendChild(bar); row.appendChild(name); row.appendChild(track); chorus.appendChild(row);
        }
      });
      lines.push('');
    }
    lines.push('SYNC COMPLETE: all scripted turns finished. Human review is still required.');
    return lines.join('\n');
  }
  wire(build);
"""
)


if __name__ == '__main__':
    if not os.path.isdir(OUT):
        os.makedirs(OUT)
    print('Wrote ten Global AI Unison cards to', OUT)
