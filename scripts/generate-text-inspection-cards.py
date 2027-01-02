#!/usr/bin/env python3
"""Generate 20 offline, focused developer text-inspection cards.

MP_CARD_OUT redirects generated fragments for the generator-drift check.
The JS engine is inlined so each generated page remains usable offline.
"""
from pathlib import Path
import html
import os

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get('MP_CARD_OUT', str(ROOT / 'cards')))
ENGINE = (ROOT / 'scripts/text-inspection-engine.js').read_text()
# slug, mode, title, purpose, input label, optional second input label, example, limits
TOOLS = [
('blank-line-run-audit','blankruns','Blank Line Run Audit','Locate consecutive blank lines in pasted text, including whitespace-only lines.','Text to inspect',None,'Two empty lines between paragraphs are one run of length two.','Pasting into a browser may normalise line endings. This tool counts displayed lines, not raw file bytes.'),
('trailing-space-report','trailing','Trailing Space Report','List line numbers with spaces or tabs immediately before a line ending.','Text to inspect',None,'A line ending in two spaces is reported as two trailing characters.','This identifies whitespace only; it does not rewrite the text or judge intentional Markdown hard breaks.'),
('indentation-mix-audit','indent','Indentation Mix Audit','Count lines indented with spaces, tabs or both.','Source text',None,'A line starting with a tab then two spaces is counted as mixed.','Only leading whitespace is considered. The report does not infer a project style guide.'),
('tab-column-preview','tab','Tab Column Preview','Expand tabs to chosen code-point columns for a quick alignment preview.','Text with tabs','Tab width (1–16; blank means 4)','At width 4, one tab after three ASCII characters expands to one space.','Wide glyphs and combining marks may occupy different display widths. Output is a preview, not an editor replacement.'),
('unicode-normal-form-check','normalize','Unicode Normal Form Check','Compare pasted text with NFC, NFD, NFKC and NFKD normalization.','Text to inspect',None,'A precomposed é differs from NFD but is unchanged by NFC.','Compatibility normalization may change the meaning or appearance of text. No transformed text is copied automatically.'),
('unicode-codepoint-list','codepoints','Unicode Code Point List','Show the first 100 Unicode code points, including normally hard-to-see characters.','Text to inspect',None,'A grinning face is shown as U+1F600, one code point.','Code points are not grapheme clusters; multiple code points may render as one visible character.'),
('repeated-line-report','repeated','Repeated Line Report','Locate exact duplicate lines with their original line numbers.','Lines to inspect',None,'Two identical lines at positions 2 and 4 are reported together.','Comparison is case- and whitespace-sensitive. Empty lines are included.'),
('line-set-comparator','setdiff','Line Set Comparator','Show lines present in only one of two pasted lists.','First list','Second list','apple in both lists is omitted; pear in the first is shown as first-only.','Repeated lines and line order are ignored; this is a set comparison, not a sequence diff.'),
('line-width-outlier-report','widths','Line Width Outlier Report','Locate lines exceeding a chosen Unicode code-point length.','Text to inspect','Code-point limit (blank means 80)','An 81-code-point line exceeds the default limit of 80.','This is not visual width: tabs, full-width glyphs and combining marks render differently.'),
('word-token-frequency-report','tokens','Word Token Frequency Report','Count letter/number tokens and show the 50 most frequent.','Text to inspect',None,'Apple apple produces apple: 2 after case conversion.','Unicode letters and numbers are counted; punctuation and linguistic word boundaries vary by language.'),
('json-pointer-lookup','pointer','JSON Pointer Lookup','Follow an RFC 6901-style pointer into pasted JSON and display its value.','JSON document','Pointer (blank = root)','For {"a/b":7}, /a~1b returns 7.','An absent segment is reported, not silently replaced. This tool parses JSON using the browser.'),
('json-record-field-coverage','shapes','JSON Record Field Coverage','Count which object keys occur across a JSON array of records.','JSON array of objects',None,'[{"a":1},{"b":2}] reports a: 1/2 and b: 1/2.','A present key with null or empty value is counted as present; nested keys are not flattened.'),
('json-nesting-depth-report','depth','JSON Nesting Depth Report','Find the deepest value and count visited nodes in parsed JSON.','JSON document',None,'{"a":[1]} has root depth 0 and maximum value depth 2.','This is structural depth, not a security validation. Very large JSON is limited to 100,000 nodes.'),
('csv-column-order-check','csvorder','CSV Column Order Check','Compare the exact header order in CSV with a newline-separated expected list.','Comma-delimited CSV','Expected headers, one per line','Headers a,b match an expected list of a then b, but not b then a.','CSV must have a header and at least one data row. Headers are case-sensitive; quoted commas are supported.'),
('csv-blank-cell-audit','csvempty','CSV Blank Cell Audit','Count empty or whitespace-only data cells for each CSV column.','Comma-delimited CSV',None,'a,b followed by 1, reports one blank cell in column b.','Blank full rows are ignored; this is not a missing-value or type classifier.'),
('csv-header-collision-check','csvheaders','CSV Header Collision Check','Find CSV headers that repeat after trimming and case folding.','Comma-delimited CSV',None,'Name and name are reported as duplicate headers.','Uses browser case conversion, not locale-specific database collation rules.'),
('url-query-order-comparator','urlcompare','URL Query Value Comparator','Compare the ordered values of each parameter across two absolute URLs.','First HTTP(S) URL','Second HTTP(S) URL','?tag=a&tag=b differs from ?tag=b&tag=a because value order changes.','No network request is made. Fragment, host and path are not compared; values are decoded by URLSearchParams.'),
('url-repeated-parameter-audit','urlrepeats','Repeated URL Parameter Audit','List parameter names that appear more than once in an absolute URL.','HTTP(S) URL',None,'?tag=a&tag=b reports tag with both ordered values.','Repeated keys can be intentional. No network request is made and this is not an injection detector.'),
('colon-key-collision-report','colonkeys','Colon-Key Collision Report','Locate repeated exact keys in simple key: value notes.','Key: value lines',None,'owner: A followed by owner: B reports both line numbers.','Not a YAML, HTTP or configuration parser: only the text before the first colon is compared.'),
('path-segment-depth-report','pathdepth','Path Segment Depth Report','List path segment counts for each nonempty input line.','Paths, one per line',None,'a/b/c reports three nonempty path segments.','Slash and backslash are treated alike. This does not resolve dot segments, symlinks or filesystem paths.'),
]

CSS = '''<style>
#__SLUG__-root{color:var(--text,#e6faff);line-height:1.5;max-width:850px}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root h2{margin:0 0 10px;color:var(--accent,#2dd4ff)}
#__SLUG__-root label{display:block;font-weight:650;margin:12px 0 5px;color:var(--accent,#2dd4ff)}
#__SLUG__-root textarea,#__SLUG__-root input{width:100%;padding:10px;border:1px solid #8197a6;border-radius:8px;background:var(--surface,#111c25);color:inherit;font:inherit;font-size:16px}
#__SLUG__-root textarea{min-height:120px;resize:vertical}
#__SLUG__-root .actions{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
#__SLUG__-root button{min-height:44px;border:1px solid var(--accent,#2dd4ff);border-radius:8px;background:#16323a;color:var(--text,#e6faff);padding:8px 16px;font:inherit;cursor:pointer}
#__SLUG__-root :focus-visible{outline:3px solid #ffd700;outline-offset:2px}
#__SLUG__-root pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:480px;overflow:auto;padding:12px;border:1px solid #8197a6;border-radius:8px;background:var(--surface,#111c25)}
#__SLUG__-root .note{font-size:.85rem;opacity:.85}
</style>'''


def render(tool):
    slug, mode, title, purpose, a, b, example, limits = tool
    e = html.escape
    second = (f'<label for="{slug}-b">{e(b)}</label><textarea id="{slug}-b" spellcheck="false" autocomplete="off"></textarea>') if b and 'URL' not in b and 'limit' not in b.lower() and 'width' not in b.lower() else (f'<label for="{slug}-b">{e(b)}</label><input id="{slug}-b" type="text" spellcheck="false" autocomplete="off">' if b else '')
    first = f'<label for="{slug}-a">{e(a)}</label>'
    first += (f'<input id="{slug}-a" type="text" spellcheck="false" autocomplete="off">' if 'URL' in a else f'<textarea id="{slug}-a" spellcheck="false" autocomplete="off"></textarea>')
    return (f'<section id="{slug}-root" aria-labelledby="{slug}-title">'
            f'<h2 id="{slug}-title">🔎 {e(title)}</h2><p>{e(purpose)} Runs locally in your browser; no upload or account.</p>'
            f'<form>{first}{second}<div class="actions"><button type="submit">Inspect</button><button type="button" data-clear>Clear inputs</button></div></form>'
            f'<pre id="{slug}-out" role="status" aria-live="polite">Paste input and choose Inspect.</pre>'
            f'<p class="note"><strong>Example:</strong> {e(example)} <strong>Limit:</strong> {e(limits)} Up to 200,000 characters per input; long reports show a bounded preview.</p>'
            f'</section>{CSS.replace("__SLUG__", slug)}<script>{ENGINE.replace("__SLUG__", slug).replace("__MODE__", mode)}</script>\n')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    if len(TOOLS) != 20 or len({t[0] for t in TOOLS}) != 20:
        raise ValueError('Expected exactly 20 unique tools')
    for tool in TOOLS:
        (OUT / (tool[0] + '.html')).write_text(render(tool))
    print('Generated 20 focused text-inspection cards')


if __name__ == '__main__':
    main()
