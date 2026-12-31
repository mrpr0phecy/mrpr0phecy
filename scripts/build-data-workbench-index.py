#!/usr/bin/env python3
"""Keep the guide's complete, task-grouped directory in sync with its three card generators.

    python3 scripts/build-data-workbench-index.py          # update guide
    python3 scripts/build-data-workbench-index.py --check  # fail on drift
"""
import argparse
import html
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GUIDE = ROOT / 'guides/data-workbench.html'
START = '<!-- DATA-WORKBENCH-INDEX:START -->'
END = '<!-- DATA-WORKBENCH-INDEX:END -->'
ORDER = ('prepare', 'combine', 'summarise', 'time', 'forecast')
HEADINGS = {'prepare':'Prepare and audit', 'combine':'Combine and reshape',
            'summarise':'Summarise and scale', 'time':'Inspect time and sequences',
            'forecast':'Compare forecast baselines'}
GENERATORS = ('generate-table-workbench-cards.py', 'generate-time-series-cards.py',
              'generate-data-quality-cards.py')


def directory():
    stages = runpy.run_path(str(ROOT / 'scripts/generate-table-workbench-cards.py'))['GUIDE_BY_MODE']
    grouped = {stage: [] for stage in ORDER}
    seen = set()
    for generator in GENERATORS:
        for slug, mode, title, purpose, *_ in runpy.run_path(str(ROOT / 'scripts' / generator))['T']:
            if slug in seen:
                raise ValueError('Duplicate workbench slug: ' + slug)
            seen.add(slug)
            stage = stages[mode]  # no silent "other" section if a new mode is added
            if stage not in grouped:
                raise ValueError('Unexpected guide stage: ' + stage)
            if not (ROOT / 'tool' / (slug + '.html')).is_file():
                raise ValueError('Build tool pages before the guide: ' + slug)
            grouped[stage].append((slug, title, purpose))
    parts = []
    for stage in ORDER:
        rows = sorted(grouped[stage], key=lambda item: (item[1].casefold(), item[0]))
        parts.append(f'<details class="directory"><summary>{html.escape(HEADINGS[stage])} · {len(rows)} tools</summary><ul>')
        for slug, title, purpose in rows:
            parts.append(f'<li><a href="../tool/{html.escape(slug, quote=True)}.html">{html.escape(title)}'
                         f'<small>{html.escape(purpose)}</small></a></li>')
        parts.append('</ul></details>')
    return '\n'.join(parts)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    text = GUIDE.read_text()
    if text.count(START) != 1 or text.count(END) != 1 or text.index(START) >= text.index(END):
        raise ValueError('Guide needs exactly one ordered pair of directory markers')
    before, tail = text.split(START, 1)
    _, after = tail.split(END, 1)
    expected = before + START + '\n' + directory() + '\n' + END + after
    if args.check:
        if expected != text:
            raise SystemExit('Data workbench guide directory has drifted — run python3 scripts/build-data-workbench-index.py')
        print('Data workbench guide directory OK — all generator-owned tools indexed by task')
        return
    GUIDE.write_text(expected)
    print('Data workbench guide directory updated from the three card generators')


if __name__ == '__main__':
    main()
