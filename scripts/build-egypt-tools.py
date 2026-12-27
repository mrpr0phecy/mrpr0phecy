#!/usr/bin/env python3
"""Deterministically generate the ten sourced Egyptian history learning cards."""
from pathlib import Path
import re, sys
ROOT=Path(__file__).resolve().parent.parent
ENGINE=(ROOT/'scripts/egypt-tools-engine.js').read_text()
TOOLS=[
('ancient-egypt-period-range-explorer','Ancient Egypt Period Range Explorer','Compare broad periods with explicit date uncertainty.','chronology',['Early Dynastic','Old Kingdom','Middle Kingdom','New Kingdom','Late Period'],[0]),
('egyptian-hieroglyph-reading-principles-lab','Egyptian Hieroglyph Reading Principles Lab','Learn sign orientation and roles; do not treat this as inscription translation.','hieroglyphs',['Direction','Sign roles','Caution'],[1,2]),
('egyptian-royal-titulary-explorer','Egyptian Royal Titulary Explorer','Explore elements of royal titulary and distinguish throne and birth names from other royal names.','titulary',['Horus','Two Ladies','Throne name','Birth name'],[1,2]),
('egyptian-pharaoh-context-card-builder','Egyptian Pharaoh Context Card Builder','Create a ruler context card while noting contested interpretations.','royalty',['Hatshepsut','Akhenaten','Ramesses II','CleopatraVII'],[1,2]),
('egyptian-royal-women-context-explorer','Egyptian Royal Women Context Explorer','Compare the roles and evidence for royal women across distinct periods.','women',['Hatshepsut','Nefertiti','Nefertari','Ahmose-Nefertari'],[1,2]),
('egyptian-magic-and-protection-context-lab','Egyptian Magic and Protection Context Lab','Explore magic, healing and protection as historically situated practices, not fantasy tropes.','magic',['Protection','Healing','Afterlife'],[3,4]),
('egyptian-funerary-texts-through-time','Egyptian Funerary Texts Through Time','Distinguish Pyramid Texts, Coffin Texts and Book of the Dead traditions.','text',['Pyramid Texts','Coffin Texts','Book of the Dead'],[5,6]),
('rosetta-stone-decipherment-timeline','Rosetta Stone Decipherment Timeline','Trace the decree and decipherment milestones without simplifying the collaborative scholarship.','stone',['Before 196 BCE','1799–1822','Three scripts'],[7]),
('egyptian-afterlife-beliefs-evidence-explorer','Egyptian Afterlife Beliefs & Evidence Explorer','Interpret funerary imagery and concepts with context and caution about modern simplifications.','afterlife',['Heart and feather','Akh and ba','Tomb goods'],[5,6]),
('egyptian-pyramid-sites-comparison','Egyptian Pyramid Sites Comparison','Compare Giza, Saqqara and Dahshur as distinct archaeological landscapes.','pyramids',['Giza','Saqqara','Dahshur'],[8,9]),
]
SOURCES=[
('The Met · List of Rulers of Ancient Egypt and Nubia','https://www.metmuseum.org/toah/hd/phar/hd_phar.htm'),
('The Met · The Origins of Writing','https://www.metmuseum.org/essays/the-origins-of-writing'),
('The Met · Kings and Queens of Egypt','https://www.metmuseum.org/toah/hd/kqae/hd_kqae.htm'),
('The Met · Statue of the Goddess Sakhmet','https://www.metmuseum.org/art/collection/search/544485'),
('The Met · Wedjat Eye Amulet (23.2.68)','https://www.metmuseum.org/art/collection/search/547767'),
('The Met · Egyptian Book of the Dead exhibition','https://www.metmuseum.org/exhibitions/listings/2010/book-of-the-dead'),
('The British Museum · Book of the Dead of Hunefer','https://www.britishmuseum.org/collection/object/Y_EA9901-3'),
('British Museum · Rosetta Stone','https://www.britishmuseum.org/collection/object/Y_EA24'),
('The Met · Egypt in the Old Kingdom','https://www.metmuseum.org/essays/egypt-in-the-old-kingdom-ca-2649-2150-b-c'),
('The Met · Pyramid Complex of Senwosret III at Dahshur','https://www.metmuseum.org/essays/the-temples-of-senwosret-iii-at-dahshur'),
]
def render(t):
 slug,title,desc,mode,opts,refs=t
 options=''.join(f'<option>{o}</option>' for o in opts)
 refs_html=''.join(f'<li><a href="{SOURCES[i][1]}" target="_blank" rel="noopener noreferrer">{SOURCES[i][0]}</a></li>' for i in refs)
 return f'''<!-- added: 2026-12-18 -->
<section class="egypt-tool" data-egypt-tool="{mode}" aria-labelledby="egypt-title-{slug}">
<h2 id="egypt-title-{slug}">𓂀 {title}</h2><p class="small" style="color:var(--text-secondary);margin:0 0 14px">{desc}</p>
<form onsubmit="event.preventDefault()"><label for="egypt-topic-{slug}">Choose a topic</label><select id="egypt-topic-{slug}" name="topic">{options}</select><div class="egypt-result" data-result aria-live="polite" aria-atomic="true"></div></form>
<details class="egypt-sources"><summary>Sources and limits</summary><p>Educational overview, not a translation, primary source or specialist chronology. Dates and interpretations can vary; consult the linked museum and scholarly resources.</p><ul>{refs_html}</ul></details></section>
<style>.egypt-tool{{max-width:900px;margin:auto;padding:12px;color:var(--text,#ddd)}}.egypt-tool h2{{color:var(--accent,#d6b46a)}}.egypt-tool label{{display:block;margin:12px 0 5px}}.egypt-tool select{{width:100%;max-width:500px;padding:10px;border-radius:8px;background:#111;color:inherit;border:1px solid #666;font:inherit}}.egypt-result{{margin-top:14px;padding:14px;border:1px solid #71633e;border-radius:10px;min-height:105px}}.egypt-result h3{{margin:0 0 8px;color:var(--accent,#d6b46a);font-size:1rem}}.egypt-result p{{line-height:1.6;margin:0}}.egypt-sources{{margin-top:14px;padding:12px;border:1px solid #555;border-radius:8px;font-size:.85rem}}.egypt-sources summary{{cursor:pointer}}.egypt-sources li{{margin:6px 0;overflow-wrap:anywhere}}.egypt-sources a{{color:var(--accent,#d6b46a)}}</style>
<script>\n{ENGINE}\n</script>'''
def main():
 check='--check' in sys.argv; drift=[]
 for t in TOOLS:
  p=ROOT/'cards'/(t[0]+'.html'); content=render(t)
  if check:
   if not p.exists() or p.read_text()!=content: drift.append(p.name)
  else:p.write_text(content)
 if drift: print('Egypt cards stale: '+', '.join(drift),file=sys.stderr);return 1
 print(('Egypt cards OK' if check else 'Egypt cards generated')+f' — {len(TOOLS)} tools');return 0
if __name__=='__main__':raise SystemExit(main())
