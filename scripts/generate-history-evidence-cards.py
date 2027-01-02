#!/usr/bin/env python3
"""Build eleven offline history-source workbenches. MP_CARD_OUT redirects output."""
from __future__ import annotations
import html
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get('MP_CARD_OUT', ROOT / 'cards'))
NARA = 'https://www.archives.gov/education/lessons/worksheets'
LOC = 'https://www.loc.gov/programs/teachers/getting-started-with-primary-sources/distance-learning-and-primary-sources/'
OHA = 'https://www.oralhistory.org/wp-content/uploads/2019/03/OHA-Principles-and-Best-Practices-Adopted-2018.pdf'

def field(key, label, kind='textarea', placeholder='', required=False, options=()):
    return {'key': key, 'label': label, 'kind': kind, 'placeholder': placeholder, 'required': required, 'options': options}

TOOLS = [
 dict(slug='history-photograph-evidence-lab', title='Historical Photograph Evidence Lab', mode='photo',
      desc='Record visible details separately from interpretations, then flag framing and missing context before citing a photograph.', source=NARA, source_name='National Archives · Document Analysis',
      fields=[field('item','Photograph and collection reference','text','Creator, archive ID or stable link',True), field('date','Date and place as stated by the collection','text'), field('observe','What can you actually see?','textarea','Objects, people, setting, written signs; not assumed motives',True), field('infer','What might this suggest?','textarea','Phrase as a hypothesis, not a fact'), field('frame','What is cropped, staged, or absent?'), field('check','Another record that could test your interpretation')]),
 dict(slug='history-map-comparison-lab', title='Historical Map Comparison Lab', mode='map',
      desc='Compare two historical maps without treating drawn boundaries or labels as neutral facts.', source=NARA, source_name='National Archives · Map Analysis',
      fields=[field('map-a','Earlier map reference and date','text','Archive ID or link, approximate date',True),field('map-b','Later map reference and date','text','Archive ID or link, approximate date',True),field('maker','Who made each map and for whom?'),field('legend','Scale, legend, symbols or category changes'),field('names','Names, boundaries or routes that changed', 'textarea', '', True),field('missing','Places or people not represented'),field('verify','Other evidence needed before inferring control')]),
 dict(slug='history-newspaper-claim-lab', title='Historical Newspaper Claim Lab', mode='newspaper',
      desc='Separate an old headline from reporting and advertising; identify what needs independent corroboration.', source=LOC, source_name='Library of Congress · Primary Sources',
      fields=[field('edition','Paper, issue date, page and archive ID','text','Identify the exact edition',True),field('headline','Headline as printed','text','Quotation; keep spelling if relevant',True),field('story','What does the article actually report?'),field('advert','Is any nearby material paid or promotional?'),field('audience','Likely audience or publisher perspective'),field('check','Independent source to test the central claim')]),
 dict(slug='history-letter-context-lab', title='Historical Letter Context Lab', mode='letter',
      desc='Annotate a historical letter’s sender, recipient, date, exact words and silences before interpreting it.', source=NARA, source_name='National Archives · Written Document Analysis',
      fields=[field('reference','Archive reference or edition','text','Document ID and location',True),field('date','Date as written and any uncertainty','text'),field('sender','Writer / scribe','text'),field('recipient','Intended recipient','text'),field('quote','Short exact excerpt with page or line','textarea','Keep quotation distinct from paraphrase',True),field('inference','Your interpretation and alternative reading'),field('absence','What cannot this letter tell you?')]),
 dict(slug='history-speech-rhetoric-lab', title='Historical Speech Rhetoric Lab', mode='speech',
      desc='Distinguish what a speaker said from what happened; log an exact quote, audience and a testable claim.', source=NARA, source_name='National Archives · Document Analysis',
      fields=[field('source','Recording or transcript edition and date','text','Stable citation',True),field('audience','Audience and occasion','text'),field('quote','Exact short quotation and timestamp/page','textarea','Quote precisely',True),field('appeal','Rhetorical move or appeal (your interpretation)'),field('claim','Factual claim made by the speaker'),field('check','Independent record that could test that claim')]),
 dict(slug='history-object-context-lab', title='Historical Object Context Lab', mode='object',
      desc='Write a cautious object biography: material, observed wear, collection context and unresolved questions.', source=NARA, source_name='National Archives · Artifact Analysis',
      fields=[field('catalogue','Object and collection ID','text','Museum catalogue link or identifier',True),field('material','Material and dimensions as recorded','text'),field('marks','Marks or wear you can observe','textarea','Describe; do not infer use yet',True),field('find','Findspot, collector and record quality'),field('use','Possible use, with alternative hypotheses'),field('gaps','What is missing about custody or origin?')]),
 dict(slug='history-account-corroboration-lab', title='Historical Accounts Corroboration Lab', mode='compare',
      desc='Put three accounts beside one historical question, note agreements, disagreements and whether sources are independent.', source=LOC, source_name='Library of Congress · Primary Sources',
      fields=[field('question','One narrow historical question','text','What exactly are you testing?',True),field('a','Account A: claim + citation','textarea','Exact location in source',True),field('b','Account B: claim + citation','textarea','Exact location in source',True),field('c','Account C: claim + citation (if available)'),field('dependence','Could one account have copied another?'),field('agreement','Where do the accounts agree?'),field('disagreement','Where do they conflict or stay silent?'),field('next','Next independent record to consult')]),
 dict(slug='history-chronology-range-lab', title='History Date Range & Overlap Lab', mode='timeline',
      desc='Sort three approximate BCE/CE event ranges and see whether their date windows overlap, without inventing a year zero.', source=NARA, source_name='National Archives · Document Analysis',
      fields=sum(([field(k+'-name','Event '+k.upper()+' name','text','Name and source reference',True),field(k+'-start','Earliest '+k.upper()+' year','number','1–3000',True),field(k+'-start-era','Earliest '+k.upper()+' era','select',options=('BCE','CE')),field(k+'-end','Latest '+k.upper()+' year','number','1–3000',True),field(k+'-end-era','Latest '+k.upper()+' era','select',options=('BCE','CE'))] for k in 'abc'), [])),
 dict(slug='history-period-boundary-lab', title='Historical Period Boundary Lab', mode='period',
      desc='Compare two proposed period boundaries and write down what each highlights—and whose continuity it hides.', source=LOC, source_name='Library of Congress · Primary Sources',
      fields=[field('topic','Region and historical topic','text','Scope matters',True),field('first','Boundary A year','number','1–3000',True),field('first-era','Boundary A era','select',options=('BCE','CE')),field('second','Boundary B year','number','1–3000',True),field('second-era','Boundary B era','select',options=('BCE','CE')),field('change-a','Change emphasised by boundary A'),field('change-b','Change emphasised by boundary B'),field('continuity','What persisted across both dates?','textarea','People, practices, institutions'),field('omission','Whose perspective is missing?')]),
 dict(slug='history-census-category-comparator', title='Historical Census Category Comparator', mode='census',
      desc='Compare two recorded counts while checking whether the census categories and coverage mean the same thing.', source=NARA, source_name='National Archives · Document Analysis',
      fields=[field('record-a','Earlier record, date and archive reference','text','Identify the table and place',True),field('record-b','Later record, date and archive reference','text','Identify the table and place',True),field('category-a','Earlier category / definition','text','Use the source’s wording',True),field('category-b','Later category / definition','text','Use the source’s wording',True),field('earlier','Earlier recorded count','count','0 or more',True),field('later','Later recorded count','count','0 or more',True),field('limits','Missing people, changed coverage or collection methods')]),
 dict(slug='history-oral-interview-prompts', title='Oral History Interview Prompts', mode='oral',
      desc='Draft open questions for a history interview and plan access terms; a worksheet is never consent to publish.', source=OHA, source_name='Oral History Association · Principles & Best Practices',
      fields=[field('topic','Conversation topic','text','Choose a subject without presuming an answer',True),field('narrator','Name or pseudonym (optional)','text','Avoid private identifiers'),field('place','Place or time context (optional)','text'),field('consent','Participation agreement status','select',options=('Not yet discussed','Discussed, not recorded','Agreed to interview; publication not authorised')),field('access','Access and reuse terms to discuss','textarea','Public, restricted, review before sharing, etc.')]),
]

CSS = '''
.history-workbench{color:var(--text,#eaf2f8);max-width:100%;line-height:1.55;font:inherit}
.history-workbench *{box-sizing:border-box}
.history-workbench h2{margin:0 0 8px;color:var(--accent,#f2c56c);font-size:clamp(1.4rem,3vw,2rem)}
.history-workbench p{margin:8px 0 16px}
.history-workbench .hw-intro{color:var(--text-secondary,#adc5cf)}
.history-workbench .hw-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:18px 0}
.history-workbench .hw-field{min-width:0}
.history-workbench .hw-field label{display:block;font-weight:700;font-size:.86rem;margin-bottom:5px}
.history-workbench input,.history-workbench textarea,.history-workbench select{width:100%;min-width:0;border:1px solid #698393;background:var(--surface,#102531);color:inherit;border-radius:9px;font:inherit;padding:10px}
.history-workbench textarea{min-height:85px;resize:vertical}
.history-workbench .hw-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.history-workbench button{min-height:44px;padding:9px 14px;border-radius:9px;border:1px solid #a0c7cc;background:#163a45;color:#f3f8f9;font:inherit;font-weight:700;cursor:pointer}
.history-workbench button:disabled{opacity:.5;cursor:not-allowed}
.history-workbench :focus-visible{outline:3px solid #ffdc83;outline-offset:2px}
.history-workbench .hw-report{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--surface,#102531);border:1px solid #698393;border-radius:10px;padding:16px;min-height:110px;max-height:600px;overflow:auto;font-size:.92rem}
.history-workbench .hw-note{color:var(--text-secondary,#adc5cf);font-size:.86rem}
.history-workbench a{color:var(--accent,#f2c56c);overflow-wrap:anywhere}
@media(max-width:650px){.history-workbench .hw-fields{grid-template-columns:1fr}}
'''

def render_field(slug, f):
    ident = html.escape(slug + '-' + f['key'], quote=True)
    label = html.escape(f['label']) + (' <span aria-hidden="true">*</span>' if f.get('required') else '')
    attrs = f'id="{ident}"'
    if f.get('required'):
        attrs += ' required'
    if f['kind'] == 'select':
        control = f'<select {attrs}>' + ''.join(f'<option>{html.escape(o)}</option>' for o in f['options']) + '</select>'
    elif f['kind'] == 'textarea':
        control = f'<textarea {attrs} maxlength="1200" placeholder="{html.escape(f["placeholder"], quote=True)}"></textarea>'
    else:
        input_type = 'number' if f['kind'] in ('number', 'count') else 'text'
        limits = (' min="0" step="1"' if f['kind'] == 'count' else ' min="1" max="3000" step="1"') if input_type == 'number' else ' maxlength="250"'
        control = f'<input {attrs} type="{input_type}"{limits} placeholder="{html.escape(f["placeholder"], quote=True)}" autocomplete="off">'
    return f'<div class="hw-field"><label for="{ident}">{label}</label>{control}</div>'


def render(cfg, engine):
    slug = cfg['slug']
    data = {k: cfg[k] for k in ('slug','title','mode','source')}
    data['required'] = [f['key'] for f in cfg['fields'] if f.get('required')]
    data['fields'] = [{'key': f['key'], 'label': f['label']} for f in cfg['fields']]
    js = engine.replace("  'use strict';", "  'use strict';\n  var CFG = " + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + ';', 1)
    return f'''<!-- added: 2026-12-23 -->
<section class="history-workbench" id="{slug}-root" aria-labelledby="{slug}-title">
<style>{CSS.replace('.history-workbench', '#' + slug + '-root')}</style>
<h2 id="{slug}-title">{html.escape(cfg['title'])}</h2>
<p id="{slug}-desc" class="hw-intro">{html.escape(cfg['desc'])} Your entries stay in this browser tab; this tool does not upload or save them. Not a fact checker.</p>
<div class="hw-fields">{''.join(render_field(slug, f) for f in cfg['fields'])}</div>
<p class="hw-note">* Required field. Use collection identifiers rather than pasting private details. Dates and interpretations are your inputs; verify them against original records.</p>
<div class="hw-actions"><button type="button" id="{slug}-copy">Copy notes</button><button type="button" id="{slug}-download">Download .txt</button><button type="button" id="{slug}-clear">Clear all</button></div>
<p id="{slug}-status" role="status" aria-live="polite"></p>
<h3 id="{slug}-note-title">Research note</h3><div id="{slug}-report" class="hw-report" role="region" aria-labelledby="{slug}-note-title" aria-live="polite"></div>
<p class="hw-note">Method starting point: <a href="{html.escape(cfg['source'], quote=True)}" target="_blank" rel="noopener noreferrer">{html.escape(cfg['source_name'])}</a>. External reading opens only if you choose the link. These are independent worksheets, not endorsed by that institution.</p>
<script>
{js}
</script>
</section>
'''


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    engine = (ROOT / 'scripts/history-evidence-engine.js').read_text()
    for cfg in TOOLS:
        (OUT / (cfg['slug'] + '.html')).write_text(render(cfg, engine), encoding='utf-8')
    print(f'{len(TOOLS)} history evidence cards written to {OUT}')

if __name__ == '__main__':
    main()
