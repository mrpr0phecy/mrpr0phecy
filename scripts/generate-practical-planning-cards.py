#!/usr/bin/env python3
"""Generate sixty local-first practical planning and safety cards.

Run: python3 scripts/generate-practical-planning-cards.py
Writes: cards/<slug>.html. MP_CARD_OUT redirects output for drift checks.

The cards are planning aids, not medical, legal, or device-provider advice.
All input stays in the page; drafts use only this browser's local storage.
"""
from __future__ import annotations

import html
import json
import os

OUT = os.environ.get("MP_CARD_OUT") or os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "cards"
)
os.makedirs(OUT, exist_ok=True)

CSS = r"""
#__SLUG__-root{color:var(--text,#e6faff);font-family:var(--font-sans,system-ui,sans-serif);line-height:1.55}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root h2{margin:0 0 7px;color:var(--accent,#2dd4ff);font-size:1.35rem;line-height:1.25}
#__SLUG__-root .ppl-desc{max-width:75ch;margin:0 0 14px;color:var(--text-secondary,rgba(230,250,255,.75));font-size:.9rem}
#__SLUG__-root .ppl-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
#__SLUG__-root .ppl-wide{grid-column:1/-1}
#__SLUG__-root label{display:block;margin:0 0 5px;color:var(--accent,#2dd4ff);font-size:.82rem;font-weight:700}
#__SLUG__-root input,#__SLUG__-root textarea,#__SLUG__-root select{display:block;width:100%;min-width:0;min-height:44px;padding:9px 10px;border:1px solid #8a9aa5;border-radius:8px;background:var(--surface,#101c25);color:inherit;font:inherit;font-size:.9rem}
#__SLUG__-root textarea{min-height:100px;resize:vertical}
#__SLUG__-root input:focus,#__SLUG__-root textarea:focus,#__SLUG__-root select:focus,#__SLUG__-root button:focus-visible{outline:3px solid #ffd700;outline-offset:2px}
#__SLUG__-root .ppl-actions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 7px}
#__SLUG__-root button{min-height:44px;padding:9px 13px;border:1px solid var(--accent,#2dd4ff);border-radius:8px;background:rgba(45,212,255,.14);color:var(--accent,#2dd4ff);font:inherit;font-size:.82rem;font-weight:750;cursor:pointer}
#__SLUG__-root button.secondary{border-color:#8a9aa5;background:rgba(255,255,255,.04);color:inherit}
#__SLUG__-root .ppl-status{min-height:1.5em;margin:7px 0;color:var(--text-secondary,rgba(230,250,255,.75));font-size:.82rem}
#__SLUG__-root .ppl-output{max-height:520px;overflow:auto;margin:10px 0 0;padding:13px;border:1px solid #8a9aa5;border-radius:8px;background:var(--surface,#101c25);color:inherit;font:inherit;font-size:.84rem;white-space:pre-wrap;overflow-wrap:anywhere}
#__SLUG__-root .ppl-note{margin-top:13px;color:var(--text-secondary,rgba(230,250,255,.7));font-size:.8rem}
#__SLUG__-root .ppl-note summary{cursor:pointer;color:var(--accent,#2dd4ff)}
#__SLUG__-root .ppl-note p{margin:8px 0 0}
@media(max-width:520px){#__SLUG__-root .ppl-grid{grid-template-columns:1fr}#__SLUG__-root input:not([type="checkbox"]),#__SLUG__-root textarea,#__SLUG__-root select{font-size:16px}#__SLUG__-root .ppl-actions{display:grid;grid-template-columns:1fr 1fr}#__SLUG__-root .ppl-actions button{width:100%}}
@media(prefers-reduced-motion:reduce){#__SLUG__-root *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
"""

HELPERS = r"""
  var KEY = 'mp.practical.__SLUG__.v1';
  var lastText = '';
  function $(id) { return root.querySelector('#__SLUG__-' + id); }
  function read() {
    var values = {};
    root.querySelectorAll('[data-key]').forEach(function (el) {
      var key = el.getAttribute('data-key');
      if (el.type === 'file') {
        var files = Array.prototype.slice.call(el.files || []);
        values[key] = files.map(function (file) { return file.name; }).join(', ');
        values[key + 'Files'] = files;
      } else {
        values[key] = el.value;
      }
      if (el.tagName === 'SELECT' && el.selectedIndex >= 0) values[key + 'Label'] = el.options[el.selectedIndex].text;
    });
    return values;
  }
  function lines(raw) { return String(raw || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function numbered(raw) { return lines(raw).map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n'); }
  function records(raw, label, count) {
    var rows = lines(raw);
    if (!rows.length) throw new Error('Add at least one ' + label + ' row.');
    return rows.map(function (row, i) {
      var parts = row.split('|').map(function (s) { return s.trim(); });
      if (parts.length < count) throw new Error('Row ' + (i + 1) + ': expected ' + count + ' pipe-separated fields for ' + label + '.');
      return parts;
    });
  }
  function format(template, values) {
    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, function (_, key) {
      return values[key] == null ? '' : String(values[key]);
    });
  }
  function numberRaw(raw, label, minimum, integer, maximum) {
    raw = String(raw == null ? '' : raw).trim();
    var n = Number(raw);
    if (raw === '' || !isFinite(n)) throw new Error(label + ' is required.');
    if (minimum !== undefined && n < minimum) throw new Error(label + ' must be at least ' + minimum + '.');
    if (maximum !== undefined && n > maximum) throw new Error(label + ' must be at most ' + maximum + '.');
    if (integer && Math.floor(n) !== n) throw new Error(label + ' must be a whole number.');
    return n;
  }
  function num(values, key, label, minimum, integer, maximum) {
    return numberRaw(values[key], label, minimum, integer, maximum);
  }
  function timeValue(raw, label) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(raw || ''))) throw new Error(label + ' must use HH:MM.');
    return raw;
  }
  function timePlus(raw, minutes, label) {
    timeValue(raw, label || 'Start time');
    var parts = raw.split(':'), total = (Number(parts[0]) * 60 + Number(parts[1]) + minutes) % 1440;
    if (total < 0) total += 1440;
    return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  }
  function timeBetween(start, end, label) {
    timeValue(start, (label || 'Start') + ' time'); timeValue(end, (label || 'End') + ' time');
    var a = start.split(':'), b = end.split(':'), startMinutes = Number(a[0]) * 60 + Number(a[1]), endMinutes = Number(b[0]) * 60 + Number(b[1]);
    return (endMinutes - startMinutes + 1440) % 1440 || 1440;
  }
  function dateValue(raw, label) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(label + ' must use YYYY-MM-DD.');
    var d = new Date(raw + 'T00:00:00Z');
    if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== raw) throw new Error(label + ' must be a real date.');
    return raw;
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function save(values) {
    try {
      var serialisable = JSON.stringify(values, function (key, value) {
        return /Files$/.test(key) ? undefined : value;
      });
      localStorage.setItem(KEY, serialisable);
      return true;
    } catch (e) { return false; }
  }
  function restore() {
    var raw;
    try { raw = localStorage.getItem(KEY); } catch (e) { return false; }
    if (!raw) return false;
    try {
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return false;
      root.querySelectorAll('[data-key]').forEach(function (el) {
        var key = el.getAttribute('data-key');
        if (el.type !== 'file' && typeof saved[key] === 'string') el.value = saved[key];
      });
      return true;
    } catch (e) { return false; }
  }
  function fail(e) {
    if (!root.isConnected) return;
    lastText = '';
    $('output').textContent = '';
    $('status').textContent = e && e.message ? e.message : 'Check the entries and try again.';
  }
  function finish(text, values) {
    if (!root.isConnected) return;
    if (typeof text !== 'string' || !text.trim()) {
      fail(new Error('Complete the fields to create a plan.'));
      return;
    }
    lastText = text;
    $('output').textContent = text;
    var saved = save(values);
    $('status').textContent = 'Plan created. ' + (saved ? 'Draft saved in this browser.' : 'Storage unavailable; copy or download the plan.');
  }
  function make() {
    var values, result;
    try {
      values = read();
      REQUIRED.forEach(function (item) {
        if (!String(values[item[0]] || '').trim()) throw new Error(item[1] + ' is required.');
      });
      result = build(values);
    } catch (e) {
      fail(e);
      return;
    }
    if (result && typeof result.then === 'function') {
      lastText = '';
      $('output').textContent = '';
      $('status').textContent = 'Working locally…';
      result.then(function (text) { finish(text, values); }, fail);
    } else {
      finish(result, values);
    }
  }
  function copyPlan() {
    if (!root.isConnected) return;
    if (!lastText) { $('status').textContent = 'Create the plan first.'; return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastText).then(function () {
        if (root.isConnected) $('status').textContent = 'Plan copied locally.';
      }, function () {
        if (root.isConnected) $('status').textContent = 'Clipboard unavailable; select and copy the plan.';
      });
    } else { $('status').textContent = 'Clipboard unavailable; select and copy the plan.'; }
  }
  function downloadPlan() {
    if (!root.isConnected) return;
    if (!lastText) { $('status').textContent = 'Create the plan first.'; return; }
    try {
      var url = URL.createObjectURL(new Blob([lastText], {type: 'text/plain;charset=utf-8'}));
      var a = document.createElement('a');
      a.href = url; a.download = '__SLUG__-plan.txt';
      root.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      $('status').textContent = 'Download created locally.';
    } catch (e) { $('status').textContent = 'Download unavailable; select and copy the plan.'; }
  }
  function init() {
    if (!document.getElementById('__SLUG__-root')) return;
    var form = root.querySelector('form');
    form.addEventListener('submit', function (event) { event.preventDefault(); make(); });
    $('save').addEventListener('click', function () {
      var saved = save(read());
      $('status').textContent = saved ? 'Draft saved in this browser.' : 'Storage unavailable; copy or download the plan.';
    });
    $('copy').addEventListener('click', copyPlan);
    $('download').addEventListener('click', downloadPlan);
    if (restore()) $('status').textContent = 'Draft restored. Create the plan to refresh it.';
  }
"""


def field(slug: str, index: int, spec: dict) -> str:
    key = spec["key"]
    label = html.escape(spec["label"])
    fid = f"{slug}-field-{index}"
    wide = " ppl-wide" if spec.get("wide") else ""
    required = ' aria-required="true"' if spec.get("required") else ""
    kind = spec.get("kind", "text")
    default = spec.get("default", "")
    if kind == "textarea":
        control = f'<textarea id="{fid}" data-key="{key}" rows="{spec.get("rows", 6)}" maxlength="4000"{required}>{html.escape(str(default))}</textarea>'
    elif kind == "select":
        options = []
        for value, text in spec.get("options", []):
            selected = " selected" if str(value) == str(default) else ""
            options.append(f'<option value="{html.escape(str(value), quote=True)}"{selected}>{html.escape(str(text))}</option>')
        control = f'<select id="{fid}" data-key="{key}"{required}>' + "".join(options) + "</select>"
    elif kind == "file":
        control = f'<input id="{fid}" data-key="{key}" type="file" accept="image/*" multiple{required}>'
    else:
        attrs = f' type="{html.escape(kind, quote=True)}"'
        if kind == "number":
            attrs += ' inputmode="decimal"'
            if "min" in spec:
                attrs += f' min="{spec["min"]}"'
            if "max" in spec:
                attrs += f' max="{spec["max"]}"'
            attrs += ' step="any"'
        if default != "":
            attrs += f' value="{html.escape(str(default), quote=True)}"'
        control = f'<input id="{fid}" data-key="{key}"{attrs}{required}>'
    return f'<div class="ppl-field{wide}"><label for="{fid}">{label}</label>{control}</div>'


def card(tool: dict) -> str:
    slug = tool["slug"]
    fields = []
    required = []
    for i, spec in enumerate(tool["fields"]):
        spec = dict(spec)
        if spec["key"] in tool.get("required", []):
            spec["required"] = True
            required.append([spec["key"], spec["label"]])
        fields.append(field(slug, i, spec))
    css = CSS.replace("__SLUG__", slug)
    helpers = HELPERS.replace("__SLUG__", slug)
    template = json.dumps(tool["template"], ensure_ascii=False)
    prepare = tool.get("prepare", "")
    build_body = tool.get("build")
    if build_body is None:
        build_body = prepare + "\n    return format(TEMPLATE, values);"
    note = tool.get("note", "Inputs and drafts stay in this browser. No account, network request, or tracking is used.")
    return f'''<section id="{slug}-root" aria-labelledby="{slug}-title">
<style>{css}</style>
<h2 id="{slug}-title">{html.escape(tool["title"])}</h2>
<p id="{slug}-desc" class="ppl-desc">{html.escape(tool["description"])}</p>
<form id="{slug}-form">
<div class="ppl-grid">{''.join(fields)}</div>
<div class="ppl-actions">
<button type="submit" id="{slug}-build">Create plan</button>
<button type="button" class="secondary" id="{slug}-save">Save draft</button>
<button type="button" class="secondary" id="{slug}-copy">Copy plan</button>
<button type="button" class="secondary" id="{slug}-download">Download .txt</button>
</div>
</form>
<p id="{slug}-status" class="ppl-status" role="status" aria-live="polite"></p>
<pre id="{slug}-output" class="ppl-output" aria-label="Generated plan" tabindex="0"></pre>
<details class="ppl-note"><summary>Privacy and scope</summary><p>{html.escape(note)}</p></details>
<script>
(function () {{
  'use strict';
  var root = document.getElementById('{slug}-root');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = 'true';
  var TEMPLATE = {template};
  var REQUIRED = {json.dumps(required, ensure_ascii=False)};
  function format(template, values) {{ return template.replace(/\{{([a-zA-Z0-9_]+)\}}/g, function (_, key) {{ return values[key] == null ? '' : String(values[key]); }}); }}
  function build(values) {{
{build_body}
  }}
{helpers}
  // The fragment is inline after its root, so init works during parsing and
  // when the shell injects an already-loaded fragment. No document listener
  // is left behind when tool.html replaces the card.
  init();
}})();
</script>
</section>
'''


TOOLS = [
    {
        "slug": "flowchart-studio", "title": "🧭 Flowchart Studio",
        "description": "Build a readable flowchart from plain steps or labelled branches, then export it as text.",
        "category": "Algorithms & Computer Science",
        "fields": [
            {"key": "start", "label": "Starting point", "default": "Start"},
            {"key": "steps", "label": "Steps or branches (one per line; branches use | Yes: … | No: …)", "kind": "textarea", "default": "Gather the inputs\nCheck the assumptions | Yes: Choose the next action | No: Resolve the assumptions\nChoose the next action", "wide": True},
            {"key": "end", "label": "End point", "default": "Done"},
        ],
        "required": ["start", "steps", "end"],
        "template": "FLOWCHART\nStart: {start}\n{flow}\nEnd: {end}\nExport note: review branch targets before using this as a process diagram.",
        "prepare": """    var seen = Object.create(null), flow = [];
    lines(values.steps).forEach(function (row, i) {
      var parts = row.split('|').map(function (s) { return s.trim(); }), label = parts[0];
      if (!label) throw new Error('Step ' + (i + 1) + ' needs a label.');
      if (seen[label.toLowerCase()]) throw new Error('Duplicate step label: ' + label + '.');
      seen[label.toLowerCase()] = true;
      flow.push((i + 1) + '. ' + label);
      parts.slice(1).forEach(function (branch) {
        var match = branch.match(/^([^:]+):\\s*(.+)$/);
        if (!match || !match[2].trim()) throw new Error('Branch on step ' + (i + 1) + ' must use Label: target.');
        flow.push('   ├─ ' + match[1].trim() + ': ' + match[2].trim());
      });
      if (i < lines(values.steps).length - 1) flow.push('   ↓');
    });
    values.flow = flow.join('\\n');""",
    },
    {
        "slug": "ergonomic-workstation-planner", "title": "🪑 Ergonomic Workstation Planner",
        "description": "Compare screen, keyboard, mouse, and elbow measurements to plan a workstation and movement breaks.",
        "category": "Productivity & Lifestyle",
        "fields": [
            {"key": "eyeHeight", "label": "Seated eye height (cm)", "kind": "number", "default": 110, "min": 50, "max": 250},
            {"key": "screenTop", "label": "Screen top height (cm)", "kind": "number", "default": 105, "min": 30, "max": 250},
            {"key": "screenDistance", "label": "Screen distance (cm)", "kind": "number", "default": 60, "min": 20, "max": 200},
            {"key": "elbowHeight", "label": "Elbow height (cm)", "kind": "number", "default": 75, "min": 40, "max": 150},
            {"key": "keyboardHeight", "label": "Keyboard height (cm)", "kind": "number", "default": 72, "min": 30, "max": 150},
            {"key": "mouseHeight", "label": "Mouse height (cm)", "kind": "number", "default": 74, "min": 30, "max": 150},
            {"key": "movement", "label": "Movement reminder", "default": "Stand or move for 2–5 minutes each hour", "wide": True},
        ],
        "required": ["eyeHeight", "screenTop", "screenDistance", "elbowHeight", "keyboardHeight", "mouseHeight", "movement"],
        "template": "WORKSTATION SETUP\nScreen: top is {screenRelation}; distance {screenDistance} cm. {screenAction}\nKeyboard: {keyboardRelation}. {keyboardAction}\nMouse: {mouseRelation}. {mouseAction}\nMovement: {movement}\nCheck: feet supported, glare reduced, wrists neutral, and no sustained twisting.\nGeneral ergonomic planning only; adjust to your body and seek professional advice for persistent pain.",
        "prepare": """    var eye = num(values, 'eyeHeight', 'Seated eye height', 50, false, 250), top = num(values, 'screenTop', 'Screen top height', 30, false, 250), distance = num(values, 'screenDistance', 'Screen distance', 20, false, 200);
    var elbow = num(values, 'elbowHeight', 'Elbow height', 40, false, 150), keyboard = num(values, 'keyboardHeight', 'Keyboard height', 30, false, 150), mouse = num(values, 'mouseHeight', 'Mouse height', 30, false, 150);
    function relation(a, b, noun) { var d = Math.round((a - b) * 10) / 10; if (Math.abs(d) < .5) return 'level with ' + noun; return Math.abs(d) + ' cm ' + (d > 0 ? 'above' : 'below') + ' ' + noun; }
    values.screenRelation = relation(top, eye, 'eye level');
    values.keyboardRelation = relation(keyboard, elbow, 'elbow height');
    values.mouseRelation = relation(mouse, elbow, 'elbow height');
    values.screenAction = distance < 40 ? 'Move the screen a little farther away.' : (distance > 100 ? 'Consider moving the screen closer.' : 'Keep the distance comfortable and reduce glare.');
    values.keyboardAction = Math.abs(keyboard - elbow) > 5 ? 'Raise or lower the keyboard toward elbow height.' : 'Keep shoulders relaxed and wrists neutral.';
    values.mouseAction = Math.abs(mouse - elbow) > 5 ? 'Bring the mouse toward the same height as the keyboard.' : 'Keep the mouse close to the keyboard.';""",
    },
    {
        "slug": "standing-desk-micro-movement-coach", "title": "⏱️ Standing Desk Micro-Movement Coach",
        "description": "Turn a work block into a clock-timed posture and gentle movement schedule.",
        "category": "Health & Fitness",
        "fields": [
            {"key": "startTime", "label": "Work starts", "kind": "time", "default": "09:00"},
            {"key": "workMinutes", "label": "Work block (minutes)", "kind": "number", "default": 50, "min": 1, "max": 480},
            {"key": "interval", "label": "Break interval (minutes)", "kind": "number", "default": 25, "min": 5, "max": 120},
            {"key": "breakMinutes", "label": "Each break (minutes)", "kind": "number", "default": 3, "min": 1, "max": 15},
        ],
        "required": ["startTime", "workMinutes", "interval", "breakMinutes"],
        "template": "MICRO-MOVEMENT PLAN\nStart: {startTime} · work block: {workMinutes} min · break every {interval} min · each break {breakMinutes} min\nTotal planned break time: {totalBreak} min\n{schedule}\nUse gentle movement within your comfort; this is not medical advice.",
        "prepare": """    var work = num(values, 'workMinutes', 'Work block', 1, false, 480), interval = num(values, 'interval', 'Break interval', 5, false, 120), brk = num(values, 'breakMinutes', 'Each break', 1, false, 15);
    timeValue(values.startTime, 'Work start');
    var count = Math.max(1, Math.ceil(work / interval)), schedule = [], previous = -1;
    for (var i = 1; i <= count; i += 1) {
      var at = Math.min(work, i * interval);
      if (at === previous) continue;
      previous = at;
      var clock = timePlus(values.startTime, at + (i - 1) * brk, 'Work start');
      schedule.push('Break ' + i + ' at ' + clock + ' (' + at + ' work min): stand, roll shoulders, and walk gently for ' + brk + ' min.');
    }
    values.schedule = schedule.join('\\n');
    values.totalBreak = schedule.length * brk;""",
        "note": "General movement planning only; not medical advice. Use movement within your comfort and seek appropriate professional advice for persistent pain or worsening symptoms.",
    },
    {
        "slug": "home-office-acoustic-softening-planner", "title": "🔇 Home Office Acoustic Softening Planner",
        "description": "Prioritise noise sources and allocate a budget for low-cost acoustic softening.",
        "category": "Home & DIY",
        "fields": [
            {"key": "room", "label": "Room or workspace", "default": "Home office"},
            {"key": "roomSize", "label": "Room size", "kind": "select", "default": "medium", "options": [["small", "Small"], ["medium", "Medium"], ["large", "Large"]]},
            {"key": "budget", "label": "Budget (£)", "kind": "number", "default": 50, "min": 0, "max": 10000},
            {"key": "sources", "label": "Noise sources (one per line)", "kind": "textarea", "default": "Laptop fan\nStreet noise\nKeyboard clicks", "wide": True},
        ],
        "required": ["room", "budget", "sources"],
        "template": "ACOUSTIC PLAN — {room} ({roomSizeLabel})\nBudget: £{budget}\n{sourceList}\nBudget allocation: {budgetPlan}\nPriority: {priority}\n1. Reduce the loudest source at its origin where possible.\n2. Add soft furnishings away from the desk.\n3. Test one change at a time and keep the cheapest effective option.",
        "prepare": """    var budget = num(values, 'budget', 'Budget', 0, false, 10000), sourceRows = lines(values.sources);
    values.sourceList = sourceRows.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\\n');
    values.budgetPlan = 'source reduction £' + (budget * .4).toFixed(2) + ' · soft furnishings £' + (budget * .4).toFixed(2) + ' · testing £' + (budget * .2).toFixed(2);
    values.priority = values.roomSize === 'small' ? 'Try soft furnishings first; they are often easiest to change in a small room.' : (values.roomSize === 'large' ? 'Start with the loudest source; a large room may need source reduction before furnishings.' : 'Compare one source-reduction change with one soft-furnishing change.');""",
    },
    {
        "slug": "notification-budget-planner", "title": "🔕 Notification Budget Planner",
        "description": "Choose quiet hours, notification categories, and an urgent-contact rule, with a review plan.",
        "category": "Productivity & Lifestyle",
        "fields": [
            {"key": "quietStart", "label": "Quiet hours start", "kind": "time", "default": "22:00"},
            {"key": "quietEnd", "label": "Quiet hours end", "kind": "time", "default": "07:00"},
            {"key": "allowUrgent", "label": "Urgent-contact rule", "kind": "select", "default": "favourites", "options": [["favourites", "Allow calls from favourites"], ["none", "Silence everything"]]},
            {"key": "categories", "label": "Categories to silence (one per line)", "kind": "textarea", "default": "Work messages\nNews alerts\nSocial notifications", "wide": True},
        ],
        "required": ["quietStart", "quietEnd", "categories"],
        "template": "NOTIFICATION BUDGET\nQuiet hours: {quietStart}–{quietEnd} ({quietDuration} hours)\nCategories to silence:\n{categoryList}\nUrgent-contact rule: {allowUrgentLabel}\nReview after 7 days: keep what you actually used, mute the rest, and adjust the quiet window.",
        "prepare": """    if (values.quietStart === values.quietEnd) throw new Error('Quiet hours start and end must be different.');
    var quietMinutes = timeBetween(values.quietStart, values.quietEnd, 'Quiet hours');
    values.quietDuration = (quietMinutes / 60).toFixed(1);
    values.categoryList = numbered(values.categories);""",
    },
    {
        "slug": "context-switch-cost-visualizer", "title": "🔀 Context-Switch Cost Visualizer",
        "description": "Compare task-switching patterns side by side and see focused time and effective output estimates.",
        "category": "Productivity & Lifestyle",
        "fields": [
            {"key": "scenarios", "label": "Scenarios (Pattern | block minutes | switches | minutes lost/switch | planned tasks)", "kind": "textarea", "default": "Fewer switches | 60 | 2 | 4 | 12\nFrequent switches | 60 | 8 | 4 | 12\nLong block | 90 | 3 | 5 | 12", "wide": True},
        ],
        "required": ["scenarios"],
        "template": "CONTEXT-SWITCH COST COMPARISON\nPattern | block | switches | switching time | focused time | effective tasks\n{comparison}\n{summary}\nEstimate only: use your own observations and adjust for the work you need to do.",
        "prepare": """    var rows = records(values.scenarios, 'scenario', 5), comparisons = [];
    rows.forEach(function (p, i) {
      if (!p[0]) throw new Error('Scenario ' + (i + 1) + ' needs a pattern name.');
      var block = numberRaw(p[1], 'Scenario ' + (i + 1) + ' block minutes', 1, false, 1440), switches = numberRaw(p[2], 'Scenario ' + (i + 1) + ' switches', 0, true, 10000), per = numberRaw(p[3], 'Scenario ' + (i + 1) + ' minutes lost per switch', 0, false, 1440), tasks = numberRaw(p[4], 'Scenario ' + (i + 1) + ' planned tasks', 0, false, 10000);
      var lost = switches * per, focus = Math.max(0, block - lost), effective = tasks * (focus / block);
      comparisons.push({name: p[0], block: block, switches: switches, lost: lost, focus: focus, effective: effective, tasks: tasks, over: lost > block});
    });
    comparisons.sort(function (a, b) { return b.focus - a.focus || a.lost - b.lost; });
    values.comparison = comparisons.map(function (c) { return c.name + ' | ' + c.block + ' min | ' + c.switches + ' switches | ' + c.lost.toFixed(1) + ' min | ' + c.focus.toFixed(1) + ' min | ' + c.effective.toFixed(1) + ' of ' + c.tasks + (c.over ? ' — switching time exceeds the block' : ''); }).join('\\n');
    values.summary = comparisons.length ? 'Most focused time: ' + comparisons[0].name + ' (' + comparisons[0].focus.toFixed(1) + ' min).' : '';""",
    },
    {
        "slug": "decision-outcome-journal", "title": "📓 Decision Outcome Journal",
        "description": "Record several choices, compare expected with actual results, and flag reviews that are due.",
        "category": "Productivity & Lifestyle",
        "fields": [
            {"key": "entries", "label": "Entries (Decision date | Decision | Expected | Actual | Revisit date | Lesson)", "kind": "textarea", "default": "2026-12-01 | Try a shorter meeting agenda | Fewer off-topic moments |  | 2026-12-15 | Review the agenda next time\n2026-12-10 | Try a daily planning slot | Fewer forgotten tasks |  | 2026-12-29 | Add a lesson after trying it", "wide": True},
            {"key": "referenceDate", "label": "Reference date (defaults to today)", "kind": "date", "default": ""},
        ],
        "required": ["entries"],
        "template": "DECISION OUTCOME JOURNAL\nReference date: {reference}\n{entries}\n{summary}\nThis compares expectations with outcomes; it does not score the decision or replace a decision log.",
        "prepare": """    var reference = values.referenceDate ? dateValue(values.referenceDate, 'Reference date') : todayISO(), rows = records(values.entries, 'journal entry', 6), overdue = 0, today = 0, upcoming = 0;
    values.reference = reference;
    values.entries = rows.map(function (p, i) {
      var decided = dateValue(p[0], 'Decision date on row ' + (i + 1));
      if (!p[1] || !p[2]) throw new Error('Row ' + (i + 1) + ': decision and expected result are required.');
      var revisit = p[4].trim(), status = 'No review date';
      if (revisit) {
        dateValue(revisit, 'Revisit date on row ' + (i + 1));
        if (revisit < reference) { status = 'Review overdue'; overdue += 1; }
        else if (revisit === reference) { status = 'Review today'; today += 1; }
        else { status = 'Review upcoming'; upcoming += 1; }
      }
      return (i + 1) + '. ' + p[1] + '\\n   Decided: ' + decided + ' · Expected: ' + p[2] + '\\n   Actual: ' + (p[3].trim() || 'Not recorded yet') + ' · Revisit: ' + (revisit || 'Not set') + ' (' + status + ')\\n   Lesson: ' + (p[5].trim() || 'Not recorded yet');
    }).join('\\n');
    values.summary = overdue ? overdue + ' review(s) overdue; ' + today + ' due today; ' + upcoming + ' upcoming.' : (today ? today + ' review(s) due today; ' + upcoming + ' upcoming.' : upcoming + ' review(s) upcoming; no overdue reviews.');""",
    },
    {
        "slug": "weekly-reset-ritual-builder", "title": "🧹 Weekly Reset Ritual Builder",
        "description": "Build a clock-timed weekly review, declutter, planning, and rest ritual.",
        "category": "Productivity & Lifestyle",
        "fields": [
            {"key": "startTime", "label": "Ritual starts", "kind": "time", "default": "18:00"},
            {"key": "duration", "label": "Total minutes", "kind": "number", "default": 30, "min": 5, "max": 240},
            {"key": "review", "label": "Review step", "default": "Review commitments and messages"},
            {"key": "declutter", "label": "Declutter step", "default": "Clear one small area"},
            {"key": "plan", "label": "Plan step", "default": "Choose three priorities"},
            {"key": "rest", "label": "Rest step", "default": "Take a proper break", "wide": True},
        ],
        "required": ["startTime", "duration", "review", "declutter", "plan", "rest"],
        "template": "WEEKLY RESET — {duration} minutes from {startTime}\n{schedule}\nFinish by writing down the next small action.",
        "prepare": """    var total = num(values, 'duration', 'Total minutes', 5, false, 240), review = Math.max(1, Math.round(total * .25)), declutter = Math.max(1, Math.round(total * .35)), plan = Math.max(1, Math.round(total * .25)), rest = total - review - declutter - plan;
    if (rest < 1) { declutter = Math.max(1, declutter - (1 - rest)); rest = total - review - declutter - plan; }
    if (rest < 1) { plan = Math.max(1, plan - (1 - rest)); rest = total - review - declutter - plan; }
    timeValue(values.startTime, 'Ritual start');
    var cursor = values.startTime, schedule = [];
    function step(label, minutes, text) { schedule.push(label + ' (' + minutes + ' min) at ' + cursor + ': ' + text); cursor = timePlus(cursor, minutes, 'Ritual start'); }
    step('Review', review, values.review); step('Declutter', declutter, values.declutter); step('Plan', plan, values.plan); step('Rest', rest, values.rest);
    values.schedule = schedule.join('\\n');""",
    },
    {
        "slug": "job-application-follow-up-tracker", "title": "🎯 Job Application Follow-Up Tracker",
        "description": "Track applications and see which follow-ups are overdue, due today, or upcoming.",
        "category": "Productivity & Lifestyle",
        "fields": [
            {"key": "applications", "label": "Applications (Company | Role | Applied | Follow-up | Next step)", "kind": "textarea", "default": "Example Ltd | Product designer | 2026-12-01 | 2026-12-15 | Send a short follow-up\nAnother Org | UX researcher | 2026-12-10 | 2026-12-29 | Share a relevant work sample", "wide": True},
            {"key": "referenceDate", "label": "Reference date (defaults to today)", "kind": "date", "default": ""},
        ],
        "required": ["applications"],
        "template": "JOB APPLICATION FOLLOW-UP\nReference date: {reference}\n{summary}\n{entries}\nA follow-up is a chance to add value, not to pressure a decision.",
        "prepare": """    var reference = values.referenceDate ? dateValue(values.referenceDate, 'Reference date') : todayISO(), rows = records(values.applications, 'application', 5), overdue = 0, today = 0, upcoming = 0, items = [];
    values.reference = reference;
    rows.forEach(function (p, i) {
      if (!p[0] || !p[1]) throw new Error('Application row ' + (i + 1) + ': company and role are required.');
      var applied = dateValue(p[2], 'Applied date on row ' + (i + 1)), follow = dateValue(p[3], 'Follow-up date on row ' + (i + 1));
      if (follow < applied) throw new Error('Application row ' + (i + 1) + ': follow-up cannot be before the applied date.');
      var status = follow < reference ? 'Follow-up overdue' : (follow === reference ? 'Follow up today' : 'Upcoming');
      if (follow < reference) overdue += 1; else if (follow === reference) today += 1; else upcoming += 1;
      items.push({company: p[0], role: p[1], applied: applied, follow: follow, next: p[4].trim() || 'Choose a next step', status: status});
    });
    items.sort(function (a, b) { return a.follow < b.follow ? -1 : (a.follow > b.follow ? 1 : a.company.localeCompare(b.company)); });
    values.entries = items.map(function (p, i) { return (i + 1) + '. ' + p.company + ' — ' + p.role + '\\n   Applied: ' + p.applied + ' · Follow-up: ' + p.follow + ' (' + p.status + ')\\n   Next: ' + p.next; }).join('\\n');
    values.summary = overdue + ' overdue · ' + today + ' due today · ' + upcoming + ' upcoming';""",
    },
    {
        "slug": "performance-review-evidence-ledger", "title": "📊 Performance Review Evidence Ledger",
        "description": "Collect accomplishments with evidence, impact, and feedback for a performance review.",
        "category": "Productivity & Lifestyle",
        "fields": [
            {"key": "role", "label": "Role / review context (optional)", "default": ""},
            {"key": "achievements", "label": "Achievement | Evidence | Impact (one per line)", "kind": "textarea", "default": "Led the onboarding redesign | Before/after completion data | Reduced handoffs by two\nImproved handover notes | Team feedback and revised template | Fewer repeated questions", "wide": True},
            {"key": "reviewDate", "label": "Review date (optional)", "kind": "date", "default": ""},
            {"key": "feedback", "label": "Feedback or questions to discuss (optional)", "kind": "textarea", "default": "Which achievement should I highlight first?", "wide": True},
        ],
        "required": ["achievements"],
        "template": "PERFORMANCE REVIEW EVIDENCE LEDGER\nRole / context: {role}\nReview date: {reviewDate}\n{summary}\n{entries}\nFeedback / questions: {feedback}\n{issues}",
        "prepare": """    var rows = records(values.achievements, 'achievement', 3), issues = [], complete = 0;
    values.reviewDate = values.reviewDate ? dateValue(values.reviewDate, 'Review date') : 'Not set';
    values.role = values.role.trim() || 'Not set';
    values.feedback = values.feedback.trim() || 'No additional feedback recorded.';
    values.entries = rows.map(function (p, i) {
      if (!p[0].trim()) throw new Error('Achievement row ' + (i + 1) + ' needs an achievement.');
      if (!p[1].trim() || !p[2].trim()) issues.push('Row ' + (i + 1) + ': add evidence and a measurable impact.');
      else complete += 1;
      return (i + 1) + '. ' + p[0] + '\\n   Evidence: ' + (p[1].trim() || 'Missing') + '\\n   Impact: ' + (p[2].trim() || 'Missing');
    }).join('\\n');
    values.summary = rows.length + ' accomplishment(s); ' + complete + ' with evidence and impact';
    values.issues = issues.length ? 'Check: ' + issues.join(' ') : 'Every entry has evidence and an impact.';""",
    },
    {
        "slug": "professional-feedback-request-generator", "title": "💬 Professional Feedback Request Generator",
        "description": "Turn a specific question into a concise, respectful feedback request for a colleague or manager.",
        "category": "Productivity & Lifestyle",
        "fields": [
            {"key": "recipient", "label": "Recipient", "default": "Alex"},
            {"key": "relationship", "label": "Relationship", "kind": "select", "default": "manager", "options": [["manager", "Manager"], ["teammate", "Teammate"], ["mentor", "Mentor"], ["client", "Client"]]},
            {"key": "focus", "label": "Feedback focus", "kind": "select", "default": "impact", "options": [["impact", "Impact and examples"], ["strength", "A strength to build on"], ["growth", "One thing to try next"]]},
            {"key": "question", "label": "Specific question", "kind": "textarea", "default": "Which part of my work had the clearest impact?", "wide": True},
            {"key": "deadline", "label": "Preferred response date (optional)", "kind": "date", "default": ""},
        ],
        "required": ["recipient", "question"],
        "template": "FEEDBACK REQUEST\nTo: {recipient} ({relationshipLabel})\nSubject: A specific request for feedback\n{request}\nMy question: {question}\nPlease include one strength and one thing to try next.\n{deadlineNote}",
        "prepare": """    var prompts = {impact: 'Could you share specific examples of my work that had the most impact?', strength: 'Could you tell me one strength I should build on, with an example?', growth: 'Could you suggest one thing I could try next, with a specific example?'};
    values.request = prompts[values.focus] || prompts.impact;
    values.deadlineNote = values.deadline ? 'Please respond by ' + dateValue(values.deadline, 'Preferred response date') + '.' : 'When you have a moment this week.';""",
    },
    {
        "slug": "team-retro-facilitator", "title": "🗣️ Team Retro Facilitator",
        "description": "Run a timed stop/start/continue retrospective and leave actions with owners and dates.",
        "category": "Productivity & Lifestyle",
        "fields": [
            {"key": "team", "label": "Team", "default": "Product team"},
            {"key": "duration", "label": "Duration (minutes)", "kind": "number", "default": 45, "min": 15, "max": 180},
            {"key": "stop", "label": "Stop doing", "kind": "textarea", "default": "Too many status updates", "wide": True},
            {"key": "start", "label": "Start doing", "kind": "textarea", "default": "A written decision log", "wide": True},
            {"key": "keep", "label": "Continue doing", "kind": "textarea", "default": "Short focused work blocks", "wide": True},
            {"key": "actions", "label": "Actions (Action | Owner | Date)", "kind": "textarea", "default": "Write the decision log | Sam | 2026-12-30", "wide": True},
        ],
        "required": ["team", "duration", "stop", "start", "keep"],
        "template": "TEAM RETRO — {team}\n{agenda}\nActions:\n{actionList}\nClose by confirming one owner and one date for each action.",
        "prepare": """    var total = num(values, 'duration', 'Duration', 15, false, 180), intro = Math.min(5, Math.floor(total / 5)), close = Math.min(5, total - intro), remaining = total - intro - close, stop = Math.round(remaining * .3), start = Math.round(remaining * .35), keep = remaining - stop - start;
    values.agenda = 'Welcome and goals (' + intro + ' min)\\nStop (' + stop + ' min): ' + values.stop + '\\nStart (' + start + ' min): ' + values.start + '\\nContinue (' + keep + ' min): ' + values.keep + '\\nActions and close (' + close + ' min)';
    var actionRows = values.actions.trim() ? records(values.actions, 'action', 3) : [], actionList = [];
    actionRows.forEach(function (p, i) {
      if (!p[0] || !p[1]) throw new Error('Action row ' + (i + 1) + ': action and owner are required.');
      actionList.push((i + 1) + '. ' + p[0] + ' — Owner: ' + p[1] + ' · Date: ' + (p[2] ? dateValue(p[2], 'Action date on row ' + (i + 1)) : 'Not set'));
    });
    values.actionList = actionList.length ? actionList.join('\\n') : 'No actions recorded yet.';""",
    },
    {
        "slug": "device-sale-transfer-checklist", "title": "📱 Device Sale & Transfer Checklist",
        "description": "Prepare a device for a safe sale or ownership transfer with explicit completion checks.",
        "category": "Intelligence & Security",
        "fields": [
            {"key": "device", "label": "Device", "default": "Phone"},
            {"key": "recipient", "label": "New owner", "default": "New owner"},
            {"key": "accounts", "label": "Accounts to sign out of (one per line)", "kind": "textarea", "default": "Email\nCloud storage\nBanking apps", "wide": True},
            {"key": "backup", "label": "Backup verified?", "kind": "select", "default": "no", "options": [["no", "No"], ["yes", "Yes"]]},
            {"key": "signout", "label": "Accounts signed out?", "kind": "select", "default": "no", "options": [["no", "No"], ["yes", "Yes"]]},
            {"key": "reset", "label": "Factory reset complete?", "kind": "select", "default": "no", "options": [["no", "No"], ["yes", "Yes"]]},
            {"key": "verify", "label": "New owner setup verified?", "kind": "select", "default": "no", "options": [["no", "No"], ["yes", "Yes"]]},
        ],
        "required": ["device", "accounts", "recipient"],
        "template": "DEVICE SALE / TRANSFER CHECKLIST — {device}\nFor handover to {recipient}\nAccounts to sign out of:\n{accountList}\nProgress: {completed} of 4 checks complete\nNext action: {next}\nStatus — backup: {backupLabel}; accounts signed out: {signoutLabel}; reset: {resetLabel}; new-owner setup: {verifyLabel}\nUse the device maker's official instructions; do not share passwords or verification codes.",
        "prepare": """    values.accountList = numbered(values.accounts);
    var checks = ['backup', 'signout', 'reset', 'verify'], completed = checks.filter(function (key) { return values[key] === 'yes'; }).length;
    values.completed = completed;
    if (values.backup !== 'yes') values.next = 'Stop: back up and verify photos, contacts, files, and recovery methods first.';
    else if (values.signout !== 'yes') values.next = 'Sign out of every listed account and remove the device from account/device lists where applicable.';
    else if (values.reset !== 'yes') values.next = 'Complete a factory reset using the official device instructions.';
    else if (values.verify !== 'yes') values.next = 'Confirm the new owner can set up their own accounts before final handover.';
    else values.next = 'All four checks are complete; review the device once more before handover.';""",
        "note": "This is a planning checklist, not a substitute for the device maker's official instructions. Never share passwords or verification codes.",
    },
    {
        "slug": "old-phone-secure-wipe-guide", "title": "🧼 Old Phone Secure Wipe Guide",
        "description": "Follow a backup-first, lock-aware checklist before resetting an old phone safely.",
        "category": "Intelligence & Security",
        "fields": [
            {"key": "device", "label": "Device", "default": "Old phone"},
            {"key": "backups", "label": "Backups to verify (one per line)", "kind": "textarea", "default": "Photos\nContacts\nTwo-factor recovery methods", "wide": True},
            {"key": "backupVerified", "label": "Backup verified?", "kind": "select", "default": "no", "options": [["no", "No"], ["yes", "Yes"]]},
            {"key": "lockDisabled", "label": "Activation lock / Find My disabled?", "kind": "select", "default": "no", "options": [["no", "No"], ["yes", "Yes"]]},
            {"key": "resetReady", "label": "Charged and updated?", "kind": "select", "default": "no", "options": [["no", "No"], ["yes", "Yes"]]},
        ],
        "required": ["device", "backups"],
        "template": "SECURE WIPE GUIDE — {device}\nBackups to verify:\n{backupList}\nReadiness: {ready} of 3 checks complete\nDecision: {decision}\n1. Charge the device and update it.\n2. Turn off Find My / activation lock using official instructions.\n3. Remove SIM/eSIM and memory card if applicable.\n4. Factory reset using the official device menu.\n5. Verify the device is locked and no accounts remain.\nIf you cannot verify the backup, stop and recover it first.",
        "prepare": """    values.backupList = numbered(values.backups);
    var checks = ['backupVerified', 'lockDisabled', 'resetReady'], ready = checks.filter(function (key) { return values[key] === 'yes'; }).length;
    values.ready = ready;
    if (values.backupVerified !== 'yes') values.decision = 'STOP: verify the backup before erasing anything.';
    else if (values.lockDisabled !== 'yes') values.decision = 'STOP: disable the activation lock / Find My using the official account and device instructions.';
    else if (values.resetReady !== 'yes') values.decision = 'Charge and update the device before starting the reset.';
    else values.decision = 'The pre-reset checks are complete; follow the official reset menu and verify the final locked state.';""",
        "note": "This guide does not perform a wipe. Use the device maker's official instructions and never share passwords or verification codes.",
    },
    {
        "slug": "lost-device-response-checklist", "title": "🛟 Lost Device Response Checklist",
        "description": "Plan immediate device, SIM/eSIM, and account-protection steps for a lost device.",
        "category": "Survival & Emergency Readiness",
        "fields": [
            {"key": "device", "label": "Device", "default": "Phone"},
            {"key": "accounts", "label": "Accounts to protect (one per line)", "kind": "textarea", "default": "Email\nBanking\nWork account", "wide": True},
            {"key": "trustedDevice", "label": "Another trusted device available?", "kind": "select", "default": "no", "options": [["no", "No"], ["yes", "Yes"]]},
            {"key": "providerContacted", "label": "Mobile/network provider contacted?", "kind": "select", "default": "no", "options": [["no", "No"], ["yes", "Yes"]]},
            {"key": "remoteLock", "label": "Official remote-lock tool used?", "kind": "select", "default": "no", "options": [["no", "No"], ["yes", "Yes"]]},
        ],
        "required": ["device", "accounts"],
        "template": "LOST DEVICE RESPONSE — {device}\nAccounts to protect:\n{accountList}\nStatus — trusted device: {trustedDeviceLabel}; provider contacted: {providerContactedLabel}; remote lock: {remoteLockLabel}\nPriority: {priority}\nImmediate steps:\n1. Use another trusted device to sign in to the listed accounts where possible.\n2. Change passwords and revoke active sessions through official account settings.\n3. Contact your mobile/network provider and ask about locking the SIM/eSIM.\n4. Use official Find My / remote-lock tools; do not attempt to recover the device yourself.\n5. Report fraud or identity concerns through the relevant official channel.\nNever share passwords or verification codes.",
        "prepare": """    values.accountList = numbered(values.accounts);
    if (values.trustedDevice !== 'yes') values.priority = 'Find another trusted device first; do not use the lost device to test account access.';
    else if (values.providerContacted !== 'yes') values.priority = 'Contact the mobile/network provider and ask about securing the SIM/eSIM.';
    else if (values.remoteLock !== 'yes') values.priority = 'Use the official Find My / remote-lock tool if available.';
    else values.priority = 'Review account sessions and recovery methods, then report any fraud or identity concerns through official channels.';""",
        "note": "Use official provider and account recovery channels. This checklist does not replace emergency services or a security professional.",
    },
    {
        "slug": "digital-legacy-inventory", "title": "🗂️ Digital Legacy Inventory",
        "description": "Catalogue devices, accounts, and handover instructions for a trusted successor.",
        "category": "Productivity & Lifestyle",
        "fields": [
            {"key": "entries", "label": "Item | Location | Successor | Instructions (one per line)", "kind": "textarea", "default": "Laptop | Home office safe | Alex | Password manager and recovery notes", "wide": True},
            {"key": "successor", "label": "Trusted successor", "default": "Alex"},
        ],
        "required": ["entries", "successor"],
        "template": "DIGITAL LEGACY INVENTORY\nSuccessor: {successor}\n{summary}\n{entries}\n{issues}\nStore this inventory securely. Do not include passwords or verification codes.",
        "prepare": """    var rows = records(values.entries, 'inventory', 4), issues = [];
    values.entriesText = rows.map(function (p, i) {
      if (!p[2] || !p[3]) issues.push('Row ' + (i + 1) + ': add a successor and instructions.');
      return (i + 1) + '. ' + p[0] + ' — Location: ' + p[1] + ' · Successor: ' + (p[2] || 'Missing') + ' · Instructions: ' + (p[3] || 'Missing');
    }).join('\\n');
    values.entries = values.entriesText;
    values.summary = rows.length + ' item(s) in the inventory';
    values.issues = issues.length ? 'Check: ' + issues.join(' ') : 'Every item has a successor and instructions.';""",
    },
    {
        "slug": "noise-sensitivity-trip-planner", "title": "🎧 Noise Sensitivity Trip Planner",
        "description": "Plan a trip around expected noise, ear protection, and clock-timed quiet stops.",
        "category": "Accessibility & Assistive Tools",
        "fields": [
            {"key": "destination", "label": "Destination", "default": "Weekend market"},
            {"key": "noise", "label": "Expected noise", "kind": "select", "default": "moderate", "options": [["quiet", "Quiet"], ["moderate", "Moderate"], ["busy", "Busy"], ["very-busy", "Very busy"]]},
            {"key": "sensitivity", "label": "Sensitivity", "kind": "select", "default": "medium", "options": [["low", "Low"], ["medium", "Medium"], ["high", "High"]]},
            {"key": "startTime", "label": "Trip starts", "kind": "time", "default": "10:00"},
            {"key": "duration", "label": "Trip duration (minutes)", "kind": "number", "default": 90, "min": 15, "max": 600},
            {"key": "restEvery", "label": "Consider a quiet stop every (minutes)", "kind": "number", "default": 30, "min": 10, "max": 180},
        ],
        "required": ["destination", "noise", "sensitivity", "startTime", "duration", "restEvery"],
        "template": "NOISE-SENSITIVITY TRIP PLAN\nDestination: {destination}; start: {startTime}; duration: {duration} min\nNoise: {noiseLabel} · sensitivity: {sensitivityLabel}\nRoute: {advice}\nBring: ear protection, water, and a way to take a break.\nQuiet stops:\n{breakList}\nGeneral planning only; not medical advice.",
        "prepare": """    var duration = num(values, 'duration', 'Trip duration', 15, false, 600), restEvery = num(values, 'restEvery', 'Quiet-stop interval', 10, false, 180);
    timeValue(values.startTime, 'Trip start');
    values.advice = (values.noise === 'very-busy' || values.sensitivity === 'high') ? 'Plan a quieter arrival time and a longer break; choose a route with an easy exit.' : 'Plan short quiet stops and keep an easy exit available.';
    var stops = ['Before leaving: choose a quiet meeting point and check the expected noise.'], count = Math.floor(duration / restEvery);
    for (var i = 1; i <= count; i += 1) {
      var at = i * restEvery;
      if (at >= duration) break;
      stops.push(timePlus(values.startTime, at, 'Trip start') + ' — step outside for 5–10 minutes if needed.');
    }
    values.breakList = stops.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\\n');""",
        "note": "General planning only; not medical advice. Seek appropriate professional advice for persistent or worsening symptoms.",
    },
    {
        "slug": "smell-sensitivity-environment-audit", "title": "👃 Smell Sensitivity Environment Audit",
        "description": "Identify odour sources and choose practical ventilation, removal, or exit steps.",
        "category": "Accessibility & Assistive Tools",
        "fields": [
            {"key": "room", "label": "Room or space", "default": "Living room"},
            {"key": "severity", "label": "Current impact", "kind": "select", "default": "moderate", "options": [["mild", "Mild"], ["moderate", "Moderate"], ["severe", "Severe / worsening"]]},
            {"key": "ventilation", "label": "Ventilation action", "kind": "select", "default": "window", "options": [["window", "Open a window"], ["extractor", "Use extractor fan"], ["remove", "Remove or isolate the source"], ["none", "No ventilation available"]]},
            {"key": "sources", "label": "Sources to address (one per line)", "kind": "textarea", "default": "Fragranced cleaner\nIncense\nPet odour", "wide": True},
        ],
        "required": ["room", "sources", "ventilation", "severity"],
        "template": "ENVIRONMENT AUDIT — {room}\nCurrent impact: {severityLabel}\nSources to address:\n{sourceList}\nVentilation action: {ventilationLabel}\nPriority: {priority}\n1. Identify the strongest source first.\n2. Remove or isolate it where safe.\n3. Ventilate and leave if symptoms worsen.\nGeneral planning only; not medical advice.",
        "prepare": """    values.sourceList = numbered(values.sources);
    values.priority = values.severity === 'severe' ? 'Leave the area if you can do so safely and seek appropriate help; do not stay to test the source.' : (values.ventilation === 'none' ? 'Remove or isolate the source if safe, or leave the area; ventilation is not available.' : 'Address the strongest source first, then ventilate and check how you feel.');""",
        "note": "General planning only; not medical advice. Leave the area and seek appropriate help if symptoms are severe or worsening.",
    },
    {
        "slug": "light-sensitivity-workspace-audit", "title": "💡 Light Sensitivity Workspace Audit",
        "description": "Check glare, lighting, contrast, flicker, and viewing distance to prioritise workspace changes.",
        "category": "Accessibility & Assistive Tools",
        "fields": [
            {"key": "workspace", "label": "Workspace", "default": "Desk by a window"},
            {"key": "lighting", "label": "Lighting", "kind": "select", "default": "natural", "options": [["natural", "Natural light"], ["ceiling", "Ceiling lights"], ["lamp", "Desk lamp"], ["mixed", "Mixed"]]},
            {"key": "glare", "label": "Glare", "kind": "select", "default": "some", "options": [["none", "None"], ["some", "Some"], ["strong", "Strong"]]},
            {"key": "screenDistance", "label": "Screen distance (cm)", "kind": "number", "default": 60, "min": 20, "max": 300},
            {"key": "flicker", "label": "Flicker", "kind": "select", "default": "unknown", "options": [["none", "None noticed"], ["some", "Some"], ["strong", "Strong"], ["unknown", "Not checked"]]},
            {"key": "contrast", "label": "Screen contrast", "kind": "select", "default": "good", "options": [["good", "Good"], ["poor", "Poor"], ["unknown", "Not checked"]]},
        ],
        "required": ["workspace", "lighting", "glare", "screenDistance", "flicker", "contrast"],
        "template": "LIGHT-SENSITIVITY WORKSPACE AUDIT\nWorkspace: {workspace}; screen distance: {screenDistance} cm\nLighting: {lightingLabel}; glare: {glareLabel}; flicker: {flickerLabel}; contrast: {contrastLabel}\nDistance check: {distanceNote}\nAction: {action}\nGeneral planning only; not medical advice.",
        "prepare": """    var distance = num(values, 'screenDistance', 'Screen distance', 20, false, 300);
    values.distanceNote = distance < 40 ? 'Move the screen a little farther away and recheck comfort.' : (distance > 100 ? 'Consider moving the screen closer and reducing glare.' : 'Keep the viewing distance under review.');
    values.action = values.glare === 'strong' ? 'Move the desk or use a diffuse screen filter first.' : (values.flicker === 'strong' ? 'Check the display and lighting for flicker; change one variable at a time.' : ((values.contrast === 'poor' || values.contrast === 'unknown') ? 'Check screen brightness and contrast before adjusting the room.' : 'Keep glare, flicker, and contrast under review.'));""",
        "note": "General planning only; not medical advice. Seek appropriate professional advice for persistent or worsening symptoms.",
    },
    {
        "slug": "accessible-travel-itinerary", "title": "♿ Accessible Travel Itinerary",
        "description": "Plan step-free routes, transport checks, timed rest stops, and a companion plan.",
        "category": "Accessibility & Assistive Tools",
        "fields": [
            {"key": "destination", "label": "Destination", "default": "Coastal town"},
            {"key": "transport", "label": "Transport", "kind": "select", "default": "train", "options": [["train", "Train"], ["bus", "Bus"], ["car", "Car"], ["ferry", "Ferry"], ["walking", "Walking"]]},
            {"key": "startTime", "label": "Journey starts", "kind": "time", "default": "09:00"},
            {"key": "duration", "label": "Duration (minutes)", "kind": "number", "default": 120, "min": 30, "max": 600},
            {"key": "restEvery", "label": "Plan a rest stop every (minutes)", "kind": "number", "default": 45, "min": 15, "max": 240},
            {"key": "needs", "label": "Access needs (one per line)", "kind": "textarea", "default": "Step-free routes\nFrequent rest stops", "wide": True},
        ],
        "required": ["destination", "transport", "startTime", "duration", "restEvery", "needs"],
        "template": "ACCESSIBLE TRAVEL ITINERARY\nDestination: {destination}; transport: {transportLabel}; start: {startTime}; time: {duration} min\nConfirm with the provider:\n{needList}\nPlanned rest stops:\n{stopList}\nPlan: step-free route, accessible toilets, rest stops, and a companion/contact plan.\nVerify arrangements before travelling.",
        "prepare": """    var duration = num(values, 'duration', 'Duration', 30, false, 600), restEvery = num(values, 'restEvery', 'Rest-stop interval', 15, false, 240);
    timeValue(values.startTime, 'Journey start'); values.needList = numbered(values.needs);
    var stops = ['Before leaving: confirm step-free access, accessible toilets, and the companion/contact plan.'], count = Math.floor(duration / restEvery);
    for (var i = 1; i <= count; i += 1) {
      var at = i * restEvery;
      if (at >= duration) break;
      stops.push(timePlus(values.startTime, at, 'Journey start') + ' — rest stop; confirm the exact location with the provider.');
    }
    values.stopList = stops.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\\n');""",
        "note": "Confirm step-free access, transport, and toilet arrangements with the provider before travelling.",
    },
]

# Keep each twenty-card batch in a data module so the shared renderer and
# validation helpers remain the single source of truth for every card.
import runpy
_batch2 = runpy.run_path(os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "practical_planning_batch2.py"
))
TOOLS.extend(_batch2["BATCH2_TOOLS"])
_batch3 = runpy.run_path(os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "practical_planning_batch3.py"
))
TOOLS.extend(_batch3["BATCH3_TOOLS"])

assert len(TOOLS) == 60
assert len({tool['slug'] for tool in TOOLS}) == 60
for tool in TOOLS:
    with open(os.path.join(OUT, tool['slug'] + '.html'), 'w', encoding='utf-8') as handle:
        handle.write(card(tool))
print(f"Generated {len(TOOLS)} practical planning cards in {OUT}")
