#!/usr/bin/env python3
"""Generate 17 offline CSV data-quality audits and deliberate preparation tools."""
import os
import runpy
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
OUT=Path(os.environ.get('MP_CARD_OUT',str(ROOT/'cards')))
render=runpy.run_path(str(ROOT/'scripts/generate-table-workbench-cards.py'))['render']
# slug, engine mode, title, task, config label, first CSV sample, config sample, scope
T=[
('csv-missingness-profile','dqMissing','CSV Missingness Profile','Count blank and present values in every column.','Not used (leave empty)','id,city,score\nA,Luton,3\nB,,4\nC,York,','','Whitespace-only cells are blank; zero, false and NA are not automatically missing.'),
('csv-incomplete-row-audit','dqBlankRows','CSV Incomplete Row Audit','Find rows with at least one blank field before an import.','Not used (leave empty)','id,city,score\nA,Luton,3\nB,,4\nC,York,','','This reports input row numbers (excluding the header), not physical lines in quoted CSV.'),
('csv-value-frequency','dqFrequency','CSV Exact Value Frequencies','Count each distinct text value and its share of records.','Column to count','id,status\nA,open\nB,open\nC,closed','status','Case-sensitive exact cells, including blank; percentages use all rows.'),
('csv-duplicate-key-audit','dqUnique','CSV Duplicate Key Audit','Find keys with multiple records and their input row numbers.','Key column','id,value\nA,1\nB,2\nA,3','id','Repeated keys are evidence to review, not automatically invalid.'),
('csv-identical-record-audit','dqDuplicates','CSV Identical Record Audit','Identify exact duplicate whole records without deleting them.','Not used (leave empty)','id,value\nA,1\nB,2\nA,1','','Exact cell comparison including case and whitespace; input rows are 1-based after the header.'),
('csv-allowed-value-audit','dqAllowed','CSV Allowed Value Audit','Find values outside a stated text vocabulary.','Column | allowed values separated by ;','id,status\nA,open\nB,pending\nC,closed','status | open;closed','Allowed values cannot contain a semicolon; matching is exact and case-sensitive.'),
('csv-numeric-range-audit','dqRange','CSV Numeric Range Audit','Find finite numbers outside an inclusive interval.','Numeric column | minimum | maximum','id,score\nA,5\nB,-1\nC,12','score | 0 | 10','All cells in the chosen column must be finite numbers; invalid numbers fail the run.'),
('csv-text-length-audit','dqLength','CSV Text Length Audit','Find text shorter or longer than permitted bounds.','Text column | minimum | maximum code points','id,code\nA,AB\nB,X\nC,ABCDEFG','code | 2 | 5','Counts Unicode code points, not user-visible grapheme clusters.'),
('csv-numeric-summary','dqSummary','CSV Numeric Distribution Summary','Inspect count, quartiles, range, mean and population standard deviation.','Numeric column','id,score\nA,1\nB,3\nC,5\nD,7','score','Type-7 interpolated quartiles; population SD of the supplied rows, not uncertainty.'),
('csv-group-median','dqGroupMedian','CSV Median per Group','Compute an exact median for each group rather than a mean.','Group column | numeric value column','team,score\nEast,1\nEast,3\nWest,4\nWest,6','team | score','Every value must be finite; an even group uses the average of the middle pair.'),
('csv-group-distinct-count','dqGroupDistinct','CSV Distinct Values per Group','Count unique exact values within each group.','Group column | value column','team,tag\nEast,a\nEast,a\nEast,b\nWest,a','team | tag','Exact case-sensitive values; blank counts as its own distinct value.'),
('csv-fill-blank-cells','dqFill','CSV Explicit Blank Fill','Replace blank cells in one chosen column with a specified literal.','Column | replacement literal','id,status\nA,open\nB,\nC,closed','status | unknown','Whitespace-only input is treated as blank; no other columns are altered.'),
('csv-whitespace-audit','dqWhitespace','CSV Edge Whitespace Audit','Review cells that would change when trimming outer whitespace.','Text column','id,city\nA, Luton \nB,York\nC, Leeds','city','Reports differences only; does not change input records.'),
('csv-case-collision-audit','dqCase','CSV Case Collision Audit','Spot differing forms of a key after trim and lowercase.','Text key column','id,key\nA, Luton\nB,luton\nC,York','key','Lowercase is Unicode default, not locale-aware or a proof of identity.'),
('csv-min-max-scaling','dqMinmax','CSV Min–Max Scale to 0–1','Add a numerical 0–1 scaled column while preserving original values.','Numeric column','id,score\nA,2\nB,4\nC,6','score','Constant values fail; do not fit a scale using held-out validation data.'),
('csv-population-z-scores','dqZscore','CSV Population Z-Scores','Add a standardised numeric column using the supplied population SD.','Numeric column','id,score\nA,1\nB,2\nC,3','score','Constant series fail; a z-score does not establish an anomaly or significance.'),
]
# An explicit input-row index is often necessary before filtering or joining.
T.append(('csv-row-number','dqRowNumber','CSV Input Row Numbers','Attach the original 1-based data row number to each record.','New column name','id,status\nA,open\nB,closed','source_row','Numbering excludes the header; sorting after this step does not change original positions.'))
def main():
    assert len(T)==len({t[0] for t in T})==17
    OUT.mkdir(parents=True,exist_ok=True)
    for t in T:(OUT/(t[0]+'.html')).write_text(render(t))
    print('Generated 17 CSV data-quality workbenches')
if __name__=='__main__':main()
