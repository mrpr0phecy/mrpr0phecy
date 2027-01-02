#!/usr/bin/env python3
"""Twenty explainable, offline algorithm instruments with worked witnesses.

MP_CARD_OUT redirects card fragments for the generator-drift gate.
"""
from pathlib import Path
import html
import json
import os

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get('MP_CARD_OUT', str(ROOT / 'cards')))
ENGINE = (ROOT / 'scripts/algorithm-xray-engine.js').read_text()
# slug, mode, title, purpose, main label, extra label or None, sample A, sample B, method limit
TOOLS = [
('topological-order-witness','topo','Topological Order & Cycle Witness','Turn prerequisite edges into a valid order, or show an explicit directed cycle.','Directed edges: from to',None,'A B\nA C\nB D\nC D','','An edge A B means A must precede B. Isolated nodes cannot be named without an edge.'),
('strong-components-map','scc','Strong-Component Map','Find groups of nodes that can reach one another in a directed graph.','Directed edges: from to',None,'A B\nB A\nB C\nC D\nD C','','Uses two graph traversals. A single isolated node must be supplied via a self-edge.'),
('minimum-spanning-forest-audit','mst','Minimum Spanning Forest Audit','Choose the lowest-total undirected connections and show disconnected components.','Edges: node node nonnegativeWeight',None,'A B 4\nA C 1\nC B 2\nB D 3','','Kruskal chooses a minimum spanning forest; weights are non-negative integers.'),
('shortest-route-certificate','dijkstra','Shortest Route Certificate','Show a shortest directed path and the order in which distances settled.','Directed edges: from to nonnegativeWeight','Source destination','A B 3\nA C 10\nB C 2\nC D 1','A D','Dijkstra requires non-negative integer weights; equal shortest routes may have different witnesses.'),
('maximum-flow-cut-witness','flow','Maximum Flow & Cut Witness','Find augmenting paths, then show a cut whose capacity equals the flow.','Directed edges: from to capacity','Source sink','S A 3\nS B 2\nA B 1\nA T 2\nB T 3','S T','Integer capacities only; this is a small teaching network, not a production optimiser.'),
('bipartite-match-witness','matching','Bipartite Match Witness','Match two disjoint sets through the allowed pairs without reusing a node.','Allowed pairs: left right',None,'A X\nA Y\nB X\nC Y','','Names on the left and right must be disjoint; the witness is one maximum matching.'),
('graph-colour-greedy-audit','coloring','Graph Colour Greedy Audit','Assign adjacent nodes different colours and state the heuristic limit.','Undirected edges: node node',None,'A B\nB C\nC A\nC D','','Degree-order greedy does not guarantee a minimum number of colours; a self-edge is invalid.'),
('union-find-query-trace','unions','Union–Find Query Trace','Watch connectivity merge and answer queries against the evolving groups.','Operations: U a b (union), Q a b (query)',None,'Q A C\nU A B\nU B C\nQ A C','','Unmentioned nodes do not exist; query results are relative to earlier operations only.'),
('interval-schedule-witness','schedule','Interval Schedule Witness','Select the maximum number of non-overlapping half-open intervals.','Rows: name start end',None,'A 0 3\nB 1 2\nC 2 4\nD 4 6','','Earliest-finish greedy optimises count, not interval value. Endpoints that touch do not overlap.'),
('weighted-interval-optimum','weighted','Weighted Interval Optimum','Use dynamic programming to find the best total value for compatible intervals.','Rows: name start end value',None,'A 0 3 8\nB 0 2 5\nC 2 4 7\nD 4 6 2','','Integer values; equal-value ties may yield more than one optimal schedule.'),
('zero-one-knapsack-witness','knapsack','0/1 Knapsack Witness','Show an optimal choice of single-use items under a weight capacity.','Rows: item weight value','Capacity (0–200)','A 2 3\nB 3 4\nC 4 5','5','Integer weights and values; each row may be chosen at most once. This is not fractional packing.'),
('coin-change-counterexample','coins','Coin Change Optimum','Find the fewest coins by dynamic programming instead of assuming greedy works.','Coin denominations (space or comma separated)','Target (0–1000)','1 3 4','6','Unlimited use of each positive integer denomination. No currency-specific legal or cash rules.'),
('edit-distance-witness','edit','Edit Distance Witness','Show a Levenshtein distance and one sequence of single-code-point edits.','First string','Second string','kitten','sitting','Insert, delete and replace cost one; Unicode code points, not grapheme clusters or semantic similarity.'),
('common-subsequence-witness','lcs','Common Subsequence Witness','Find an ordered sequence shared by two strings, even with gaps.','First string','Second string','ABCBDAB','BDCABA','This is a subsequence, not necessarily a contiguous substring; ties have multiple valid answers.'),
('prefix-trie-coverage','trie','Prefix Trie Coverage','Count unique dictionary entries matching a chosen exact prefix.','Dictionary entries, one per line','Prefix','apple\napply\nape\nbanana','app','Case-sensitive Unicode code-point prefixes, not a linguistic search or spell checker.'),
('bloom-filter-false-positive-lab','bloom','Bloom Filter False-Positive Lab','Watch a compact bit set answer definitely absent or possibly present.','Inserted strings, one per line','Probe strings, separated by spaces','alpha\nbeta\ngamma','alpha delta','128 bits and three illustrative deterministic hashes; positive results can be false. Not a secure or production filter.'),
('consistent-hash-ring-witness','ring','Consistent Hash Ring Witness','Assign sample keys clockwise to nodes on a simple deterministic ring.','Node names separated by spaces','Keys separated by spaces','nodeA nodeB nodeC','key1 key2 key3','One point per node, no virtual nodes, weights, replicas or fault tolerance; not production guidance.'),
('lru-eviction-trace','lru','LRU Eviction Trace','Follow hits, misses and evictions through a least-recently-used cache.','Accesses separated by spaces','Capacity (1–20)','A B A C B A','2','Each name represents one equal-size item. No TTL, write-back or concurrency model.'),
('top-k-stream-trace','topk','Top-K Stream Trace','Watch the highest K numbers retained after each new value.','Non-negative integers separated by spaces','K (1–30)','7 2 9 9 4 10','3','Duplicates are retained; this small demonstration sorts the retained list and is not a heap benchmark.'),
('run-length-structure-report','rle','Run-Length Structure Report','Reveal repeated code-point runs without claiming a byte-level compression ratio.','Text to inspect',None,'aaabbc','','Displays only the first 80 runs; Unicode code points may contain multiple bytes or grapheme components.'),
]

CSS = '''<style>
#__SLUG__-root{max-width:880px;color:var(--text,#e6faff);line-height:1.55}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root h2{margin:0 0 8px;color:var(--accent,#7ee9ff)}
#__SLUG__-root .xr-intro{max-width:72ch;margin:0 0 16px;color:#c4dce8}
#__SLUG__-root .xr-form{display:grid;grid-template-columns:minmax(0,2fr) minmax(170px,1fr);gap:14px}
#__SLUG__-root .xr-form.single{grid-template-columns:1fr}
#__SLUG__-root label{display:block;margin-bottom:6px;color:#95ecff;font-size:.88rem;font-weight:700}
#__SLUG__-root textarea,#__SLUG__-root input{width:100%;min-height:44px;padding:11px;border:1px solid #6193aa;border-radius:9px;background:#0b1b28;color:#f3fcff;font:inherit;font-size:16px}
#__SLUG__-root textarea{min-height:160px;resize:vertical}
#__SLUG__-root .xr-actions{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}
#__SLUG__-root button{min-height:44px;padding:9px 15px;border:1px solid #76e5ff;border-radius:9px;background:#17374b;color:#effaff;font:inherit;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:#22516b}
#__SLUG__-root :focus-visible{outline:3px solid #ffd66e;outline-offset:2px}
#__SLUG__-root pre{min-height:90px;max-height:520px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:17px;border:1px solid #386886;border-radius:11px;background:#071422;color:#d8f7ff;font:inherit;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.87rem}
#__SLUG__-root .xr-note{margin-top:12px;border-left:3px solid #49b9d8;padding-left:12px;color:#b8d2de;font-size:.85rem}
@media(max-width:600px){#__SLUG__-root .xr-form{grid-template-columns:1fr}#__SLUG__-root .xr-actions button{flex:1 1 44%}}
</style>'''


def render(tool):
    slug, mode, title, purpose, main, extra, sample_a, sample_b, limit = tool
    e = html.escape
    second = f'<div><label for="{slug}-extra">{e(extra)}</label><input id="{slug}-extra" data-extra type="text" spellcheck="false" autocomplete="off"></div>' if extra else ''
    return (f'<!-- added: 2026-12-23 -->\n<section id="{slug}-root" aria-labelledby="{slug}-title">'
            f'<h2 id="{slug}-title">◇ {e(title)}</h2><p class="xr-intro">{e(purpose)} '
            f'Run a worked sample, change the inputs and inspect the witness. Everything runs locally in this browser.</p>'
            f'<form><div class="xr-form{"" if extra else " single"}"><div><label for="{slug}-input">{e(main)}</label>'
            f'<textarea id="{slug}-input" data-input spellcheck="false" autocomplete="off"></textarea></div>{second}</div>'
            f'<div class="xr-actions"><button type="submit">Solve &amp; explain</button>'
            f'<button type="button" data-sample>Load worked sample</button><button type="button" data-clear>Clear</button></div></form>'
            f'<pre data-output role="status" aria-live="polite">Load the worked sample or enter your own inputs.</pre>'
            f'<p class="xr-note"><strong>Scope:</strong> {e(limit)} Inputs are capped at 5,000 characters and 100 rows where applicable. '
            f'An algorithmic witness is not evidence that real-world assumptions or data are correct.</p>'
            f'</section>{CSS.replace("__SLUG__", slug)}<script>'
            f'{ENGINE.replace("__SLUG__", slug).replace("__MODE__", mode).replace("__SAMPLE_A__", json.dumps(sample_a)).replace("__SAMPLE_B__", json.dumps(sample_b))}'
            f'</script>\n')


def main():
    assert len(TOOLS) == len({t[0] for t in TOOLS}) == 20
    OUT.mkdir(parents=True, exist_ok=True)
    for tool in TOOLS:
        (OUT / (tool[0] + '.html')).write_text(render(tool))
    print('Generated 20 algorithm X-ray tools')

if __name__ == '__main__':
    main()
