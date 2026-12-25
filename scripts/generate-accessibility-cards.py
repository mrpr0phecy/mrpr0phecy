#!/usr/bin/env python3
"""Generate the ten accessibility voice-tool cards.

Run: python3 scripts/generate-accessibility-cards.py
Writes: cards/<slug>.html, ten files. MP_CARD_OUT redirects the output.

These are the cards that speak through the site voice system: the time,
numbers, spellings, money, appointments, instructions, phone numbers and
medicine labels read aloud.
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
#__SLUG__-root textarea{min-height:96px;resize:vertical}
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
"""


import re as _re

def ids(text, slug):
    text = _re.sub(r'id="([A-Z]+)"', lambda m: 'id="' + slug + '-' + m.group(1) + '"', text)
    text = _re.sub(r'for="([A-Z]+)"', lambda m: 'for="' + slug + '-' + m.group(1) + '"', text)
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


# ---------------------------------------------------------------- 1
card(
    'say-the-time',
    '🕒 Say The Time',
    'A large, always-on clock with a button that says the time and the date out loud. Made for anyone who loses track of the time of day, or who finds a screen easier to hear than to read. Nothing is spoken unless you press a button.',
    """
<div class="acc-clock" id="TIME" aria-hidden="true">--:--</div>
<div class="acc-day" id="DATE">…</div>
<div class="acc-actions">
  <button type="button" id="SAYTIME">🔊 Say the time</button>
  <button type="button" id="SAYDAY" class="secondary">Say the day and date</button>
  <button type="button" id="STOP" class="secondary danger">■ Stop</button>
</div>
<div class="acc-check"><input type="checkbox" id="AUTO"><label for="AUTO">Say the time every minute</label></div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<p class="acc-note">The clock reads in words when spoken: 14:30 is said as "fourteen thirty". The time is never read aloud by itself unless you tick the box.</p>
""",
    """
  var timeEl = $('TIME'), dateEl = $('DATE'), autoEl = $('AUTO');
  var autoTimer = null;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var d = new Date();
    timeEl.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    dateEl.textContent = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function sayTime() {
    var d = new Date();
    var day = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    speak('It is ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '.');
    status('Said the time.');
  }
  function sayDay() {
    var d = new Date();
    var day = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    speak('Today is ' + day + '.');
    status('Said the day and date.');
  }
  function setAuto(on) {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    if (on) {
      autoTimer = setInterval(function () {
        var d = new Date();
        speak('It is ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '.');
      }, 60000);
      status('The time will be said every minute. Untick the box to stop it.');
    } else {
      status('Automatic telling stopped.');
    }
  }
  function init() {
    tick();
    setInterval(tick, 1000);
    $('SAYTIME').addEventListener('click', sayTime);
    $('SAYDAY').addEventListener('click', sayDay);
    $('STOP').addEventListener('click', function () { stopVoice(); setAuto(false); autoEl.checked = false; status('Stopped.'); });
    autoEl.addEventListener('change', function () { setAuto(autoEl.checked); });
  }
""",
    """
#__SLUG__-root .acc-clock{font-size:clamp(3.2rem,14vw,6rem);font-weight:800;line-height:1;letter-spacing:-.02em;margin:6px 0 2px;font-variant-numeric:tabular-nums}
#__SLUG__-root .acc-day{font-size:1.05rem;color:var(--accent);margin:0 0 14px;overflow-wrap:anywhere}
""",
)

# ---------------------------------------------------------------- 2
card(
    'number-speaker',
    '🔢 Number Speaker',
    'Type any number, a price, a phone number or a reference and hear it said out loud — in words, digit by digit, or as money. Useful for checking a figure you have typed, or for hearing a number you cannot see clearly.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="NUM">Number or amount</label><input id="NUM" type="text" maxlength="80" placeholder="e.g. 1,234.56 or 07700 900123"></div>
  <div class="acc-field"><label for="MODE">Read it as</label><select id="MODE"><option value="words">Words</option><option value="digits">Digit by digit</option><option value="money">Money (pounds)</option></select></div>
  <div class="acc-field"><label for="RATE">Speed <span id="RATEV">1.00×</span></label><input id="RATE" type="range" min="0.5" max="1.5" step="0.05" value="1"></div>
</div>
<div class="acc-actions">
  <button type="button" id="SAY">🔊 Say it</button>
  <button type="button" id="STOP" class="secondary danger">■ Stop</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The words will appear here.</div>
<p class="acc-note">The spoken version is worked out by the voice system, so £5.50 is said as "five pounds and fifty pence" and 07700 900123 is said digit by digit. Nothing is sent anywhere.</p>
""",
    """
  var numEl = $('NUM'), modeEl = $('MODE'), rateEl = $('RATE'), rateV = $('RATEV');
  function digits(text) {
    return String(text).replace(/[^0-9]/g, ' ').replace(/\\s+/g, ' ').trim();
  }
  function spoken() {
    var raw = numEl.value.trim();
    if (!raw) { status('Type a number first.'); numEl.focus(); return null; }
    var mode = modeEl.value;
    if (mode === 'digits') return { text: digits(raw), show: raw.replace(/\\B(?=(\\d{3})+(?!\\d))/g, ' ').trim() };
    if (mode === 'money') return { text: '£' + raw.replace(/^£/, ''), show: raw.replace(/^£/, '£') };
    return { text: raw, show: raw };
  }
  function say() {
    var s = spoken();
    if (!s) return;
    speak(s.text, { rate: parseFloat(rateEl.value) });
    showOut(spokenForm(s.text));
    status('Said aloud.');
  }
  function init() {
    rateEl.addEventListener('input', function () { rateV.textContent = parseFloat(rateEl.value).toFixed(2) + '×'; });
    $('SAY').addEventListener('click', say);
    $('STOP').addEventListener('click', function () { stopVoice(); status('Stopped.'); });
    numEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); say(); } });
  }
""",
)

# ---------------------------------------------------------------- 3
card(
    'spell-it-aloud',
    '🔤 Spell It Aloud',
    'Type a word, a name or a reference and hear it spelled out letter by letter — either plainly or with the phonetic alphabet (alpha, bravo, charlie). Made for saying a spelling over the phone without guessing how a letter sounds.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="WORD">Word or name to spell</label><input id="WORD" type="text" maxlength="80" placeholder="e.g. Thursday or Smith"></div>
  <div class="acc-field"><label for="ALPHA">Alphabet</label><select id="ALPHA"><option value="plain">Plain letters</option><option value="nato">Phonetic alphabet</option></select></div>
  <div class="acc-field"><label for="RATE">Speed <span id="RATEV">0.85×</span></label><input id="RATE" type="range" min="0.5" max="1.5" step="0.05" value="0.85"></div>
</div>
<div class="acc-actions">
  <button type="button" id="SAY">🔊 Spell it</button>
  <button type="button" id="STOP" class="secondary danger">■ Stop</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The spelling will appear here.</div>
<p class="acc-note">Only the letters are read. Spaces and punctuation are skipped, so "St Mary's" is spelled as S T M A R Y S.</p>
""",
    """
  var wordEl = $('WORD'), alphaEl = $('ALPHA'), rateEl = $('RATE'), rateV = $('RATEV');
  var NATO = { a: 'alpha', b: 'bravo', c: 'charlie', d: 'delta', e: 'echo', f: 'foxtrot', g: 'golf', h: 'hotel', i: 'india', j: 'juliet', k: 'kilo', l: 'lima', m: 'mike', n: 'november', o: 'oscar', p: 'papa', q: 'quebec', r: 'romeo', s: 'sierra', t: 'tango', u: 'uniform', v: 'victor', w: 'whiskey', x: 'x-ray', y: 'yankee', z: 'zulu' };
  function letters() { return String(wordEl.value).replace(/[^A-Za-z]/g, '').toUpperCase(); }
  function spell() {
    var ls = letters();
    if (!ls) { status('Type a word to spell first.'); wordEl.focus(); return null; }
    if (alphaEl.value === 'nato') {
      var low = ls.toLowerCase();
      return { text: low.replace(/./g, function (c) { return NATO[c] || c; }).split(' ').join(', '), show: ls.replace(/./g, function (c) { return (NATO[c.toLowerCase()] || c) + '  '; }).trim() };
    }
    return { text: ls.split('').join('  '), show: ls.split('').join('   ') };
  }
  function say() {
    var s = spell();
    if (!s) return;
    speak(s.text, { rate: parseFloat(rateEl.value) });
    showOut(s.show);
    status('Spelled aloud.');
  }
  function init() {
    rateEl.addEventListener('input', function () { rateV.textContent = parseFloat(rateEl.value).toFixed(2) + '×'; });
    $('SAY').addEventListener('click', say);
    $('STOP').addEventListener('click', function () { stopVoice(); status('Stopped.'); });
    wordEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); say(); } });
  }
""",
)

# ---------------------------------------------------------------- 4
card(
    'easy-read-aloud',
    '📖 Easy-Read Aloud',
    'Paste a letter, a form or a page of text and this shortens it into plainer sentences, then reads it out loud. A reading aid, not a substitute for a professional easy-read translation — but enough to get the gist of a difficult document.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="SRC">Text to make easier</label><textarea id="SRC" maxlength="6000" placeholder="Paste the letter or page here"></textarea></div>
</div>
<div class="acc-actions">
  <button type="button" id="PLAIN">Make it easier to read</button>
  <button type="button" id="SAY">🔊 Read it aloud</button>
  <button type="button" id="STOP" class="secondary danger">■ Stop</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The easier version will appear here.</div>
<p class="acc-note">How it plaines text: sentences are split off, long sentences are broken at "and", "but", "because" and commas, and anything in brackets is dropped. It does not change the meaning, and it does not check the result — read it before you rely on it.</p>
""",
    """
  var srcEl = $('SRC');
  function plain(text) {
    var t = String(text).replace(/\\([^)]*\\)/g, ' ').replace(/\\[[^\]]*\\]/g, ' ');
    t = t.replace(/\\s+/g, ' ').trim();
    var sentences = t.split(/(?<=[.!?])\\s+/).filter(function (s) { return s.trim(); });
    var out = [];
    sentences.forEach(function (s) {
      s = s.trim();
      if (s.length <= 120) { out.push(s); return; }
      var bits = s.split(/(?=,\\s|;\\s|\\sand\\s|\\sbut\\s|\\sbecause\\s|\\swhich\\s|\\sso\\s)/);
      var line = '';
      bits.forEach(function (b) {
        if ((line + b).length > 140 && line) { out.push(line.trim()); line = b; }
        else { line += b; }
      });
      if (line.trim()) out.push(line.trim());
    });
    return out.join('\\n');
  }
  function makePlain() {
    var t = srcEl.value.trim();
    if (!t) { status('Paste some text first.'); srcEl.focus(); return ''; }
    var p = plain(t);
    showOut(p);
    status('Made ' + p.split('\\n').length + ' shorter line' + (p.split('\\n').length === 1 ? '' : 's') + '.');
    return p;
  }
  function say() {
    var t = srcEl.value.trim();
    if (!t) { status('Paste some text first.'); srcEl.focus(); return; }
    speak(plain(t));
    status('Reading the easier version.');
  }
  function init() {
    $('PLAIN').addEventListener('click', function () { makePlain(); });
    $('SAY').addEventListener('click', say);
    $('STOP').addEventListener('click', function () { stopVoice(); status('Stopped.'); });
  }
""",
)

# ---------------------------------------------------------------- 5
card(
    'word-by-word-reader',
    '🔍 Word By Word Reader',
    'Paste any text and have it read aloud while each word is highlighted as it is said, so your eyes can follow along. A reading aid for dyslexia, low vision or learning a language — the speed is yours to set.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="SRC">Text to read</label><textarea id="SRC" maxlength="6000" placeholder="Paste a page, a chapter, a letter or an email here"></textarea></div>
  <div class="acc-field"><label for="RATE">Speed <span id="RATEV">0.85×</span></label><input id="RATE" type="range" min="0.5" max="1.5" step="0.05" value="0.85"></div>
</div>
<div class="acc-actions">
  <button type="button" id="SAY">🔊 Read with highlighting</button>
  <button type="button" id="STOP" class="secondary danger">■ Stop</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="STAGE" class="acc-out" aria-live="polite">The text will appear here, one word at a time.</div>
<p class="acc-note">Highlighting follows the voice system's own word boundaries. If a browser cannot report them, the text is still read aloud, just without the highlight.</p>
""",
    """
  var srcEl = $('SRC'), stage = $('STAGE'), rateEl = $('RATE'), rateV = $('RATEV');
  var spans = [], offBoundary = null, offEnd = null;
  function clearMark() {
    for (var i = 0; i < spans.length; i++) spans[i].classList.remove('acc-mark');
  }
  function wordIndexAt(text, idx) {
    var m = text.slice(0, idx).match(/\\S+/g);
    return m ? m.length : 0;
  }
  function say() {
    var text = srcEl.value.trim();
    if (!text) { status('Paste some text first.'); srcEl.focus(); return; }
    stopVoice();
    clearMark();
    stage.innerHTML = '';
    spans = [];
    text.split(/\\s+/).forEach(function (w) {
      var s = document.createElement('span');
      s.textContent = w;
      stage.appendChild(s);
      stage.appendChild(document.createTextNode(' '));
      spans.push(s);
    });
    var rate = parseFloat(rateEl.value);
    if (window.VoiceSystem && window.VoiceSystem.on) {
      offBoundary = window.VoiceSystem.on('boundary', function (e) {
        if (!e || typeof e.charIndex !== 'number') return;
        clearMark();
        var i = wordIndexAt(text, e.charIndex);
        if (spans[i]) spans[i].classList.add('acc-mark');
      });
      offEnd = window.VoiceSystem.on('end', function () {
        clearMark();
        if (offBoundary) { offBoundary(); offBoundary = null; }
        if (offEnd) { offEnd(); offEnd = null; }
      });
      window.VoiceSystem.speak(text, { rate: rate }).catch(function () {});
    } else {
      speak(text, { rate: rate });
    }
    status('Reading with highlighting.');
  }
  function init() {
    rateEl.addEventListener('input', function () { rateV.textContent = parseFloat(rateEl.value).toFixed(2) + '×'; });
    $('SAY').addEventListener('click', say);
    $('STOP').addEventListener('click', function () {
      stopVoice();
      clearMark();
      if (offBoundary) { offBoundary(); offBoundary = null; }
      if (offEnd) { offEnd(); offEnd = null; }
      status('Stopped.');
    });
  }
""",
)

# ---------------------------------------------------------------- 6
card(
    'instruction-steps',
    '🪜 Instruction Steps',
    'Paste a list of instructions and this breaks them into one step at a time, reading the current step out loud. Made for anyone who finds a whole page of steps overwhelming, or who needs their hands free while they follow them.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="SRC">Instructions</label><textarea id="SRC" maxlength="6000" placeholder="Paste the instructions here — one per line, or as a list"></textarea></div>
</div>
<div class="acc-actions">
  <button type="button" id="SPLIT">Split into steps</button>
  <button type="button" id="PREV" class="secondary">◀ Previous</button>
  <button type="button" id="NEXT" class="secondary">Next ▶</button>
</div>
<div class="acc-actions">
  <button type="button" id="SAY">🔊 Read this step</button>
  <button type="button" id="ALL" class="secondary">Read all the steps</button>
  <button type="button" id="STOP" class="secondary danger">■ Stop</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="STAGE" class="acc-out" aria-live="polite">The steps will appear here, one at a time.</div>
<p class="acc-note">Steps are split on line breaks, on numbered lines such as "1." or "1)", and on sentences that begin a new instruction. Always check the split before you follow it.</p>
""",
    """
  var srcEl = $('SRC'), stage = $('STAGE');
  var steps = [], at = -1;
  function split(text) {
    var lines = String(text).split(/\\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    var out = [];
    lines.forEach(function (line) {
      line = line.replace(/^(?:step\\s*)?\\d+[.)]\\s*/i, '').replace(/^[-•*]\\s*/, '').trim();
      if (!line) return;
      if (line.length <= 140) { out.push(line); return; }
      var bits = line.split(/(?<=[.!?])\\s+(?=[A-Z0-9])/);
      bits.forEach(function (b) { if (b.trim()) out.push(b.trim()); });
    });
    return out;
  }
  function render() {
    if (!steps.length) { stage.textContent = 'The steps will appear here, one at a time.'; return; }
    var s = document.createElement('div');
    s.className = 'acc-step';
    var n = document.createElement('div');
    n.className = 'acc-stepnum';
    n.textContent = 'Step ' + (at + 1) + ' of ' + steps.length;
    var t = document.createElement('div');
    t.className = 'acc-steptext';
    t.textContent = steps[at];
    s.appendChild(n); s.appendChild(t);
    stage.innerHTML = '';
    stage.appendChild(s);
  }
  function go(i) {
    if (!steps.length) { status('Split the instructions first.'); return; }
    at = Math.min(steps.length - 1, Math.max(0, i));
    render();
    status('Step ' + (at + 1) + ' of ' + steps.length + '.');
  }
  function doSplit() {
    var t = srcEl.value.trim();
    if (!t) { status('Paste some instructions first.'); srcEl.focus(); return; }
    steps = split(t);
    if (!steps.length) { status('No steps could be found in that text.'); return; }
    at = 0;
    render();
    status(steps.length + ' step' + (steps.length === 1 ? '' : 's') + ' found.');
  }
  function sayThis() {
    if (at < 0 || !steps.length) { status('Split the instructions first.'); return; }
    speak('Step ' + (at + 1) + '. ' + steps[at]);
    status('Reading step ' + (at + 1) + '.');
  }
  function sayAll() {
    if (!steps.length) { status('Split the instructions first.'); return; }
    speak(steps.map(function (s, i) { return 'Step ' + (i + 1) + '. ' + s; }).join(' '));
    status('Reading all ' + steps.length + ' steps.');
  }
  function init() {
    $('SPLIT').addEventListener('click', doSplit);
    $('PREV').addEventListener('click', function () { go(at - 1); });
    $('NEXT').addEventListener('click', function () { go(at + 1); });
    $('SAY').addEventListener('click', sayThis);
    $('ALL').addEventListener('click', sayAll);
    $('STOP').addEventListener('click', function () { stopVoice(); status('Stopped.'); });
  }
""",
    """
#__SLUG__-root .acc-step{display:flex;flex-direction:column;gap:6px}
#__SLUG__-root .acc-stepnum{font-size:.74rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--accent)}
#__SLUG__-root .acc-steptext{font-size:1.05rem;line-height:1.65}
""",
)

# ---------------------------------------------------------------- 7
card(
    'money-reader',
    '💷 Money Reader',
    'Type an amount and hear it said in pounds and pence, with the exact words shown on screen. Made for checking a price, a bill or a payslip figure out loud, and for anyone who finds numbers easier to hear than to read.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="AMT">Amount</label><input id="AMT" type="text" maxlength="30" placeholder="e.g. 12.50"></div>
  <div class="acc-field"><label for="RATE">Speed <span id="RATEV">0.85×</span></label><input id="RATE" type="range" min="0.5" max="1.5" step="0.05" value="0.85"></div>
</div>
<div class="acc-actions">
  <button type="button" id="SAY">🔊 Say the amount</button>
  <button type="button" id="STOP" class="secondary danger">■ Stop</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The amount in words will appear here.</div>
<p class="acc-note">Amounts are read in pounds and pence. If you type 12.50 it says "twelve pounds and fifty pence"; if you type 12 it says "twelve pounds". This is a reading aid, not a currency converter.</p>
""",
    """
  var amtEl = $('AMT'), rateEl = $('RATE'), rateV = $('RATEV');
  function amount() {
    var raw = String(amtEl.value).replace(/[, ]/g, '').replace(/^£/, '').trim();
    if (!raw || !/^-?\\d*\\.?\\d*$/.test(raw)) return null;
    return raw;
  }
  function say() {
    var a = amount();
    if (a === null) { status('Type an amount first, such as 12.50.'); amtEl.focus(); return; }
    var text = '£' + a;
    speak(text, { rate: parseFloat(rateEl.value) });
    showOut(spokenForm(text));
    status('Said aloud.');
  }
  function init() {
    rateEl.addEventListener('input', function () { rateV.textContent = parseFloat(rateEl.value).toFixed(2) + '×'; });
    $('SAY').addEventListener('click', say);
    $('STOP').addEventListener('click', function () { stopVoice(); status('Stopped.'); });
    amtEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); say(); } });
  }
""",
)

# ---------------------------------------------------------------- 8
card(
    'appointment-aloud',
    '📅 Appointment Aloud',
    'Fill in an appointment — what it is, the day, the time and where — and hear it said as one plain sentence you can check before you go. Made for anyone who wants to hear a plan read back rather than read it.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="WHAT">What is the appointment</label><input id="WHAT" type="text" maxlength="120" placeholder="e.g. Dentist check-up"></div>
  <div class="acc-field"><label for="DAY">Day</label><input id="DAY" type="date"></div>
  <div class="acc-field"><label for="TIME">Time</label><input id="TIME" type="time"></div>
  <div class="acc-field acc-field-wide"><label for="PLACE">Where</label><input id="PLACE" type="text" maxlength="120" placeholder="e.g. 221B Baker Street"></div>
</div>
<div class="acc-actions">
  <button type="button" id="SAY">🔊 Say the appointment</button>
  <button type="button" id="COPY" class="secondary">Copy the sentence</button>
  <button type="button" id="STOP" class="secondary danger">■ Stop</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The appointment will be said here.</div>
<p class="acc-note">The sentence is built only from what you type into these boxes. It is read aloud and copied as text; nothing is stored or sent anywhere.</p>
""",
    """
  var whatEl = $('WHAT'), dayEl = $('DAY'), timeEl = $('TIME'), placeEl = $('PLACE');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function sentence() {
    var what = whatEl.value.trim();
    if (!what) { status('Say what the appointment is first.'); whatEl.focus(); return null; }
    var day = dayEl.value ? new Date(dayEl.value + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    var time = timeEl.value || '';
    var place = placeEl.value.trim();
    var s = 'Your appointment is ' + what;
    if (day) s += ' on ' + day;
    if (time) s += ' at ' + time;
    if (place) s += ', at ' + place;
    return s + '.';
  }
  function say() {
    var s = sentence();
    if (!s) return;
    showOut(s);
    speak(s);
    status('Said the appointment.');
  }
  function copy() {
    var s = sentence();
    if (!s) return;
    showOut(s);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s).then(function () { status('Copied.'); }, function () { status('Copy failed — select the text instead.'); });
    } else { status('Copy is not available in this browser.'); }
  }
  function init() {
    $('SAY').addEventListener('click', say);
    $('COPY').addEventListener('click', copy);
    $('STOP').addEventListener('click', function () { stopVoice(); status('Stopped.'); });
  }
""",
)

# ---------------------------------------------------------------- 9
card(
    'phone-number-reader',
    '📞 Phone Number Reader',
    'Type a phone number and hear it read out slowly, either digit by digit or in groups of three. Made for reading a number back to someone on the phone without losing your place, or for checking one you have written down.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="PHONE">Phone number</label><input id="PHONE" type="text" maxlength="40" placeholder="e.g. 07700 900123"></div>
  <div class="acc-field"><label for="GROUP">Read it</label><select id="GROUP"><option value="digits">Digit by digit</option><option value="groups">In groups</option></select></div>
</div>
<div class="acc-actions">
  <button type="button" id="SAY">🔊 Say the number</button>
  <button type="button" id="STOP" class="secondary danger">■ Stop</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The number will appear here, grouped as it is said.</div>
<p class="acc-note">Only the digits are read, so "07700 900123" is said as zero seven seven zero zero, nine zero zero one two three. Groups are read from the right so the last four digits stay together.</p>
""",
    """
  var phoneEl = $('PHONE'), groupEl = $('GROUP');
  function digits() { return String(phoneEl.value).replace(/\\D/g, ''); }
  function grouped(ds) {
    var out = [], rest = ds;
    while (rest.length > 4) { out.unshift(rest.slice(-3)); rest = rest.slice(0, -3); }
    if (rest) out.unshift(rest);
    return out.join(' ');
  }
  function say() {
    var ds = digits();
    if (!ds) { status('Type a phone number first.'); phoneEl.focus(); return; }
    var text = groupEl.value === 'groups' ? grouped(ds).split('').join(' ') : ds.split('').join(' ');
    speak(text, { rate: 0.8 });
    showOut(groupEl.value === 'groups' ? grouped(ds) : ds.replace(/(.)/g, '$1 ').trim());
    status('Said the number.');
  }
  function init() {
    $('SAY').addEventListener('click', say);
    $('STOP').addEventListener('click', function () { stopVoice(); status('Stopped.'); });
    phoneEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); say(); } });
  }
""",
)

# ---------------------------------------------------------------- 10
card(
    'medication-label-reader',
    '💊 Medication Label Reader',
    'Paste the text from a medicine label or patient leaflet and hear it read slowly, with the important lines — how to take it, food, warnings — highlighted. A reading aid, not medical advice: always follow the leaflet and your prescriber.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="LABEL">Text from the label or leaflet</label><textarea id="LABEL" maxlength="8000" placeholder="Paste the label text here"></textarea></div>
  <div class="acc-field"><label for="RATE">Speed <span id="RATEV">0.80×</span></label><input id="RATE" type="range" min="0.5" max="1.5" step="0.05" value="0.8"></div>
</div>
<div class="acc-actions">
  <button type="button" id="SAY">🔊 Read it slowly</button>
  <button type="button" id="WARN" class="secondary">Highlight the important lines</button>
  <button type="button" id="STOP" class="secondary danger">■ Stop</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="OUT" class="acc-out" aria-live="polite">The label will appear here.</div>
<p class="acc-note">This only reads back what you paste into the box. It does not identify your medicine, does not check a dose and is not medical advice. If you are unsure about a medicine, ask your pharmacist or prescriber.</p>
""",
    """
  var labelEl = $('LABEL'), rateEl = $('RATE'), rateV = $('RATEV'), out = $('OUT');
  var WARN = /(take|food|water|alcohol|avoid|warning|side effect|symptom|doctor|pharmacist|pregnant|drowsy|drowsiness|swallow|chew|empty stomach|with or after)/i;
  function lines() {
    return String(labelEl.value).split(/\\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
  }
  function showLines() {
    var ls = lines();
    out.innerHTML = '';
    if (!ls.length) { out.textContent = 'The label will appear here.'; return; }
    ls.forEach(function (l) {
      var d = document.createElement('div');
      d.className = 'acc-line' + (WARN.test(l) ? ' acc-warn' : '');
      d.textContent = l;
      out.appendChild(d);
    });
  }
  function say() {
    var t = labelEl.value.trim();
    if (!t) { status('Paste the label text first.'); labelEl.focus(); return; }
    showLines();
    speak(t, { rate: parseFloat(rateEl.value) });
    status('Reading slowly.');
  }
  function highlight() {
    if (!lines().length) { status('Paste the label text first.'); labelEl.focus(); return; }
    showLines();
    status('Lines about taking, food and warnings are highlighted.');
  }
  function init() {
    rateEl.addEventListener('input', function () { rateV.textContent = parseFloat(rateEl.value).toFixed(2) + '×'; });
    $('SAY').addEventListener('click', say);
    $('WARN').addEventListener('click', highlight);
    $('STOP').addEventListener('click', function () { stopVoice(); status('Stopped.'); });
  }
""",
    """
#__SLUG__-root .acc-line{padding:4px 6px;border-radius:5px;line-height:1.6}
#__SLUG__-root .acc-warn{background:rgba(255,215,0,.16);border-left:3px solid var(--accent)}
""",
)

print('done')
