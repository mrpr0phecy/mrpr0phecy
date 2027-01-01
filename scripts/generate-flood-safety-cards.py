#!/usr/bin/env python3
"""Generate ten offline flood-safety decision cards.

Run: python3 scripts/generate-flood-safety-cards.py
Writes: cards/<slug>.html, ten files. MP_CARD_OUT redirects the output.

These are conservative planning and decision aids, not live warnings, emergency
services, medical advice, or a guarantee of safety. They never ask for a
location to be transmitted and never recommend entering or crossing floodwater.
"""
import html
import os
import re

OUT = os.environ.get('MP_CARD_OUT') or os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'cards')
ADDED = '2026-12-23'
os.makedirs(OUT, exist_ok=True)

BASE_CSS = r"""
#__SLUG__-root{--fs-a:#67e8f9;--fs-b:#fbbf24;--fs-danger:#fb7185;--fs-ink:var(--text,#e6faff);--fs-muted:var(--text-secondary,rgba(230,250,255,.68));--fs-line:rgba(103,232,249,.28)}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root .fs-hero{display:flex;align-items:center;gap:13px;padding:15px 16px;margin:0 0 15px;border:1px solid var(--fs-line);border-radius:14px;background:linear-gradient(135deg,rgba(103,232,249,.12),rgba(251,191,36,.07))}
#__SLUG__-root .fs-orb{display:grid;place-items:center;flex:0 0 42px;width:42px;height:42px;border-radius:50%;color:#07111d;background:linear-gradient(135deg,var(--fs-a),var(--fs-b));font-size:1.3rem}
#__SLUG__-root .fs-hero strong{display:block;color:var(--fs-ink);font-size:.96rem;line-height:1.35}
#__SLUG__-root .fs-hero span{display:block;margin-top:4px;color:var(--fs-muted);font-size:.76rem;line-height:1.45}
#__SLUG__-root .fs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:11px;margin:12px 0}
#__SLUG__-root .fs-field{min-width:0;overflow-wrap:anywhere}
#__SLUG__-root .fs-wide{grid-column:1/-1}
#__SLUG__-root label{display:block;margin:0 0 5px;color:var(--fs-a);font-size:.76rem;font-weight:700;line-height:1.35}
#__SLUG__-root input,#__SLUG__-root select,#__SLUG__-root textarea{display:block;box-sizing:border-box;width:100%;min-width:0;padding:9px 10px;border:1px solid rgba(255,255,255,.19);border-radius:8px;background:rgba(0,0,0,.25);color:var(--fs-ink);font:inherit;font-size:.86rem;line-height:1.45}
#__SLUG__-root textarea{min-height:82px;resize:vertical}
#__SLUG__-root input:focus,#__SLUG__-root select:focus,#__SLUG__-root textarea:focus,#__SLUG__-root button:focus-visible{outline:3px solid var(--fs-b);outline-offset:2px}
#__SLUG__-root .fs-checks{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin:12px 0}
#__SLUG__-root .fs-check{display:flex;align-items:flex-start;gap:8px;margin:0;padding:9px 10px;border:1px solid rgba(255,255,255,.11);border-radius:8px;background:rgba(255,255,255,.025);color:var(--fs-ink);font-size:.79rem;font-weight:400;line-height:1.4;cursor:pointer}
#__SLUG__-root .fs-check input{flex:0 0 auto;width:17px;height:17px;margin:1px 0 0;accent-color:var(--fs-a)}
#__SLUG__-root .fs-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#__SLUG__-root button{min-height:38px;padding:8px 13px;border:1px solid rgba(103,232,249,.42);border-radius:8px;background:rgba(103,232,249,.14);color:var(--fs-ink);font:inherit;font-size:.8rem;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:rgba(103,232,249,.24)}
#__SLUG__-root button.secondary{border-color:rgba(251,191,36,.4);background:rgba(251,191,36,.08)}
#__SLUG__-root .fs-status{min-height:1.4em;margin:7px 0;color:var(--fs-a);font-size:.8rem;line-height:1.45}
#__SLUG__-root .fs-out{margin:11px 0 0;padding:14px 15px;border:1px solid rgba(255,255,255,.12);border-radius:11px;background:rgba(0,0,0,.25);color:var(--fs-ink);font:inherit;font-size:.84rem;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;min-height:3em}
#__SLUG__-root .fs-note{margin:13px 0 0;color:var(--fs-muted);font-size:.73rem;line-height:1.55}
#__SLUG__-root .fs-rows{display:grid;gap:7px;margin:12px 0}
#__SLUG__-root .fs-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:9px 11px;border:1px solid rgba(255,255,255,.11);border-radius:9px;background:rgba(255,255,255,.025)}
#__SLUG__-root .fs-row-main{min-width:0;font-size:.82rem;font-weight:700;overflow-wrap:anywhere}
#__SLUG__-root .fs-row-meta{min-width:0;color:var(--fs-muted);font-size:.73rem;text-align:right;overflow-wrap:anywhere}
@media (max-width:520px){#__SLUG__-root .fs-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#__SLUG__-root .fs-wide{grid-column:1/-1}#__SLUG__-root .fs-row{grid-template-columns:1fr}#__SLUG__-root .fs-row-meta{text-align:left}}
"""

HELPERS = r"""
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function num(id) {
    var raw = val(id); if (raw === '') return NaN;
    var n = Number(raw); return isFinite(n) ? n : NaN;
  }
  function integer(id, min, max) {
    var raw = val(id); if (raw === '') return null;
    var n = Number(raw);
    return isFinite(n) && Math.floor(n) === n && n >= min && n <= max ? n : null;
  }
  function checked(id) { var e = $(id); return !!(e && e.checked); }
  function lineList(id) { return val(id).split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function output(text) { var e = $('OUT'); if (e) e.textContent = text || ''; }
  function joinLines(lines) { return lines.join(String.fromCharCode(10)); }
  function renderRows(id, items) {
    var box = $(id); if (!box) return;
    box.textContent = '';
    items.forEach(function (item) {
      var row = document.createElement('div'); row.className = 'fs-row'; row.setAttribute('role', 'listitem');
      var main = document.createElement('div'); main.className = 'fs-row-main'; main.textContent = item[0];
      var meta = document.createElement('div'); meta.className = 'fs-row-meta'; meta.textContent = item[1] || '';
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


def actions(label='Check the situation'):
    return f'''<div class="fs-actions"><button type="button" id="BUILD">{html.escape(label)}</button><button type="button" id="COPY" class="secondary">Copy the plan</button></div>'''


def note(text='Offline decision aid only. It does not replace emergency services, official warnings or professional advice. If anyone is in immediate danger, call your local emergency number now.'):
    return f'<p class="fs-note">{html.escape(text)}</p>'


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
    document.addEventListener('DOMContentLoaded', start);
  }} else {{
    start();
  }}
}})();
</script>
</div>
'''
    with open(os.path.join(OUT, slug + '.html'), 'w', encoding='utf-8') as f:
        f.write(source)
    print('wrote', slug)


# 1 — immediate danger triage. It escalates rather than trying to certify safety.
card(
    'flood-immediate-risk-check',
    '🆘 Flood Immediate-Risk Check',
    'Select what is happening now to get a conservative action list. This is not a live warning or a safety clearance.',
    r'''
<div class="fs-hero"><div class="fs-orb" aria-hidden="true">🆘</div><div><strong>Immediate danger changes the plan.</strong><span>Select what is happening now. The tool will not decide that it is safe.</span></div></div>
<div class="fs-checks">
  <label class="fs-check" for="TRAPPED"><input id="TRAPPED" type="checkbox"> Someone is trapped, or water is rising around us</label>
  <label class="fs-check" for="MISSING"><input id="MISSING" type="checkbox"> Someone is missing or unaccounted for</label>
  <label class="fs-check" for="ELECTRIC"><input id="ELECTRIC" type="checkbox"> Water is near electrical equipment or a gas smell is present</label>
  <label class="fs-check" for="OFFICIAL"><input id="OFFICIAL" type="checkbox"> Officials have told us to evacuate</label>
  <label class="fs-check" for="MEDICAL"><input id="MEDICAL" type="checkbox"> Someone needs urgent medical help</label>
</div>
<div class="fs-grid">
  <div class="fs-field"><label for="EMERGENCY">Local emergency number</label><input id="EMERGENCY" type="text" maxlength="80" placeholder="e.g. 999 / 911 / 112"></div>
  <div class="fs-field"><label for="LOCATION">Location or landmark (optional)</label><input id="LOCATION" type="text" maxlength="160" placeholder="A safe landmark to tell responders"></div>
</div>
''' + actions('Check immediate risk') + r'''
<p id="STATUS" class="fs-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="fs-out" tabindex="0" role="region" aria-label="Immediate flood risk actions"></pre>
''' + note('If someone is trapped or in immediate danger, call your local emergency number now. Do not enter floodwater to rescue them; tell responders exactly where they are and what is happening.'),
    r"""
  function build() {
    var triggers = ['TRAPPED', 'MISSING', 'ELECTRIC', 'OFFICIAL', 'MEDICAL'].filter(checked);
    var lines = ['FLOOD IMMEDIATE-RISK CHECK', ''];
    if (triggers.length) {
      lines.push('URGENT: one or more danger signs are selected.');
      if (checked('TRAPPED')) lines.push('Move to a higher level inside the building if you can do so without entering water. Call emergency services now; do not wait for the water to stop rising.');
      if (checked('MISSING')) lines.push('Tell emergency services immediately: the person, last known location and time. Do not search alone or enter floodwater.');
      if (checked('ELECTRIC')) lines.push('Stay away from water-covered electrical equipment and gas. Do not operate switches from floodwater.');
      if (checked('OFFICIAL')) lines.push('Follow the evacuation instruction. Leave early by a route confirmed safe; do not wait for water to reach you.');
      if (checked('MEDICAL')) lines.push('Call for urgent medical help and tell the dispatcher about mobility, medication or powered equipment needs.');
      lines.push('Call ' + (val('EMERGENCY') || 'your local emergency number') + ' now if anyone is in immediate danger.');
    } else {
      lines.push('No danger sign is selected. This is NOT a safety clearance.');
      lines.push('Check official warnings and move to higher ground if instructed. If conditions change, use the urgent path above.');
    }
    lines.push('', 'Location/landmark: ' + (val('LOCATION') || 'not entered'));
    lines.push('Do not walk or drive through moving water. Do not go back for belongings.');
    lines.push('Official instructions and emergency dispatchers take precedence over this checklist.');
    return joinLines(lines);
  }
"""
)


# 2 — a conservative route decision, not a map or a promise that a route is safe.
card(
    'flood-evacuation-route-check',
    '🧭 Flood Evacuation Route Check',
    'Check whether a proposed route involves water, closures or uncertainty. It will not tell you to cross floodwater.',
    r'''
<div class="fs-hero"><div class="fs-orb" aria-hidden="true">🧭</div><div><strong>A dry route is the only route to consider.</strong><span>Answer about the whole route, including the far side. Unknown means do not cross.</span></div></div>
<div class="fs-grid">
  <div class="fs-field"><label for="EVAC">Have officials told you to evacuate?</label><select id="EVAC"><option value="no">No</option><option value="yes">Yes</option><option value="unknown">Unknown</option></select></div>
  <div class="fs-field"><label for="ROUTE">Can you cross the whole route without entering water?</label><select id="ROUTE"><option value="yes">Yes, dry route</option><option value="no">No / water on route</option><option value="unknown">Unknown</option></select></div>
  <div class="fs-field"><label for="FLOW">Is any water moving?</label><select id="FLOW"><option value="no">No</option><option value="yes">Yes</option><option value="unknown">Unknown</option></select></div>
  <div class="fs-field"><label for="CLOSED">Is the route closed or instructed not to use?</label><select id="CLOSED"><option value="no">No</option><option value="yes">Yes</option><option value="unknown">Unknown</option></select></div>
  <div class="fs-field"><label for="HIGH">Higher-ground destination or meeting point</label><input id="HIGH" type="text" maxlength="180" placeholder="A specific safe place"></div>
  <div class="fs-field"><label for="CONTACT">Person to tell your plan</label><input id="CONTACT" type="text" maxlength="120" placeholder="Name or contact"></div>
</div>
''' + actions('Check the route') + r'''
<p id="STATUS" class="fs-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="fs-out" tabindex="0" role="region" aria-label="Evacuation route decision"></pre>
''' + note('Never drive or walk through floodwater. If the route is uncertain, choose a safe higher-ground alternative or call for help; do not test the water with your body or vehicle.'),
    r"""
  function build() {
    var route = val('ROUTE'), flow = val('FLOW'), closed = val('CLOSED'), evac = val('EVAC');
    var uncertain = route === 'unknown' || flow === 'unknown' || closed === 'unknown' || evac === 'unknown';
    var blocked = route !== 'yes' || flow !== 'no' || closed !== 'no';
    var lines = ['FLOOD EVACUATION ROUTE CHECK', ''];
    if (blocked || uncertain) {
      lines.push('DO NOT USE THIS ROUTE FOR NOW.');
      lines.push('Water, a closure or an unknown answer makes the route unsuitable for a self-check.');
      if (evac === 'yes') lines.push('Officials have told you to evacuate: ask them for a safe route or help. Do not cross water to get there.');
      else lines.push('Choose a higher-ground route that does not cross water. If you cannot identify one safely, stay put and call for assistance.');
    } else {
      lines.push('Your answers describe a dry route, but this is not a safety guarantee.');
      lines.push('Follow official instructions and reassess before leaving. Conditions can change quickly.');
    }
    lines.push('', 'Destination/meeting point: ' + (val('HIGH') || '[choose a specific place]'));
    lines.push('Tell: ' + (val('CONTACT') || '[name a person]'));
    lines.push('Never drive through floodwater. Do not follow another vehicle through water.');
    lines.push('If you are already in water or a vehicle is floating, call emergency services and follow the dispatcher.');
    return joinLines(lines);
  }
"""
)


# 3 — transparent supply arithmetic with explicit safety limits.
card(
    'flood-supply-planner',
    '🎒 Flood Supply Planner',
    'Calculate a household water and food target, then turn it into a practical flood-kit checklist. No data leaves the page.',
    r'''
<div class="fs-hero"><div class="fs-orb" aria-hidden="true">🎒</div><div><strong>Plan for the people actually with you.</strong><span>Change the water target to match local guidance, climate and your household.</span></div></div>
<div class="fs-grid">
  <div class="fs-field"><label for="PEOPLE">People</label><input id="PEOPLE" type="number" min="1" max="30" value="2"></div>
  <div class="fs-field"><label for="DAYS">Days to plan for</label><input id="DAYS" type="number" min="1" max="30" value="3"></div>
  <div class="fs-field"><label for="LITRES">Water per person per day (litres)</label><input id="LITRES" type="number" min="0.5" max="20" step="0.5" value="4"></div>
</div>
<div class="fs-checks">
  <label class="fs-check" for="BABY"><input id="BABY" type="checkbox"> Baby or infant supplies</label>
  <label class="fs-check" for="PET"><input id="PET" type="checkbox"> Pet supplies</label>
  <label class="fs-check" for="MEDS"><input id="MEDS" type="checkbox"> Prescription medication or medical supplies</label>
  <label class="fs-check" for="POWER"><input id="POWER" type="checkbox"> Phone charging, torches or a battery radio</label>
</div>
''' + actions('Calculate the supply plan') + r'''
<p id="STATUS" class="fs-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="fs-out" tabindex="0" role="region" aria-label="Flood supply plan"></pre>
''' + note('Use sealed bottled water or a supply confirmed safe by the local authority. Floodwater is not drinking water; boiling does not remove fuel, chemicals or sewage. Never use a petrol generator indoors or in a garage.'),
    r"""
  function build() {
    var people = integer('PEOPLE', 1, 30);
    var days = integer('DAYS', 1, 30);
    var litres = num('LITRES');
    if (people === null || days === null) { status('Enter whole people and days within the listed limits.'); return ''; }
    if (!isFinite(litres) || litres < 0.5 || litres > 20) { status('Enter a water target from 0.5 to 20 litres per person per day.'); return ''; }
    var water = people * days * litres;
    var portions = people * days;
    var lines = ['FLOOD SUPPLY PLAN', 'People: ' + people + ' · Days: ' + days];
    lines.push('Water target: ' + water.toFixed(1) + ' litres total (' + litres + ' L per person per day).');
    lines.push('Food target: ' + portions + ' person-day portions; choose foods that need no unsafe cooking.');
    lines.push('', 'Pack: documents, medicines, phone and charger, cash, keys, warm layers, first aid and hygiene supplies.');
    if (checked('BABY')) lines.push('Infant: follow the carer’s feeding plan; pack formula/feeding supplies, nappies, wipes and a change of clothes.');
    if (checked('PET')) lines.push('Pet: pack food, water, lead, carrier and a photo or identification note.');
    if (checked('MEDS')) lines.push('Medication: pack enough for the plan plus backup where possible. Do not stop or change a dose without clinical advice.');
    if (checked('POWER')) lines.push('Power: charged power bank, cables, torches and a battery radio. Never run a petrol generator indoors or in a garage.');
    lines.push('', 'Water safety: use sealed bottled water or an officially confirmed safe supply. Do not drink floodwater.');
    lines.push('This is a planning target, not a guarantee of safe water, food or shelter.');
    return joinLines(lines);
  }
"""
)


# 4 — a contact tree and a message that works when calls or power fail.
card(
    'flood-contact-tree',
    '📞 Flood Contact Tree',
    'Build a paper-friendly contact tree and check-in message for when local calls or power are unreliable.',
    r'''
<div class="fs-hero"><div class="fs-orb" aria-hidden="true">📞</div><div><strong>One out-of-area contact can keep the group connected.</strong><span>Write the plan down now; do not wait until the network is busy.</span></div></div>
<div class="fs-grid">
  <div class="fs-field"><label for="NEARBY">Nearby contact</label><input id="NEARBY" type="text" maxlength="140" placeholder="Name and phone/text"></div>
  <div class="fs-field"><label for="FARAWAY">Out-of-area contact</label><input id="FARAWAY" type="text" maxlength="140" placeholder="Name and phone/text"></div>
  <div class="fs-field"><label for="MEETING">Meeting point</label><input id="MEETING" type="text" maxlength="180" placeholder="Specific safe meeting place"></div>
  <div class="fs-field"><label for="CHECKIN">Next check-in time</label><input id="CHECKIN" type="text" maxlength="100" placeholder="e.g. 18:00 or after the next warning"></div>
  <div class="fs-field fs-wide"><label for="PHONE">What can you use now?</label><select id="PHONE"><option value="calls">Calls and texts work</option><option value="text">Texts work; calls do not</option><option value="no-power">No power or no phone signal</option></select></div>
</div>
''' + actions('Build the contact tree') + r'''
<p id="STATUS" class="fs-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="fs-out" tabindex="0" role="region" aria-label="Flood contact tree"></pre>
''' + note('Keep a paper copy with you. Do not post medical details, addresses or other sensitive information publicly; share them only through a trusted channel.'),
    r"""
  function build() {
    var mode = val('PHONE');
    var lines = ['FLOOD CONTACT TREE', ''];
    lines.push('Nearby contact: ' + (val('NEARBY') || '[add a nearby person]'));
    lines.push('Out-of-area contact: ' + (val('FARAWAY') || '[add one person outside the area]'));
    lines.push('Meeting point: ' + (val('MEETING') || '[choose a specific safe place]'));
    lines.push('Next check-in: ' + (val('CHECKIN') || '[choose a time or event]'));
    lines.push('', 'If calls fail: ' + (mode === 'no-power' ? 'use a paper note, a charged power bank if available, and a battery radio for official information.' : 'send one short text to the out-of-area contact and ask them to pass on updates.'));
    lines.push('', 'Message template:');
    lines.push('Flood check-in: [safe location/landmark]. [number] people. [access or medical needs]. Next check-in: [time].');
    lines.push('', 'Keep the message brief. Do not include sensitive medical details in a public post.');
    return joinLines(lines);
  }
"""
)


# 5 — water source decision logic. It never treats boiling as chemical decontamination.
card(
    'flood-water-safety-check',
    '💧 Flood Water Safety Check',
    'Check the source and visible contamination before using water. The safe default is an alternative confirmed supply.',
    r'''
<div class="fs-hero"><div class="fs-orb" aria-hidden="true">💧</div><div><strong>Clear water is not necessarily safe water.</strong><span>Floodwater, sewage, fuel and chemicals can be invisible or invisible to taste.</span></div></div>
<div class="fs-grid">
  <div class="fs-field"><label for="SOURCE">Water source</label><select id="SOURCE"><option value="sealed">Sealed bottled water</option><option value="tap">Tap water after an outage</option><option value="flood">Floodwater</option><option value="river">River, stream or standing water</option><option value="unknown">Unknown source</option></select></div>
  <div class="fs-field"><label for="AUTHORITY">Local water supply contact (optional)</label><input id="AUTHORITY" type="text" maxlength="140" placeholder="Official supply or water authority"></div>
</div>
<div class="fs-checks">
  <label class="fs-check" for="VISIBLE"><input id="VISIBLE" type="checkbox"> Visible dirt, debris or discoloration</label>
  <label class="fs-check" for="CHEMICAL"><input id="CHEMICAL" type="checkbox"> Possible fuel, chemical or industrial contamination</label>
  <label class="fs-check" for="SEWAGE"><input id="SEWAGE" type="checkbox"> Possible sewage or animal contamination</label>
</div>
''' + actions('Check the water source') + r'''
<p id="STATUS" class="fs-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="fs-out" tabindex="0" role="region" aria-label="Flood water safety decision"></pre>
''' + note('Do not drink floodwater or use it to wash wounds. Boiling does not remove fuel, chemicals or sewage. Use sealed bottled water or a supply confirmed safe by the local authority.'),
    r"""
  function build() {
    var source = val('SOURCE');
    var flagged = checked('VISIBLE') || checked('CHEMICAL') || checked('SEWAGE');
    var unsafe = source === 'flood' || source === 'river' || source === 'unknown' || flagged;
    var lines = ['FLOOD WATER SAFETY CHECK', 'Source: ' + val('SOURCE')];
    if (unsafe) {
      lines.push('', 'DO NOT DRINK THIS WATER OR USE IT TO WASH WOUNDS.');
      lines.push('Choose sealed bottled water or a supply confirmed safe by the local authority.');
      if (checked('CHEMICAL')) lines.push('Possible chemical/fuel contamination: boiling does not make it safe. Keep away and tell the local authority.');
      if (checked('SEWAGE')) lines.push('Possible sewage contamination: avoid contact and follow local sanitation advice.');
    } else if (source === 'sealed') {
      lines.push('', 'Sealed bottled water: use it only if the container is intact and within date.');
      lines.push('Keep it separate from floodwater and contaminated containers.');
    } else {
      lines.push('', 'Tap water: follow official advice. If the supply or quality is uncertain, use bottled water.');
      lines.push('Do not assume that boiling makes chemically contaminated water safe.');
    }
    lines.push('', 'Alternative contact: ' + (val('AUTHORITY') || '[add the local water supply contact]'));
    lines.push('If no safe supply is available, contact the local authority or emergency services for guidance.');
    return joinLines(lines);
  }
"""
)


# 6 — utility hazards: the safe action is distance and escalation, not DIY isolation.
card(
    'flood-utility-hazard-check',
    '⚡ Flood Utility Hazard Check',
    'Check for electrical, gas and generator hazards. The tool tells you to keep away and escalate, not to enter water and switch things off.',
    r'''
<div class="fs-hero"><div class="fs-orb" aria-hidden="true">⚡</div><div><strong>Keep away from water-covered utilities.</strong><span>Only qualified people should isolate utilities. Never enter floodwater to do it.</span></div></div>
<div class="fs-checks">
  <label class="fs-check" for="WATER_CONTACT"><input id="WATER_CONTACT" type="checkbox"> Water is near sockets, switches or electrical equipment</label>
  <label class="fs-check" for="GAS_SMELL"><input id="GAS_SMELL" type="checkbox"> Gas smell or hissing</label>
  <label class="fs-check" for="APPLIANCE"><input id="APPLIANCE" type="checkbox"> An appliance has been flooded</label>
  <label class="fs-check" for="GENERATOR"><input id="GENERATOR" type="checkbox"> A generator is being considered or used</label>
  <label class="fs-check" for="POWER_OUT"><input id="POWER_OUT" type="checkbox"> Power is out but there is no other hazard</label>
</div>
<div class="fs-grid">
  <div class="fs-field fs-wide"><label for="GAS_NUMBER">Local gas emergency or utility number (optional)</label><input id="GAS_NUMBER" type="text" maxlength="100" placeholder="Add the number for your area"></div>
</div>
''' + actions('Check utility hazards') + r'''
<p id="STATUS" class="fs-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="fs-out" tabindex="0" role="region" aria-label="Flood utility hazard actions"></pre>
''' + note('If there is a gas smell, leave the area if it is safe and call the gas emergency service or emergency services from a safe location. Do not operate electrical switches.'),
    r"""
  function build() {
    var lines = ['FLOOD UTILITY HAZARD CHECK', ''];
    var hazard = checked('WATER_CONTACT') || checked('GAS_SMELL') || checked('APPLIANCE') || checked('GENERATOR');
    if (hazard) {
      lines.push('STOP — KEEP AWAY FROM THE HAZARD.');
      if (checked('WATER_CONTACT') || checked('APPLIANCE')) lines.push('Do not touch switches, sockets or flooded appliances while standing in water. Only qualified people should isolate utilities.');
      if (checked('GAS_SMELL')) lines.push('Leave the area if safe. Do not operate switches. Call ' + (val('GAS_NUMBER') || 'the local gas emergency/emergency service') + ' from a safe location.');
      if (checked('GENERATOR')) lines.push('Never use a petrol generator indoors or in a garage. Carbon monoxide can kill without warning.');
      lines.push('Move to a safe place and call for help if anyone is exposed or unwell.');
    } else if (checked('POWER_OUT')) {
      lines.push('Power is out: use torches rather than candles, keep the fridge/freezer closed and follow official utility advice.');
      lines.push('Do not use a generator indoors or in a garage.');
    } else {
      lines.push('No hazard is selected. This is NOT a safety clearance.');
      lines.push('Check for water around electrics, gas smells and flooded appliances before using them.');
    }
    lines.push('', 'Never enter floodwater to turn off electricity, gas or water.');
    lines.push('If anyone is in immediate danger, call your local emergency number.');
    return joinLines(lines);
  }
"""
)


# 7 — access and medical needs are communicated, not diagnosed or altered.
card(
    'flood-access-needs-planner',
    '♿ Flood Access & Medical Needs Planner',
    'Prepare what to tell responders about mobility, medication and powered equipment. It does not diagnose or change treatment.',
    r'''
<div class="fs-hero"><div class="fs-orb" aria-hidden="true">♿</div><div><strong>Tell responders what another person needs.</strong><span>Keep this information with the person and share it only through a trusted channel.</span></div></div>
<div class="fs-grid">
  <div class="fs-field"><label for="MOBILITY">Mobility</label><select id="MOBILITY"><option value="independent">Independent</option><option value="assistance">Needs assistance</option><option value="unable">Cannot leave safely alone</option></select></div>
  <div class="fs-field"><label for="TRANSPORT">Transport</label><select id="TRANSPORT"><option value="own">Own transport available</option><option value="accessible">Accessible transport needed</option><option value="unknown">Unknown / no safe transport</option></select></div>
  <div class="fs-field fs-wide"><label for="NEEDS">Access, communication or care needs</label><textarea id="NEEDS" rows="3" maxlength="1200" placeholder="For example: wheelchair, hearing support, help with breathing or communication"></textarea></div>
</div>
<div class="fs-checks">
  <label class="fs-check" for="EQUIPMENT"><input id="EQUIPMENT" type="checkbox"> Powered medical or mobility equipment</label>
  <label class="fs-check" for="MEDICATION"><input id="MEDICATION" type="checkbox"> Prescription medication or refrigeration needs</label>
</div>
''' + actions('Prepare the handoff') + r'''
<p id="STATUS" class="fs-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="fs-out" tabindex="0" role="region" aria-label="Flood access and medical handoff"></pre>
''' + note('This is not medical advice. Do not stop or change medication or medical equipment instructions. In an emergency, contact local emergency services and tell them about powered equipment and access needs.'),
    r"""
  function build() {
    var lines = ['FLOOD ACCESS & MEDICAL HANDOFF', ''];
    lines.push('Mobility: ' + val('MOBILITY'));
    lines.push('Transport: ' + val('TRANSPORT'));
    lines.push('Needs: ' + (val('NEEDS') || '[describe access, communication or care needs]'));
    if (checked('EQUIPMENT')) lines.push('Powered equipment: tell responders what it is, what power it needs and where it is kept. Contact emergency services before evacuation if possible.');
    if (checked('MEDICATION')) lines.push('Medication: keep supplies and the medication list with the person. Do not stop or change a dose without clinical advice.');
    if (val('MOBILITY') === 'unable' || val('TRANSPORT') === 'unknown') lines.push('Do not attempt to carry someone through floodwater. Call emergency services for accessible help and tell them the person cannot leave safely alone.');
    if (val('TRANSPORT') === 'accessible') lines.push('Request accessible transport and tell the dispatcher about the mobility or communication need.');
    lines.push('', 'Keep this handoff private and review it before sharing. It does not replace a care plan or professional advice.');
    return joinLines(lines);
  }
"""
)


# 8 — a real headcount calculation with a missing-person escalation path.
card(
    'flood-headcount-planner',
    '🧍 Flood Headcount Planner',
    'Count who is accounted for and get a clear missing-person escalation message. A headcount is not a safety clearance.',
    r'''
<div class="fs-hero"><div class="fs-orb" aria-hidden="true">🧍</div><div><strong>Count every person, including children and animals.</strong><span>If someone is unaccounted for, escalate immediately—do not search alone.</span></div></div>
<div class="fs-grid">
  <div class="fs-field"><label for="GROUP">People in the group</label><input id="GROUP" type="number" min="1" max="100" value="4"></div>
  <div class="fs-field"><label for="ACCOUNTED">People accounted for</label><input id="ACCOUNTED" type="number" min="0" max="100" value="4"></div>
  <div class="fs-field"><label for="MEETING">Meeting point</label><input id="MEETING" type="text" maxlength="180" placeholder="Specific safe place"></div>
  <div class="fs-field"><label for="HIGH">Higher-ground location</label><input id="HIGH" type="text" maxlength="180" placeholder="Safe higher ground"></div>
  <div class="fs-field fs-wide"><label for="LAST">Last known location/time for anyone missing</label><input id="LAST" type="text" maxlength="220" placeholder="Location, time and a description if known"></div>
</div>
''' + actions('Calculate the headcount') + r'''
<p id="STATUS" class="fs-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="fs-out" tabindex="0" role="region" aria-label="Flood headcount and escalation"></pre>
''' + note('Do not enter floodwater or search alone for a missing person. Tell emergency services immediately with the last known location, time and any access or medical needs.'),
    r"""
  function build() {
    var group = integer('GROUP', 1, 100);
    if (group === null) { status('Enter a whole group size from 1 to 100.'); return ''; }
    var accounted = integer('ACCOUNTED', 0, 100);
    if (accounted === null) { status('Enter a whole accounted-for count from 0 to 100.'); return ''; }
    if (accounted > group) { status('Accounted for cannot exceed the group size.'); return ''; }
    var missing = group - accounted;
    var lines = ['FLOOD HEADCOUNT PLANNER', 'Accounted for: ' + accounted + ' of ' + group, 'Unaccounted for: ' + missing, ''];
    if (missing > 0) {
      lines.push('URGENT: tell emergency services immediately.');
      lines.push('Last known location/time: ' + (val('LAST') || '[not recorded — give responders what you know]'));
      lines.push('Do not search alone or enter floodwater. Give responders any description, access or medical needs.');
    } else {
      lines.push('Everyone is accounted for in this count, but this is NOT a safety clearance.');
      lines.push('Continue to follow official instructions and check again if the group changes.');
    }
    lines.push('', 'Meeting point: ' + (val('MEETING') || '[choose a specific safe place]'));
    lines.push('Higher ground: ' + (val('HIGH') || '[choose safe higher ground]'));
    return joinLines(lines);
  }
"""
)


# 9 — a user-authored evidence log for recovery and insurance handoff.
card(
    'flood-damage-evidence-log',
    '📷 Flood Damage Evidence Log',
    'Organise damage notes, photo references and insurer details without returning to a hazardous property.',
    r'''
<div class="fs-hero"><div class="fs-orb" aria-hidden="true">📷</div><div><strong>Document from safety, not by going back in.</strong><span>Keep original notes and photos; do not enter floodwater or handle contaminated items.</span></div></div>
<div class="fs-grid">
  <div class="fs-field"><label for="DATE">Date and time of observations</label><input id="DATE" type="text" maxlength="100" placeholder="When were the notes made?"></div>
  <div class="fs-field"><label for="OWNER">Owner or reference</label><input id="OWNER" type="text" maxlength="140" placeholder="Optional reference"></div>
  <div class="fs-field fs-wide"><label for="DAMAGE">Damage notes</label><textarea id="DAMAGE" rows="3" maxlength="1800" placeholder="What is damaged, and what did you observe from a safe place?"></textarea></div>
  <div class="fs-field fs-wide"><label for="PHOTOS">Photo references or observations</label><textarea id="PHOTOS" rows="3" maxlength="1200" placeholder="Photo filenames, water line, or what still needs documenting"></textarea></div>
  <div class="fs-field fs-wide"><label for="WATER_LINE">Water line / contamination observations</label><textarea id="WATER_LINE" rows="2" maxlength="1000"></textarea></div>
  <div class="fs-field fs-wide"><label for="INSURER">Insurer or support contact</label><input id="INSURER" type="text" maxlength="160" placeholder="Contact and claim reference"></div>
</div>
''' + actions('Build the evidence log') + r'''
<p id="STATUS" class="fs-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="fs-out" tabindex="0" role="region" aria-label="Flood damage evidence log"></pre>
''' + note('Do not return until officials say it is safe. Photograph only from a safe location; do not handle contaminated items without protection. A copied log may contain sensitive information.'),
    r"""
  function build() {
    var lines = ['FLOOD DAMAGE EVIDENCE LOG', ''];
    lines.push('Date/time: ' + (val('DATE') || '[not recorded]'));
    lines.push('Owner/reference: ' + (val('OWNER') || '[not entered]'));
    lines.push('', 'Damage notes:\n' + (val('DAMAGE') || '[add observations]'));
    lines.push('', 'Photo references/observations:\n' + (val('PHOTOS') || '[add references]'));
    lines.push('', 'Water line/contamination:\n' + (val('WATER_LINE') || '[add observations]'));
    lines.push('', 'Insurer/support: ' + (val('INSURER') || '[not entered]'));
    lines.push('', 'Next steps: keep original notes and photos; record what is still missing; contact the insurer or support service through a trusted channel.');
    lines.push('Do not return until officials say it is safe. Do not enter floodwater or handle contaminated items without protection.');
    return joinLines(lines);
  }
"""
)


# 10 — return-to-home gate. Even a complete checklist is not a clearance.
card(
    'flood-return-home-check',
    '🏠 Flood Safe-Return Check',
    'Check official clearance, utilities, structure and contamination before considering a return. The tool never issues a clearance itself.',
    r'''
<div class="fs-hero"><div class="fs-orb" aria-hidden="true">🏠</div><div><strong>A checklist cannot clear a home for you.</strong><span>Tick only what has actually been confirmed. Any gap means wait and escalate.</span></div></div>
<div class="fs-checks">
  <label class="fs-check" for="CLEARANCE"><input id="CLEARANCE" type="checkbox"> Officials have said it is safe to return</label>
  <label class="fs-check" for="UTILITIES"><input id="UTILITIES" type="checkbox"> Qualified people have checked the utilities</label>
  <label class="fs-check" for="STRUCTURE"><input id="STRUCTURE" type="checkbox"> A qualified person has checked the structure</label>
  <label class="fs-check" for="CONTAMINATION"><input id="CONTAMINATION" type="checkbox"> Contamination has been assessed and cleared</label>
  <label class="fs-check" for="WATER_DOWN"><input id="WATER_DOWN" type="checkbox"> Water has receded and access is dry</label>
</div>
<div class="fs-grid">
  <div class="fs-field fs-wide"><label for="NOTES">What remains uncertain or needs follow-up?</label><textarea id="NOTES" rows="3" maxlength="1200" placeholder="Optional notes for the official or qualified person"></textarea></div>
</div>
''' + actions('Check the return gate') + r'''
<p id="STATUS" class="fs-status" role="status" aria-live="polite"></p>
<pre id="OUT" class="fs-out" tabindex="0" role="region" aria-label="Flood safe return decision"></pre>
''' + note('Do not return until officials say it is safe and qualified checks are complete. Do not use water-covered electrical equipment or handle contaminated items without protection.'),
    r"""
  function build() {
    var required = ['CLEARANCE', 'UTILITIES', 'STRUCTURE', 'CONTAMINATION', 'WATER_DOWN'];
    var missing = required.filter(function (id) { return !checked(id); });
    var lines = ['FLOOD SAFE-RETURN CHECK', ''];
    if (missing.length) {
      lines.push('DO NOT RETURN YET BASED ON THIS CHECKLIST.');
      lines.push('Still unconfirmed: ' + missing.join(', ') + '.');
      lines.push('Wait for official clearance and qualified checks. If someone is trapped or in danger, call emergency services now.');
    } else {
      lines.push('Checklist complete — this is NOT a safety clearance.');
      lines.push('Return only if officials say it is safe. Ventilate if safe to do so and follow local guidance on contaminated items and food.');
    }
    lines.push('', 'Follow-up notes: ' + (val('NOTES') || '[none recorded]'));
    lines.push('Do not enter water-covered electrical equipment or handle contaminated items without protection.');
    return joinLines(lines);
  }
"""
)


print('Wrote ten flood-safety decision cards to', OUT)
