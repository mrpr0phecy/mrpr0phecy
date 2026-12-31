#!/usr/bin/env python3
"""Source-linked world histories: sixteen UNESCO-grounded, eight-chapter explorers."""
from __future__ import annotations
import html
import json
import os
import runpy
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get('MP_CARD_OUT', ROOT / 'cards'))
DATA = ROOT / 'scripts' / 'world-history-content'
CONNECTIONS = runpy.run_path(str(DATA / 'connections.py'))['CONNECTIONS']
DEPTH = runpy.run_path(str(DATA / 'depth.py'))['DEPTH']
for batch in ('depth-one.py', 'depth-two.py'):
    additional = runpy.run_path(str(DATA / batch))['DEPTH']
    assert not DEPTH.keys() & additional.keys(), 'duplicate depth readings'
    DEPTH.update(additional)
PLACES = (runpy.run_path(str(DATA / 'places-one.py'))['PLACES']
          + runpy.run_path(str(DATA / 'places-two.py'))['PLACES']
          + runpy.run_path(str(DATA / 'places-three.py'))['PLACES'])
QUIZZES = {
 'world-history-taos-pueblo': ('Who governs and maintains Taos Pueblo?', ['Only visiting tourists', 'Its Pueblo community and governing bodies', 'An extinct society'], 1, 'UNESCO describes self-governance and ongoing care by the Taos Pueblo community.'),
 'world-history-borobudur-java': ('Which three monuments are included in the property?', ['Borobudur, Mendut and Pawon', 'Three identical Borobudur towers', 'Only the main stupa'], 0, 'UNESCO identifies the main temple and two smaller temples aligned with it.'),
 'world-history-kuk-agriculture': ('What does the longer 10,000-year span mean?', ['An exact founding date', 'A possible longer period, less certain than 7,000 years', 'No evidence of farming'], 1, 'UNESCO distinguishes the approximately 7,000-year span from a possible longer history.'),
 'world-history-abomey-palaces': ('Why does Akaba matter in this palace history?', ['He built in a separate enclosure', 'He invented every palace', 'He ended all ceremonies'], 0, 'UNESCO notes Akaba as an exception to the shared enclosure pattern.'),
 'world-history-samarra-abbasid': ('How much of Samarra does the UNESCO introduction estimate remains unexcavated?', ['None', 'About 80 percent', 'Exactly one palace'], 1, 'The UNESCO property description gives an approximate 80 percent.'),
 'world-history-roi-mata-vanuatu': ('How should oral traditions be treated here?', ['As historical knowledge alongside archaeology', 'As useless without stones', 'As invented dialogue'], 0, 'UNESCO describes oral tradition and archaeology converging at these sites.'),
 'world-history-kilwa-swahili-ports': ('Which finding suggests Kilwa had local commercial institutions?', ['Its own coinage', 'Only imported porcelain', 'A modern harbour'], 0, 'UNESCO records Kilwa minting coins from the eleventh through fourteenth centuries.'),
 'world-history-nalanda-learning': ('What were the viharas at Nalanda?', ['Military towers', 'Residential and educational buildings', 'Modern offices'], 1, 'The UNESCO site description identifies viharas as places for residence and learning.'),
 'world-history-nan-madol-pohnpei': ('Does the story of Nan Madol end when residential use ends?', ['Yes, Pohnpeian society ended', 'No, ceremonial and customary relationships continue', 'Only the stones matter'], 1, 'UNESCO connects Nan Madol to living Pohnpeian traditions and Nahnmwarki authority.'),
 'world-history-qhapaq-nan-roads': ('What existed before the Inca network reached its maximum extent?', ['No roads anywhere in the Andes', 'Earlier Andean route infrastructure', 'A railway'], 1, 'UNESCO describes a network built over centuries that incorporated pre-Inca routes and knowledge.'),
 'world-history-lubeck-hanse': ('How should we read Lübeck’s historic centre today?', ['As entirely untouched medieval fabric', 'As surviving fabric plus war damage and selective rebuilding', 'As a town built only after 1945'], 1, 'UNESCO records both the older layout and major Second World War destruction.'),
 'world-history-silk-roads-tianshan': ('Does this corridor represent every Silk Road route?', ['Yes, it is the only route', 'No, it is one section of wider networks', 'It was a single caravan'], 1, 'UNESCO defines this property as a corridor within wider networks.'),
 'world-history-goree-memory': ('Can the number of people departing from one doorway be read from a building alone?', ['Yes, exactly', 'No, that needs separate quantitative evidence', 'Only after restoration'], 1, 'The site is a place of memory; a building cannot establish a precise headcount.'),
 'world-history-valongo-wharf': ('What lies beneath the later Empress’ Wharf layer?', ['Paving attributed to the earlier Valongo Wharf', 'A railway station', 'A medieval palace'], 0, 'UNESCO identifies lower paving associated with Valongo and later construction above it.'),
 'world-history-aapravasi-indentures': ('What is the difference between 1834 and 1849 here?', ['There is none', '1834 marks the policy experiment; 1849 the depot construction', 'Both date the same stair'], 1, 'UNESCO separates the British selection of Mauritius in 1834 from construction of the depot in 1849.'),
 'world-history-robben-island': ('Which account best fits Robben Island’s surviving landscape?', ['Only a twentieth-century prison', 'Several layers: prison, hospital and military uses', 'Only an empty military base'], 1, 'UNESCO lists uses and structures across several centuries.'),
}
CSS = '''
.whc-world{max-width:1020px;margin:0 auto;padding:clamp(14px,3vw,30px);border-radius:18px;border:1px solid #3a5b6d;background:radial-gradient(circle at 90% 0,#204151 0,transparent 37%),linear-gradient(145deg,#0e1b28,#112635);color:#e9f2f5;font:inherit;line-height:1.6}
.whc-world *{box-sizing:border-box}
.whc-world .whc-kicker{color:#91ddd1;font-size:.78rem;font-weight:750;letter-spacing:.08em;text-transform:uppercase}
.whc-world h2{color:#f4d093;line-height:1.15;margin:.25em 0;font-size:clamp(1.6rem,4vw,2.6rem)}
.whc-world h3{color:#f4d093;margin:0 0 10px;font-size:1.25rem}
.whc-world p{margin:8px 0 14px}
.whc-world .whc-subtitle{max-width:78ch;color:#cadbe2}
.whc-world .whc-layout{display:grid;grid-template-columns:minmax(230px,.36fr) minmax(0,.64fr);gap:15px;margin-top:18px}
.whc-world .whc-sidebar,.whc-world .whc-main,.whc-world .whc-quiz{padding:17px;border-radius:13px;border:1px solid #4b6b7d;background:#0f2331}
.whc-world label{display:block;color:#c7dce4;font-weight:700;font-size:.85rem;margin:8px 0 4px}
.whc-world select,.whc-world input{width:100%;min-width:0;border:1px solid #7193a0;border-radius:8px;padding:9px 10px;font:inherit;color:#fff;background:#132c3c}
.whc-world button{font:inherit;border:1px solid #668898;border-radius:9px;padding:9px 12px;color:#f4f6f4;background:#1b3b4b;cursor:pointer;min-height:42px;text-align:left}
.whc-world button:hover,.whc-world button[aria-current=true],.whc-world button[aria-pressed=true]{background:#315970;border-color:#f4d093}
.whc-world button:disabled{opacity:.5;cursor:not-allowed}
.whc-world :focus-visible{outline:3px solid #f5ce82;outline-offset:2px}
.whc-world .whc-chapters{display:grid;gap:7px;margin-top:13px;max-height:450px;overflow:auto}
.whc-world .whc-chapter{font-size:.85rem}
.whc-world .whc-detail{min-height:330px}
.whc-world .whc-story{font-size:1.05rem;line-height:1.7}
.whc-world .whc-evidence,.whc-world .whc-caution{margin:12px 0;padding:10px 12px;border-radius:8px;background:#193748;border-left:3px solid #7fc8c1;font-size:.88rem}
.whc-world .whc-caution{border-left-color:#e9bb7d}
.whc-world .whc-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:14px 0}
.whc-world a{color:#a9e8db;overflow-wrap:anywhere}
.whc-world .whc-quiz{margin-top:16px}
.whc-world .whc-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}
.whc-world .whc-note{color:#c0d0db;font-size:.87rem}
.whc-world details{margin:16px 0 0;border:1px solid #4b6b7d;border-radius:10px;padding:10px 14px;background:#0f2331}
.whc-world summary{cursor:pointer;font-weight:700}
.whc-world details article{padding:12px 0;border-bottom:1px solid #355369}
.whc-world details article:last-child{border-bottom:0}
.whc-world .whc-more{display:flex;flex-wrap:wrap;gap:8px;padding:12px 0}
.whc-world .whc-depth{padding:12px 0}.whc-world .whc-depth article{max-width:78ch}.whc-world .whc-path{padding:12px 18px;border-left:3px solid #f4d093;background:#193748}.whc-world .whc-compare{padding:12px 0}.whc-world .whc-compare blockquote{border-left:3px solid #7fc8c1;margin:8px 0;padding:8px 12px;background:#193748}.whc-world .whc-compare h4{margin:12px 0 3px;color:#f4d093}.whc-world .whc-compare details{margin:12px 0}
@media(max-width:740px){.whc-world .whc-layout{grid-template-columns:1fr}.whc-world .whc-chapters{max-height:230px}.whc-world .whc-choices{grid-template-columns:1fr}}
'''

def esc(x): return html.escape(str(x), quote=True)
def readings(place):
    entries = DEPTH.get(place['slug'])
    if not entries: return ''
    articles = []
    for reading in entries:
        title, period, account, evidence, limit = reading[:5]
        extra = reading[5] if len(reading)==6 else None
        articles.append('<article class="whc-longread"><h4>'+esc(title)+'</h4><p class="whc-kicker">'+esc(period)+'</p>'
                        '<p>'+esc(account)+'</p><p class="whc-evidence"><strong>Source basis · </strong>'
                        +esc(evidence)+' <a href="'+esc(place['source'])+'" target="_blank" rel="noopener noreferrer">Read UNESCO record ↗</a>'
                        + (' <a href="'+esc(extra[1])+'" target="_blank" rel="noopener noreferrer">Read '+esc(extra[0])+' ↗</a>' if extra else '') + '</p>'
                        '<p class="whc-caution"><strong>Limit · </strong>'+esc(limit)+'</p></article>')
    return ('<details class="whc-depth"><summary>Read further: '+str(len(entries))+' in-depth readings</summary>'
            '<p class="whc-note">Original paraphrases and interpretation, grounded in the cited record sections; not a substitute for local or specialist histories.</p>'
            +''.join(articles)+'</details>')

def comparison(place):
    edge = next(c for c in CONNECTIONS if place['slug'] in (c['a'], c['b']))
    other_slug = edge['b'] if place['slug'] == edge['a'] else edge['a']
    other = next(p for p in PLACES if p['slug'] == other_slug)
    first = next(p for p in PLACES if p['slug'] == edge['a'])
    second = next(p for p in PLACES if p['slug'] == edge['b'])
    def evidence(p, index):
        c = p['chapters'][index]
        return ('<div><h4>'+esc(p['title'])+' · '+esc(c[0])+'</h4><blockquote>'+esc(c[3])+'</blockquote>'
                '<p class="whc-note"><strong>What the record supports:</strong> '+esc(c[4])+' '
                '<a href="'+esc(p['source'])+'" target="_blank" rel="noopener noreferrer">Read UNESCO record ↗</a></p></div>')
    return ('<details class="whc-compare"><summary>Compare this history with '+esc(other['title'])+'</summary>'
            '<p class="whc-note">A guided comparison of two specific chapters, not a claim that these places share the same story. '
            '<a href="/tool/'+esc(other_slug)+'.html">Explore the other history</a>.</p>'
            '<h3>Ask across two places</h3><p>'+esc(edge['prompt'])+'</p>'
            + evidence(first,edge['ai'])+ evidence(second,edge['bi'])
            + '<details><summary>Open an evidenced comparison after considering both chapters</summary>'
            '<p>'+esc(edge['answer'])+'</p><p><strong>Do not collapse the difference:</strong> '+esc(edge['distinction'])+'</p>'
            '</details></details>')

def render(place, engine):
    slug = place['slug']; chapters = place['chapters']; quiz = QUIZZES[slug]
    data = {k:place[k] for k in ('slug','title','source','chapters')}
    data['quiz'] = {'question':quiz[0],'choices':quiz[1],'answer':quiz[2],'explanation':quiz[3]}
    js = engine.replace("  'use strict';", "  'use strict';\n  var CFG = " + json.dumps(data, ensure_ascii=False, separators=(',',':')).replace('<','\\u003c') + ';',1)
    all_chapters = '\n'.join('<article><h4>'+esc(c[0])+' · '+esc(c[1])+'</h4><p>'+esc(c[3])+'</p><p><strong>Source record:</strong> '+esc(c[4])+'</p><p><strong>Reading carefully:</strong> '+esc(c[5])+'</p><a href="'+esc(place['source'])+'" target="_blank" rel="noopener noreferrer">Read UNESCO record</a></article>' for c in chapters)
    others = ' '.join('<a href="/tool/'+esc(p['slug'])+'.html">'+esc(p['title'])+'</a>' for p in PLACES if p['slug']!=slug)
    themes = ['all']+list(dict.fromkeys(c[2] for c in chapters))
    options = ''.join('<option value="'+esc(t)+'">'+esc('All themes' if t=='all' else t)+'</option>' for t in themes)
    return f'''<!-- added: 2026-12-23 -->
<section id="{slug}-root" class="whc-world" aria-labelledby="{slug}-title">
<style>{CSS.replace('.whc-world','#'+slug+'-root')}</style>
<p class="whc-kicker">World histories · {esc(place['region'])} · {len(chapters)} sourced chapters</p>
<h2 id="{slug}-title">{esc(place['title'])}</h2><p id="{slug}-desc" class="whc-subtitle">{esc(place['summary'])}</p>
<p class="whc-note">{esc(place['span'])} · Based on a specific <a href="{esc(place['source'])}" target="_blank" rel="noopener noreferrer">UNESCO World Heritage record</a>. Original paraphrases, not a complete history. No data requests by this tool; source links open only if selected.</p>
<div class="whc-layout"><aside class="whc-sidebar" aria-label="Chapter navigation"><label for="{slug}-theme">Theme</label><select id="{slug}-theme">{options}</select><label for="{slug}-search">Search within these chapters</label><input id="{slug}-search" type="search" placeholder="Try trade, buildings, memory…" autocomplete="off"><div id="{slug}-chapters" class="whc-chapters"></div><p id="{slug}-no-results" hidden>No matching chapters.</p></aside>
<div class="whc-main"><p id="{slug}-progress" class="whc-kicker" role="status" aria-live="polite"></p><div id="{slug}-detail" class="whc-detail" aria-live="polite"></div><div class="whc-controls"><button id="{slug}-previous" type="button">← Previous</button><button id="{slug}-next" type="button">Next →</button></div></div></div>
<section class="whc-quiz" aria-labelledby="{slug}-quiz-heading"><h3 id="{slug}-quiz-heading">Check one idea</h3><p>{esc(quiz[0])}</p><div id="{slug}-choices" class="whc-choices"></div><p id="{slug}-feedback" class="whc-note" role="status" aria-live="polite">Choose an answer, then follow its explanation back to the source.</p></section>
<p class="whc-path"><strong>A way through:</strong> Read the eight chapters, then {"open the three longer readings and " if slug in DEPTH else ""}compare two specific places below. Start with the claim, inspect its evidence, and check what the source cannot establish.</p>
<details><summary>Read all {len(chapters)} chapters without the interactive controls</summary>{all_chapters}</details>
{readings(place)}
{comparison(place)}
<details><summary>Continue through other world histories</summary><nav class="whc-more" aria-label="Other history explorers">{others}</nav></details>
<p class="whc-note">A World Heritage property is a selective view, not the whole past of a country or community. Dates may be approximate; heritage descriptions can reflect the priorities of their authors. Consult local and specialist histories too.</p>
<script>\n{js}\n</script></section>
'''

def main():
    assert len(PLACES)==16 and len(set(p['slug'] for p in PLACES))==16
    for p in PLACES:
        assert len(p['chapters'])==8 and all(len(c)==6 and all(c) for c in p['chapters'])
        assert p['source'].startswith('https://whc.unesco.org/en/list/') and p['slug'] in QUIZZES
    assert len(DEPTH)==16 and all(len(v)==3 for v in DEPTH.values())
    assert all(slug in {p['slug'] for p in PLACES} for slug in DEPTH)
    assert all(len(r) in (5,6) and len(r[2].split()) >= 105 for v in DEPTH.values() for r in v)
    allowed_extra_sources = {
        'https://taospueblo.com/about/',
        'https://press-files.anu.edu.au/downloads/press/n2540/html/ch12.xhtml?page=21',
        'https://press-files.anu.edu.au/downloads/press/p223681/pdf/ch022.pdf',
        'https://www.afd.fr/en/actualites/promoting-benins-heritage-tourism-biggest-cultural-project-ever-financed-afd',
        'https://whc.unesco.org/en/news/1147',
        'https://whc.unesco.org/en/news/1899',
        'https://whc.unesco.org/en/qhapaqnan/',
        'https://www.luebeck.de/de/rathaus/verwaltung/stadtplanung/altstadt/altstadt',
        'https://aapravasi.govmu.org/aapravasi/?page_id=6',
        'https://whc.unesco.org/en/news/1330',
        'https://www.gov.br/iphan/pt-br/assuntos/noticias/iphan-reinstitui-comite-gestor-do-sitio-arqueologico-cais-do-valongo',
        'https://mayibuye.robben-island.org.za/explore/explore-cat-19',
    }
    assert {r[5][1] for v in DEPTH.values() for r in v if len(r)==6} == allowed_extra_sources
    assert len(CONNECTIONS)==8 and len({c[x] for c in CONNECTIONS for x in ('a','b')})==16
    assert all(len(p['chapters'])>c[i] >= 0 for c in CONNECTIONS for p,i in ((next(p for p in PLACES if p['slug']==c['a']),'ai'),(next(p for p in PLACES if p['slug']==c['b']),'bi')))
    OUT.mkdir(parents=True,exist_ok=True)
    engine=(ROOT/'scripts/world-history-chapters-engine.js').read_text()
    for p in PLACES: (OUT/(p['slug']+'.html')).write_text(render(p,engine),encoding='utf8')
    print(f'world histories: {len(PLACES)} tools, {sum(len(p["chapters"]) for p in PLACES)} source-linked chapters')
if __name__=='__main__':main()
