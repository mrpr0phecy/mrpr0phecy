'use strict';
// Focused browser audit for the home page plus the named high-risk set in CHECKLIST.md.
// Scratch-only dependencies: puppeteer-core, @sparticuz/chromium, axe-core in /tmp/tenv.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { brotliDecompressSync } = require('node:zlib');
const { pathToFileURL } = require('node:url');
const ROOT = path.resolve(__dirname, '..');
const DEPS = '/tmp/tenv/node_modules';
const puppeteer = require(path.join(DEPS, 'puppeteer-core'));
// @sparticuz/chromium is ESM; load it dynamically inside the async runner.
const axePath = require.resolve(path.join(DEPS, 'axe-core'));
const pages = ['index.html',
  'tool/bmi.html', 'tool/pregnancy-due-date-calculator.html', 'tool/egfr-creatinine-clearance-calculator.html',
  'tool/news2-early-warning-score.html', 'tool/clinical-fluid-requirements-calculator.html',
  'tool/weight-based-dose-calculator.html', 'tool/iv-drip-rate-infusion-calculator.html',
  'tool/qtc-heart-interval-calculator.html', 'tool/chads2vasc-hasbled-calculator.html', 'tool/apgar-score-calculator.html',
  'tool/abg-blood-gas-interpreter.html', 'tool/mortgage.html', 'tool/salary.html', 'tool/tax.html',
  'tool/uk-stamp-duty-calculator.html', 'tool/tenancy-deposit-calculator.html', 'tool/debtpayoff.html',
  'tool/uk-court-fee-calculator.html', 'tool/uk-limitation-period-calculator.html', 'tool/redundancy-notice-calculator.html'];
const mime = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2' };
function serve(req, res) {
  let decoded; try { decoded = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
  const target = path.resolve(ROOT, '.' + decoded);
  if (target !== ROOT && !target.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  fs.stat(target, (err, st) => {
    const file = err ? path.join(ROOT, '404.html') : (st.isDirectory() ? path.join(target, 'index.html') : target);
    fs.readFile(file, (e, data) => { if (e) { res.writeHead(404).end('Not found'); return; }
      res.writeHead(err ? 404 : 200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream', 'cache-control':'no-store' }); res.end(data);
    });
  });
}
(async () => {
  const server = http.createServer(serve);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  let browser;
  try {
    const chromium = await import(pathToFileURL(path.join(DEPS, '@sparticuz/chromium/build/index.js')).href);
    const chromiumBin = path.join(DEPS, '@sparticuz/chromium/bin');
    const libraryDir = path.join(os.tmpdir(), 'al2023');
    const libraryPath = path.join(libraryDir, 'lib');
    if (!fs.existsSync(libraryPath) && fs.existsSync(path.join(chromiumBin, 'al2023.tar.br'))) {
      fs.mkdirSync(libraryDir, { recursive:true });
      execFileSync('tar', ['-x', '-C', libraryDir], { input:brotliDecompressSync(fs.readFileSync(path.join(chromiumBin, 'al2023.tar.br'))) });
    }
    const env = { ...process.env, LD_LIBRARY_PATH:[libraryPath, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') };
    browser = await puppeteer.launch({ args: chromium.default.args, env, defaultViewport: { width:360, height:800, deviceScaleFactor:1 }, executablePath: await chromium.default.executablePath(), headless:true });
    console.log(`Browser ${await browser.version()} · axe-core ${JSON.parse(fs.readFileSync(path.join(DEPS,'axe-core/package.json'))).version} · Puppeteer ${JSON.parse(fs.readFileSync(path.join(DEPS,'puppeteer-core/package.json'))).version}`);
    let failed = 0;
    for (const pathname of pages) {
      const page = await browser.newPage();
      const consoleErrors = []; const pageErrors = []; const failedRequests = [];
      page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
      page.on('pageerror', e => pageErrors.push(e.message));
      page.on('requestfailed', r => failedRequests.push(new URL(r.url()).host + ' — ' + (r.failure()?.errorText || 'request failed')));
      const problems = [];
      try {
        const response = await page.goto(new URL(pathname, base).href, { waitUntil:'domcontentloaded', timeout:30000 });
        if (!response || response.status() >= 400) problems.push(`HTTP ${response && response.status()}`);
        const meta = await page.evaluate(() => {
          const width=document.documentElement.scrollWidth, inner=innerWidth;
          const overflow = width > inner + 1 ? Array.from(document.querySelectorAll('body *')).map(e => {
            const r=e.getBoundingClientRect(); return {tag:e.tagName.toLowerCase(),id:e.id,cls:typeof e.className==='string'?e.className:'',left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),text:(e.innerText||'').trim().slice(0,45)};
          }).filter(x => x.right > inner + 1).sort((a,b)=>b.right-a.right).slice(0,5) : [];
          return { title:document.title.trim(), description:document.querySelector('meta[name="description"]')?.content.trim() || '', width, inner, overflow };
        });
        if (!meta.title) problems.push('missing title');
        if (!meta.description) problems.push('missing meta description');
        if (meta.width > meta.inner + 1) problems.push(`horizontal overflow ${meta.width}px > ${meta.inner}px`);
        await page.addScriptTag({ path:axePath });
        const a11y = await page.evaluate(async () => await axe.run(document, { runOnly:{ type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'] } }));
        if (a11y.violations.length) problems.push(`axe ${a11y.violations.length}: ` + a11y.violations.map(v => `${v.id}(${v.nodes.length})`).join(', '));
        // Keyboard smoke only: verify Tab reaches focusable controls; this does not replace a human keyboard review.
        const tabStops=[];
        for (let i=0;i<8;i++) { await page.keyboard.press('Tab'); tabStops.push(await page.evaluate(() => { const e=document.activeElement; return e ? `${e.tagName.toLowerCase()}${e.id?'#'+e.id:''}` : 'none'; })); }
        if (!tabStops.some(x => x !== 'body' && x !== 'html')) problems.push('Tab did not reach an element in first 8 presses');
        await page.setViewport({ width:1440, height:900, deviceScaleFactor:1 });
        const desktop = await page.evaluate(() => ({ width:document.documentElement.scrollWidth, inner:innerWidth }));
        if (desktop.width > desktop.inner + 1) problems.push(`1440px horizontal overflow ${desktop.width}px > ${desktop.inner}px`);
        if (consoleErrors.length) problems.push(`console.error ${consoleErrors.length}`);
        if (pageErrors.length) problems.push(`uncaught page errors ${pageErrors.length}`);
        const status=problems.length?'FAIL':'PASS'; if(problems.length)failed++;
        console.log(`${status} ${pathname}${problems.length?' — '+problems.join(' | '):' — title/description, 360/1440px overflow, axe and Tab smoke clear'}`);
        for (const el of meta.overflow) console.log(`  overflow: ${el.tag}${el.id?'#'+el.id:''}${el.cls?'.'+el.cls.replace(/\\s+/g,'.'):''} right=${el.right}px width=${el.width}px text=${el.text}`);
        for (const violation of a11y.violations) {
          const node = violation.nodes[0];
          console.log(`  axe detail: ${violation.id} ${node.target.join(', ')} — ${(node.failureSummary || node.help).replace(/\\s+/g, ' ').slice(0,300)}`);
        }
        for (const msg of [...consoleErrors,...pageErrors].slice(0,2)) console.log(`  detail: ${msg.slice(0,240)}`);
        for (const req of failedRequests.slice(0,2)) console.log(`  request: ${req}`);
      } catch(e) { failed++; console.log(`FAIL ${pathname} — ${e.message}`); }
      await page.close();
    }
    console.log(`RESULT ${pages.length-failed}/${pages.length} passed; ${failed} failed`);
    process.exitCode = failed ? 1 : 0;
  } finally { if(browser) await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
