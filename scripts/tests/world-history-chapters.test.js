'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const skip = !JSDOM && 'jsdom unavailable';
const root = path.resolve(__dirname, '../..');
const slugs = [
  'world-history-kilwa-swahili-ports','world-history-nalanda-learning','world-history-nan-madol-pohnpei',
  'world-history-qhapaq-nan-roads','world-history-lubeck-hanse','world-history-silk-roads-tianshan',
  'world-history-goree-memory','world-history-valongo-wharf','world-history-aapravasi-indentures','world-history-robben-island',
  'world-history-taos-pueblo','world-history-borobudur-java','world-history-kuk-agriculture',
  'world-history-abomey-palaces','world-history-samarra-abbasid','world-history-roi-mata-vanuatu'
];
function mount(slug) {
  const html = fs.readFileSync(path.join(root, 'cards', slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><div id="slot"></div>', { url:'https://example.test/', runScripts:'outside-only' });
  const d = dom.window.document;
  d.getElementById('slot').innerHTML = html;
  d.defaultView.eval(d.querySelector('#' + slug + '-root script').textContent);
  return { dom,d,at:id=>d.getElementById(slug+'-'+id) };
}
for (const slug of slugs) test(slug+' has eight source-linked chapters and a working learning path', { skip }, () => {
  const { dom,d,at } = mount(slug);
  const rootEl = d.getElementById(slug+'-root');
  assert.equal(rootEl.dataset.ready, '1');
  assert.equal(rootEl.querySelector('details').querySelectorAll('article').length, 8);
  assert.equal(at('chapters').querySelectorAll('button').length, 8);
  assert.match(at('detail').textContent, /Source record/);
  assert.match(at('detail').textContent, /Reading carefully/);
  assert.match(at('progress').textContent, /8 total/);
  assert.equal(at('previous').disabled, true);
  at('next').click();
  assert.equal(at('previous').disabled, false);
  assert.match(at('progress').textContent, /Chapter 2 of 8/);
  at('search').value = '__missing__';
  at('search').dispatchEvent(new dom.window.Event('input'));
  assert.equal(at('chapters').children.length, 0);
  assert.equal(at('no-results').hidden, false);
  at('search').value = '';
  at('search').dispatchEvent(new dom.window.Event('input'));
  assert.equal(at('chapters').children.length, 8);
  assert.equal(at('choices').children.length, 3);
  at('choices').children[0].click();
  assert.match(at('feedback').textContent, /Correct|Not quite/);
  const extraSources = {
      'world-history-taos-pueblo':['https://taospueblo.com/about/'],
      'world-history-valongo-wharf':['https://www.gov.br/iphan/pt-br/assuntos/noticias/iphan-reinstitui-comite-gestor-do-sitio-arqueologico-cais-do-valongo'],
      'world-history-robben-island':['https://mayibuye.robben-island.org.za/explore/explore-cat-19'],
      'world-history-kuk-agriculture':['https://press-files.anu.edu.au/downloads/press/n2540/html/ch12.xhtml?page=21'],
      'world-history-roi-mata-vanuatu':['https://press-files.anu.edu.au/downloads/press/p223681/pdf/ch022.pdf'],
      'world-history-abomey-palaces':['https://www.afd.fr/en/actualites/promoting-benins-heritage-tourism-biggest-cultural-project-ever-financed-afd'],
      'world-history-kilwa-swahili-ports':['https://whc.unesco.org/en/news/1147'],
      'world-history-nan-madol-pohnpei':['https://whc.unesco.org/en/news/1899'],
      'world-history-qhapaq-nan-roads':['https://whc.unesco.org/en/qhapaqnan/'],
      'world-history-lubeck-hanse':['https://www.luebeck.de/de/rathaus/verwaltung/stadtplanung/altstadt/altstadt'],
      'world-history-aapravasi-indentures':['https://aapravasi.govmu.org/aapravasi/?page_id=6'],
      'world-history-samarra-abbasid':['https://whc.unesco.org/en/news/1330']
  };
  for (const link of rootEl.querySelectorAll('a[target="_blank"]')) {
    assert.equal(link.rel, 'noopener noreferrer');
    assert(/^https:\/\/whc\.unesco\.org\/en\/list\//.test(link.href) || (extraSources[slug] || []).includes(link.href));
  }
  for (const url of extraSources[slug] || []) {
    assert([...rootEl.querySelectorAll('.whc-longread a')].some(a => a.href===url), `${slug}: missing cited secondary reading ${url}`);
  }
  assert.equal(rootEl.querySelectorAll('script[src],img[src]').length, 0);
  dom.window.close();
});
test('history sources cover sixteen distinct site records and no long text is hidden behind JS', () => {
  const urls = new Set(); let chapters=0;
  for (const slug of slugs) {
    const html=fs.readFileSync(path.join(root,'cards',slug+'.html'),'utf8');
    const source=(html.match(/https:\/\/whc\.unesco\.org\/en\/list\/\d+\//) || [])[0];
    assert(source,slug+' needs an institutional source');urls.add(source);
    chapters+=(html.match(/<article><h4>/g)||[]).length;
    assert(!/\b(?:lorem ipsum|coming soon|fictitious facts)\b/i.test(html));
  }
  assert.equal(urls.size,16);
  assert.equal(chapters,128);
});

test('all sixteen histories have reciprocal, two-source comparisons readable without scripts', () => {
  const pairs = [
    ['kilwa-swahili-ports','samarra-abbasid'],['nalanda-learning','borobudur-java'],
    ['nan-madol-pohnpei','roi-mata-vanuatu'],['qhapaq-nan-roads','silk-roads-tianshan'],
    ['lubeck-hanse','abomey-palaces'],['goree-memory','valongo-wharf'],
    ['aapravasi-indentures','robben-island'],['taos-pueblo','kuk-agriculture']
  ];
  for (const [a,b] of pairs) for (const [current,other] of [[a,b],[b,a]]) {
    const slug='world-history-'+current;
    const html=fs.readFileSync(path.join(root,'cards',slug+'.html'),'utf8');
    const dom=new (JSDOM || require('jsdom').JSDOM)(html);
    const section=dom.window.document.querySelector('.whc-compare');
    assert(section,`${slug}: missing comparison`);
    assert.match(section.querySelector('summary').textContent,/Compare this history with/);
    assert(section.querySelector(`a[href="/tool/world-history-${other}.html"]`));
    const sourceLinks=[...section.querySelectorAll('a[href^="https://whc.unesco.org/en/list/"]')];
    assert.equal(sourceLinks.length,2,`${slug}: needs both primary source records`);
    assert.notEqual(sourceLinks[0].href,sourceLinks[1].href);
    assert.equal(section.querySelectorAll('blockquote').length,2);
    assert([...section.querySelectorAll('details p strong')].some(el=>el.textContent.includes('Do not collapse the difference')));
    assert(section.textContent.length>1000,`${slug}: comparison should teach, not just link`);
    dom.window.close();
  }
});

test('all sixteen places carry three substantial, source-grounded readings in static HTML', () => {
  for(const slug of slugs){
    const html=fs.readFileSync(path.join(root,'cards',slug+'.html'),'utf8');
    const dom=new JSDOM(html),rootEl=dom.window.document.getElementById(slug+'-root');
    const depth=rootEl.querySelector('.whc-depth');
    assert(depth,`${slug}: needs in-depth readings`);
    if(depth){
      assert.equal(depth.querySelectorAll('.whc-longread').length,3);
      if(['world-history-taos-pueblo','world-history-valongo-wharf','world-history-robben-island'].includes(slug))
        assert(depth.querySelectorAll('a[href]:not([href^="https://whc.unesco.org/"])').length===1);
      for(const article of depth.querySelectorAll('.whc-longread')){
        const p=article.querySelector('p:not(.whc-kicker)');
        assert(p.textContent.split(/\s+/).length>=105,`${slug}: not a teaser`);
        assert.match(article.querySelector('.whc-evidence').textContent,/Source basis/);
        assert.match(article.querySelector('.whc-caution').textContent,/Limit/);
        const link=article.querySelector('a[href^="https://whc.unesco.org/en/list/"]');
        assert(link,`${slug}: source must be reachable without JS`);
        assert.equal(link.rel,'noopener noreferrer');
      }
    }
    assert.match(rootEl.querySelector('.whc-path').textContent,/Read the eight chapters/);
    dom.window.close();
  }
});
