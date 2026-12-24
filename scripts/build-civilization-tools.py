#!/usr/bin/env python3
"""Generate sourced, evidence-conscious ancient-civilization learning tools."""
from pathlib import Path
import html, json, sys
ROOT=Path(__file__).resolve().parent.parent
SOURCES=[
 ('UNESCO · Archaeological Ruins at Moenjodaro','https://whc.unesco.org/en/list/138/'),
 ('The Met · The Land of Nubia','https://www.metmuseum.org/essays/nubia'),
 ('Smarthistory · The Kingdom of Kush in ancient Nubia','https://smarthistory.org/kingdom-kush-nubia-intro/'),
 ('UNESCO · Sacred City of Caral-Supe','https://whc.unesco.org/en/list/1269/'),
 ('The Met · Olmec Art','https://www.metmuseum.org/toah/hd/olmc/hd_olmc.htm'),
 ('The Met · Lapita Pottery','https://www.metmuseum.org/essays/lapita-pottery-ca-1500-500-b-c'),
 ('UNESCO · Jomon Prehistoric Sites in Northern Japan','https://whc.unesco.org/en/list/1632/'),
 ('Oxford Research Encyclopedia · Archaeology of Nok Culture in Nigeria','https://oxfordre.com/africanhistory/display/10.1093/acrefore/9780190277734.001.0001/acrefore-9780190277734-e-1380'),
 ('UNESCO · Tiwanaku: Spiritual and Political Centre','https://whc.unesco.org/en/list/567/'),
 ('UNESCO · Qal’at al-Bahrain, Ancient Harbour and Capital of Dilmun','https://whc.unesco.org/en/list/1192/'),
 ('The Met · Monumental Architecture of the Aksumite Empire','https://www.metmuseum.org/essays/monumental-architecture-and-stelae-of-the-aksumite-empire'),
]
TOOLS=[
('indus-city-and-water-systems-explorer','Indus City & Water Systems Explorer','Explore urban features at Indus cities while separating observed remains from broad claims about society.','Indus urban archaeology',[0],{
'Baked-brick streets':('Planned streets and baked-brick architecture are prominent at Mohenjo-daro. Compare excavated urban fabric rather than assuming every Indus settlement had the same plan.','Archaeological remains support urban planning; social organization is interpreted, not directly read from a surviving royal archive.'),
'Wells and drainage':('Wells, bathing spaces and drains are part of the documented built environment at Mohenjo-daro. Their distribution invites questions about water access and maintenance.','A feature’s function is inferred from form, location and context; avoid calling every installation a modern equivalent.'),
'What is unknown':('The Indus script remains undeciphered. The identities of rulers, institutions and political structures cannot be confidently reconstructed from a short seal text as if it were translated.','Do not treat proposed decipherments or claims of a known language as settled consensus.')},),
('kush-nubia-kingdoms-and-chronology','Kush & Nubia Kingdoms and Chronology','Follow Nubian histories as more than a side story to Egypt, with regional exchange, sovereignty and distinct evidence.','Nubia and Kush',[1,2],{
'Kerma':('Kerma was a major Nubian kingdom and urban centre; its material culture and political history are not simply an Egyptian provincial chapter.','Egyptian textual sources can be partial; archaeology supplies evidence from Nubian contexts.'),
'Napatan Kush':('Kushite rulers based in Nubia expanded north and ruled Egypt as its Twenty-fifth Dynasty. The relationship involved Nubian agency and Egyptian royal traditions.','Use “Kushite” and period context; do not frame the dynasty as an external footnote.'),
'Meroë':('Meroë became an important Kushite centre. Meroitic writing can be read phonetically to a degree, but the language is not fully understood.','The written record has limits; archaeology and regional sources remain essential.')},),
('caral-supe-monument-and-community-explorer','Caral-Supe Monument & Community Explorer','Examine the urban landscape and evidence at Caral without turning debated explanations into certainty.','Caral-Supe',[3],{
'Platform mounds':('Caral includes large platform mounds built within a planned settlement landscape in Peru’s Supe Valley.','UNESCO reports development broadly within 3000–1800 BCE; specific phases and interpretations continue to be refined.'),
'Sunken circular courts':('Sunken circular courts and monumental architecture are documented elements of the site. Their setting supports discussion of gathering and ceremonial activity.','Architecture suggests function but cannot by itself recover every ritual or political meaning.'),
'Quipu claim':('A knotted cord found at Caral has been discussed as a possible early information device. Avoid claiming that it is certainly a fully developed Inca-style quipu system.','The find and its interpretation need to be stated cautiously; distinguish object evidence from later analogy.')},),
('olmec-monuments-and-interpretation-lab','Olmec Monuments & Interpretation Lab','Investigate Olmec centres, sculpture and interpretation without treating “mother culture” as a settled label.','Olmec evidence',[4],{
'Colossal heads':('Olmec colossal heads are monumental portraits carved from basalt transported over substantial distances. Individual features and headdresses matter.','Identities and exact political roles are not securely known; avoid assigning names without evidence.'),
'San Lorenzo and La Venta':('San Lorenzo and La Venta were important centres in different phases. A single timeless “Olmec capital” erases regional and chronological change.','The Met dates major cultural florescence broadly to 1200–400 BCE; site sequences vary.'),
'Writing and uncertainty':('A small number of signs and inscriptions are associated with Olmec contexts, but the evidence does not support a simple fully deciphered Olmec writing system.','Avoid presenting disputed “mother script” claims as settled.')},),
('lapita-pacific-voyaging-and-pottery','Lapita Pacific Voyaging & Pottery Explorer','Explore Lapita ceramics and settlement expansion as a major Pacific history, not merely a prelude to later empires.','Lapita',[5],{
'Pottery patterns':('Lapita ceramics are known for stamped geometric patterns made with toothed tools; motifs and vessel forms are archaeological evidence for shared practices.','Shared material styles do not prove every community had the same identity or political organization.'),
'Voyaging':('Lapita settlements expanded east through island Melanesia toward Remote Oceania, reaching Tonga and Samoa around the first millennium BCE.','Chronologies are approximate and island-by-island; distinguish archaeological dates from later oral histories.'),
'Living connections':('The Met notes links between Lapita ancestors and contemporary Pacific cultures. These are living peoples and histories, not vanished curiosities.','Use respectful, specific names for communities and avoid treating cultural continuity as uniform.')},),
('jomon-sedentary-life-and-ceramics','Jōmon Sedentary Life & Ceramics Explorer','Explore long-term hunter-fisher-gatherer communities in Japan and avoid assuming pottery means farming.','Jōmon Japan',[6],{
'Cord-marked pottery':('Jōmon means “cord pattern,” referring to characteristic impressions on pottery. Pottery appears within a very long prehistoric sequence.','Ceramics alone do not establish agriculture or a single uniform society.'),
'Sedentary communities':('UNESCO describes Jōmon communities as sedentary hunter-fisher-gatherers who adapted to varied local environments over millennia.','Settlement patterns changed across time and place; no single Jōmon lifestyle fits the whole archipelago.'),
'Ritual places':('Burials, earthworks and stone circles contribute to evidence for Jōmon spiritual life and community practices.','Interpretations of ritual meaning remain contextual; distinguish UNESCO’s site criteria from direct testimony.')},),
('nok-terracotta-archaeology-context-lab','Nok Terracotta Archaeology & Context Lab','Study Nok terracottas and ironworking in central Nigeria while foregrounding chronology and archaeological context.','Nok Nigeria',[7],{
'Terracotta figures':('Nok terracottas include striking human figures, often preserved as fragments. Their find contexts are vital to interpretation.','Many sculptures came from disturbed contexts or illicit digging; avoid confident claims about original use.'),
'Chronology':('Research has revised the chronology: Oxford’s overview discusses an early Nok phase from around 1500 BCE, with figurines appearing later in the sequence.','Older summaries often give narrower dates; cite the chronology used and its evidence.'),
'Ironworking':('Furnace remains and associated materials at sites such as Taruga inform discussions of iron production in the region.','The timing and development of early ironworking in Africa are debated; avoid “first ever” claims.')},),
('tiwanaku-andean-landscape-explorer','Tiwanaku Andean Landscape Explorer','Explore the high-altitude city, monumental spaces and agricultural systems of Tiwanaku.','Tiwanaku',[8],{
'Civic-ceremonial centre':('Tiwanaku’s monumental stone architecture includes the Akapana, Kalasasaya and semi-subterranean temple. The surviving site is part of a larger settlement landscape.','UNESCO describes its apogee around 500–900 CE; reconstructions and monument functions require care.'),
'Raised fields':('Raised-field agriculture and water management are documented around the Titicaca basin and help explain adaptation to high-altitude conditions.','Agricultural systems varied by location and time; do not assume one uniform imperial system.'),
'Influence and power':('Tiwanaku material and cultural influence reached across parts of the southern Andes. “Empire” is one framing; mechanisms of influence remain a research question.','Separate the existence of wide connections from claims about direct territorial control.')},),
('dilmun-trade-and-archaeological-layers','Dilmun Trade & Archaeological Layers Explorer','Investigate Bahrain’s Qal’at al-Bahrain as a long-lived harbour and capital within regional trade networks.','Dilmun Bahrain',[9],{
'Tell layers':('Qal’at al-Bahrain is a tell built through successive occupations, with evidence spanning many centuries. It is more than the Portuguese fort visible above it.','UNESCO describes continuous occupation from about 2300 BCE to the sixteenth century CE.'),
'Harbour links':('The site connects Dilmun’s role in trade between Mesopotamia, the Indus region and surrounding areas to archaeological evidence at a real port landscape.','Trade references and excavated remains illuminate different parts of the story; neither alone gives a complete account.'),
'Dilmun in texts':('Dilmun appears in Mesopotamian written sources, while archaeology at Bahrain supplies local evidence and a longer settlement sequence.','Do not let references in neighbouring states stand in for Dilmun’s own communities.')},),
('aksumite-kingdom-trade-and-monuments','Aksumite Kingdom Trade & Monuments Explorer','Explore Aksum as an African state connected to Red Sea and wider trade, with monuments and historical continuities.','Aksum Ethiopia',[10],{
'Stelae':('Aksumite stelae and royal tombs are monumental evidence for political authority, craftsmanship and burial practices.','The UNESCO site dates major remains across the first to thirteenth centuries CE; individual monuments have their own histories.'),
'Red Sea trade':('Aksum occupied a strategic position linking African highlands, the Red Sea and wider commercial networks.','Trade routes changed over time; avoid reducing Aksum to a single commodity or external influence.'),
'Return of the obelisk':('The large stela removed during Italian occupation was returned from Rome and re-erected at Aksum in 2008. Its modern history is part of the site’s story.','Discuss removal and restitution accurately; avoid treating colonial-era displacement as neutral collecting.')},),
]
def render(t):
 slug,title,desc,label,refs,entries=t
 options=''.join(f'<option value="{html.escape(k,quote=True)}">{html.escape(k)}</option>' for k in entries)
 links=''.join(f'<li><a href="{SOURCES[i][1]}" target="_blank" rel="noopener noreferrer">{html.escape(SOURCES[i][0])}</a></li>' for i in refs)
 payload=html.escape(json.dumps({k:{'title':k,'body':v[0],'note':v[1]} for k,v in entries.items()},ensure_ascii=False,separators=(',',':')),quote=True)
 return f'''<!-- added: 2026-12-18 -->
<section class="civilization-tool" data-civilization-tool="{html.escape(label)}" data-entries="{payload}" aria-labelledby="cv-title-{slug}">
<h2 id="cv-title-{slug}">🌍 {title}</h2><p class="small" style="color:var(--text-secondary);margin:0 0 14px">{desc}</p>
<label for="cv-topic-{slug}">Choose an evidence topic</label><select id="cv-topic-{slug}" name="topic">{options}</select>
<div class="civilization-result" data-result aria-live="polite" aria-atomic="true"></div>
<details class="civilization-sources"><summary>Sources and interpretation notes</summary><p>This learning tool summarizes selected archaeological and institutional sources. Chronologies are approximate. Archaeological interpretation is not the same as direct written testimony, and present-day communities and scholarship matter.</p><ul>{links}</ul><p>Questions stay in this page; nothing is submitted.</p></details></section>
<style>.civilization-tool{{max-width:900px;margin:auto;padding:12px;color:var(--text,#ddd)}}.civilization-tool h2{{color:var(--accent,#7dd3fc);line-height:1.25}}.civilization-tool label{{display:block;margin:12px 0 6px;color:var(--text-secondary,#aaa)}}.civilization-tool select{{width:100%;max-width:520px;padding:10px;border:1px solid #667;border-radius:8px;background:#111;color:inherit;font:inherit}}.civilization-result{{margin-top:14px;padding:14px;border:1px solid #557080;border-radius:10px;min-height:140px}}.civilization-result h3{{margin:0 0 8px;color:var(--accent,#7dd3fc);font-size:1rem}}.civilization-result p{{line-height:1.6;margin:7px 0}}.evidence-note{{color:var(--text-secondary,#aaa);font-size:.9rem}}.civilization-sources{{margin-top:14px;padding:12px;border:1px solid #555;border-radius:8px;font-size:.85rem;color:var(--text-secondary,#aaa)}}.civilization-sources summary{{cursor:pointer;color:var(--text,#ddd);font-weight:700}}.civilization-sources li{{margin:6px 0;overflow-wrap:anywhere}}.civilization-sources a{{color:var(--accent,#7dd3fc)}}</style>
<script>\n{(ROOT/'scripts/civilizations-engine.js').read_text()}\n</script>'''
def main():
 check='--check' in sys.argv; drift=[]
 for t in TOOLS:
  p=ROOT/'cards'/(t[0]+'.html'); data=render(t)
  if check:
   if not p.exists() or p.read_text()!=data:drift.append(p.name)
  else:p.write_text(data)
 if drift:print('Civilization tool drift: '+', '.join(drift),file=sys.stderr);return 1
 print(('Civilization cards OK' if check else 'Civilization cards generated')+f' — {len(TOOLS)} tools');return 0
if __name__=='__main__':raise SystemExit(main())
