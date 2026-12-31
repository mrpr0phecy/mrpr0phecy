#!/usr/bin/env python3
"""Generate 34 bounded, offline relational/analytic CSV workbenches."""
from pathlib import Path
import html
import json
import os
ROOT=Path(__file__).resolve().parent.parent
OUT=Path(os.environ.get('MP_CARD_OUT',str(ROOT/'cards')))
ENGINE=(ROOT/'scripts/table-workbench-engine.js').read_text()
# slug, mode, title, purpose, config label, first CSV sample, config/second CSV sample, limitation
T=[
('column-projection-csv','project','CSV Column Projection','Choose and reorder the fields you actually need.','Column names separated by |','name,city,age\nAda,Luton,36\nBea,York,29','city | name','Names are case-sensitive; repeated selections are rejected.'),
('column-rename-csv','rename','CSV Column Rename','Give one existing column a new non-colliding header.','Old name | new name','name,city\nAda,Luton\nBea,York','city | town','Only one rename per run. Headers must stay unique.'),
('text-column-split-csv','split','CSV Text Column Split','Split at the first chosen separator while retaining the original column.','Column | separator | first new name | second new name','name\nAda-Lovelace\nBea','name | - | first | last','An unmatched cell keeps its text in the first new field; no regular expressions.'),
('text-column-combine-csv','combine','CSV Text Column Combine','Build a new field from two text columns and an optional separator.','First column | second column | new name | separator','first,last\nAda,Lovelace\nBea,Smith','first | last | full','A blank fourth field is not accepted; omit it to use a single space.'),
('row-predicate-filter-csv','filter','CSV Row Predicate Filter','Keep rows matching an exact text, contains, or numeric comparison.','Column | operator (=, !=, contains, >, >=, <, <=) | value','name,score\nAda,81\nBea,72\nCal,91','score | >= | 80','Text equality is case-sensitive; numeric comparisons reject non-numeric cells.'),
('stable-column-sort-csv','sort','CSV Stable Column Sort','Order rows by a column while preserving input order on ties.','Column | asc/desc | number (optional)','name,score\nAda,81\nBea,72\nCal,91','score | desc | number','Text ordering uses the browser locale; numeric sorting requires all cells to be numbers.'),
('key-deduplication-csv','dedupe','CSV Key Deduplication','Keep the first or last row per key without silently merging records.','Key column | first/last','id,value\nA,one\nB,two\nA,new','id | last','Case-sensitive exact key; empty keys count as one key.'),
('group-count-csv','count','CSV Group Count','Count records for every distinct key in first-seen order.','Group column','team,name\nEast,Ada\nWest,Bea\nEast,Cal','team','Exact text groups; blanks are a valid group.'),
('group-sum-csv','sum','CSV Group Sum','Sum numeric values by an exact group key.','Group column | numeric column','team,amount\nEast,10\nWest,7\nEast,15','team | amount','All values in the numeric column must be finite numbers.'),
('group-mean-csv','avg','CSV Group Mean','Compute per-group arithmetic averages.','Group column | numeric column','team,score\nEast,10\nWest,7\nEast,14','team | score','Unweighted mean of rows, not an estimate of a population.'),
('group-range-csv','minmax','CSV Group Min & Max','Report the smallest and largest numeric value in each group.','Group column | numeric column','team,score\nEast,10\nWest,7\nEast,14','team | score','All values must be finite numbers; this is not a confidence interval.'),
('weighted-group-mean-csv','weighted','CSV Weighted Group Mean','Calculate a weighted mean and total weight for each key.','Group | value | nonnegative weight','team,value,weight\nEast,10,1\nEast,16,3\nWest,8,2','team | value | weight','Groups with zero total weight are rejected; weights are supplied by you.'),
('pivot-sum-csv','pivotSum','CSV Pivot Sum','Turn category values into columns and aggregate numeric totals by group.','Group | category | numeric value','team,month,amount\nEast,Jan,10\nEast,Feb,12\nWest,Jan,5','team | month | amount','At most 18 categories and 100 groups; duplicate category names share a column.'),
('pivot-count-csv','pivotCount','CSV Pivot Count','Count category occurrences for each group in a wide matrix.','Group | category','team,status\nEast,open\nEast,closed\nEast,open\nWest,open','team | status','At most 18 categories and 100 groups; zero counts remain explicit.'),
('unpivot-wide-csv','unpivot','CSV Wide-to-Long Unpivot','Turn chosen value columns into variable/value rows.','ID column | first value column | next value column...','id,Jan,Feb\nA,10,12\nB,5,7','id | Jan | Feb','Selected value columns and ID must be distinct; row count is capped.'),
('inner-join-csv','inner','CSV Inner Join','Return matching rows across two tables, including all pairs for duplicate keys.','Second CSV; its matching key must have the first CSV’s first-column name','id,name\nA,Ada\nB,Bea','id,city\nA,Luton\nC,York','Exact, case-sensitive key. Duplicate keys form every matching pair.'),
('left-join-csv','left','CSV Left Join','Keep all first-table rows and add any matching second-table fields.','Second CSV; matching key = first column name of first CSV','id,name\nA,Ada\nB,Bea','id,city\nA,Luton\nC,York','Unmatched right cells are blank; duplicate keys create multiple output rows.'),
('anti-join-csv','anti','CSV Anti Join','Keep only first-table rows with no key match in the second table.','Second CSV; matching key = first column name of first CSV','id,name\nA,Ada\nB,Bea','id,city\nA,Luton\nC,York','A left anti-join, not a bidirectional row difference.'),
('full-outer-join-csv','full','CSV Full Outer Join','Keep matched pairs plus unmatched rows on both sides.','Second CSV; matching key = first column name of first CSV','id,name\nA,Ada\nB,Bea','id,city\nA,Luton\nC,York','Duplicate keys produce all matching pairs; unmatched fields stay blank.'),
('schema-aligned-append-csv','append','CSV Schema-Aligned Append','Stack two CSVs by column name, filling missing fields with blanks.','Second CSV to append','id,name\nA,Ada','name,city\nBea,York','All column names from both inputs are retained; this is not a join.'),
('row-set-intersection-csv','intersect','CSV Row Set Intersection','Find distinct full rows present in both tables, regardless of column order.','Second CSV with the same column names','id,value\nA,1\nB,2\nA,1','value,id\n1,A\n9,C','Exact text-cell comparison; duplicate rows are returned only once.'),
('row-set-difference-csv','difference','CSV Row Set Difference','Find distinct full rows in the first table but absent in the second.','Second CSV with the same column names','id,value\nA,1\nB,2\nA,1','value,id\n1,A\n9,C','Directional set difference (first minus second), not a key-based anti-join.'),
('column-schema-compare-csv','schema','CSV Column Schema Compare','See which header names each of two CSVs contains.','Second CSV to compare','id,name\nA,Ada','id,city\nB,York','Compares exact header names, not inferred data types or constraints.'),
('moving-average-csv','moving','CSV Trailing Moving Average','Add a full-window trailing mean to each ordered row.','Numeric column | window (2–50)','day,value\n1,2\n2,4\n3,6\n4,8','value | 2','Earlier rows without a full window are blank; order is input order, not time-sorted.'),
('lag-column-csv','lag','CSV Lag Column','Attach a previous row’s value with an explicit row offset.','Column | lag rows (1–50)','day,value\n1,2\n2,4\n3,6','value | 1','First rows have blanks; preserves input order without inferring dates.'),
('cumulative-sum-csv','cumulative','CSV Cumulative Sum','Add a running total for a numeric column in input order.','Numeric column','day,amount\n1,2\n2,4\n3,6','amount','All values must be numeric; the tool does not sort or interpret dates.'),
('competition-rank-csv','rank','CSV Competition Rank','Assign numeric ranks with ties sharing places and leaving gaps.','Numeric column | asc/desc','name,score\nAda,9\nBea,7\nCal,9','score | desc','Uses exact numeric equality; ties produce competition ranks such as 1, 1, 3.'),
('interpolated-quantile-csv','quantile','CSV Interpolated Percentile','Find a percentile with linear interpolation between sorted observations.','Numeric column | percentile (0–100)','name,score\nA,1\nB,2\nC,3\nD,4','score | 50','Uses type-7 interpolation; different statistical software may use a different definition.'),
('numeric-histogram-csv','histogram','CSV Numeric Histogram','Count values in occupied equal-width bins.','Numeric column | positive bin width','name,score\nA,1\nB,2\nC,3\nD,8','score | 2','Left-inclusive, right-exclusive bins; at most 30 occupied bins. Boundaries use the parsed numbers’ canonical decimal spellings; subnormal inputs may round to zero.'),
('pearson-correlation-csv','correlation','CSV Pearson Correlation','Calculate paired Pearson r for two numeric columns.','X numeric column | Y numeric column','x,y\n1,2\n2,4\n3,6','x | y','r is not causation or a significance test; constant columns are rejected.'),
('iso-month-count-csv','month','CSV ISO Month Count','Count valid calendar dates by YYYY-MM month.','ISO date column','id,date\nA,2026-01-02\nB,2026-02-03\nC,2026-01-30','date','Strict YYYY-MM-DD; no timezone conversions or fiscal-month assumptions.'),
('calendar-day-difference-csv','dayDiff','CSV Calendar Day Difference','Calculate end-minus-start whole calendar days for each row.','Start ISO date column | end ISO date column','id,start,end\nA,2026-01-01,2026-01-04\nB,2026-02-01,2026-01-30','start | end','UTC calendar dates only; not business days, elapsed hours or a legal deadline.'),
('exact-value-replace-csv','replace','CSV Exact Value Replace','Replace exact matches in one column without touching other cells.','Column | old value | new value','id,status\nA,pending\nB,done\nC,pending','status | pending | open','Case-sensitive exact matches; empty replacement fields are not accepted.'),
('text-normalization-csv','normalize','CSV Text Normalisation','Apply trim, case change or whitespace collapse to one column.','Column | trim/lower/upper/collapse','id,city\nA,  LUTON  \nB,York','city | lower','Unicode case conversion follows JavaScript rules; it is not locale-sensitive collation.'),
]
CSS='''<style>
#__SLUG__-root{max-width:940px;color:#e5f7ff;line-height:1.55}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root h2{margin:0 0 8px;color:#ffd56a}
#__SLUG__-root .tw-intro{color:#c4dce8;margin:0 0 14px;max-width:74ch}
#__SLUG__-root .tw-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
#__SLUG__-root label{display:block;margin-bottom:6px;color:#95ecff;font-size:.88rem;font-weight:700}
#__SLUG__-root textarea{width:100%;resize:vertical;min-height:155px;padding:12px;border:1px solid #6494ac;border-radius:9px;background:#0b1b28;color:#f3fcff;font:16px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace}
#__SLUG__-root .tw-actions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
#__SLUG__-root button{min-height:44px;padding:9px 14px;border:1px solid #76e5ff;border-radius:9px;background:#17374b;color:#effaff;font:inherit;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:#22516b}
#__SLUG__-root :focus-visible{outline:3px solid #ffd66e;outline-offset:2px}
#__SLUG__-root .tw-status{min-height:54px;padding:10px 13px;margin:0 0 10px;border-left:3px solid #49b9d8;background:#0b1b28;white-space:pre-wrap;overflow-wrap:anywhere}
#__SLUG__-root [data-result]{min-height:210px;max-height:450px;background:#071422}
#__SLUG__-root .tw-note{border-left:3px solid #49b9d8;padding-left:12px;color:#b8d2de;font-size:.85rem;margin-top:13px}
#__SLUG__-root .tw-workflow{margin:16px 0 0;font-size:.88rem}
#__SLUG__-root .tw-workflow a{color:#ffda73;text-decoration:underline;text-underline-offset:3px}
#__SLUG__-root .tw-workflow a:focus-visible{outline:3px solid #ffda73;outline-offset:3px}
@media(max-width:650px){#__SLUG__-root .tw-grid{grid-template-columns:1fr}#__SLUG__-root .tw-actions button{flex:1 1 42%}}
</style>'''
# Every data-workbench mode points to a meaningful step in the shared guide.
# Keep this explicit: new modes must be reviewed rather than silently falling
# back to the top of a long page. The three generators share this renderer.
GUIDE_STAGES = {
    'prepare': {'project','rename','split','combine','filter','sort','dedupe','replace','normalize',
                'dqMissing','dqBlankRows','dqFrequency','dqUnique','dqDuplicates','dqAllowed',
                'dqRange','dqLength','dqFill','dqWhitespace','dqCase','dqRowNumber'},
    'combine': {'inner','left','anti','full','append','intersect','difference','schema','unpivot'},
    'summarise': {'count','sum','avg','minmax','weighted','pivotSum','pivotCount','rank','quantile',
                  'histogram','correlation','dqSummary','dqGroupMedian','dqGroupDistinct',
                  'dqMinmax','dqZscore'},
    'time': {'moving','lag','cumulative','month','dayDiff','tsGaps','tsDuplicates','tsDay','tsWeek',
             'tsMonth','tsMedian','tsRollSum','tsRollRange','tsEwma','tsDiff','tsPct','tsIndex',
             'tsZscore','tsIqr','tsSeasonMonth','tsSeasonDay','tsCagr','tsDrawdown','tsLog',
             'tsYoY','tsStreak','tsRuns','tsAutocorrelation'},
    'forecast': {'tsNaive','tsDrift','tsMovForecast','tsEwmaForecast','tsTrend'},
}
GUIDE_LABELS = {'prepare':'prepare a table','combine':'combine records',
                'summarise':'summarise data','time':'inspect time',
                'forecast':'check a forecast'}
GUIDE_BY_MODE = {mode:stage for stage,modes in GUIDE_STAGES.items() for mode in modes}
assert len(GUIDE_BY_MODE)==sum(map(len,GUIDE_STAGES.values())), 'Guide stage assigned twice'
def render(t):
    slug,mode,title,purpose,label,a,b,limit=t
    if mode not in GUIDE_BY_MODE:
        raise ValueError(f'Choose a CSV workflow guide stage for {slug}: {mode}')
    stage = GUIDE_BY_MODE[mode]
    e=html.escape
    code=ENGINE.replace('__SLUG__',slug).replace('__MODE__',mode).replace('__SAMPLE_A__',json.dumps(a)).replace('__SAMPLE_B__',json.dumps(b))
    return (f'<!-- added: 2026-12-23 -->\n<section id="{slug}-root" aria-labelledby="{slug}-title">'
        f'<h2 id="{slug}-title">◇ {e(title)}</h2><p class="tw-intro">{e(purpose)} Paste a small table, load the sample, and inspect or export the result. Processing stays in this browser.</p>'
        f'<form><div class="tw-grid"><div><label for="{slug}-input">First CSV (header + records)</label><textarea id="{slug}-input" data-input spellcheck="false" autocomplete="off"></textarea></div>'
        f'<div><label for="{slug}-config">{e(label)}</label><textarea id="{slug}-config" data-config spellcheck="false" autocomplete="off"></textarea></div></div>'
        f'<div class="tw-actions"><button type="submit">Run operation</button><button type="button" data-sample>Load worked sample</button><button type="button" data-clear>Clear</button></div></form>'
        f'<p class="tw-status" data-status role="status" aria-live="polite">Load a sample or enter a CSV with a header and at least one data row.</p>'
        f'<label for="{slug}-result">Result CSV</label><textarea id="{slug}-result" data-result readonly spellcheck="false"></textarea>'
        f'<div class="tw-actions"><button type="button" data-copy>Copy result</button><button type="button" data-download>Download CSV</button></div>'
        f'<p class="tw-note"><strong>Scope:</strong> {e(limit)} Up to 200 data rows, 20 input columns and 30,000 characters per input; results are capped at 300 rows and 30 columns. '
        f'Headers must be unique. Output prefixes cells that look like spreadsheet formulas with an apostrophe to reduce CSV formula-injection risk. '
        f'CSV is not a database: review row order, key semantics, inferred numeric assumptions and exported data before relying on it.</p>'
        f'<p class="tw-workflow"><a href="/guides/data-workbench.html#{stage}">Follow the CSV workflow: {GUIDE_LABELS[stage]} →</a> Check assumptions and the next step before relying on a result.</p>'
        f'</section>{CSS.replace("__SLUG__",slug)}<script>{code}</script>\n')
def main():
    assert len(T)==len({t[0] for t in T})==34
    OUT.mkdir(parents=True,exist_ok=True)
    for t in T:(OUT/(t[0]+'.html')).write_text(render(t))
    print('Generated 34 tabular workbenches')
if __name__=='__main__':main()
