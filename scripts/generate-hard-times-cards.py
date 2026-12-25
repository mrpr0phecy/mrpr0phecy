#!/usr/bin/env python3
"""Generate ten tools for serious, under-served problems.

Run: python3 scripts/generate-hard-times-cards.py
Writes: cards/<slug>.html, ten files. MP_CARD_OUT redirects the output.

Caring for someone when the carer falls ill, a benefit appeal, an emergency
plan, a bereavement checklist, an EHCP submission and four honest
self-tracking logs. All ten say "not medical or legal advice".
"""
import os, re

# Regenerate into the repository this script lives in, so the path is the same
# on any machine. MP_CARD_OUT redirects the output, which is how
# scripts/check-card-generators.py proves the committed cards are exactly what
# these scripts emit.
OUT = os.environ.get('MP_CARD_OUT') or os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'cards')

BASE_CSS = """
#__SLUG__-root .acc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:12px 0;min-width:0}
#__SLUG__-root .acc-field{min-width:0;overflow-wrap:anywhere}
#__SLUG__-root .acc-field-wide{grid-column:1/-1;min-width:0}
#__SLUG__-root label{display:block;margin-bottom:5px;color:var(--accent);font-size:.78rem;font-weight:700}
#__SLUG__-root input,#__SLUG__-root select,#__SLUG__-root textarea{box-sizing:border-box;width:100%;padding:9px 10px;border:1px solid rgba(255,255,255,.2);border-radius:7px;background:rgba(0,0,0,.22);color:inherit;font:inherit;font-size:.9rem}
#__SLUG__-root textarea{min-height:80px;resize:vertical}
#__SLUG__-root input:focus,#__SLUG__-root select:focus,#__SLUG__-root textarea:focus,#__SLUG__-root button:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
#__SLUG__-root .acc-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#__SLUG__-root button{padding:9px 13px;border:1px solid rgba(255,255,255,.28);border-radius:7px;background:rgba(255,255,255,.08);color:inherit;font:inherit;font-size:.82rem;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:rgba(255,255,255,.15)}
#__SLUG__-root button.secondary{background:transparent;border-color:rgba(255,255,255,.18)}
#__SLUG__-root button.danger{color:#ff9b8a;border-color:rgba(255,120,90,.4)}
#__SLUG__-root .acc-status{min-height:1.4em;margin:8px 0;color:var(--accent);font-size:.82rem;line-height:1.45}
#__SLUG__-root .acc-note{margin:14px 0 0;color:rgba(230,250,255,.55);font-size:.74rem;line-height:1.55}
#__SLUG__-root .acc-check{display:flex;align-items:center;gap:7px;margin:0 0 10px}
#__SLUG__-root .acc-check input{width:auto}
#__SLUG__-root .acc-check label{margin:0;color:inherit;font-size:.82rem;font-weight:400}
#__SLUG__-root .acc-out{margin-top:12px;padding:14px 16px;border:1px solid rgba(255,255,255,.12);border-radius:10px;background:rgba(0,0,0,.24);font-size:.95rem;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;min-height:2.4em}
#__SLUG__-root .acc-mark{background:#d4af37;color:#04070a;border-radius:3px;padding:0 2px}
#__SLUG__-root .acc-list{display:flex;flex-direction:column;gap:8px}
#__SLUG__-root .acc-item{border:1px solid rgba(255,255,255,.12);border-radius:9px;padding:10px 12px;background:rgba(255,255,255,.03)}
#__SLUG__-root .acc-item-top{display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap}
#__SLUG__-root .acc-item-when{font-size:.76rem;color:rgba(230,250,255,.65)}
#__SLUG__-root .acc-item-what{font-weight:700;overflow-wrap:anywhere}
#__SLUG__-root .acc-item-line{font-size:.8rem;margin-top:4px;overflow-wrap:anywhere}
#__SLUG__-root .acc-item-line span{color:rgba(230,250,255,.6)}
#__SLUG__-root .acc-item-del{margin-top:8px;padding:5px 9px;font-size:.72rem;border-radius:6px;border:1px solid rgba(255,120,90,.35);background:transparent;color:#ff9b8a;cursor:pointer}
#__SLUG__-root .acc-empty{color:rgba(230,250,255,.55);font-size:.82rem;padding:12px;border:1px dashed rgba(255,255,255,.16);border-radius:9px}
"""

HELPERS = """
  /* One voice path. voice-boot.js always puts `window.VoiceSystem` on a tool
     page, and its own fallback covers a failed engine load, so a card never
     needs a second synthesis route of its own: that second route is how the
     same utterance ends up labelled differently in two tools, and how a
     fallback nobody audits quietly bypasses the one the visitor chose. */
  function speak(text, opts) {
    opts = opts || {};
    if (!window.VoiceSystem || !window.VoiceSystem.speak) return;
    window.VoiceSystem.speak(text, { lang: opts.lang || 'en-GB', rate: opts.rate, pitch: opts.pitch, volume: opts.volume });
  }
  function stopVoice() {
    if (window.VoiceSystem && window.VoiceSystem.stop) window.VoiceSystem.stop();
  }
  function spokenForm(text) {
    if (window.VoiceSystem && window.VoiceSystem.util && window.VoiceSystem.util.normalise) {
      try { return window.VoiceSystem.util.normalise(text); } catch (e) {}
    }
    return text;
  }
  function showOut(text) {
    var out = $('OUT');
    if (out) out.textContent = text;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function load(key) { try { var v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function save(key, list) { try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {} }
  function copyText(text, ok, fail) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { status(ok); }, function () { status(fail); });
    } else { status(fail); }
  }
"""


def ids(text, slug):
    text = re.sub(r'id="([A-Z]+)"', lambda m: 'id="' + slug + '-' + m.group(1) + '"', text)
    text = re.sub(r'for="([A-Z]+)"', lambda m: 'for="' + slug + '-' + m.group(1) + '"', text)
    return text


# The id is slug-prefixed: ids() has already run by the time this is
# injected, so a bare id="STOP" would be both unreachable through the card's
# own $() helper and a card-scope leak.
STOP_BTN = '<button type="button" id="%s-STOP" class="secondary danger">■ Stop</button>'


def card(slug, title, desc, body, js, extra_css=''):
    body = ids(body, slug)
    js = ids(js, slug)
    # A card that can speak must be able to stop. The accessibility batch has
    # its own Stop button; the later batches had none, so the only way to halt
    # playback was the floating Listen control — which a visitor on a tool page
    # has no reason to look at. Inject one where the card does not carry its
    # own, and wire it in the same breath.
    injected = False
    if f'id="{slug}-STOP"' not in body and 'class="acc-actions"' in body:
        body = re.sub(r'(<div class="acc-actions">[\s\S]*?)</div>',
                      lambda m: m.group(1) + '  ' + (STOP_BTN % slug) + '\n</div>', body, count=1)
        injected = True
    css = BASE_CSS.replace('__SLUG__', slug) + extra_css
    stop_wire = ("\n  var STOP = $('STOP');\n"
                 "  if (STOP) STOP.addEventListener('click', function () { stopVoice(); status('Stopped.'); });\n") if injected else ''
    html = f"""<!-- added: 2026-12-23 -->
<h2 id="{slug}-title">{title}</h2>
<div id="{slug}-root">
<p id="{slug}-desc" class="desc">{desc}</p>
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
{HELPERS}{stop_wire}
{js}
  if (document.readyState === 'loading') {{
    document.addEventListener('DOMContentLoaded', init);
  }} else {{
    init();
  }}
}})();
</script>
</div>
"""
    with open(os.path.join(OUT, slug + '.html'), 'w') as f:
        f.write(html)
    print('wrote', slug)


# ============================================================ 1
card(
    'carer-contingency-plan',
    '🗂️ Carer Contingency Plan',
    'A plain plan for what happens to the person you care for if you cannot care for them: who to call, what medication they take, what they can manage alone, and where the important papers are. Built for unpaid carers, who are often the only person holding it together.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="NAME">Your name</label><input id="NAME" type="text" maxlength="60"></div>
  <div class="acc-field"><label for="PERSON">Person you care for</label><input id="PERSON" type="text" maxlength="60"></div>
  <div class="acc-field"><label for="FIRST">Who to call first if you cannot care</label><input id="FIRST" type="text" maxlength="80" placeholder="Name and phone number"></div>
  <div class="acc-field"><label for="SECOND">Someone else who could step in</label><input id="SECOND" type="text" maxlength="80" placeholder="Name and phone number"></div>
  <div class="acc-field acc-field-wide"><label for="HELPERS">Other people or services who could help</label><textarea id="HELPERS" rows="2" maxlength="600" placeholder="Family, neighbours, GP, social worker, day centre"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="MEDS">Medication, dose and when they take it</label><textarea id="MEDS" rows="3" maxlength="800" placeholder="e.g. Insulin, 10 units, at breakfast and at teatime"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="CAN">What they can do for themselves</label><textarea id="CAN" rows="2" maxlength="600"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="HARD">What they find hard, and what helps</label><textarea id="HARD" rows="3" maxlength="800"></textarea></div>
  <div class="acc-field"><label for="GP">Doctor or surgery</label><input id="GP" type="text" maxlength="80"></div>
  <div class="acc-field"><label for="DOCS">Where the important documents are</label><input id="DOCS" type="text" maxlength="120" placeholder="e.g. Blue Badge, council letter, prescription"></div>
</div>
<div class="acc-actions">
  <button type="button" id="BUILD">Build the plan</button>
  <button type="button" id="READ" class="secondary">🔊 Read the plan</button>
  <button type="button" id="COPY" class="secondary">Copy the plan</button>
  <button type="button" id="PRINT" class="secondary">Print</button>
  <button type="button" id="CLEAR" class="secondary danger">Clear all</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The plan will appear here, ready to print and keep.</div>
<p class="acc-note">Stored only in this browser (localStorage) and never sent anywhere. Keep a printed copy where the people named in it can find it. If the person you care for is in immediate danger, call 999.</p>
""",
    """
  var KEY = 'carer-contingency-plan-v1';
  function fields() {
    return {
      name: $('NAME').value.trim(),
      person: $('PERSON').value.trim(),
      first: $('FIRST').value.trim(),
      second: $('SECOND').value.trim(),
      helpers: $('HELPERS').value.trim(),
      meds: $('MEDS').value.trim(),
      can: $('CAN').value.trim(),
      hard: $('HARD').value.trim(),
      gp: $('GP').value.trim(),
      docs: $('DOCS').value.trim()
    };
  }
  function build() {
    var f = fields();
    if (!f.person) { status('Say who you care for first.'); $('PERSON').focus(); return ''; }
    var lines = ['CARER CONTINGENCY PLAN', ''];
    lines.push('Carer: ' + (f.name || '(not given)'));
    lines.push('Person cared for: ' + f.person);
    lines.push('Date written: ' + today());
    lines.push('');
    lines.push('IF THE CARER CANNOT CARRY ON — WHO TO CALL');
    lines.push('First: ' + (f.first || '(not given)'));
    lines.push('Backup: ' + (f.second || '(not given)'));
    if (f.helpers) lines.push('Other help: ' + f.helpers);
    lines.push('');
    lines.push('MEDICATION');
    lines.push(f.meds || '(none recorded)');
    lines.push('');
    lines.push('WHAT THEY CAN DO THEMSELVES');
    lines.push(f.can || '(not recorded)');
    lines.push('');
    lines.push('WHAT THEY FIND HARD, AND WHAT HELPS');
    lines.push(f.hard || '(not recorded)');
    lines.push('');
    lines.push('DOCTOR: ' + (f.gp || '(not given)'));
    lines.push('IMPORTANT DOCUMENTS: ' + (f.docs || '(not given)'));
    return lines.join('\\n');
  }
  function store(f) { try { localStorage.setItem(KEY, JSON.stringify(f)); } catch (e) {} }
  function restore() {
    try {
      var f = JSON.parse(localStorage.getItem(KEY) || '{}');
      ['NAME','PERSON','FIRST','SECOND','HELPERS','MEDS','CAN','HARD','GP','DOCS'].forEach(function (k) {
        if (f[k.toLowerCase()] && $(k)) $(k).value = f[k.toLowerCase()];
      });
    } catch (e) {}
  }
  function clearAll() {
    if (!window.confirm('Clear the whole plan? This cannot be undone.')) return;
    ['NAME','PERSON','FIRST','SECOND','HELPERS','MEDS','CAN','HARD','GP','DOCS'].forEach(function (k) { $(k).value = ''; });
    try { localStorage.removeItem(KEY); } catch (e) {}
    showOut('The plan will appear here, ready to print and keep.');
    status('Cleared.');
  }
  function init() {
    restore();
    $('BUILD').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t); store(fields());
      status('Plan built. Print it and keep a copy with the people named in it.');
    });
    $('READ').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t); store(fields());
      speak(t, { rate: 0.9 });
      status('Reading the plan.');
    });
    $('COPY').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t); store(fields());
      copyText(t, 'Copied. Paste it into an email or document.', 'Copy failed — select the text and copy it by hand.');
    });
    $('PRINT').addEventListener('click', function () { window.print(); });
    $('CLEAR').addEventListener('click', clearAll);
  }
""",
)

# ============================================================ 2
card(
    'benefit-appeal-letter',
    '✉️ Benefit Appeal Letter Writer',
    'Turn a benefit decision you disagree with into a clear, structured letter asking for a mandatory reconsideration: what was decided, why it is wrong, what you can and cannot do, and what has changed. A drafting aid, not legal advice.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="BENEFIT">Which benefit</label><select id="BENEFIT"><option>Personal Independence Payment (PIP)</option><option>Employment and Support Allowance (ESA)</option><option>Universal Credit</option><option>Attendance Allowance</option><option>Disability Living Allowance (DLA)</option><option>Carer's Allowance</option><option>Something else</option></select></div>
  <div class="acc-field"><label for="DATE">Date of the decision letter</label><input id="DATE" type="date"></div>
  <div class="acc-field"><label for="NAME">Your name</label><input id="NAME" type="text" maxlength="80"></div>
  <div class="acc-field"><label for="REF">Reference on the letter (if any)</label><input id="REF" type="text" maxlength="60"></div>
  <div class="acc-field acc-field-wide"><label for="DECISION">What the decision said</label><textarea id="DECISION" rows="3" maxlength="900" placeholder="e.g. I was awarded the daily living part at the standard rate, nothing for mobility"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="WRONG">Why that is wrong — what the decision did not take into account</label><textarea id="WRONG" rows="5" maxlength="1500" placeholder="Describe what you cannot do, and how often. Be specific: how many times a day, for how long, and what happens if you try."></textarea></div>
  <div class="acc-field acc-field-wide"><label for="CAN">What you can do</label><textarea id="CAN" rows="2" maxlength="600"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="HARD">What you find hardest</label><textarea id="HARD" rows="3" maxlength="900"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="CHANGED">Anything that has changed since the decision</label><textarea id="CHANGED" rows="2" maxlength="600" placeholder="New diagnosis, worse symptoms, a new hospital letter, a change in who helps you"></textarea></div>
</div>
<div class="acc-actions">
  <button type="button" id="BUILD">Build the letter</button>
  <button type="button" id="READ" class="secondary">🔊 Read it aloud</button>
  <button type="button" id="COPY" class="secondary">Copy</button>
  <button type="button" id="PRINT" class="secondary">Print</button>
  <button type="button" id="CLEAR" class="secondary danger">Clear</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The letter will appear here, ready to send.</div>
<p class="acc-note">This is a drafting aid, not legal advice. For free specialist help contact Citizens Advice, a welfare rights service or a local advice centre. There is usually a deadline of one month from the decision letter — write the date on the letter before you send it.</p>
""",
    """
  function fields() {
    return {
      benefit: $('BENEFIT').value,
      date: $('DATE').value,
      name: $('NAME').value.trim(),
      ref: $('REF').value.trim(),
      decision: $('DECISION').value.trim(),
      wrong: $('WRONG').value.trim(),
      can: $('CAN').value.trim(),
      hard: $('HARD').value.trim(),
      changed: $('CHANGED').value.trim()
    };
  }
  function build() {
    var f = fields();
    if (!f.wrong) { status('Say why the decision is wrong first — that is the heart of the letter.'); $('WRONG').focus(); return ''; }
    var lines = [];
    lines.push(f.name || '(your name)');
    lines.push('');
    lines.push('Dear Sir or Madam,');
    lines.push('');
    lines.push('Re: ' + f.benefit + ' — request for mandatory reconsideration');
    lines.push('Decision date: ' + (f.date || '(date on the letter)'));
    if (f.ref) lines.push('Reference: ' + f.ref);
    lines.push('');
    lines.push('I am asking you to look at this decision again.');
    lines.push('');
    lines.push('The decision said: ' + (f.decision || '(as written on the letter)'));
    lines.push('');
    lines.push('I believe this is wrong because:');
    lines.push(f.wrong);
    if (f.can) { lines.push(''); lines.push('What I can do: ' + f.can); }
    if (f.hard) { lines.push(''); lines.push('What I find hardest: ' + f.hard); }
    if (f.changed) { lines.push(''); lines.push('What has changed since: ' + f.changed); }
    lines.push('');
    lines.push('Please look at this again and send me the decision in writing.');
    lines.push('');
    lines.push('Yours faithfully,');
    lines.push(f.name || '(your name)');
    return lines.join('\\n');
  }
  function init() {
    $('BUILD').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t);
      status('Letter built. Check the date and send it before the deadline.');
    });
    $('READ').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t); speak(t, { rate: 0.9 });
      status('Reading the letter.');
    });
    $('COPY').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t);
      copyText(t, 'Copied. Paste it into a letter or email.', 'Copy failed — select the text and copy it by hand.');
    });
    $('PRINT').addEventListener('click', function () { window.print(); });
    $('CLEAR').addEventListener('click', function () {
      if (!window.confirm('Clear all the fields? This cannot be undone.')) return;
      ['DATE','NAME','REF','DECISION','WRONG','CAN','HARD','CHANGED'].forEach(function (k) { $(k).value = ''; });
      showOut('The letter will appear here, ready to send.');
      status('Cleared.');
    });
  }
""",
)

# ============================================================ 3
card(
    'domestic-abuse-safety-plan',
    '🛡️ Domestic Abuse Safety Plan',
    'A private plan for keeping yourself and your children safer: where you would go, what you would take, a codeword for people you trust, and the numbers you need. It stores nothing on this device, and the Leave this page button clears the screen.',
    """
<div class="acc-exit"><button type="button" id="EXIT">Leave this page now</button><span class="acc-exit-hint">Use this if someone comes in. It clears this screen.</span></div>
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="WORD">A codeword, for people you trust</label><input id="WORD" type="text" maxlength="60" placeholder="A word that means: call for help"></div>
  <div class="acc-field acc-field-wide"><label for="SAFE">Where you could go in an emergency</label><input id="SAFE" type="text" maxlength="120" placeholder="A friend, family, a neighbour, a place that is open"></div>
  <div class="acc-field acc-field-wide"><label for="BAG">What to take if you had five minutes</label><textarea id="BAG" rows="3" maxlength="700" placeholder="Phone and charger, keys, money, medication, documents, the children's things"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="KIDS">Anything your children would need or want</label><textarea id="KIDS" rows="2" maxlength="500"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="TELL">Who to tell, and what you would say</label><textarea id="TELL" rows="2" maxlength="500"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="NUMBERS">Important numbers</label><textarea id="NUMBERS" rows="3" maxlength="500" placeholder="Police, your GP, a local service, someone who would take you in"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="ALONE">What to do if you are alone and it is happening now</label><textarea id="ALONE" rows="3" maxlength="600" placeholder="Where in the house is safest, where the exits are, what to say to the children"></textarea></div>
</div>
<div class="acc-actions">
  <button type="button" id="BUILD">Build the plan</button>
  <button type="button" id="READ" class="secondary">🔊 Read it</button>
  <button type="button" id="PRINT" class="secondary">Print</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The plan will appear here.</div>
<p class="acc-note">This tool stores nothing and keeps nothing in your history. It cannot protect you on its own. If you are in danger now, call 999. For confidential support, contact the National Domestic Abuse Helpline on 0808 2000 247 (24 hours, free) or a local service. This page is not monitored and is not a report to anyone.</p>
""",
    """
  function fields() {
    return {
      word: $('WORD').value.trim(),
      safe: $('SAFE').value.trim(),
      bag: $('BAG').value.trim(),
      kids: $('KIDS').value.trim(),
      tell: $('TELL').value.trim(),
      numbers: $('NUMBERS').value.trim(),
      alone: $('ALONE').value.trim()
    };
  }
  function build() {
    var f = fields();
    if (!f.safe && !f.bag) { status('Write at least somewhere you could go, or what you would take.'); return ''; }
    var lines = ['MY SAFETY PLAN', ''];
    if (f.word) lines.push('My codeword is: ' + f.word);
    if (f.safe) lines.push('Where I could go: ' + f.safe);
    if (f.bag) lines.push('What I would take: ' + f.bag);
    if (f.kids) lines.push('For the children: ' + f.kids);
    if (f.tell) lines.push('Who I would tell: ' + f.tell);
    if (f.numbers) lines.push('Numbers: ' + f.numbers);
    if (f.alone) lines.push('If it is happening now: ' + f.alone);
    lines.push('');
    lines.push('In danger now: 999.');
    lines.push('National Domestic Abuse Helpline: 0808 2000 247 (24 hours, free).');
    return lines.join('\\n');
  }
  /* Quick exit. Navigating to a blank page clears the screen in a browser and
     leaves nothing behind; nothing here deletes the DOM, because a page that
     wipes itself while a test harness (or a screen reader) is reading it is
     worse than one that navigates. */
  function leave() {
    try { document.title = ' '; } catch (e) {}
    try { window.location.replace('about:blank'); } catch (e) {}
  }
  function init() {
    $('EXIT').addEventListener('click', leave);
    $('BUILD').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t);
      status('Plan built. It is not saved anywhere on this device.');
    });
    $('READ').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t); speak(t, { rate: 0.9 });
      status('Reading the plan.');
    });
    $('PRINT').addEventListener('click', function () { window.print(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') leave();
    });
  }
""",
    """
#__SLUG__-root .acc-exit{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 14px;padding:12px;border:1px solid rgba(255,120,90,.45);border-radius:10px;background:rgba(255,120,90,.08)}
#__SLUG__-root .acc-exit button{padding:11px 16px;border-radius:8px;border:1px solid rgba(255,120,90,.6);background:transparent;color:#ff9b8a;font-weight:800;cursor:pointer;font:inherit;font-size:.9rem}
#__SLUG__-root .acc-exit-hint{font-size:.74rem;color:rgba(230,250,255,.6)}
""",
)

# ============================================================ 4
card(
    'bereavement-checklist',
    '🕯️ When Someone Dies: What To Do',
    'A plain, ordered checklist for the practical things after a death — registering it, telling the government and the bank, arranging the funeral, and the things people forget. Tick things off; it stays on this device.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="NAME">Their name (optional)</label><input id="NAME" type="text" maxlength="80"></div>
  <div class="acc-field"><label for="DATE">Date of death (optional)</label><input id="DATE" type="date"></div>
</div>
<div class="acc-actions">
  <button type="button" id="READ">🔊 Read the whole list</button>
  <button type="button" id="COPY" class="secondary">Copy my list</button>
  <button type="button" id="PRINT" class="secondary">Print</button>
  <button type="button" id="RESET" class="secondary danger">Reset my ticks</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="LIST" class="acc-list"></div>
<p class="acc-note">This is a practical prompt list, not legal or bereavement advice. Which steps apply depends on where you live and whether there is a will; England and Wales differ from Scotland and Northern Ireland. Some steps have time limits. If you are struggling, Cruse Bereavement Support offers free help.</p>
""",
    """
  var KEY = 'bereavement-checklist-v1';
  var ITEMS = [
    ['Register the death', 'Within 5 days in England and Wales (8 in Scotland). You need the medical certificate from the GP or hospital.'],
    ['Tell the GP and any hospital clinics', 'So appointments stop and records are closed.'],
    ['Arrange the funeral', 'A funeral director can do most of the paperwork. Check whether they left instructions or prepaid.'],
    ['Tell the bank and building society', 'Accounts are usually frozen. Ask what they need.'],
    ['Tell the insurer', 'Life, health, car and home insurance.'],
    ['Tell the council', 'Council tax, housing benefit, the electoral register and any Blue Badge.'],
    ['Tell HM Revenue and Customs', 'So tax and any benefits are stopped or changed.'],
    ['Tell the DVLA', 'If they kept a car or driving licence.'],
    ['Tell the pension service', 'State Pension and any workplace or private pensions.'],
    ['Tell the utilities and phone provider', 'Gas, electricity, water, broadband and phone.'],
    ['Redirect post', 'Royal Mail redirection takes a few days to start.'],
    ['Tell their employer or college', 'If they were working or studying.'],
    ['Tell their school', 'If a child or a parent needs to know.'],
    ['Sort out the will', 'Find it, then decide whether you need probate. Not every estate needs it.'],
    ['Close or cancel accounts', 'Streaming, online shopping, subscriptions, memberships.'],
    ['Look after yourself', 'Grief is work. Ask for help; you do not have to do all of this at once.']
  ];
  function ticks() { try { var v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function saveTicks(t) { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {} }
  function render() {
    var t = ticks();
    var list = $('LIST');
    list.innerHTML = '';
    ITEMS.forEach(function (item, i) {
      var d = document.createElement('div');
      d.className = 'acc-item';
      var lab = document.createElement('label');
      lab.className = 'acc-item-top';
      lab.setAttribute('for', root.id + '-ck-' + i);
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.id = root.id + '-ck-' + i;
      box.checked = !!t[i];
      box.addEventListener('change', function () {
        t[i] = box.checked;
        saveTicks(t);
        status(done() + ' of ' + ITEMS.length + ' ticked.');
      });
      var title = document.createElement('span');
      title.className = 'acc-item-what';
      title.textContent = item[0];
      lab.appendChild(box); lab.appendChild(title);
      var detail = document.createElement('div');
      detail.className = 'acc-item-line';
      detail.textContent = item[1];
      d.appendChild(lab); d.appendChild(detail);
      list.appendChild(d);
    });
  }
  function done() { return ITEMS.filter(function (x, i) { return ticks()[i]; }).length; }
  function listText() {
    var t = ticks();
    var out = $('NAME').value.trim();
    var d = $('DATE').value;
    var lines = ['WHAT TO DO WHEN SOMEONE DIES'];
    if (out) lines.push('Name: ' + out);
    if (d) lines.push('Date of death: ' + d);
    lines.push('');
    ITEMS.forEach(function (item, i) { lines.push((t[i] ? '[done] ' : '[ ]   ') + item[0]); });
    return lines.join('\\n');
  }
  function init() {
    render();
    $('READ').addEventListener('click', function () {
      speak(ITEMS.map(function (x) { return x[0]; }).join('. '), { rate: 0.9 });
      status('Reading the list. Tick things off as you go.');
    });
    $('COPY').addEventListener('click', function () {
      copyText(listText(), 'Copied your list.', 'Copy failed — select the text and copy it by hand.');
    });
    $('PRINT').addEventListener('click', function () { window.print(); });
    $('RESET').addEventListener('click', function () {
      if (!window.confirm('Reset all your ticks?')) return;
      saveTicks({}); render(); status('Ticks cleared.');
    });
  }
""",
)

# ============================================================ 5
card(
    'ehcp-send-plan',
    '📚 SEND / EHCP Plan & Letter',
    'A plan of what a child finds hard, what helps, what school has tried, and the outcomes you want — the evidence behind an EHCP request or a review. A drafting aid for parents, not legal advice.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="NAME">Child's name</label><input id="NAME" type="text" maxlength="60"></div>
  <div class="acc-field"><label for="YEAR">Year group</label><input id="YEAR" type="text" maxlength="30"></div>
  <div class="acc-field acc-field-wide"><label for="HARD">What they find hard</label><textarea id="HARD" rows="4" maxlength="1200" placeholder="Be specific and everyday: getting dressed, reading, keeping up in class, making friends, noise, change"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="HELPS">What helps them</label><textarea id="HELPS" rows="3" maxlength="900"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="TRIED">What school has already tried</label><textarea id="TRIED" rows="3" maxlength="900" placeholder="Interventions, extra help, outside support, and whether it worked"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="OUTCOMES">The outcomes you want</label><textarea id="OUTCOMES" rows="3" maxlength="900" placeholder="What you want to be different, in plain terms"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="CHANGED">What has changed recently</label><textarea id="CHANGED" rows="2" maxlength="600" placeholder="Worse at school, a new diagnosis, a move, a change at home"></textarea></div>
  <div class="acc-field"><label for="PARENT">Your name</label><input id="PARENT" type="text" maxlength="80"></div>
</div>
<div class="acc-actions">
  <button type="button" id="BUILD">Build the plan</button>
  <button type="button" id="READ" class="secondary">🔊 Read it</button>
  <button type="button" id="COPY" class="secondary">Copy</button>
  <button type="button" id="PRINT" class="secondary">Print</button>
  <button type="button" id="CLEAR" class="secondary danger">Clear</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The plan will appear here.</div>
<p class="acc-note">This is a drafting aid, not legal advice. SEND law is detailed and time limits apply; for free help contact your local Information, Advice and Support Service (IASS), IPSEA or Citizens Advice. Describe what happens on a bad day, not just a good one.</p>
""",
    """
  function fields() {
    return {
      name: $('NAME').value.trim(),
      year: $('YEAR').value.trim(),
      hard: $('HARD').value.trim(),
      helps: $('HELPS').value.trim(),
      tried: $('TRIED').value.trim(),
      outcomes: $('OUTCOMES').value.trim(),
      changed: $('CHANGED').value.trim(),
      parent: $('PARENT').value.trim()
    };
  }
  function build() {
    var f = fields();
    if (!f.name) { status('Put the child\\'s name at the top first.'); $('NAME').focus(); return ''; }
    if (!f.hard) { status('Say what they find hard first — that is the evidence.'); $('HARD').focus(); return ''; }
    var lines = [];
    lines.push('MY CHILD: ' + f.name + (f.year ? ' — ' + f.year : ''));
    lines.push('');
    lines.push('WHAT THEY FIND HARD');
    lines.push(f.hard);
    if (f.helps) { lines.push(''); lines.push('WHAT HELPS: ' + f.helps); }
    if (f.tried) { lines.push(''); lines.push('WHAT SCHOOL HAS TRIED: ' + f.tried); }
    if (f.outcomes) { lines.push(''); lines.push('THE OUTCOMES I WANT: ' + f.outcomes); }
    if (f.changed) { lines.push(''); lines.push('WHAT HAS CHANGED: ' + f.changed); }
    lines.push('');
    lines.push('From: ' + (f.parent || '(parent or carer)'));
    return lines.join('\\n');
  }
  function init() {
    $('BUILD').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t); status('Plan built.');
    });
    $('READ').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t); speak(t, { rate: 0.9 });
      status('Reading the plan.');
    });
    $('COPY').addEventListener('click', function () {
      var t = build();
      if (!t) return;
      showOut(t);
      copyText(t, 'Copied.', 'Copy failed — select the text and copy it by hand.');
    });
    $('PRINT').addEventListener('click', function () { window.print(); });
    $('CLEAR').addEventListener('click', function () {
      if (!window.confirm('Clear every field? This cannot be undone.')) return;
      ['NAME','YEAR','HARD','HELPS','TRIED','OUTCOMES','CHANGED','PARENT'].forEach(function (k) { $(k).value = ''; });
      showOut('The plan will appear here.');
      status('Cleared.');
    });
  }
""",
)

# ============================================================ 6
card(
    'bladder-bowel-diary',
    '🚻 Bladder & Bowel Diary',
    'A private diary of what you drink, when you go, how urgent it was and any accidents, with a summary you can show a GP or continence nurse. Kept on this device only.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="DATE">Date</label><input id="DATE" type="date"></div>
  <div class="acc-field"><label for="TIME">Time</label><input id="TIME" type="time"></div>
  <div class="acc-field"><label for="TYPE">What happened</label><select id="TYPE"><option value="drink">Drink</option><option value="urine">Urine (went to the toilet)</option><option value="bowel">Bowel movement</option><option value="accident">Accident / leak</option></select></div>
  <div class="acc-field"><label for="URGENCY">Urgency</label><select id="URGENCY"><option value="0">None</option><option value="1">Mild</option><option value="2">Strong</option><option value="3">Could not hold it</option></select></div>
  <div class="acc-field"><label for="AMOUNT">Amount</label><input id="AMOUNT" type="text" maxlength="30" placeholder="e.g. a cup, 300ml, a little"></div>
  <div class="acc-field acc-field-wide"><label for="NOTES">Notes</label><input id="NOTES" type="text" maxlength="120" placeholder="e.g. caffeine, laughing, did not reach the toilet"></div>
</div>
<div class="acc-actions">
  <button type="button" id="ADD">Add entry</button>
  <button type="button" id="SUMMARY" class="secondary">Summary</button>
  <button type="button" id="READ" class="secondary">🔊 Read the summary</button>
  <button type="button" id="COPY" class="secondary">Copy summary</button>
  <button type="button" id="CLEAR" class="secondary danger">Delete all</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">Your entries will appear here.</div>
<div id="LIST" class="acc-list"></div>
<p class="acc-note">This diary holds only what you type, in this browser. It is not a diagnosis and it cannot tell you what is wrong. Bring the summary to your GP or a continence service — they can help with pads, exercises, medication and referral.</p>
""",
    """
  var KEY = 'bladder-bowel-diary-v1';
  function entries() { return load(KEY); }
  function render() {
    var list = entries();
    var box = $('LIST');
    box.innerHTML = '';
    if (!list.length) { box.innerHTML = ''; return; }
    list.slice().reverse().forEach(function (e) {
      var d = document.createElement('div');
      d.className = 'acc-item';
      var top = document.createElement('div');
      top.className = 'acc-item-top';
      var when = document.createElement('span');
      when.className = 'acc-item-when';
      when.textContent = [e.date, e.time].filter(Boolean).join(' ');
      var what = document.createElement('span');
      what.className = 'acc-item-what';
      what.textContent = e.type;
      top.appendChild(when); top.appendChild(what);
      d.appendChild(top);
      var line = document.createElement('div');
      line.className = 'acc-item-line';
      line.textContent = 'Urgency ' + e.urgency + '/3' + (e.amount ? ' · ' + e.amount : '') + (e.notes ? ' · ' + e.notes : '');
      d.appendChild(line);
      box.appendChild(d);
    });
  }
  function summary() {
    var list = entries();
    if (!list.length) return 'No entries yet.';
    var drinks = 0, urine = 0, bowel = 0, accidents = 0;
    list.forEach(function (e) {
      if (e.type === 'drink') drinks++;
      else if (e.type === 'urine') urine++;
      else if (e.type === 'bowel') bowel++;
      else if (e.type === 'accident') accidents++;
    });
    var days = {};
    list.forEach(function (e) { days[e.date] = true; });
    var lines = ['BLADDER AND BOWEL DIARY — SUMMARY', ''];
    lines.push('Entries: ' + list.length + ' over ' + Object.keys(days).length + ' day(s)');
    lines.push('Drinks: ' + drinks);
    lines.push('Urine (toilet): ' + urine);
    lines.push('Bowel movements: ' + bowel);
    lines.push('Accidents or leaks: ' + accidents);
    var urgent = list.filter(function (e) { return e.type === 'urine' && Number(e.urgency) >= 2; }).length;
    lines.push('Urgent toilet trips (strong or worse): ' + urgent);
    lines.push('');
    lines.push('Entries:');
    list.forEach(function (e) {
      lines.push([e.date, e.time, e.type, 'urgency ' + e.urgency + '/3', e.amount, e.notes].filter(Boolean).join(' · '));
    });
    return lines.join('\\n');
  }
  function add() {
    var list = entries();
    list.push({
      id: 'b' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      date: $('DATE').value || today(),
      time: $('TIME').value || '',
      type: $('TYPE').value,
      urgency: $('URGENCY').value,
      amount: $('AMOUNT').value.trim(),
      notes: $('NOTES').value.trim()
    });
    save(KEY, list);
    $('TIME').value = ''; $('AMOUNT').value = ''; $('NOTES').value = '';
    render();
    status('Entry saved. ' + list.length + ' in total.');
  }
  function init() {
    $('DATE').value = today();
    render();
    $('ADD').addEventListener('click', add);
    $('SUMMARY').addEventListener('click', function () {
      var t = summary();
      showOut(t);
      status('Summary updated.');
    });
    $('READ').addEventListener('click', function () {
      var t = summary();
      showOut(t); speak(t, { rate: 0.9 });
      status('Reading the summary.');
    });
    $('COPY').addEventListener('click', function () {
      var t = summary();
      showOut(t);
      copyText(t, 'Copied the summary.', 'Copy failed — select the text and copy it by hand.');
    });
    $('CLEAR').addEventListener('click', function () {
      var list = entries();
      if (!list.length) { status('There is nothing to delete.'); return; }
      if (!window.confirm('Delete all ' + list.length + ' entries? This cannot be undone.')) return;
      save(KEY, []); render();
      showOut('Your entries will appear here.');
      status('All entries deleted from this browser.');
    });
  }
""",
)

# ============================================================ 7
card(
    'seizure-diary',
    '🧠 Seizure Diary',
    'A diary for you or a carer: when each seizure happened, how long it lasted, what it seemed like, what was going on and what was taken. It helps a clinician see a pattern — it is not a diagnosis.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="DATE">Date</label><input id="DATE" type="date"></div>
  <div class="acc-field"><label for="TIME">Time it started</label><input id="TIME" type="time"></div>
  <div class="acc-field"><label for="TYPE">What it seemed like</label><select id="TYPE"><option value="unknown">Not sure</option><option>Tonic-clonic (convulsive)</option><option>Focal, awareness kept</option><option>Focal, awareness lost</option><option>Absence (blank spell)</option><option>Myoclonic (jerks)</option><option>Tonic (stiffening)</option><option>Atonic (going limp)</option></select></div>
  <div class="acc-field"><label for="DURATION">How long it lasted</label><input id="DURATION" type="text" maxlength="40" placeholder="e.g. about 2 minutes"></div>
  <div class="acc-field acc-field-wide"><label for="TRIGGER">What was going on before</label><input id="TRIGGER" type="text" maxlength="120" placeholder="e.g. missed sleep, flashing lights, illness, nothing obvious"></div>
  <div class="acc-field acc-field-wide"><label for="NOTES">Notes</label><textarea id="NOTES" rows="2" maxlength="600" placeholder="Injury, how long until back to normal, who was there"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="TAKEN">Medication or treatment taken</label><input id="TAKEN" type="text" maxlength="120" placeholder="e.g. rescue medication, when"></div>
</div>
<div class="acc-actions">
  <button type="button" id="ADD">Add entry</button>
  <button type="button" id="SUMMARY" class="secondary">Summary</button>
  <button type="button" id="READ" class="secondary">🔊 Read the summary</button>
  <button type="button" id="COPY" class="secondary">Copy summary</button>
  <button type="button" id="CLEAR" class="secondary danger">Delete all</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">Your entries will appear here.</div>
<div id="LIST" class="acc-list"></div>
<p class="acc-note">This diary records what you choose to type. It is not a diagnosis and cannot tell you what kind of seizure it was. If a seizure lasts more than 5 minutes, or someone is injured or has trouble breathing, call 999. Bring the summary to your GP or epilepsy nurse.</p>
""",
    """
  var KEY = 'seizure-diary-v1';
  function entries() { return load(KEY); }
  function render() {
    var box = $('LIST');
    box.innerHTML = '';
    entries().slice().reverse().forEach(function (e) {
      var d = document.createElement('div');
      d.className = 'acc-item';
      var top = document.createElement('div');
      top.className = 'acc-item-top';
      var when = document.createElement('span');
      when.className = 'acc-item-when';
      when.textContent = [e.date, e.time].filter(Boolean).join(' ');
      var what = document.createElement('span');
      what.className = 'acc-item-what';
      what.textContent = e.type;
      top.appendChild(when); top.appendChild(what);
      d.appendChild(top);
      var line = document.createElement('div');
      line.className = 'acc-item-line';
      line.textContent = (e.duration ? 'Lasted ' + e.duration : '') + (e.trigger ? ' · ' + e.trigger : '') + (e.taken ? ' · ' + e.taken : '') + (e.notes ? ' · ' + e.notes : '');
      d.appendChild(line);
      box.appendChild(d);
    });
  }
  function summary() {
    var list = entries();
    if (!list.length) return 'No entries yet.';
    var days = {};
    list.forEach(function (e) { days[e.date] = true; });
    var types = {};
    list.forEach(function (e) { types[e.type] = (types[e.type] || 0) + 1; });
    var lines = ['SEIZURE DIARY — SUMMARY', ''];
    lines.push('Entries: ' + list.length + ' over ' + Object.keys(days).length + ' day(s)');
    Object.keys(types).forEach(function (t) { lines.push(t + ': ' + types[t]); });
    var triggers = {};
    list.forEach(function (e) { if (e.trigger) triggers[e.trigger] = (triggers[e.trigger] || 0) + 1; });
    var top = Object.keys(triggers).sort(function (a, b) { return triggers[b] - triggers[a]; }).slice(0, 3);
    if (top.length) lines.push('Most often before: ' + top.join(', '));
    lines.push('');
    list.forEach(function (e) {
      lines.push([e.date, e.time, e.type, e.duration, e.trigger, e.taken, e.notes].filter(Boolean).join(' · '));
    });
    return lines.join('\\n');
  }
  function add() {
    var list = entries();
    list.push({
      id: 's' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      date: $('DATE').value || today(),
      time: $('TIME').value || '',
      type: $('TYPE').value,
      duration: $('DURATION').value.trim(),
      trigger: $('TRIGGER').value.trim(),
      notes: $('NOTES').value.trim(),
      taken: $('TAKEN').value.trim()
    });
    save(KEY, list);
    $('TIME').value = ''; $('DURATION').value = ''; $('TRIGGER').value = ''; $('NOTES').value = ''; $('TAKEN').value = '';
    render();
    status('Entry saved. ' + list.length + ' in total.');
  }
  function init() {
    $('DATE').value = today();
    render();
    $('ADD').addEventListener('click', add);
    $('SUMMARY').addEventListener('click', function () { showOut(summary()); status('Summary updated.'); });
    $('READ').addEventListener('click', function () { var t = summary(); showOut(t); speak(t, { rate: 0.9 }); status('Reading the summary.'); });
    $('COPY').addEventListener('click', function () { var t = summary(); showOut(t); copyText(t, 'Copied the summary.', 'Copy failed — select the text and copy it by hand.'); });
    $('CLEAR').addEventListener('click', function () {
      var list = entries();
      if (!list.length) { status('There is nothing to delete.'); return; }
      if (!window.confirm('Delete all ' + list.length + ' entries? This cannot be undone.')) return;
      save(KEY, []); render();
      showOut('Your entries will appear here.');
      status('All entries deleted from this browser.');
    });
  }
""",
)

# ============================================================ 8
card(
    'blood-glucose-log',
    '🩸 Blood Glucose Log',
    'A log of blood glucose readings with the time and whether they were before or after food, plus medication and notes. It shows your own patterns back to you and copies out for your diabetes nurse.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="DATE">Date</label><input id="DATE" type="date"></div>
  <div class="acc-field"><label for="TIME">Time</label><input id="TIME" type="time"></div>
  <div class="acc-field"><label for="READING">Reading (mmol/L)</label><input id="READING" type="text" maxlength="10" placeholder="e.g. 7.2"></div>
  <div class="acc-field"><label for="WHEN">When</label><select id="WHEN"><option>Before food</option><option>After food</option><option>Bedtime</option><option>Other</option></select></div>
  <div class="acc-field acc-field-wide"><label for="MEDS">Medication or insulin</label><input id="MEDS" type="text" maxlength="100" placeholder="e.g. Metformin 500mg, 10 units"></div>
  <div class="acc-field acc-field-wide"><label for="NOTES">Notes</label><input id="NOTES" type="text" maxlength="120" placeholder="e.g. felt shaky, missed breakfast, exercise"></div>
</div>
<div class="acc-actions">
  <button type="button" id="ADD">Add reading</button>
  <button type="button" id="SUMMARY" class="secondary">Summary</button>
  <button type="button" id="READ" class="secondary">🔊 Read the summary</button>
  <button type="button" id="COPY" class="secondary">Copy summary</button>
  <button type="button" id="CLEAR" class="secondary danger">Delete all</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">Your readings will appear here.</div>
<div id="LIST" class="acc-list"></div>
<p class="acc-note">This log holds only what you type, in this browser. It is not medical advice and cannot say what a reading means for you. If you are unwell, very high or very low, follow the plan your team gave you or seek medical help.</p>
""",
    """
  var KEY = 'blood-glucose-log-v1';
  function entries() { return load(KEY); }
  function nums(list) { return list.map(function (e) { return Number(e.reading); }).filter(function (n) { return isFinite(n); }); }
  function render() {
    var box = $('LIST');
    box.innerHTML = '';
    entries().slice().reverse().forEach(function (e) {
      var d = document.createElement('div');
      d.className = 'acc-item';
      var top = document.createElement('div');
      top.className = 'acc-item-top';
      var when = document.createElement('span');
      when.className = 'acc-item-when';
      when.textContent = [e.date, e.time].filter(Boolean).join(' ');
      var what = document.createElement('span');
      what.className = 'acc-item-what';
      what.textContent = e.reading + ' mmol/L';
      top.appendChild(when); top.appendChild(what);
      d.appendChild(top);
      var line = document.createElement('div');
      line.className = 'acc-item-line';
      line.textContent = [e.when, e.meds, e.notes].filter(Boolean).join(' · ');
      d.appendChild(line);
      box.appendChild(d);
    });
  }
  function summary() {
    var list = entries();
    if (!list.length) return 'No readings yet.';
    var n = nums(list);
    var lines = ['BLOOD GLUCOSE LOG — SUMMARY', ''];
    lines.push('Readings: ' + list.length);
    if (n.length) {
      var sum = n.reduce(function (a, b) { return a + b; }, 0);
      lines.push('Average: ' + (sum / n.length).toFixed(1) + ' mmol/L');
      lines.push('Highest: ' + Math.max.apply(null, n) + ' mmol/L');
      lines.push('Lowest: ' + Math.min.apply(null, n) + ' mmol/L');
      var inRange = n.filter(function (x) { return x >= 4 && x <= 7; }).length;
      lines.push('Between 4 and 7 mmol/L: ' + inRange + ' of ' + n.length);
    }
    lines.push('');
    list.forEach(function (e) {
      lines.push([e.date, e.time, e.reading + ' mmol/L', e.when, e.meds, e.notes].filter(Boolean).join(' · '));
    });
    return lines.join('\\n');
  }
  function add() {
    var r = $('READING').value.trim();
    if (!r || !isFinite(Number(r))) { status('Put a reading first, such as 7.2.'); $('READING').focus(); return; }
    var list = entries();
    list.push({
      id: 'g' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      date: $('DATE').value || today(),
      time: $('TIME').value || '',
      reading: r,
      when: $('WHEN').value,
      meds: $('MEDS').value.trim(),
      notes: $('NOTES').value.trim()
    });
    save(KEY, list);
    $('READING').value = ''; $('MEDS').value = ''; $('NOTES').value = '';
    render();
    status('Reading saved. ' + list.length + ' in total.');
  }
  function init() {
    $('DATE').value = today();
    render();
    $('ADD').addEventListener('click', add);
    $('SUMMARY').addEventListener('click', function () { showOut(summary()); status('Summary updated.'); });
    $('READ').addEventListener('click', function () { var t = summary(); showOut(t); speak(t, { rate: 0.9 }); status('Reading the summary.'); });
    $('COPY').addEventListener('click', function () { var t = summary(); showOut(t); copyText(t, 'Copied the summary.', 'Copy failed — select the text and copy it by hand.'); });
    $('CLEAR').addEventListener('click', function () {
      var list = entries();
      if (!list.length) { status('There is nothing to delete.'); return; }
      if (!window.confirm('Delete all ' + list.length + ' readings? This cannot be undone.')) return;
      save(KEY, []); render();
      showOut('Your readings will appear here.');
      status('All readings deleted from this browser.');
    });
  }
""",
)

# ============================================================ 9
card(
    'peak-flow-asthma-log',
    '🫁 Peak Flow & Asthma Log',
    'A log of your best peak flow, daily readings, symptoms and reliever use, with a reading shown against your own best. It is a record to discuss with your nurse or doctor, not a diagnosis.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="BEST">Your best peak flow (once)</label><input id="BEST" type="text" maxlength="10" placeholder="e.g. 450"></div>
  <div class="acc-field"><label for="DATE">Date</label><input id="DATE" type="date"></div>
  <div class="acc-field"><label for="TIME">Time</label><input id="TIME" type="time"></div>
  <div class="acc-field"><label for="READING">Peak flow reading</label><input id="READING" type="text" maxlength="10" placeholder="e.g. 400"></div>
  <div class="acc-field"><label for="SYMPTOMS">Symptoms today</label><select id="SYMPTOMS"><option value="none">None</option><option>Cough</option><option>Wheeze</option><option>Breathless</option><option>Chest tight</option><option>Woke at night</option></select></div>
  <div class="acc-field"><label for="RELIEVER">Reliever inhaler used</label><select id="RELIEVER"><option value="no">No</option><option value="yes">Yes</option></select></div>
  <div class="acc-field acc-field-wide"><label for="NOTES">Notes</label><input id="NOTES" type="text" maxlength="120" placeholder="e.g. cold air, exercise, hayfever, chest infection"></div>
</div>
<div class="acc-actions">
  <button type="button" id="ADD">Add reading</button>
  <button type="button" id="SUMMARY" class="secondary">Summary</button>
  <button type="button" id="READ" class="secondary">🔊 Read the summary</button>
  <button type="button" id="COPY" class="secondary">Copy summary</button>
  <button type="button" id="CLEAR" class="secondary danger">Delete all</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">Your readings will appear here.</div>
<div id="LIST" class="acc-list"></div>
<p class="acc-note">The coloured band is your reading against your own best, not a target from a chart — a best peak flow is personal. This is not medical advice and cannot tell you what to do: follow the asthma action plan your clinician gave you, and seek urgent help if your reliever is not helping or you cannot speak in full sentences.</p>
""",
    """
  var KEY = 'peak-flow-asthma-log-v1';
  var BESTKEY = 'peak-flow-asthma-best-v1';
  function entries() { return load(KEY); }
  function best() { var n = Number(localStorage.getItem(BESTKEY) || ''); return isFinite(n) && n > 0 ? n : 0; }
  function band(pct) {
    if (pct >= 80) return 'green';
    if (pct >= 50) return 'amber';
    return 'red';
  }
  function render() {
    var b = best();
    if (b) $('BEST').value = String(b);
    var box = $('LIST');
    box.innerHTML = '';
    entries().slice().reverse().forEach(function (e) {
      var d = document.createElement('div');
      d.className = 'acc-item';
      var top = document.createElement('div');
      top.className = 'acc-item-top';
      var when = document.createElement('span');
      when.className = 'acc-item-when';
      when.textContent = [e.date, e.time].filter(Boolean).join(' ');
      var what = document.createElement('span');
      what.className = 'acc-item-what';
      what.textContent = e.reading + (b ? '  (' + band(Number(e.reading) / b * 100) + ')' : '');
      top.appendChild(when); top.appendChild(what);
      d.appendChild(top);
      var line = document.createElement('div');
      line.className = 'acc-item-line';
      line.textContent = [e.symptoms === 'none' ? '' : e.symptoms, e.reliever === 'yes' ? 'reliever used' : '', e.notes].filter(Boolean).join(' · ');
      d.appendChild(line);
      box.appendChild(d);
    });
  }
  function summary() {
    var list = entries();
    var b = best();
    if (!list.length) return 'No readings yet.';
    var lines = ['PEAK FLOW AND ASTHMA LOG — SUMMARY', ''];
    lines.push('Your best peak flow: ' + (b || '(not set)'));
    lines.push('Readings: ' + list.length);
    list.slice(-7).forEach(function (e) {
      var pct = b ? Math.round(Number(e.reading) / b * 100) : null;
      lines.push([e.date, e.time, e.reading, pct ? pct + '% ' + band(pct) : '', e.symptoms === 'none' ? '' : e.symptoms, e.reliever === 'yes' ? 'reliever' : '', e.notes].filter(Boolean).join(' · '));
    });
    var rel = list.filter(function (e) { return e.reliever === 'yes'; }).length;
    lines.push('');
    lines.push('Days or readings with reliever: ' + rel + ' of ' + list.length);
    return lines.join('\\n');
  }
  function add() {
    var b = Number($('BEST').value);
    if (b > 0) { try { localStorage.setItem(BESTKEY, String(b)); } catch (e) {} }
    var r = $('READING').value.trim();
    if (!r || !isFinite(Number(r))) { status('Put a peak flow reading first, such as 400.'); $('READING').focus(); return; }
    var list = entries();
    list.push({
      id: 'p' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      date: $('DATE').value || today(),
      time: $('TIME').value || '',
      reading: r,
      symptoms: $('SYMPTOMS').value,
      reliever: $('RELIEVER').value,
      notes: $('NOTES').value.trim()
    });
    save(KEY, list);
    $('READING').value = ''; $('NOTES').value = '';
    render();
    status('Reading saved. ' + list.length + ' in total.');
  }
  function init() {
    $('DATE').value = today();
    render();
    $('ADD').addEventListener('click', add);
    $('SUMMARY').addEventListener('click', function () { showOut(summary()); status('Summary updated.'); });
    $('READ').addEventListener('click', function () { var t = summary(); showOut(t); speak(t, { rate: 0.9 }); status('Reading the summary.'); });
    $('COPY').addEventListener('click', function () { var t = summary(); showOut(t); copyText(t, 'Copied the summary.', 'Copy failed — select the text and copy it by hand.'); });
    $('CLEAR').addEventListener('click', function () {
      var list = entries();
      if (!list.length) { status('There is nothing to delete.'); return; }
      if (!window.confirm('Delete all ' + list.length + ' readings? This cannot be undone.')) return;
      save(KEY, []); render();
      showOut('Your readings will appear here.');
      status('All readings deleted from this browser.');
    });
  }
""",
    """
#__SLUG__-root .acc-item-what .green{color:#9fe6b0}
""",
)

# ============================================================ 10
card(
    'pacing-energy-planner',
    '🔋 Pacing & Energy Planner',
    'A planner for ME/CFS, fibromyalgia or long COVID: how much energy you have, what you planned, what you actually did, and how you felt afterwards. Built around pacing — not graded exercise.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="DATE">Date</label><input id="DATE" type="date"></div>
  <div class="acc-field"><label for="ENERGY">Energy today (0–10)</label><input id="ENERGY" type="range" min="0" max="10" step="1" value="5"><span class="acc-val" id="ENERGYV">5</span></div>
  <div class="acc-field"><label for="REST">Hours spent resting or in bed</label><input id="REST" type="text" maxlength="10" placeholder="e.g. 9"></div>
  <div class="acc-field acc-field-wide"><label for="PLANNED">What I planned to do</label><textarea id="PLANNED" rows="2" maxlength="600"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="DID">What I actually did</label><textarea id="DID" rows="2" maxlength="600"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="AFTER">How I felt afterwards</label><input id="AFTER" type="text" maxlength="120" placeholder="e.g. fine, wiped out the next day, better than expected"></div>
</div>
<div class="acc-actions">
  <button type="button" id="ADD">Add day</button>
  <button type="button" id="SUMMARY" class="secondary">Look for a pattern</button>
  <button type="button" id="READ" class="secondary">🔊 Read it</button>
  <button type="button" id="COPY" class="secondary">Copy</button>
  <button type="button" id="CLEAR" class="secondary danger">Delete all</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">Your days will appear here.</div>
<div id="LIST" class="acc-list"></div>
<p class="acc-note">Pacing means staying inside the energy you have, on good days as well as bad ones, so you do not pay for it later. This planner cannot diagnose anything and is not a treatment. If you are wondering about graded exercise, talk to your clinician first — for ME/CFS it can make people worse.</p>
""",
    """
  var KEY = 'pacing-energy-planner-v1';
  function entries() { return load(KEY); }
  function render() {
    var box = $('LIST');
    box.innerHTML = '';
    entries().slice().reverse().forEach(function (e) {
      var d = document.createElement('div');
      d.className = 'acc-item';
      var top = document.createElement('div');
      top.className = 'acc-item-top';
      var when = document.createElement('span');
      when.className = 'acc-item-when';
      when.textContent = e.date;
      var what = document.createElement('span');
      what.className = 'acc-item-what';
      what.textContent = 'Energy ' + e.energy + '/10';
      top.appendChild(when); top.appendChild(what);
      d.appendChild(top);
      var line = document.createElement('div');
      line.className = 'acc-item-line';
      line.textContent = [e.rest ? 'rested ' + e.rest + 'h' : '', e.planned ? 'planned: ' + e.planned : '', e.did ? 'did: ' + e.did : '', e.after ? 'after: ' + e.after : ''].filter(Boolean).join(' · ');
      d.appendChild(line);
      box.appendChild(d);
    });
  }
  function summary() {
    var list = entries();
    if (!list.length) return 'No days yet.';
    var energies = list.map(function (e) { return Number(e.energy); }).filter(isFinite);
    var avg = energies.length ? (energies.reduce(function (a, b) { return a + b; }, 0) / energies.length) : 0;
    var lines = ['PACING AND ENERGY — LOOKING FOR A PATTERN', ''];
    lines.push('Days recorded: ' + list.length);
    lines.push('Average energy: ' + avg.toFixed(1) + '/10');
    var wiped = list.filter(function (e) { return /wiped|pay|crash|worse|exhaust/i.test(e.after || ''); }).length;
    lines.push('Days you felt worse afterwards: ' + wiped + ' of ' + list.length);
    lines.push('');
    if (wiped > list.length / 2 && list.length >= 3) {
      lines.push('More than half of these days ended with you feeling worse. That is worth');
      lines.push('bringing to your clinician, and it is the pattern pacing is meant to avoid:');
      lines.push('doing more on a better day, then paying for it later.');
    } else if (list.length >= 3) {
      lines.push('You are not reporting feeling worse most days. Keep recording — a pattern');
      lines.push('often only shows up after a couple of weeks.');
    }
    lines.push('');
    list.forEach(function (e) {
      lines.push([e.date, 'energy ' + e.energy + '/10', e.rest ? 'rested ' + e.rest + 'h' : '', e.planned, e.did, e.after].filter(Boolean).join(' · '));
    });
    return lines.join('\\n');
  }
  function add() {
    var list = entries();
    list.push({
      id: 'e' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      date: $('DATE').value || today(),
      energy: $('ENERGY').value,
      rest: $('REST').value.trim(),
      planned: $('PLANNED').value.trim(),
      did: $('DID').value.trim(),
      after: $('AFTER').value.trim()
    });
    save(KEY, list);
    $('REST').value = ''; $('PLANNED').value = ''; $('DID').value = ''; $('AFTER').value = '';
    render();
    status('Day saved. ' + list.length + ' in total.');
  }
  function init() {
    $('DATE').value = today();
    render();
    $('ENERGY').addEventListener('input', function () { $('ENERGYV').textContent = $('ENERGY').value; });
    $('ADD').addEventListener('click', add);
    $('SUMMARY').addEventListener('click', function () { showOut(summary()); status('Pattern updated.'); });
    $('READ').addEventListener('click', function () { var t = summary(); showOut(t); speak(t, { rate: 0.9 }); status('Reading it.'); });
    $('COPY').addEventListener('click', function () { var t = summary(); showOut(t); copyText(t, 'Copied.', 'Copy failed — select the text and copy it by hand.'); });
    $('CLEAR').addEventListener('click', function () {
      var list = entries();
      if (!list.length) { status('There is nothing to delete.'); return; }
      if (!window.confirm('Delete all ' + list.length + ' days? This cannot be undone.')) return;
      save(KEY, []); render();
      showOut('Your days will appear here.');
      status('All days deleted from this browser.');
    });
  }
""",
    """
#__SLUG__-root .acc-val{display:inline-block;margin-top:5px;font-size:.82rem;font-weight:700;color:var(--accent)}
""",
)

print('done')
