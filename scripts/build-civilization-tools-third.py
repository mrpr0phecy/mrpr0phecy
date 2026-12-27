#!/usr/bin/env python3
"""Generate ten further source-led explorers for underrepresented cultures."""
from pathlib import Path
import html,json,sys
ROOT=Path(__file__).resolve().parent.parent
SOURCES=[
('UNESCO · Pyu Ancient Cities','https://whc.unesco.org/en/list/1444/'),
('UNESCO · Gaya Tumuli','https://whc.unesco.org/en/list/1666/'),
('The Met · Andean Tunic, 400 BCE–1800 CE','https://www.metmuseum.org/exhibitions/listings/2011/the-andean-tunic-400-bce1800-ce'),
('The Met · Miniature Dongson Drum with Four Frogs','https://www.metmuseum.org/art/collection/search/39209'),
('The Met · Wari Imperial Art','https://www.metmuseum.org/essays/wari-imperial-art'),
('The Met · Art of the First Cities in the Third Millennium BCE','https://www.metmuseum.org/essays/art-of-the-first-cities-in-the-third-millennium-b-c'),
('Sage Reference · Chachapoya Indians','https://sk.sagepub.com/ency/edvol/anthropology/chpt/chachapoya-indians'),
('UNESCO · Precolumbian Chiefdom Settlements with Stone Spheres of the Diquís','https://whc.unesco.org/en/list/1453/'),
('UNESCO · Monumental Earthworks of Poverty Point','https://whc.unesco.org/en/list/1435/'),
('Nature · Lidar reveals pre-Hispanic low-density urbanism in the Bolivian Amazon','https://www.nature.com/articles/s41586-022-04780-4'),
]
TOOLS=[
('pyu-ancient-cities-and-water-management','Pyu Ancient Cities & Water Management Explorer','Explore Myanmar’s Pyu cities through urban form, water engineering and a millennium-long archaeological sequence.','Pyu cities',[0],{
'City network':('Halin, Beikthano and Sri Ksetra were distinct walled cities within a wider Pyu urban system, not one city replicated three times.','The UNESCO property includes three sites; its description notes other Pyu centres are known but not all are part of the inscribed property.'),
'Water engineering':('Canals, tanks, moats and seasonal water features supported agriculture in the dry zone. Some parts of the landscape remain in use.','The evidence shows adaptation and engineering; avoid presenting one fixed system as identical at each site.'),
'Multi-faith evidence':('Buddhist monuments are prominent, while archaeological finds also document other religious traditions and connections.','Do not reduce Pyu society to a single belief or treat Buddhist sources as a complete record.')}),
('gaya-confederacy-tumuli-and-political-parity','Gaya Confederacy Tumuli & Political Parity Explorer','Use burial sites and grave goods to explore Gaya’s distinctive network of autonomous polities.','Gaya Confederacy',[1],{
'Seven cemeteries':('The UNESCO property includes seven cemetery sites associated with leaders of separate Gaya polities.','These sites are a selected serial property, not every Gaya community or burial ground.'),
'Political system':('UNESCO describes polities existing as autonomous political equals while sharing cultural commonalities.','This is an interpretation based on cemetery distribution, burial forms and grave goods—not a surviving constitution.'),
'Grave goods':('Pottery and iron objects help researchers examine shared practices, exchange and differences among Gaya centres.','Burials disproportionately represent the dead selected for formal commemoration; they are not a census of society.')}),
('paracas-textiles-and-funerary-context','Paracas Textiles & Funerary Context Explorer','Explore the technical and visual richness of ancient Peruvian textiles while attending to their burial contexts.','Paracas / Andes',[2],{
'Embroidery and color':('Paracas textiles include elaborate embroidered garments with carefully organized color and repeated motifs.','The Met’s exhibition describes a range of Andean textile traditions; keep culture and date attached to each object.'),
'Funerary bundles':('Textiles preserved in funerary bundles provide evidence for clothing, craft and mortuary practice.','Burial preservation creates an unusual evidence sample; it does not show ordinary daily dress for everyone.'),
'Continuity and change':('Later Nasca traditions have roots in coastal Paracas, but the traditions should not be collapsed into one culture.','Cultural continuity is not cultural sameness; regional chronology matters.')}),
('dong-son-bronze-drum-context-lab','Đông Sơn Bronze Drum Context Lab','Explore a famous Southeast Asian metalwork tradition while keeping a drum’s purpose open to evidence.','Đông Sơn / Vietnam',[3],{
'Casting and craft':('The Met dates its miniature four-frog drum to about 500 BCE–300 CE and identifies it with Dongson culture.','A museum object is one example; it does not stand for every drum or every community.'),
'Images on the drum':('The Met describes a starburst, concentric designs and processional imagery on related drums.','Visual motifs invite interpretation, but an image does not translate itself into a definite ritual story.'),
'Function remains uncertain':('The Met notes that drum function is unclear; proposed uses include warfare, regalia, funerary and ceremonial rites.','Keep multiple possibilities visible instead of presenting one purpose as settled.')}),
('wari-empire-textile-and-image-explorer','Wari Empire Textile & Image Explorer','Examine Wari political influence and textile art through museum objects and changing regional relationships.','Wari / Andes',[4],{
'Capital and reach':('Wari influence spread from a highland centre across parts of the southern coast and Andes during the first millennium CE.','“Empire” is a useful framework, but the mechanisms and unevenness of control require care.'),
'Tapestry tunics':('Wari weavers produced complex garments using cotton and camelid fibers, with color, repeated imagery and technically demanding weaving.','Museum collections preserve selected elite objects; do not mistake them for the full range of textiles worn.'),
'Wari and Tiwanaku':('Wari and Tiwanaku developed in overlapping periods and shared or adapted some visual and religious forms.','Similar motifs show interaction or shared visual worlds; they do not prove a single unified state.')}),
('bmac-oxus-interactions-and-chronology','BMAC / Oxus Interactions & Chronology Explorer','Explore Bronze Age Central Asian sites and exchange without forcing a debated label into a single neat civilization.','Central Asia / Oxus',[5],{
'Name and scope':('Bactria–Margiana Archaeological Complex and “Oxus civilization” are modern scholarly labels for a broad and varied archaeological phenomenon.','Researchers debate chronology, boundaries and whether the names fit the full distribution.'),
'Exchange corridor':('Objects and styles connect Central Asian communities with regions to the west and south, including the Indus and Iranian plateau.','Shared objects can signal exchange and movement; they do not by themselves define a single empire.'),
'What the evidence cannot say':('The archaeological record supports study of settlements, craft and exchange, but does not provide a complete indigenous written history.','Avoid confidently naming rulers, language or religious systems when the evidence does not establish them.')}),
('chachapoya-cloud-forest-archaeology-context','Chachapoya Cloud-Forest Archaeology Context Explorer','Explore northern Peru’s highland settlements and tombs while resisting romantic “lost tribe” framing.','Chachapoya / Peru',[6],{
'Settlement architecture':('Circular stone structures, terraces and ridge-top settlements are characteristic features in parts of the archaeological record.','A broad regional label covers diverse communities and changing periods.'),
'Cliff tombs and preservation':('Some cliff tombs preserve textiles and other perishable materials that rarely survive elsewhere.','Exceptional preservation and elite funerary contexts create a selective picture of past life.'),
'Inca incorporation':('Inca expansion reshaped local political identities and later historical accounts of the region.','“Chachapoya” is an outside label associated with Inca administration; scholarship cautions against treating it as an unchanged self-name.')}),
('diquis-stone-spheres-and-chiefdom-settlements','Diquís Stone Spheres & Chiefdom Settlements Explorer','Explore Costa Rica’s stone spheres in their settlement settings, not as unexplained curiosities.','Diquís / Costa Rica',[7],{
'Spheres in place':('The UNESCO property includes four sites where stone spheres are associated with mounds, paved spaces and settlement structures.','Some museum and collection spheres have lost their original archaeological location; context matters.'),
'Craft and material':('The spheres vary in size and material; their shaping reflects skilled stoneworking.','The exact production sequence and full meaning remain incompletely understood.'),
'What remains uncertain':('UNESCO notes that the spheres’ meaning, use and production are still not fully explained.','Uncertainty is not evidence for supernatural or extraterrestrial claims.')}),
('poverty-point-earthworks-and-gatherer-societies','Poverty Point Earthworks & Gatherer Societies Explorer','Explore monumental construction by Late Archaic hunter-fisher-gatherer communities in North America.','Poverty Point / Louisiana',[8],{
'Earthen ridges and plaza':('Poverty Point includes concentric ridges, a plaza and mounds built through large-scale earthmoving.','The plantation name is modern; it is not the name used by the builders.'),
'Gatherers and monument building':('The site shows that monument building and complex social organization are not limited to farming states.','Avoid assuming that monumental construction required kings or a centralized empire.'),
'Material connections':('Artifacts and materials at the site can be studied to trace regional interaction networks.','Long-distance material movement does not automatically reveal the identity or language of traders.')}),
('casarabe-amazonian-low-density-urbanism','Casarabe Amazonian Low-Density Urbanism Explorer','Explore lidar and archaeological evidence for planned settlements and water systems in the Bolivian Amazon.','Casarabe / Amazonia',[9],{
'Lidar reveals landscape':('A lidar survey revealed large settlement sites, platforms, causeways and a dense regional settlement system.','Remote sensing identifies landscape features; ground survey and excavation test how they were made and used.'),
'Low-density urbanism':('Researchers describe the settlement pattern as tropical low-density urbanism, a model for a landscape with dispersed built areas and monumental centres.','This is a scholarly interpretation; do not equate it automatically with a modern city or a single centralized state.'),
'Water management':('Canals, reservoirs and causeways formed part of a human-shaped landscape adapted to seasonal water conditions.','The system was regionally varied; ongoing work may refine site dates and functions.')}),
]
def render(t):
 slug,title,desc,label,refs,entries=t
 opts=''.join(f'<option>{html.escape(k)}</option>' for k in entries)
 payload=html.escape(json.dumps({k:{'title':k,'body':v[0],'note':v[1]} for k,v in entries.items()},ensure_ascii=False,separators=(',',':')),quote=True)
 links=''.join(f'<li><a href="{SOURCES[i][1]}" target="_blank" rel="noopener noreferrer">{html.escape(SOURCES[i][0])}</a></li>' for i in refs)
 engine=(ROOT/'scripts/civilizations-engine.js').read_text()
 return f'''<!-- added: 2026-12-18 -->
<section class="civilization-tool" data-civilization-tool="{label}" data-entries="{payload}" aria-labelledby="third-title-{slug}">
<h2 id="third-title-{slug}">🌐 {title}</h2><p class="small" style="color:var(--text-secondary);margin:0 0 14px">{desc}</p><label for="third-topic-{slug}">Choose an evidence topic</label><select id="third-topic-{slug}" name="topic">{opts}</select><div class="civilization-result" data-result aria-live="polite" aria-atomic="true"></div>
<details class="civilization-sources"><summary>Sources and interpretation notes</summary><p>Evidence-led overview from the linked scholarly, museum and heritage records. Chronology and cultural labels are source-specific, and new research can revise them.</p><ul>{links}</ul><p>Descriptions are interpretive summaries, not translations of primary records.</p></details></section>
<style>.civilization-tool{{max-width:900px;margin:auto;padding:12px;color:var(--text,#ddd)}}.civilization-tool h2{{color:var(--accent,#7dd3fc);line-height:1.25}}.civilization-tool label{{display:block;margin:12px 0 6px;color:var(--text-secondary,#aaa)}}.civilization-tool select{{width:100%;max-width:520px;padding:10px;border:1px solid #667;border-radius:8px;background:#111;color:inherit;font:inherit}}.civilization-result{{margin-top:14px;padding:16px;border:1px solid #557080;border-radius:12px;min-height:145px;background:linear-gradient(145deg,#102432,#111d29)}}.civilization-result h3{{margin:0 0 9px;color:#88ded5;font-size:1rem}}.civilization-result p{{line-height:1.65;margin:8px 0}}.evidence-note{{color:var(--text-secondary,#aaa);font-size:.9rem}}.civilization-sources{{margin-top:14px;padding:12px;border:1px solid #555;border-radius:8px;font-size:.85rem;color:var(--text-secondary,#aaa)}}.civilization-sources summary{{cursor:pointer;color:var(--text,#ddd);font-weight:700}}.civilization-sources li{{margin:6px 0;overflow-wrap:anywhere}}.civilization-sources a{{color:#8bdfd6}}</style>
<script>\n{engine}\n</script>'''
def main():
 check='--check' in sys.argv;drift=[]
 for t in TOOLS:
  p=ROOT/'cards'/(t[0]+'.html');content=render(t)
  if check:
   if not p.exists() or p.read_text()!=content:drift.append(p.name)
  else:p.write_text(content)
 if drift:print('Civilization cards stale: '+', '.join(drift),file=sys.stderr);return 1
 print(('Civilization cards OK' if check else 'Civilization cards generated')+f' — {len(TOOLS)} tools');return 0
if __name__=='__main__':raise SystemExit(main())
