#!/usr/bin/env python3
"""Twenty small, inspectable numerical-method labs; MP_CARD_OUT supports drift checks."""
import html
import json
import os
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
OUT=Path(os.environ.get('MP_CARD_OUT',str(ROOT/'cards')))
ENGINE=(ROOT/'scripts/numerical-lab-engine.js').read_text()
# slug, mode, title, purpose, input label, optional second label, sample A, sample B, caveat
TOOLS=[
('partial-pivot-solver-lab','gaussian','Partial-Pivot Linear Solver','Eliminate rows, back-substitute and inspect the Ax−b residual.','Augmented matrix: each row has n coefficients and RHS',None,'2 1 5\n1 -1 1','','At most six equations. An ill-conditioned matrix may yield an inaccurate solution despite a small residual.'),
('jacobi-iteration-trace','jacobi','Jacobi Iteration Trace','Update all variables from the previous iterate and check convergence.','Augmented matrix: coefficients then RHS','Iterations tolerance','4 1 9\n1 3 7','20 0.00001','Convergence requires conditions such as diagonal dominance; a small step change is not proof of a small error.'),
('dominant-eigenvalue-iteration','power','Dominant Eigenvalue Iteration','Normalise matrix-vector products and inspect the eigenpair residual.','Square matrix rows','Iteration count','2 0\n0 1','12','Power iteration can miss an eigenpair or fail to converge when dominant magnitudes tie.'),
('polynomial-bracket-bisection','bisect','Polynomial Bracket Bisection','Narrow a sign-changing interval around a real polynomial root.','Polynomial coefficients, highest degree first','Lower upper','1 0 -2','1 2','The starting endpoints must bracket a sign change; an even-multiplicity root may not be bracketed.'),
('polynomial-newton-tangent','newton','Polynomial Newton Tangents','Follow slopes and tangent updates toward a polynomial root.','Polynomial coefficients, highest degree first','Starting x','1 0 -2','1','A near-zero derivative or bad start may prevent convergence; only one possible root is sought.'),
('composite-simpson-integral','simpson','Composite Simpson Integral','Compare an even-panel Simpson estimate with the exact polynomial antiderivative.','Polynomial coefficients, highest degree first','Start end evenPanels','1 0 0','0 1 4','Polynomials of degree 1–8 and bounded endpoints only; cancellation can affect floating-point results.'),
('composite-trapezoid-integral','trapezoid','Composite Trapezoid Integral','Compare a piecewise-linear area estimate with exact polynomial integration.','Polynomial coefficients, highest degree first','Start end panels','1 0 0','0 1 4','Smaller panels often reduce discretisation error but not all floating-point error.'),
('runge-kutta-ode-steps','ode','Runge–Kutta ODE Steps','Integrate y′ = a·y + b·x with fourth-order fixed-step updates.','a b initialY (at x = 0)','EndX steps','1 0 1','1 10','For the stated linear first-order equation only; the step size is fixed, not adaptive.'),
('quadratic-gradient-descent-trace','descent','Quadratic Gradient Descent Trace','Watch step size, gradient and objective value approaching a known minimum.','a target start for f(x)=a(x−target)²','Rate steps tolerance','2 3 9','0.1 20 0.0001','This convex one-variable demonstration is not a general machine-learning optimiser.'),
('least-squares-line-audit','regress','Least-Squares Line Audit','Fit a line and inspect the residual sum of squares.','Points: x y, one pair per row',None,'0 1\n1 3\n2 5','','Association is not causation; outliers and extrapolation can make a fit misleading.'),
('lagrange-interpolation-basis','interpolate','Lagrange Interpolation Basis','See each polynomial basis contribution at a chosen query x.','Distinct points: x y, one pair per row','Query x','0 1\n1 2\n2 5','3','Up to twelve points; high-degree interpolation and distant extrapolation can be unstable.'),
('euclid-bezout-certificate','bezout','Euclid & Bézout Certificate','Trace divisions and exhibit integer coefficients proving the greatest common divisor.','Two integers a b',None,'30 18','','Integers of magnitude at most 100,000; 0 and 0 have no defined greatest common divisor.'),
('modular-inverse-certificate','inverse','Modular Inverse Certificate','Use Bézout coefficients to find an inverse or explain why none exists.','Integer a and modulus m',None,'3 11','','Only modulus 2–100,000; an inverse exists precisely when gcd(a, m)=1.'),
('generalized-crt-merger','crt','Generalised Remainder Merger','Merge even non-coprime modular conditions and flag contradictions.','Rows: remainder modulus',None,'2 3\n3 5','','Two to four congruences; resulting modulus capped at one billion.'),
('discrete-expectation-variance','distribution','Discrete Expectation & Variance','Normalise outcome weights and compute the first two moments.','Rows: outcome nonnegativeWeight',None,'0 1\n2 1\n4 2','','These are user-supplied relative weights, not inferred probabilities or empirical confidence bounds.'),
('markov-transition-trace','markov','Markov Transition Trace','Propagate a state distribution across a row-stochastic transition matrix.','Transition matrix, one row per state','StartState steps','0.8 0.2\n0.1 0.9','1 3','Time-homogeneous discrete states; probabilities must be non-negative and each row sum to one.'),
('markov-first-hit-time','absorbing','Markov First-Hit Time','Solve equations for expected steps to reach a selected target state.','Transition matrix, one row per state','Target state (1-based)','0.5 0.5\n0 1','2','Every state must eventually be able to reach the target for a finite expectation; near-singular systems can be unstable.'),
('shannon-surprisal-ledger','entropy','Shannon Surprisal Ledger','Break down entropy into each outcome’s contribution in bits.','Probabilities summing to one',None,'0.5 0.25 0.25','','Entropy measures a stated distribution, not the byte size of an encoded file.'),
('discrete-convolution-steps','convolution','Discrete Convolution Coefficients','Multiply and add overlapping samples to construct a linear convolution.','Signal coefficients','Kernel coefficients','1 2 3','1 1','Linear, not circular convolution; at most 30 coefficients per input.'),
('direct-fourier-bin-inspector','dft','Direct Fourier Bin Inspector','Inspect the real, imaginary and magnitude parts of every DFT bin.','Real sample sequence (up to 16 values)',None,'1 0 -1 0','','No windowing, physical units or frequency labels in hertz; unnormalised forward transform.'),
]
CSS='''<style>
#__SLUG__-root{max-width:880px;line-height:1.55;color:#e6faff}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root h2{color:#ffd45d;margin:0 0 8px}
#__SLUG__-root .nl-intro{color:#c5dce8;margin:0 0 16px;max-width:75ch}
#__SLUG__-root .nl-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(170px,1fr);gap:14px}
#__SLUG__-root .nl-grid.single{grid-template-columns:1fr}
#__SLUG__-root label{display:block;color:#95ecff;font-size:.88rem;font-weight:700;margin-bottom:6px}
#__SLUG__-root textarea,#__SLUG__-root input{width:100%;min-height:44px;border:1px solid #6193aa;border-radius:9px;background:#0b1b28;color:#f3fcff;padding:11px;font:inherit;font-size:16px}
#__SLUG__-root textarea{min-height:140px;resize:vertical}
#__SLUG__-root .nl-actions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
#__SLUG__-root button{min-height:44px;padding:9px 15px;border:1px solid #76e5ff;border-radius:9px;background:#17374b;color:#effaff;font:inherit;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:#22516b}
#__SLUG__-root :focus-visible{outline:3px solid #ffd66e;outline-offset:2px}
#__SLUG__-root pre{min-height:90px;max-height:520px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:17px;border:1px solid #386886;border-radius:11px;background:#071422;color:#d8f7ff;font:inherit;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.87rem;margin:0}
#__SLUG__-root .nl-note{border-left:3px solid #49b9d8;padding-left:12px;color:#b8d2de;font-size:.85rem;margin-top:12px}
@media(max-width:600px){#__SLUG__-root .nl-grid{grid-template-columns:1fr}#__SLUG__-root .nl-actions button{flex:1 1 44%}}
</style>'''
def render(t):
    slug,mode,title,purpose,label,other,sample,more,limit=t
    e=html.escape
    extra=f'<div><label for="{slug}-extra">{e(other)}</label><input id="{slug}-extra" data-extra type="text" autocomplete="off" spellcheck="false"></div>' if other else ''
    script=ENGINE.replace('__SLUG__',slug).replace('__MODE__',mode).replace('__SAMPLE_A__',json.dumps(sample)).replace('__SAMPLE_B__',json.dumps(more))
    return (f'<!-- added: 2026-12-23 -->\n<section id="{slug}-root" aria-labelledby="{slug}-title"><h2 id="{slug}-title">◇ {e(title)}</h2>'
        f'<p class="nl-intro">{e(purpose)} Load the worked sample, change the values and examine the calculation. Runs locally in your browser.</p>'
        f'<form><div class="nl-grid{"" if other else " single"}"><div><label for="{slug}-input">{e(label)}</label><textarea id="{slug}-input" data-input spellcheck="false" autocomplete="off"></textarea></div>{extra}</div>'
        f'<div class="nl-actions"><button type="submit">Calculate &amp; explain</button><button type="button" data-sample>Load worked sample</button><button type="button" data-clear>Clear</button></div></form>'
        f'<pre data-output role="status" aria-live="polite">Load the worked sample or enter your own values.</pre>'
        f'<p class="nl-note"><strong>Scope:</strong> {e(limit)} Input is limited to 2,500 characters per field and 30 rows where applicable. '
        f'Numerical results are approximations, not a substitute for checking the model and its assumptions.</p></section>'
        f'{CSS.replace("__SLUG__",slug)}<script>{script}</script>\n')
def main():
    assert len(TOOLS)==len({t[0] for t in TOOLS})==20
    OUT.mkdir(parents=True,exist_ok=True)
    for t in TOOLS:(OUT/(t[0]+'.html')).write_text(render(t))
    print('Generated 20 numerical labs')
if __name__=='__main__':main()
