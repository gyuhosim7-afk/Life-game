/* Browser test of the real-time UI: birth record, clock controls, decisions, every tab, death record.
   Usage: node tests/ui.e2e.js [outDir] */
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const out = process.argv[2] || path.join(__dirname, 'shots'); fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text()) && !/ERR_(NAME|INTERNET|CONNECTION|TUNNEL)/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.screenshot({ path: path.join(out, '01-start.png') });
  await page.click('[data-action="title-new"]');
  await page.waitForSelector('[data-action="start-life"]');
  await page.screenshot({ path: path.join(out, '02-birth.png'), fullPage: true });
  await page.click('[data-action="start-life"]');
  await page.waitForSelector('#screen-life:not([hidden])');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, '03-life-baby.png') });
  // run fast until the first decision
  await page.click('[data-action="clock-speed"][data-v="16"]');
  await page.click('[data-action="clock-skip"]');
  let decisions = 0, shotDecision = false, tabsDone = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 240000) {
    const st = await page.evaluate(() => ({ dead: LU.G.status !== 'alive', pending: !!LU.G.pending, result: !!LU.UI.decision, age: LU.Player.ageY(LU.G.P), playing: LU.UI.clock.playing, skip: LU.UI.clock.skip }));
    if (st.dead) break;
    const ov = await page.$('#rare-overlay'); if (ov) { await page.screenshot({ path: path.join(out, 'rare.png') }); await ov.click(); continue; }
    if (st.result) { await page.click('#ev-continue'); continue; }
    if (st.pending) {
      const btn = await page.$('[data-choice]');
      if (!btn) { await page.waitForTimeout(100); continue; }
      if (!shotDecision && st.age >= 12) { await page.screenshot({ path: path.join(out, '04-decision.png') }); }
      const n = await page.$$eval('[data-choice]', b => b.length); if (n > 3) errors.push('more than 3 choices shown: ' + n);
      await btn.click(); decisions++;
      if (!shotDecision && st.age >= 12) { await page.waitForSelector('#ev-continue'); await page.screenshot({ path: path.join(out, '05-result.png') }); shotDecision = true; }
      continue;
    }
    if (!tabsDone && st.age >= 30) {
      tabsDone = true;
      await page.click('[data-action="clock-toggle"]');
      await page.screenshot({ path: path.join(out, '06-life-adult.png') });
      for (const g of ['grow', 'work', 'people', 'money', 'world', 'record']) {
        await page.click(`[data-group="${g}"]`); await page.waitForTimeout(80);
        const subs = await page.$$eval('.pill-tabs [data-tab]', b => b.map(x => x.dataset.tab));
        for (const t of subs.length ? subs : [null]) { if (t) { await page.click(`.pill-tabs [data-tab="${t}"]`); await page.waitForTimeout(60); } await page.screenshot({ path: path.join(out, `tab-${g}-${t || 'main'}.png`) }); }
      }
      await page.click('[data-group="life"]');
      await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(out, '07-mobile.png') });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (overflow) errors.push('mobile horizontal overflow');
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.click('[data-action="clock-toggle"]');
      await page.click('[data-action="clock-skip"]');
      continue;
    }
    if (!st.skip && !st.pending) { await page.click('[data-action="clock-skip"]').catch(() => {}); }
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(400);
  const info = await page.evaluate(() => ({ status: LU.G.status, age: LU.G.P.deathAge || LU.Player.ageY(LU.G.P), cause: LU.G.P.cause }));
  await page.screenshot({ path: path.join(out, '08-death.png'), fullPage: false });
  console.log(JSON.stringify({ decisions, info, errors: errors.slice(0, 20) }));
  await browser.close(); process.exitCode = errors.length ? 1 : 0;
})();
