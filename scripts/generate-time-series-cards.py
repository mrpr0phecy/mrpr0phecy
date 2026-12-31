#!/usr/bin/env python3
"""Twenty-eight offline time-series analysis/forecast cards sharing the CSV engine."""
import os
import runpy
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
OUT=Path(os.environ.get('MP_CARD_OUT',str(ROOT/'cards')))
render=runpy.run_path(str(ROOT/'scripts/generate-table-workbench-cards.py'))['render']
# slug, engine mode, title, purpose, config label, CSV sample, config sample, scope note
T=[
('time-series-missing-date-audit','tsGaps','Missing Calendar Days','Find absent calendar dates between the first and last observations.','ISO date column','date,value\n2026-01-01,2\n2026-01-03,4','date','Unique sorted dates are compared in UTC; an expected business-day schedule is not inferred.'),
('time-series-duplicate-date-audit','tsDuplicates','Duplicate Calendar Dates','Identify dates that occur more than once in a dated table.','ISO date column','date,value\n2026-01-01,2\n2026-01-01,3\n2026-01-03,4','date','Repeated dates may be intentional multiple records, not necessarily errors.'),
('time-series-daily-sum','tsDay','Daily Value Sum','Aggregate all observations falling on the same ISO calendar day.','ISO date column | numeric value column','date,value\n2026-01-01,2\n2026-01-01,3\n2026-01-02,4','date | value','Rows need valid ISO dates and finite numbers; no time-of-day resolution.'),
('time-series-weekly-sum','tsWeek','Weekly Value Sum','Sum observations by the Monday starting each UTC calendar week.','ISO date column | numeric value column','date,value\n2026-01-05,2\n2026-01-07,3\n2026-01-12,4','date | value','ISO-style Monday week starts; not a custom payroll or fiscal week.'),
('time-series-monthly-sum','tsMonth','Monthly Value Sum','Roll daily observations up to calendar-month totals.','ISO date column | numeric value column','date,value\n2026-01-01,2\n2026-01-30,3\n2026-02-01,4','date | value','Calendar months have different lengths; totals are not normalised by day count.'),
('time-series-moving-median','tsMedian','Trailing Moving Median','Suppress isolated spikes with a full-window median.','Numeric value column | window 2–50','row,value\n1,1\n2,3\n3,2\n4,8','value | 3','Missing early windows stay blank; row order, not a date column, defines sequence.'),
('time-series-rolling-sum','tsRollSum','Trailing Rolling Sum','Add values across a full trailing window.','Numeric value column | window 2–50','row,value\n1,1\n2,3\n3,2\n4,8','value | 2','Incomplete early windows remain blank; not a calendar-aligned rolling period.'),
('time-series-rolling-range','tsRollRange','Trailing Min–Max Range','See minimum and maximum values across each trailing window.','Numeric value column | window 2–50','row,value\n1,1\n2,3\n3,2\n4,8','value | 2','Result is min..max notation, not a statistical confidence interval.'),
('time-series-exponential-smoothing','tsEwma','Exponential Smoothing Trace','Track an exponentially weighted level seeded from the first value.','Numeric value column | alpha (0, 1]','row,value\n1,2\n2,4\n3,6','value | 0.5','Fixed smoothing factor; no seasonality, trend or confidence interval.'),
('time-series-first-difference','tsDiff','First Differences','Calculate the change between each observation and its predecessor.','Numeric value column','row,value\n1,2\n2,4\n3,6','value','First difference is blank; row order is the only time model.'),
('time-series-percent-change','tsPct','Period Percentage Change','Calculate the percentage change from each previous observation.','Numeric value column','row,value\n1,2\n2,4\n3,6','value','Zero baselines are undefined and rejected; percentages are not annualised.'),
('time-series-base-100-index','tsIndex','Base-100 Value Index','Scale every value so the initial observation is 100.','Numeric value column','row,value\n1,2\n2,4\n3,6','value','First value cannot be zero; this is an index, not an inflation-adjusted return.'),
('time-series-zscore-flags','tsZscore','Population Z-Score Flags','Flag values exceeding an absolute standard-score threshold.','Numeric value column | positive z threshold','row,value\n1,1\n2,2\n3,3\n4,10','value | 1.4','Population standard deviation of the supplied sample; a flag is not proof of an anomaly.'),
('time-series-iqr-fences','tsIqr','IQR Outlier Fences','Flag values beyond 1.5 times the interquartile range.','Numeric value column','row,value\n1,1\n2,2\n3,3\n4,4\n5,100','value','Type-7 quartiles; fences are descriptive review aids, not error labels.'),
('time-series-month-seasonality','tsSeasonMonth','Month-of-Year Observed Mean','Compare observed values for the same calendar month across years.','ISO date column | numeric value column','date,value\n2025-01-02,2\n2026-01-02,4\n2026-02-01,6','date | value','Observed group means are not a deseasonalised forecast or causal effect.'),
('time-series-weekday-pattern','tsSeasonDay','Weekday Observed Mean','Compare values by UTC day of week.','ISO date column | numeric value column','date,value\n2026-01-05,2\n2026-01-12,4\n2026-01-06,6','date | value','UTC weekday from a date without time; not a shift or timezone model.'),
('time-series-naive-forecast','tsNaive','Last-Value Baseline Forecast','Carry the last observation forward as a simple comparison baseline.','Numeric value column | future rows 1–30','row,value\n1,1\n2,2\n3,3','value | 2','A baseline, not a calibrated forecast; assumes equally spaced observations.'),
('time-series-drift-forecast','tsDrift','Linear Drift Baseline','Extend the endpoint-to-endpoint change per row into future positions.','Numeric value column | future rows 1–30','row,value\n1,1\n2,2\n3,3','value | 2','Ignores intermediate volatility and seasonal patterns; assumes equal spacing.'),
('time-series-moving-mean-forecast','tsMovForecast','Recursive Moving-Mean Forecast','Forecast future rows using a moving mean that incorporates earlier forecasts.','Value column | future rows 1–30 | window 2–50','row,value\n1,1\n2,3\n3,5','value | 2 | 2','A simple recursive baseline; forecast errors compound and no uncertainty interval is supplied.'),
('time-series-level-forecast','tsEwmaForecast','Smoothed-Level Forecast','Forecast from the final exponentially smoothed level.','Value column | future rows 1–30 | alpha (0, 1]','row,value\n1,1\n2,3\n3,5','value | 2 | 0.5','Flat future level with no trend/seasonality; not a prediction interval.'),
('time-series-endpoint-cagr','tsCagr','Endpoint Annualised Growth','Annualise the change between positive first and last values.','ISO date column | numeric value column','date,value\n2025-01-01,100\n2026-01-01,110','date | value','Uses 365.2425 days/year; ignores intervening risk and cash flows.'),
('time-series-peak-drawdown','tsDrawdown','Running-Peak Drawdown','Measure each observation below its highest previous value.','Positive numeric value column','row,value\n1,10\n2,12\n3,9','value','Strictly positive input; drawdown is negative or zero and does not measure recovery time.'),
('time-series-log-return','tsLog','Consecutive Log Returns','Calculate natural-log ratios for strictly positive adjacent values.','Positive numeric value column','row,value\n1,1\n2,2\n3,4','value','Log returns are not percentages; zero and negative inputs are invalid.'),
('time-series-year-over-year-month','tsYoY','Year-over-Year Monthly Match','Compare each month against the same calendar month one year earlier.','ISO date column | numeric value column','date,value\n2025-01-01,10\n2026-01-01,15','date | value','One row per YYYY-MM; missing prior months and zero baselines leave comparison blank.'),
('time-series-threshold-streaks','tsStreak','Above-Threshold Streaks','List consecutive runs strictly exceeding a chosen numeric threshold.','Numeric value column | threshold','row,value\n1,1\n2,3\n3,4\n4,1\n5,5','value | 2','Rows, not dates, define adjacency; exactly equal values do not count.'),
('time-series-equal-value-runs','tsRuns','Equal-Value Runs','Group consecutive identical text cells into start/end row intervals.','Column for exact-value runs','row,status\n1,open\n2,open\n3,closed','status','Exact, case-sensitive equality; even singleton runs are reported.'),
('time-series-row-index-trend','tsTrend','Row-Index Trend Fit','Fit a least-squares line across equally spaced row positions.','Numeric value column','row,value\n1,1\n2,2\n3,3','value','Slope per row, not per day; constant series have undefined R².'),
('time-series-lag-correlation','tsAutocorrelation','Lagged Pearson Correlation','Compare a series to itself shifted by a specified number of rows.','Numeric value column | lag rows','row,value\n1,1\n2,2\n3,3\n4,4','value | 1','Pearson r across paired rows; not evidence of periodicity or significance.'),
]
def main():
    assert len(T)==len({t[0] for t in T})==28
    OUT.mkdir(parents=True,exist_ok=True)
    for t in T:(OUT/(t[0]+'.html')).write_text(render(t))
    print('Generated 28 time-series workbenches')
if __name__=='__main__':main()
