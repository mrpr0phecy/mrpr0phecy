#!/usr/bin/env python3
"""Generate twenty offline maths-theory coaching cards.

Run: python3 scripts/generate-maths-theory-cards.py
Writes: cards/<slug>.html, twenty files. MP_CARD_OUT redirects the output.

Each card is a small, local learning aid: it shows a rule, works through the
visitor's values, and checks the result. It is not a substitute for a teacher,
a textbook, or a full proof.
"""
import html
import os
import re

OUT = os.environ.get('MP_CARD_OUT') or os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'cards')
ADDED = '2026-12-23'
os.makedirs(OUT, exist_ok=True)

BASE_CSS = r"""
#__SLUG__-root{--mt-a:#67e8f9;--mt-b:#fbbf24;--mt-ink:var(--text,#e6faff);--mt-muted:var(--text-secondary,rgba(230,250,255,.7));--mt-line:rgba(103,232,249,.28)}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root .mt-hero{padding:14px 15px;margin:0 0 14px;border:1px solid var(--mt-line);border-radius:13px;background:linear-gradient(135deg,rgba(103,232,249,.12),rgba(251,191,36,.07))}
#__SLUG__-root .mt-hero strong{display:block;color:var(--mt-ink);font-size:.94rem;line-height:1.4}
#__SLUG__-root .mt-hero span{display:block;margin-top:4px;color:var(--mt-muted);font-size:.77rem;line-height:1.5}
#__SLUG__-root .mt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:11px;margin:12px 0}
#__SLUG__-root .mt-field{min-width:0;overflow-wrap:anywhere}
#__SLUG__-root .mt-wide{grid-column:1/-1}
#__SLUG__-root label{display:block;margin:0 0 5px;color:var(--mt-a);font-size:.76rem;font-weight:700;line-height:1.35}
#__SLUG__-root input,#__SLUG__-root select{display:block;box-sizing:border-box;width:100%;min-width:0;padding:9px 10px;border:1px solid rgba(255,255,255,.19);border-radius:8px;background:rgba(0,0,0,.25);color:var(--mt-ink);font:inherit;font-size:.86rem;line-height:1.45}
#__SLUG__-root input:focus,#__SLUG__-root select:focus,#__SLUG__-root button:focus-visible{outline:3px solid var(--mt-b);outline-offset:2px}
#__SLUG__-root .mt-help{margin:8px 0;color:var(--mt-muted);font-size:.76rem;line-height:1.5}
#__SLUG__-root .mt-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#__SLUG__-root button{min-height:38px;padding:8px 13px;border:1px solid rgba(103,232,249,.42);border-radius:8px;background:rgba(103,232,249,.14);color:var(--mt-ink);font:inherit;font-size:.8rem;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:rgba(103,232,249,.24)}
#__SLUG__-root button.secondary{border-color:rgba(251,191,36,.4);background:rgba(251,191,36,.08)}
#__SLUG__-root .mt-status{min-height:1.4em;margin:7px 0;color:var(--mt-a);font-size:.8rem;line-height:1.45}
#__SLUG__-root .mt-out{margin:11px 0 0;padding:14px 15px;border:1px solid rgba(255,255,255,.12);border-radius:11px;background:rgba(0,0,0,.25);color:var(--mt-ink);font:inherit;font-size:.84rem;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;min-height:3em}
#__SLUG__-root .mt-note{margin:13px 0 0;color:var(--mt-muted);font-size:.73rem;line-height:1.55}
#__SLUG__-root .mt-matrix{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0}
#__SLUG__-root .mt-matrix>div{padding:10px;border:1px solid rgba(255,255,255,.11);border-radius:9px}
#__SLUG__-root .mt-matrix strong{display:block;margin-bottom:8px;color:var(--mt-b)}
@media (max-width:520px){#__SLUG__-root .mt-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#__SLUG__-root .mt-wide{grid-column:1/-1}#__SLUG__-root .mt-matrix{grid-template-columns:1fr}}
"""

HELPERS = r"""
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function num(id) {
    var raw = val(id); if (raw === '') return NaN;
    var n = Number(raw); return isFinite(n) ? n : NaN;
  }
  function integer(id) {
    var n = num(id); return isFinite(n) && Math.floor(n) === n ? n : null;
  }
  function requireNum(id, label) {
    var n = num(id); if (!isFinite(n)) throw new Error(label + ' must be a valid number.'); return n;
  }
  function requireInt(id, label) {
    var n = integer(id); if (n === null) throw new Error(label + ' must be a whole number.'); return n;
  }
  function output(text) { var e = $('OUT'); if (e) e.textContent = text || ''; }
  function lines(items) { return items.join(String.fromCharCode(10)); }
  function fmt(n) {
    if (!isFinite(n)) return 'undefined';
    if (Math.abs(n) < 1e-12) n = 0;
    return String(Math.round(n * 1e10) / 1e10);
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function fraction(n, d) {
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d); return [n / g, d / g];
  }
  function toFraction(n) {
    if (!isFinite(n)) throw new Error('Enter a finite number.');
    var sign = n < 0 ? -1 : 1, s = String(Math.abs(n));
    if (s.indexOf('e') >= 0 || s.indexOf('E') >= 0 || s.split('.')[1] && s.split('.')[1].length > 10) {
      s = String(Math.abs(Number(n.toFixed(10))));
    }
    var bits = s.split('.'), decimals = bits[1] || '', den = Math.pow(10, decimals.length);
    return fraction(sign * Number(bits[0] + decimals), den);
  }
  function copyOutput() {
    var e = $('OUT'), text = e ? e.textContent : '';
    if (!text) { status('Show the working first.'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { status('Copied the explanation.'); }, function () { status('Clipboard unavailable; select and copy the output.'); });
    } else { status('Clipboard unavailable; select and copy the output.'); }
  }
  function wire(build) {
    function run() {
      try {
        var result = build();
        if (typeof result === 'string') output(result);
        status('');
        return result;
      } catch (e) {
        output(''); status(e && e.message ? e.message : 'Check the values and try again.'); return '';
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


def field(label, name, value='', placeholder='', wide=False, inputmode='decimal'):
    cls = 'mt-field mt-wide' if wide else 'mt-field'
    attrs = f' inputmode="{inputmode}"' if inputmode else ''
    ph = f' placeholder="{html.escape(placeholder, quote=True)}"' if placeholder else ''
    val = f' value="{html.escape(str(value), quote=True)}"' if value != '' else ''
    return (f'<div class="{cls}"><label for="{name}">{html.escape(label)}</label>'
            f'<input id="{name}" type="text"{attrs}{ph}{val}></div>')


def select(label, name, options, selected=None):
    opts = []
    for value, text in options:
        chosen = ' selected' if value == selected else ''
        opts.append(f'<option value="{html.escape(value, quote=True)}"{chosen}>{html.escape(text)}</option>')
    return (f'<div class="mt-field"><label for="{name}">{html.escape(label)}</label>'
            f'<select id="{name}">' + ''.join(opts) + '</select></div>')


def actions(label='Show the working'):
    return (f'<div class="mt-actions"><button type="button" id="BUILD">{html.escape(label)}</button>'
            '<button type="button" id="COPY" class="secondary">Copy the explanation</button></div>'
            '<p id="STATUS" class="mt-status" role="status" aria-live="polite"></p>'
            '<pre id="OUT" class="mt-out" tabindex="0" role="region" aria-label="Worked explanation"></pre>')


def note(text='Offline learning aid only. It shows one method, not every possible method; check the result with a teacher or textbook.'):
    return f'<p class="mt-note">{html.escape(text)}</p>'


def hero(title, text):
    return f'<div class="mt-hero"><strong>{html.escape(title)}</strong><span>{html.escape(text)}</span></div>'


def card(slug, title, desc, body, js):
    body = ids(body, slug)
    css = BASE_CSS.replace('__SLUG__', slug)
    source = f'''<!-- added: {ADDED} -->
<h2 id="{slug}-title">{html.escape(title)}</h2>
<div id="{slug}-root">
<p id="{slug}-desc" class="desc">{html.escape(desc)}</p>
{body}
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


# 1 — collecting like terms without hiding the coefficient rule.
card(
    'maths-algebra-like-terms', '🧮 Algebra Like-Terms Coach',
    'Combine terms with the same variable and power, and see why the constant stays separate.',
    hero('Collect like terms, not just letters.', 'For ax + bx + c, add the coefficients of x; c is a constant term.') +
    '<div class="mt-grid">' +
    field('First coefficient of x', 'A', '3') +
    field('Second coefficient of x', 'B', '-2') +
    field('Constant term', 'C', '4') + '</div>' +
    actions(),
    r"""
  function build() {
    var a = requireNum('A', 'First coefficient'), b = requireNum('B', 'Second coefficient'), c = requireNum('C', 'Constant');
    var x = a + b;
    return lines([
      'Like terms have the same variable and the same power.',
      'Start: ' + fmt(a) + 'x + (' + fmt(b) + ')x + ' + fmt(c),
      'Add the x coefficients: ' + fmt(a) + ' + (' + fmt(b) + ') = ' + fmt(x) + '.',
      'Result: ' + fmt(x) + 'x + ' + fmt(c),
      'Check: the constant c was not combined with an x term.'
    ]);
  }
""")

# 2 — balancing one unknown while preserving equality.
card(
    'maths-linear-equation-balance', '⚖️ Linear Equation Balance Coach',
    'Isolate x in ax + b = c with a subtract-then-divide explanation and a substitution check.',
    hero('Keep both sides balanced.', 'Enter a, b and c for ax + b = c. The coefficient of x must not be zero.') +
    '<div class="mt-grid">' +
    field('Coefficient a', 'A', '2') + field('Constant b', 'B', '3') + field('Right-hand side c', 'C', '11') + '</div>' +
    actions('Balance the equation'),
    r"""
  function build() {
    var a = requireNum('A', 'Coefficient a'), b = requireNum('B', 'Constant b'), c = requireNum('C', 'Right-hand side');
    if (a === 0) throw new Error('The coefficient of x cannot be zero in this form.');
    var shifted = c - b, x = shifted / a;
    return lines([
      'Start: ' + fmt(a) + 'x + ' + fmt(b) + ' = ' + fmt(c) + '.',
      'Subtract ' + fmt(b) + ' from both sides: ' + fmt(a) + 'x = ' + fmt(shifted) + '.',
      'Divide both sides by ' + fmt(a) + ': x = ' + fmt(x) + '.',
      'Check: ' + fmt(a) + ' × (' + fmt(x) + ') + ' + fmt(b) + ' = ' + fmt(a * x + b) + '.'
    ]);
  }
""")

# 3 — fraction arithmetic with a common-denominator or reciprocal step.
card(
    'maths-fraction-operations', '🔢 Fraction Operations Coach',
    'Add, subtract, multiply or divide two fractions while showing the denominator step and simplifying.',
    hero('Show the denominator working.', 'Use whole-number numerators and non-zero denominators. Division cannot divide by a zero fraction.') +
    '<div class="mt-grid">' +
    field('First numerator', 'A_NUM', '1') + field('First denominator', 'A_DEN', '2') +
    field('Second numerator', 'B_NUM', '1') + field('Second denominator', 'B_DEN', '3') +
    select('Operation', 'OP', [('add', 'Add'), ('subtract', 'Subtract'), ('multiply', 'Multiply'), ('divide', 'Divide')], 'add') + '</div>' +
    actions('Work the fraction'),
    r"""
  function build() {
    var an = requireInt('A_NUM', 'First numerator'), ad = requireInt('A_DEN', 'First denominator');
    var bn = requireInt('B_NUM', 'Second numerator'), bd = requireInt('B_DEN', 'Second denominator');
    if (ad === 0 || bd === 0) throw new Error('A fraction denominator cannot be zero.');
    var op = val('OP'), n, d, step, name = {add:'add', subtract:'subtract', multiply:'multiply', divide:'divide'}[op];
    if (!name) throw new Error('Choose an operation.');
    if (op === 'add') { n = an * bd + bn * ad; d = ad * bd; step = 'Common denominator: ' + an + '/' + ad + ' = ' + (an * bd) + '/' + d + ', and ' + bn + '/' + bd + ' = ' + (bn * ad) + '/' + d + '.'; }
    else if (op === 'subtract') { n = an * bd - bn * ad; d = ad * bd; step = 'Use the common denominator ' + d + ': ' + (an * bd) + ' − ' + (bn * ad) + ' over ' + d + '.'; }
    else if (op === 'multiply') { n = an * bn; d = ad * bd; step = 'Multiply numerators and denominators: (' + an + ' × ' + bn + ') / (' + ad + ' × ' + bd + ').'; }
    else { if (bn === 0) throw new Error('Cannot divide by a fraction whose numerator is zero.'); n = an * bd; d = ad * bn; step = 'Multiply by the reciprocal: ' + an + '/' + ad + ' × ' + bd + '/' + bn + '.'; }
    var r = fraction(n, d);
    return lines(['Start: ' + an + '/' + ad + ' ' + name + ' ' + bn + '/' + bd + '.', step, 'Before simplifying: ' + n + '/' + d + '.', 'Result: ' + r[0] + '/' + r[1], 'Decimal check: ' + fmt(n / d)]);
  }
""")

# 4 — sign rules for the four basic operations.
card(
    'maths-negative-number-signs', '➖ Negative Number Sign Coach',
    'Calculate with two integers and see the sign rule behind addition, subtraction, multiplication or division.',
    hero('Signs explain the operation.', 'Enter two whole numbers and choose an operation. Division by zero is not allowed.') +
    '<div class="mt-grid">' +
    field('First integer', 'A', '-3') + field('Second integer', 'B', '5') +
    select('Operation', 'OP', [('add', 'Add'), ('subtract', 'Subtract'), ('multiply', 'Multiply'), ('divide', 'Divide')], 'add') + '</div>' +
    actions('Check the signs'),
    r"""
  function build() {
    var a = requireInt('A', 'First integer'), b = requireInt('B', 'Second integer'), op = val('OP'), result, rule;
    if (op === 'add') { result = a + b; rule = 'Addition combines the signed values: ' + a + ' + (' + b + ') = ' + result + '.'; }
    else if (op === 'subtract') { result = a - b; rule = 'Subtracting b is the same as adding −b: ' + a + ' − (' + b + ') = ' + result + '.'; }
    else if (op === 'multiply') { result = a * b; rule = 'Same signs give a positive product; different signs give a negative product.'; }
    else if (op === 'divide') { if (b === 0) throw new Error('Division by zero is undefined.'); result = a / b; rule = 'Same signs give a positive quotient; different signs give a negative quotient.'; }
    else throw new Error('Choose an operation.');
    return lines(['Start: ' + a + ' ' + ({add:'+', subtract:'−', multiply:'×', divide:'÷'}[op]) + ' (' + b + ')', rule, 'Result: ' + fmt(result), 'Check the sign before calculating the size.']);
  }
""")

# 5 — percentage as a fraction and decimal.
card(
    'maths-percent-fraction-conversion', '📊 Percent–Fraction Coach',
    'Turn a percentage into a fraction and decimal, showing the division by 100 and simplification.',
    hero('Percent means “per hundred”.', 'Enter any finite percentage. The tool writes it over 100 before simplifying.') +
    '<div class="mt-grid">' + field('Percentage', 'PERCENT', '37.5') + '</div>' + actions('Convert the percent'),
    r"""
  function build() {
    var p = requireNum('PERCENT', 'Percentage'), pf = toFraction(p), r = fraction(pf[0], pf[1] * 100);
    return lines(['Percent means per hundred: ' + fmt(p) + '% = ' + fmt(p) + '/100.', 'As a decimal fraction: ' + fmt(p) + '/100 = ' + fmt(p / 100) + '.', 'Simplified fraction: ' + r[0] + '/' + r[1], 'Check: ' + r[0] + '/' + r[1] + ' × 100 = ' + fmt(p) + '%.']);
  }
""")

# 6 — gradient and intercept from two points.
card(
    'maths-linear-graph-slope', '📈 Slope & Intercept Coach',
    'Find gradient, y-intercept and the equation of a line through two points, with rise-over-run working.',
    hero('Gradient is rise divided by run.', 'Enter two distinct points. A vertical line is identified rather than given a finite gradient.') +
    '<div class="mt-grid">' +
    field('x1', 'X1', '1') + field('y1', 'Y1', '3') + field('x2', 'X2', '3') + field('y2', 'Y2', '7') + '</div>' +
    actions('Find the line'),
    r"""
  function build() {
    var x1 = requireNum('X1', 'x1'), y1 = requireNum('Y1', 'y1'), x2 = requireNum('X2', 'x2'), y2 = requireNum('Y2', 'y2');
    if (x1 === x2) return lines(['The points have the same x-coordinate.', 'This is a vertical line: x = ' + fmt(x1) + '.', 'Its gradient is undefined because the run is zero.']);
    var m = (y2 - y1) / (x2 - x1), b = y1 - m * x1;
    return lines(['Points: (' + fmt(x1) + ', ' + fmt(y1) + ') and (' + fmt(x2) + ', ' + fmt(y2) + ').', 'Gradient m = (y2 − y1) / (x2 − x1) = (' + fmt(y2) + ' − ' + fmt(y1) + ') / (' + fmt(x2) + ' − ' + fmt(x1) + ') = ' + fmt(m) + '.', 'Rise = ' + fmt(y2 - y1) + '; run = ' + fmt(x2 - x1) + '.', 'y-intercept: b = y1 − m × x1 = ' + fmt(b) + '.', 'Equation: y = ' + fmt(m) + 'x + ' + fmt(b)]);
  }
""")

# 7 — angle relationships.
card(
    'maths-angle-relationships', '📐 Angle Relationship Coach',
    'Find a complementary, supplementary, vertical or parallel-line angle and explain the relationship.',
    hero('Name the relationship first.', 'Enter an angle in degrees and choose how it relates to the angle you need.') +
    '<div class="mt-grid">' +
    field('Known angle (degrees)', 'ANGLE', '40') +
    select('Relationship', 'REL', [('complementary', 'Complementary (add to 90°)'), ('supplementary', 'Supplementary (add to 180°)'), ('vertical', 'Vertical angles (equal)'), ('parallel', 'Parallel-line angle (equal)')], 'supplementary') + '</div>' +
    actions('Find the related angle'),
    r"""
  function build() {
    var a = requireNum('ANGLE', 'Known angle'), rel = val('REL'), result;
    if (a < 0 || a > 180) throw new Error('Use an angle from 0 to 180 degrees.');
    if (rel === 'complementary') { if (a > 90) throw new Error('A complementary angle must be 90° or less.'); result = 90 - a; }
    else if (rel === 'supplementary') result = 180 - a;
    else if (rel === 'vertical' || rel === 'parallel') result = a;
    else throw new Error('Choose a relationship.');
    var rule = rel === 'complementary' ? 'Complementary angles add to 90°.' : rel === 'supplementary' ? 'Supplementary angles add to 180°.' : 'These angles are equal.';
    return lines([rule, 'Known angle: ' + fmt(a) + '°', 'Required angle: ' + fmt(result) + '°', rel === 'complementary' ? 'Check: ' + fmt(a) + '° + ' + fmt(result) + '° = 90°.' : rel === 'supplementary' ? 'Check: ' + fmt(a) + '° + ' + fmt(result) + '° = 180°.' : 'Check: both angles have the same measure.']);
  }
""")

# 8 — triangle angle sum.
card(
    'maths-triangle-angle-sum', '🔺 Triangle Angle Coach',
    'Use the 180° angle sum to find a missing triangle angle and check that all three angles are positive.',
    hero('A triangle’s angles add to 180°.', 'Enter two angles. The third must be greater than zero.') +
    '<div class="mt-grid">' + field('First angle (degrees)', 'A', '50') + field('Second angle (degrees)', 'B', '60') + '</div>' + actions('Find the third angle'),
    r"""
  function build() {
    var a = requireNum('A', 'First angle'), b = requireNum('B', 'Second angle');
    if (a < 0 || b < 0 || a + b >= 180) throw new Error('The two angles must leave a positive third angle below 180°.');
    var c = 180 - a - b;
    return lines(['Angle sum rule: A + B + C = 180°.', 'Substitute: ' + fmt(a) + '° + ' + fmt(b) + '° + C = 180°.', 'C = 180° − ' + fmt(a) + '° − ' + fmt(b) + '° = ' + fmt(c) + '°.', 'Check: ' + fmt(a + b + c) + '° = 180°.']);
  }
""")

# 9 — unit-circle position, quadrant and reference angle.
card(
    'maths-unit-circle-trig', '🎯 Unit Circle Angle Coach',
    'Normalize an angle, identify its quadrant and reference angle, and calculate unit-circle sine and cosine.',
    hero('The unit circle has radius 1.', 'Enter any angle in degrees. Sine is the y-coordinate; cosine is the x-coordinate.') +
    '<div class="mt-grid">' + field('Angle (degrees)', 'ANGLE', '150') + '</div>' + actions('Locate the angle'),
    r"""
  function build() {
    var a = requireNum('ANGLE', 'Angle'), n = ((a % 360) + 360) % 360, quadrant, ref;
    var axis = n === 0 ? 'positive x-axis' : n === 90 ? 'positive y-axis' : n === 180 ? 'negative x-axis' : n === 270 ? 'negative y-axis' : '';
    if (axis) quadrant = 'axis (' + axis + ')'; else if (n < 90) quadrant = 'I'; else if (n < 180) quadrant = 'II'; else if (n < 270) quadrant = 'III'; else quadrant = 'IV';
    if (n <= 90) ref = n; else if (n <= 180) ref = 180 - n; else if (n <= 270) ref = n - 180; else ref = 360 - n;
    var rad = n * Math.PI / 180, sine = Math.sin(rad), cosine = Math.cos(rad);
    return lines(['Normalized angle: ' + fmt(n) + '° (the same direction as ' + fmt(a) + '°).', 'Quadrant/position: ' + quadrant + '.', 'Reference angle: ' + fmt(ref) + '°.', 'Unit-circle point: (cos θ, sin θ) = (' + fmt(cosine) + ', ' + fmt(sine) + ').', 'sin θ ≈ ' + fmt(sine) + '; cos θ ≈ ' + fmt(cosine) + '.', 'On a unit circle, r = 1, so sin θ = y/r and cos θ = x/r.']);
  }
""")

# 10 — arithmetic/geometric sequence recognition with an ambiguity guard.
card(
    'maths-sequence-pattern', '🔢 Sequence Pattern Coach',
    'Test three terms for an arithmetic or geometric pattern and predict the next term only when the rule is supported.',
    hero('A pattern needs evidence.', 'Enter the first three terms. Automatic mode accepts a constant difference or ratio; otherwise it asks for more information.') +
    '<div class="mt-grid">' +
    field('First term', 'A', '2') + field('Second term', 'B', '5') + field('Third term', 'C', '8') +
    select('Rule', 'RULE', [('auto', 'Detect automatically'), ('arithmetic', 'Arithmetic (constant difference)'), ('geometric', 'Geometric (constant ratio)')], 'auto') + '</div>' +
    actions('Test the pattern'),
    r"""
  function build() {
    var a = requireNum('A', 'First term'), b = requireNum('B', 'Second term'), c = requireNum('C', 'Third term'), rule = val('RULE');
    var d1 = b - a, d2 = c - b, arithmetic = d1 === d2;
    var ratio = a === 0 || b === 0 ? NaN : b / a, geometric = isFinite(ratio) && c / b === ratio;
    if (rule === 'auto') {
      if (arithmetic) rule = 'arithmetic'; else if (geometric) rule = 'geometric'; else throw new Error('Three terms do not establish one unique pattern. Try arithmetic or geometric terms, or supply more terms.');
    }
    if (rule === 'arithmetic') {
      if (!arithmetic) throw new Error('The differences are not constant, so this is not an arithmetic sequence.');
      var next = c + d1;
      return lines(['Arithmetic sequence: add the same difference each time.', 'Differences: ' + fmt(d1) + ' and ' + fmt(d2) + '.', 'Next term: ' + fmt(c) + ' + ' + fmt(d1) + ' = ' + fmt(next) + '.', 'Check: the next difference is also ' + fmt(next - c) + '.']);
    }
    if (rule === 'geometric') {
      if (!geometric) throw new Error('The ratios are not constant, so this is not a geometric sequence.');
      var nextG = c * ratio;
      return lines(['Geometric sequence: multiply by the same ratio each time.', 'Ratios: ' + fmt(ratio) + ' and ' + fmt(c / b) + '.', 'Next term: ' + fmt(c) + ' × ' + fmt(ratio) + ' = ' + fmt(nextG) + '.', 'Check: the next ratio is also ' + fmt(nextG / c) + '.']);
    }
    throw new Error('Choose a rule.');
  }
""")

# 11 — exponent laws with a positive base to keep domains clear.
card(
    'maths-exponent-law-check', '⚡ Exponent Law Coach',
    'Apply the product, quotient or power rule for a positive base and integer exponents, with the resulting value.',
    hero('Keep the base; combine the exponents.', 'For a positive base a and integer exponents, choose how the powers are combined.') +
    '<div class="mt-grid">' +
    field('Positive base a', 'BASE', '2') + field('First exponent m', 'M', '3') + field('Second exponent n', 'N', '4') +
    select('Rule', 'OP', [('multiply', 'a^m × a^n'), ('divide', 'a^m ÷ a^n'), ('power', '(a^m)^n')], 'multiply') + '</div>' +
    actions('Apply the exponent law'),
    r"""
  function build() {
    var a = requireNum('BASE', 'Base'), m = requireInt('M', 'First exponent'), n = requireInt('N', 'Second exponent'), op = val('OP'), e, law;
    if (a <= 0) throw new Error('Use a positive base so every integer-exponent step is defined.');
    if (op === 'multiply') { e = m + n; law = a + '^' + m + ' × ' + a + '^' + n + ' = ' + a + '^(' + m + ' + ' + n + ')'; }
    else if (op === 'divide') { e = m - n; law = a + '^' + m + ' ÷ ' + a + '^' + n + ' = ' + a + '^(' + m + ' − ' + n + ')'; }
    else if (op === 'power') { e = m * n; law = '(' + a + '^' + m + ')^' + n + ' = ' + a + '^(' + m + ' × ' + n + ')'; }
    else throw new Error('Choose an exponent rule.');
    var value = Math.pow(a, e); if (!isFinite(value)) throw new Error('The result is too large to display safely.');
    return lines(['Exponent law: ' + law + '.', 'Combined exponent: ' + fmt(e) + '.', 'Result: ' + a + '^' + fmt(e) + ' = ' + fmt(value) + '.', 'Check by evaluating the original expression with a calculator if needed.']);
  }
""")

# 12 — translating between exponential and logarithmic notation.
card(
    'maths-logarithm-translation', '📉 Logarithm Translation Coach',
    'Translate between b^n = v and log_b(v) = n, with domain checks and a substitution check.',
    hero('Exponential and logarithmic forms say the same thing.', 'Choose a direction, then enter a valid positive base (not 1) and value.') +
    '<div class="mt-grid">' +
    field('Base b', 'BASE', '2') + field('Value or exponent', 'VALUE', '8') +
    select('Direction', 'MODE', [('exp-to-log', 'Exponential → logarithm'), ('log-to-exp', 'Logarithm → exponential')], 'exp-to-log') + '</div>' +
    actions('Translate the notation'),
    r"""
  function build() {
    var b = requireNum('BASE', 'Base'), v = requireNum('VALUE', 'Value'), mode = val('MODE');
    if (b <= 0 || b === 1) throw new Error('A logarithm base must be positive and not equal to 1.');
    if (mode === 'exp-to-log') {
      if (v <= 0) throw new Error('The exponential result must be positive.');
      var n = Math.log(v) / Math.log(b);
      return lines(['Exponential form: ' + fmt(b) + '^n = ' + fmt(v) + '.', 'Logarithmic form: log_' + fmt(b) + '(' + fmt(v) + ') = ' + fmt(n) + '.', 'Meaning: ' + fmt(b) + ' raised to ' + fmt(n) + ' gives ' + fmt(v) + '.', 'Check: ' + fmt(Math.pow(b, n)) + ' ≈ ' + fmt(v) + '.']);
    }
    if (mode === 'log-to-exp') {
      var result = Math.pow(b, v); if (!isFinite(result)) throw new Error('The result is too large to display safely.');
      return lines(['Logarithmic form: log_' + fmt(b) + '(' + fmt(result) + ') = ' + fmt(v) + '.', 'Exponential form: ' + fmt(b) + '^' + fmt(v) + ' = ' + fmt(result) + '.', 'Meaning: the exponent is ' + fmt(v) + '.', 'Check: log_' + fmt(b) + '(' + fmt(result) + ') = ' + fmt(v) + '.']);
    }
    throw new Error('Choose a translation direction.');
  }
""")

# 13 — the four-term cycle of powers of i.
card(
    'maths-complex-i-powers', '🌀 Powers of i Coach',
    'Use the four-step cycle of i to evaluate any integer power of the imaginary unit.',
    hero('i² = −1, so powers repeat every four steps.', 'Enter an integer exponent. Negative exponents use the same cycle.') +
    '<div class="mt-grid">' + field('Integer exponent n', 'EXPONENT', '7') + '</div>' + actions('Evaluate iⁿ'),
    r"""
  function build() {
    var n = requireInt('EXPONENT', 'Exponent'); if (Math.abs(n) > 1000000) throw new Error('Use an exponent between −1,000,000 and 1,000,000.');
    var cycle = ((n % 4) + 4) % 4, values = ['1', 'i', '−1', '−i'], result = values[cycle];
    return lines(['Cycle: i^0 = 1, i^1 = i, i^2 = −1, i^3 = −i, then i^4 = 1.', 'Reduce the exponent modulo 4: ' + n + ' mod 4 = ' + cycle + '.', 'Result: i^' + n + ' = ' + result + '.', 'Check: i² = −1 and i⁴ = 1.']);
  }
""")

# 14 — 2x2 matrix multiplication with every dot product visible.
card(
    'maths-matrix-multiplication', '🧩 Matrix Multiplication Coach',
    'Multiply two 2×2 matrices and show each row-by-column dot product.',
    hero('Rows of A meet columns of B.', 'Enter four values in each matrix. The result is not element-by-element multiplication.') +
    '<div class="mt-matrix"><div><strong>Matrix A</strong><div class="mt-grid">' +
    field('A row 1, column 1', 'A11', '1') + field('A row 1, column 2', 'A12', '2') +
    field('A row 2, column 1', 'A21', '3') + field('A row 2, column 2', 'A22', '4') + '</div></div>' +
    '<div><strong>Matrix B</strong><div class="mt-grid">' +
    field('B row 1, column 1', 'B11', '5') + field('B row 1, column 2', 'B12', '6') +
    field('B row 2, column 1', 'B21', '7') + field('B row 2, column 2', 'B22', '8') + '</div></div></div>' +
    actions('Multiply the matrices'),
    r"""
  function build() {
    var a11 = requireNum('A11', 'A11'), a12 = requireNum('A12', 'A12'), a21 = requireNum('A21', 'A21'), a22 = requireNum('A22', 'A22');
    var b11 = requireNum('B11', 'B11'), b12 = requireNum('B12', 'B12'), b21 = requireNum('B21', 'B21'), b22 = requireNum('B22', 'B22');
    var c11 = a11 * b11 + a12 * b21, c12 = a11 * b12 + a12 * b22, c21 = a21 * b11 + a22 * b21, c22 = a21 * b12 + a22 * b22;
    return lines(['C11 = row 1 of A · column 1 of B = ' + fmt(a11) + '×' + fmt(b11) + ' + ' + fmt(a12) + '×' + fmt(b21) + ' = ' + fmt(c11) + '.', 'C12 = row 1 of A · column 2 of B = ' + fmt(a11) + '×' + fmt(b12) + ' + ' + fmt(a12) + '×' + fmt(b22) + ' = ' + fmt(c12) + '.', 'C21 = row 2 of A · column 1 of B = ' + fmt(a21) + '×' + fmt(b11) + ' + ' + fmt(a22) + '×' + fmt(b21) + ' = ' + fmt(c21) + '.', 'C22 = row 2 of A · column 2 of B = ' + fmt(a21) + '×' + fmt(b12) + ' + ' + fmt(a22) + '×' + fmt(b22) + ' = ' + fmt(c22) + '.', 'Result: [[' + fmt(c11) + ', ' + fmt(c12) + '], [' + fmt(c21) + ', ' + fmt(c22) + ']]']);
  }
""")

# 15 — the power rule for a polynomial with one variable term.
card(
    'maths-derivative-rule', '📈 Derivative Rule Coach',
    'Differentiate axⁿ + c with the power rule, then evaluate the derivative at a chosen x.',
    hero('The power rule brings the exponent down.', 'For a xⁿ + c, multiply by n and reduce the exponent by one; the constant disappears.') +
    '<div class="mt-grid">' +
    field('Coefficient a', 'A', '3') + field('Integer exponent n', 'N', '2') + field('Constant c', 'C', '5') + field('Evaluation x', 'X', '2') + '</div>' +
    actions('Differentiate'),
    r"""
  function build() {
    var a = requireNum('A', 'Coefficient'), n = requireInt('N', 'Exponent'), c = requireNum('C', 'Constant'), x = requireNum('X', 'Evaluation x'), derivative;
    if (n === 0) derivative = 0; else derivative = n * a * Math.pow(x, n - 1);
    var expression = n === 0 ? '0' : n === 1 ? fmt(a) : fmt(n * a) + 'x^' + fmt(n - 1);
    return lines(['Power rule: d/dx (a x^n) = n a x^(n−1).', 'For ' + fmt(a) + 'x^' + fmt(n) + ' + ' + fmt(c) + ', the derivative is ' + expression + '.', 'The constant ' + fmt(c) + ' has derivative zero.', 'At x = ' + fmt(x) + ', the derivative is ' + fmt(derivative) + '.', 'Check: substitute x into n a x^(n−1), not into the original function.']);
  }
""")

# 16 — mean versus median when an outlier is present.
card(
    'maths-average-outlier-coach', '📊 Mean vs Median Coach',
    'Compare mean, median and range for 3–7 numbers and see why an extreme value can change the average.',
    hero('Average is not always the middle value.', 'Enter 3–7 comma-separated numbers. The tool compares the mean with the median.') +
    '<div class="mt-grid">' + field('Numbers (comma-separated)', 'VALUES', '1, 2, 3, 100', wide=True) + '</div>' + actions('Compare the averages'),
    r"""
  function build() {
    var raw = val('VALUES').split(','), values = [];
    if (raw.length < 3 || raw.length > 7) throw new Error('Enter between 3 and 7 numbers.');
    for (var i = 0; i < raw.length; i++) { var n = Number(raw[i].trim()); if (raw[i].trim() === '' || !isFinite(n)) throw new Error('Every list item must be a valid number.'); values.push(n); }
    values.sort(function (a, b) { return a - b; });
    var sum = values.reduce(function (a, b) { return a + b; }, 0), mean = sum / values.length;
    var middle = Math.floor(values.length / 2), median = values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
    var range = values[values.length - 1] - values[0];
    return lines(['Sorted values: ' + values.map(fmt).join(', '), 'Mean = sum / count = ' + fmt(sum) + ' / ' + values.length + ' = ' + fmt(mean), 'Median = ' + fmt(median) + ' (the middle position after sorting).', 'Range = ' + fmt(range) + '.', 'The mean uses every value; the median uses position. An extreme value can pull the mean without moving the median much.']);
  }
""")

# 17 — probability versus odds.
card(
    'maths-probability-odds', '🎲 Probability vs Odds Coach',
    'Convert favourable and unfavourable outcomes into probability, odds and complement, with the distinction explained.',
    hero('Probability is not the same as odds.', 'Enter non-negative whole-number outcome counts. At least one outcome is required.') +
    '<div class="mt-grid">' + field('Favourable outcomes', 'FAV', '1') + field('Unfavourable outcomes', 'UNFAV', '3') + '</div>' + actions('Compare probability and odds'),
    r"""
  function build() {
    var fav = requireInt('FAV', 'Favourable outcomes'), unfav = requireInt('UNFAV', 'Unfavourable outcomes');
    if (fav < 0 || unfav < 0) throw new Error('Outcome counts cannot be negative.');
    var total = fav + unfav; if (total === 0) throw new Error('There must be at least one outcome.');
    var p = fraction(fav, total), complement = fraction(unfav, total);
    return lines(['Total outcomes: ' + fav + ' + ' + unfav + ' = ' + total + '.', 'Probability = favourable / total = ' + p[0] + '/' + p[1] + ' ≈ ' + fmt(fav / total) + '.', 'Odds in favour = ' + fav + ':' + unfav + ' (favourable to unfavourable).', 'Complement probability = ' + complement[0] + '/' + complement[1] + ' ≈ ' + fmt(unfav / total) + '.', 'Check: probability + complement = 1.']);
  }
""")

# 18 — a truth table for common logical connectives.
card(
    'maths-logic-truth-table', '🧠 Logical Connectives Coach',
    'See a complete truth table for AND, OR, XOR, implication or NAND and read each row in plain language.',
    hero('A truth table checks every possibility.', 'Choose a connective. T means true and F means false.') +
    '<div class="mt-grid">' + select('Connective', 'CONNECTIVE', [('and', 'AND'), ('or', 'OR'), ('xor', 'XOR'), ('implies', 'IMPLIES (if P then Q)'), ('nand', 'NAND')], 'and') + '</div>' + actions('Build the truth table'),
    r"""
  function build() {
    var op = val('CONNECTIVE'), rows = [[false, false], [false, true], [true, false], [true, true]], out = ['Connective: ' + op.toUpperCase(), 'T = true; F = false.'];
    var names = {and:'AND', or:'OR', xor:'XOR', implies:'IMPLIES', nand:'NAND'}; if (!names[op]) throw new Error('Choose a connective.');
    out.push('P   Q   ' + names[op] + '(P, Q)');
    rows.forEach(function (row) {
      var p = row[0], q = row[1], result;
      if (op === 'and') result = p && q; else if (op === 'or') result = p || q; else if (op === 'xor') result = p !== q; else if (op === 'implies') result = !p || q; else result = !(p && q);
      out.push((p ? 'T' : 'F') + '   ' + (q ? 'T' : 'F') + '   ' + (result ? 'T' : 'F'));
    });
    out.push('Read each row as one possible case; the table is not a probability.');
    return lines(out);
  }
""")

# 19 — dimensional analysis for a small, explicit unit families map.
card(
    'maths-unit-conversion-reasoning', '📏 Unit Conversion Coach',
    'Convert between supported length, mass or time units and show the conversion factor and dimensional analysis.',
    hero('Units are part of the calculation.', 'Choose units from the same family. The tool multiplies by a conversion factor rather than guessing.') +
    '<div class="mt-grid">' +
    field('Value', 'VALUE', '2') +
    select('From unit', 'FROM', [('mm', 'millimetres (mm)'), ('cm', 'centimetres (cm)'), ('m', 'metres (m)'), ('km', 'kilometres (km)'), ('mg', 'milligrams (mg)'), ('g', 'grams (g)'), ('kg', 'kilograms (kg)'), ('s', 'seconds (s)'), ('min', 'minutes (min)'), ('h', 'hours (h)')], 'km') +
    select('To unit', 'TO', [('mm', 'millimetres (mm)'), ('cm', 'centimetres (cm)'), ('m', 'metres (m)'), ('km', 'kilometres (km)'), ('mg', 'milligrams (mg)'), ('g', 'grams (g)'), ('kg', 'kilograms (kg)'), ('s', 'seconds (s)'), ('min', 'minutes (min)'), ('h', 'hours (h)')], 'm') + '</div>' +
    actions('Convert with units'),
    r"""
  function build() {
    var value = requireNum('VALUE', 'Value'), from = val('FROM'), to = val('TO');
    var units = {
      mm:{family:'length', factor:0.001, base:'m'}, cm:{family:'length', factor:0.01, base:'m'}, m:{family:'length', factor:1, base:'m'}, km:{family:'length', factor:1000, base:'m'},
      mg:{family:'mass', factor:0.001, base:'g'}, g:{family:'mass', factor:1, base:'g'}, kg:{family:'mass', factor:1000, base:'g'},
      s:{family:'time', factor:1, base:'s'}, min:{family:'time', factor:60, base:'s'}, h:{family:'time', factor:3600, base:'s'}
    };
    if (!units[from] || !units[to]) throw new Error('Choose supported units.');
    if (units[from].family !== units[to].family) throw new Error('Choose units from the same family: length, mass or time.');
    var factor = units[from].factor / units[to].factor, result = value * factor;
    return lines(['Dimensional analysis: ' + fmt(value) + ' ' + from + ' × (' + fmt(units[from].factor) + ' ' + units[from].base + ' per ' + from + ') ÷ (' + fmt(units[to].factor) + ' ' + units[to].base + ' per ' + to + ')', 'Conversion factor: 1 ' + from + ' = ' + fmt(factor) + ' ' + to + '.', 'Result: ' + fmt(value) + ' ' + from + ' = ' + fmt(result) + ' ' + to + '.', 'Check: convert the result back to ' + from + ' to recover ' + fmt(value) + '.']);
  }
""")

# 20 — adding like surds, including square-factor simplification.
card(
    'maths-surds-like-terms', '🌿 Like Surds Coach',
    'Add like surds by simplifying square factors first, then combining coefficients with the same radicand.',
    hero('Like surds have the same radicand.', 'Enter a√r + c√r. The tool simplifies each radical before adding the coefficients.') +
    '<div class="mt-grid">' +
    field('First coefficient a', 'A', '2') + field('Radicand r', 'R', '3') + field('Second coefficient c', 'C', '5') + '</div>' +
    actions('Add the like surds'),
    r"""
  function build() {
    var a = requireNum('A', 'First coefficient'), r = requireInt('R', 'Radicand'), c = requireNum('C', 'Second coefficient');
    if (r <= 0) throw new Error('The radicand must be a positive whole number.');
    function simplify(coef, radicand) {
      var factor = 1, remaining = radicand;
      for (var p = 2; p * p <= remaining; p++) {
        while (remaining % (p * p) === 0) { remaining /= p * p; factor *= p; }
      }
      return {coef:coef * factor, rad:remaining};
    }
    var left = simplify(a, r), right = simplify(c, r), combined = left.coef + right.coef;
    return lines(['Start: ' + fmt(a) + '√' + r + ' + ' + fmt(c) + '√' + r + '.', 'Simplify square factors: ' + fmt(a) + '√' + r + ' = ' + fmt(left.coef) + '√' + left.rad + '; ' + fmt(c) + '√' + r + ' = ' + fmt(right.coef) + '√' + right.rad + '.', 'Like surds have the same radicand, so add coefficients: ' + fmt(left.coef) + ' + ' + fmt(right.coef) + ' = ' + fmt(combined) + '.', 'Result: ' + fmt(combined) + '√' + left.rad, 'Only like surds can be combined this way.']);
  }
""")

print('Generated 20 maths-theory coaching cards in', OUT)
