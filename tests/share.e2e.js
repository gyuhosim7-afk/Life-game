/* Share feature test: mocks the artifact viewer's db/user capabilities in memory,
   finishes a life, posts it, remembers it, reports it, and checks the feed and the in-page confirm.
   Usage: node tests/share.e2e.js [outDir] */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const mock = () => {
  const store = {}; const subs = [];
  const fire = () => subs.forEach(s => s.run());
  const colDocs = (col) => Object.keys(store).filter(k => k.startsWith(col + '/') && k.split('/').length === col.split('/').length + 1)
    .map(k => ({ id: k.split('/').pop(), data: () => JSON.parse(JSON.stringify(store[k])) }));
  const query = (col, ord, lim) => ({
    orderBy: (f, dir) => query(col, [f, dir], lim), limit: (n) => query(col, ord, n),
    onSnapshot: (next) => { const s = { run: () => { let d = colDocs(col); if (ord) d.sort((a, b) => (ord[1] === 'desc' ? -1 : 1) * ((a.data()[ord[0]] || 0) - (b.data()[ord[0]] || 0))); setTimeout(() => next({ docs: d.slice(0, lim || 1e9) }), 5); } }; subs.push(s); s.run(); return () => {}; },
  });
  const db = {
    collection: (c) => query(c),
    doc: (p) => ({ set: async (v) => { store[p] = v; fire(); }, get: async () => ({ exists: p in store, data: () => store[p] }) }),
  };
  window.__store = store;
  window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => 'u_testviewer000000000000', can: async () => true } : null) };
};

(async () => {
  const out = process.argv[2] || path.join(__dirname, 'shots');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => { errors.push('native dialog used: ' + d.message()); d.dismiss(); });
  await page.addInitScript(mock);
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.waitForTimeout(200);
  const r = {};
  r.emptyFeed = await page.textContent('.title-shared [data-share-feed]');
  await page.click('[data-action="title-new"]');
  await page.click('[data-action="start-life"]');
  // in-page confirm: restart then cancel keeps the life
  await page.evaluate(() => LU.UI.actions.restart());
  r.askShown = !!(await page.$('.ask'));
  await page.click('[data-ask="no"]');
  r.aliveAfterCancel = await page.evaluate(() => LU.G.status === 'alive' && !document.querySelector('.ask'));
  // finish the life
  await page.evaluate(() => { LU.Life.die('테스트 사고'); LU.UI.stopRun(); LU.save(); LU.UI.Pages.death(); });
  await page.fill('#share-quote', '테스트 한마디');
  await page.click('#share-post');
  await page.waitForTimeout(100);
  r.postBtn = await page.textContent('#share-post');
  r.stored = await page.evaluate(() => { const d = window.__store['lives/u_testviewer000000000000']; return d && d.posts.length === 1 && d.posts[0].quote === '테스트 한마디'; });
  r.cardsOnDeath = await page.$$eval('#page-screen .life-card', (x) => x.length);
  await page.click('#page-screen .life-card [data-action="share-remember"]');
  await page.waitForTimeout(100);
  r.rememberText = await page.textContent('#page-screen .life-card .life-card__acts .small');
  await page.click('#page-screen .life-card [data-action="share-report"]');
  await page.waitForTimeout(100);
  r.reported = await page.evaluate(() => !!window.__store['reports/u_testviewer000000000000']);
  await page.screenshot({ path: path.join(out, 'share-death.png'), fullPage: true });
  await page.click('[data-action="reborn-new"]').catch(() => {});
  await page.evaluate(() => LU.UI.Pages.title());
  await page.waitForTimeout(100);
  r.titleCards = await page.$$eval('.title-shared .life-card', (x) => x.length);
  await page.screenshot({ path: path.join(out, 'share-title.png'), fullPage: true });
  const ok = r.askShown && r.aliveAfterCancel && r.stored && r.cardsOnDeath === 1 && /1명/.test(r.rememberText) && r.reported && r.titleCards === 1 && !errors.length;
  console.log(JSON.stringify({ ok, ...r, errors }, null, 1));
  await browser.close();
  process.exitCode = ok ? 0 : 1;
})();
