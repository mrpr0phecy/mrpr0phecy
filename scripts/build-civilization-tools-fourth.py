#!/usr/bin/env python3
"""Generate ten new source-grounded explorers for ancient societies and networks."""
from pathlib import Path
import html,json,sys
ROOT=Path(__file__).resolve().parent.parent
SOURCES=[
('Smithsonian National Museum of Asian Art · The Sogdians','https://asia.si.edu/whats-on/blog/posts/the-sogdians-influencers-on-the-silk-roads/'),
('The Met · Kushan Empire','https://www.metmuseum.org/essays/kushan-empire-ca-second-century-b-c-third-century-a-d'),
('The Met · Urartu','https://www.metmuseum.org/toah/hd/urar/hd_urar.htm'),
('The Met · Moche Decorated Ceramics','https://www.metmuseum.org/essays/moche-decorated-ceramics'),
('The Met · Mimbres Bowl','https://www.metmuseum.org/art/collection/search/310575'),
('Oxford · Foggaras and the Garamantes','https://www.classics.ox.ac.uk/node/2758756'),
('Max Planck Society · Xiongnu elite cemeteries','https://www.mpg.de/20098860/0403-evan-mongolia-s-first-nomadic-empire-150495-x'),
('UNESCO · Cahokia Mounds State Historic Site','https://whc.unesco.org/en/list/198/'),
('UNESCO · Archaeological Ruins of Liangzhu City','https://whc.unesco.org/en/decisions/7372/'),
('The Met · Scythian Art and Cultural Interactions','https://www.metmuseum.org/essays/scythian-art'),
]
TOOLS=[
('sogdian-silk-road-merchant-network-explorer','Sogdian Silk Road Merchant Network Explorer','Explore Sogdian communities and movement of goods, ideas and letters across Eurasia without imagining a single Sogdian empire.','Sogdian networks',[0],{
'Ancient letters':('Early fourth-century Sogdian letters written by merchants and family members in western China document commercial and personal concerns.','The Smithsonian exhibition notes these are exceptional surviving documents, not a full record of every trader or community.'),
'Diaspora communities':('Sogdian communities lived in distant towns along routes connecting Central Asia with China and other regions.','A merchant diaspora operated across varied political territories; it was not one state controlling a fixed Silk Road.'),
'Ideas and material culture':('Sogdians participated in exchange that carried not only goods but religious practices, art and language.','Objects and texts show contact; they do not make the Silk Road a single route or imply identical beliefs everywhere.')}),
('kushan-gandhara-crossroads-explorer','Kushan & Gandhara Crossroads Explorer','Explore Kushan political reach, religious patronage and visual culture across Central and South Asia.','Kushan / Gandhara',[1],{
'Empire and chronology':('The Met presents the Kushans as a dynasty whose power linked areas of Central Asia and northern India.','Dates and borders vary across rulers and scholarly chronologies; do not map the maximum extent onto every reign.'),
'Gandhara connections':('Gandhara’s location connected mountain routes, urban centres and trade networks.','Regional identities and artistic traditions were diverse, not simply a mixture of “East” and “West.”'),
'Religion and art':('Kushan-period art and coinage reflect patronage across religious and cultural settings.','Avoid assuming one uniform religion or reading every image as proof of state policy.')}),
('urartu-citadels-and-water-engineering','Urartu Citadels & Water Engineering Explorer','Explore Urartian statecraft through fortified centres, inscriptions and hydraulic works in the Armenian Highlands.','Urartu / Biainili',[2],{
'Biainili and Urartu':('Urartu is the name used by Assyrian sources; the kingdom’s own inscriptions use Biainili.','Names come from different historical viewpoints; keep the source and naming context visible.'),
'Canals and inscriptions':('Royal inscriptions record construction projects such as canals, while archaeological remains show engineering in the landscape.','Royal inscriptions present rulers’ claims; pair them with physical evidence and current research.'),
'Citadel urbanism':('Fortified highland centres included administrative, religious and residential functions.','Calling every fortress a military-only structure misses evidence for planned urban use.')}),
('moche-ceramics-and-context-lab','Moche Ceramics & Context Lab','Investigate Moche vessels as art, ritual objects and sometimes household goods—without assuming every object had one use.','Moche / Peru',[3],{
'Vessel forms':('Moche potters produced stirrup-spout bottles, portrait vessels and complex painted or modeled forms.','The Met notes production and style varied across time and place within the North Coast.'),
'Use and reuse':('Evidence from household contexts and use-wear complicates the older idea that decorated vessels were exclusively funerary.','A vessel’s burial context is important but does not necessarily reveal its full use-life.'),
'Political organization':('Moche centres shared cultural traits, but scholars debate the precise political organization.','Do not collapse regional centres into one uncontested centralized empire.')}),
('mimbres-imagery-and-burial-ceramics','Mimbres Imagery & Burial Ceramics Explorer','Explore Mimbres painted bowls through visual motifs, archaeological context and the limits of interpretation.','Mimbres / New Mexico',[4],{
'Black-on-white imagery':('Mimbres bowls are known for painted figures, animals and geometric patterns, often in black on a light ground.','A striking image may be distinctive without revealing a single agreed narrative or belief.'),
'Burial placement':('Many bowls were placed over the face of the deceased in subfloor burials.','Funerary use is significant, but bowls and images should not be treated as transparent explanations of Mimbres life.'),
'Period and place':('The Met dates its example to the ninth through twelfth centuries and identifies it with Mimbres culture in New Mexico.','Avoid applying one object’s date or style to every community across the region.')}),
('garamantes-foggara-water-landscape','Garamantes Foggara Water Landscape Explorer','Explore underground water channels, oasis agriculture and settlement in ancient Fazzan, while treating causes of political change cautiously.','Garamantes / Fazzan',[5],{
'Foggara channels':('Oxford researchers describe underground channels that tapped groundwater and carried it by gravity toward cultivated areas.','Systems accumulated over time; not every channel was built or used simultaneously.'),
'Settlement and engineering':('Water infrastructure supported oasis communities and is linked to changing patterns of settlement and political organization.','Complex engineering does not alone prove a single centralized state built or managed every channel.'),
'Water and change':('Researchers examine water-table change as one factor in Garamantian history.','Avoid presenting resource depletion as the sole proven explanation for political transformation.')}),
('xiongnu-elite-women-and-frontier-networks','Xiongnu Elite Women & Frontier Networks Explorer','Explore genetic and burial evidence for elite women’s roles in Xiongnu frontier alliances and steppe politics.','Xiongnu / Inner Asia',[6],{
'Elite cemeteries':('Genetic analysis and archaeological context at two cemeteries reveal status differences and substantial diversity.','These burials sample particular communities and social ranks; they are not a demographic census of the empire.'),
'Women and power':('The research found elite monumental tombs at one cemetery built for women, with evidence suggesting important frontier roles.','The authors interpret evidence for political agency; do not turn this into a claim that all Xiongnu women held equal power.'),
'Connected empire':('Burial goods and ancestry patterns illuminate a multiethnic polity connected across Inner Asia.','Genetic ancestry is not the same as language, cultural identity or political allegiance.')}),
('cahokia-mounds-and-mississippian-city','Cahokia Mounds & Mississippian City Explorer','Explore Cahokia as a major Indigenous urban centre through mounds, public spaces and settlement organization.','Cahokia / Mississippi Valley',[7],{
'Monks Mound':('Monks Mound dominates a landscape that included many earthworks and specialized activity areas.','The UNESCO property preserves a central area; the historic settlement extended beyond the currently protected core.'),
'Woodhenge and alignments':('A circle of wooden posts is associated with observing solar cycles and seasonal timing.','Archaeological interpretation is based on post patterns and alignments; avoid treating every ceremonial meaning as known.'),
'Urban life':('Cahokia was a large Mississippian centre with residential, public and specialized activity areas.','Population estimates and reasons for change are debated; avoid a simplistic sudden-vanishing narrative.')}),
('liangzhu-city-rice-and-water-system','Liangzhu City Rice & Water System Explorer','Explore a Late Neolithic Yangtze regional state through rice agriculture, hydraulic works and differentiated burials.','Liangzhu / Yangtze',[8],{
'City and chronology':('UNESCO dates the Liangzhu city site to approximately 3300–2300 BCE within a broader cultural landscape.','The bar’s city-site dates are not the entire history of all Liangzhu communities.'),
'Water conservancy':('A complex system of dams and water-management features formed part of the city’s landscape.','Infrastructure required coordinated work, but specific governance mechanisms are interpretations.'),
'Jade and burial':('Jade objects and socially differentiated cemeteries provide evidence for material culture and hierarchy.','Burial assemblages document selected mortuary practices, not the full range of everyday beliefs.')}),
('scythian-animal-art-and-contact-explorer','Scythian Animal Art & Contact Explorer','Explore mobile steppe cultures through archaeological objects and interactions with settled societies.','Scythian / Eurasian steppe',[9],{
'Many peoples, not one state':('“Scythians” is a broad term applied to varied groups across a large region; they were not one unified empire.','The Met emphasizes differences among groups and the limits of applying one label across all places and centuries.'),
'Animal-style art':('Portable objects show animal imagery, sometimes combining real and fantastic forms.','Art styles travelled and changed through contact; visual similarity does not automatically identify an object’s maker.'),
'Written sources and archaeology':('Much surviving written testimony comes from neighbouring settled societies, alongside archaeological evidence from burials and objects.','External accounts may carry bias; read them alongside local material evidence and its context.')}),
]
def render(t):
 slug,title,desc,label,refs,entries=t
 options=''.join(f'<option>{html.escape(k)}</option>' for k in entries)
 payload=html.escape(json.dumps({k:{'title':k,'body':v[0],'note':v[1]} for k,v in entries.items()},ensure_ascii=False,separators=(',',':')),quote=True)
 links=''.join(f'<li><a href="{SOURCES[i][1]}" target="_blank" rel="noopener noreferrer">{html.escape(SOURCES[i][0])}</a></li>' for i in refs)
 engine=(ROOT/'scripts/civilizations-engine.js').read_text()
 return f'''<!-- added: 2026-12-18 -->
<section class="civilization-tool" data-civilization-tool="{label}" data-entries="{payload}" aria-labelledby="fourth-title-{slug}">
<h2 id="fourth-title-{slug}">✦ {title}</h2><p class="small" style="color:var(--text-secondary);margin:0 0 14px">{desc}</p><label for="fourth-topic-{slug}">Choose an evidence lens</label><select id="fourth-topic-{slug}" name="topic">{options}</select><div class="civilization-result" data-result aria-live="polite" aria-atomic="true"></div>
<details class="civilization-sources"><summary>Sources and interpretation notes</summary><p>Source-linked learning overview. Timelines, names and social categories are specific to the cited research; archaeological evidence can support more than one interpretation.</p><ul>{links}</ul><p>These summaries are not translations of primary records or substitutes for local and specialist scholarship.</p></details></section>
<style>.civilization-tool{{max-width:900px;margin:auto;padding:14px;color:var(--text,#ddd);border-radius:16px;background:radial-gradient(ellipse at 95% 0%,#17414877,transparent 48%),linear-gradient(145deg,#101b29,#0d202b);border:1px solid #3b5663}}.civilization-tool h2{{color:#e7bd79;line-height:1.25}}.civilization-tool label{{display:block;margin:12px 0 6px;color:var(--text-secondary,#aaa)}}.civilization-tool select{{width:100%;max-width:520px;padding:10px 12px;border:1px solid #667;border-radius:9px;background:#111d29;color:inherit;font:inherit}}.civilization-result{{margin-top:14px;padding:16px;border:1px solid #557080;border-radius:12px;min-height:145px;background:linear-gradient(145deg,#132d39,#111b29);box-shadow:inset 0 1px #ffffff08}}.civilization-result h3{{margin:0 0 9px;color:#86ddd2;font-size:1rem}}.civilization-result p{{line-height:1.65;margin:8px 0}}.evidence-note{{padding-top:8px;border-top:1px solid #ffffff1a;color:var(--text-secondary,#aaa);font-size:.9rem}}.civilization-sources{{margin-top:14px;padding:12px;border:1px solid #4b5d68;border-radius:9px;font-size:.85rem;color:var(--text-secondary,#aaa)}}.civilization-sources summary{{cursor:pointer;color:var(--text,#ddd);font-weight:700}}.civilization-sources li{{margin:6px 0;overflow-wrap:anywhere}}.civilization-sources a{{color:#86ddd2}}</style>
<script>\n{engine}\n</script>'''
def main():
 check='--check' in sys.argv;drift=[]
 for t in TOOLS:
  p=ROOT/'cards'/(t[0]+'.html');content=render(t)
  if check:
   if not p.exists() or p.read_text()!=content:drift.append(p.name)
  else:p.write_text(content)
 if drift:print('More civilization cards stale: '+', '.join(drift),file=sys.stderr);return 1
 print(('More civilization cards OK' if check else 'More civilization cards generated')+f' — {len(TOOLS)} tools');return 0
if __name__=='__main__':raise SystemExit(main())
