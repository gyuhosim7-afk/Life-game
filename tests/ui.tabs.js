/* Screenshot every tab mid-life and the 1/8,000,000,000 event overlay. Usage: node tests/ui.tabs.js outDir */
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const out = process.argv[2] || path.join(__dirname, 'shots'); fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('dialog', d => d.accept());
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.click('.newlife-opts summary'); await page.fill('#opt-year', '1985'); await page.selectOption('#opt-country', 'KR');
  await page.click('[data-action="title-new"]'); await page.click('[data-action="start-life"]');
  // fast-forward 30 years in-page, auto-resolving events
  await page.evaluate(() => { const G = LU.G; for (let i = 0; i < 360 && G.status === 'alive'; i++) { while (G.pending) { const v = LU.Events.view(); LU.Events.choose(v.choices.find(c => c.ok).i); } if (LU.Player.ageY(G.P) >= 18 && !G.P.job && !G.P.edu.enrolled) { G.P.ap = 12; const js = LU.JOBS.filter(j => LU.Career.eligible(G.P, j).ok); if (js.length) LU.Act.apply(G.P, js[0].id); } if (i === 300) { G.P.fin.cash += 2e5; G.P.ap = 12; LU.Biz.found(G.P, 'game', 1.5e5); } LU.Game.tick(); } while (G.pending) { const v = LU.Events.view(); LU.Events.choose(v.choices.find(c => c.ok).i); } LU.UI.render(); });
  const tabs = await page.$$eval('#nav [data-tab]', els => els.map(e => e.dataset.tab));
  for (const t of tabs) { await page.click(`#nav [data-tab="${t}"]`); await page.waitForTimeout(60); await page.screenshot({ path: path.join(out, `tab-${t}.png`) }); }
  // force the 1/8B event
  await page.evaluate(() => { LU.settings.devMode = true; LU.Events.force('r_one_in_8b'); LU.UI.showEvent(); });
  await page.waitForTimeout(2200); await page.screenshot({ path: path.join(out, 'rare-overlay.png') });
  await page.click('#rare-overlay'); await page.waitForTimeout(300); await page.screenshot({ path: path.join(out, 'rare-modal.png') });
  await page.click('#ev-choices [data-choice]'); await page.waitForTimeout(200); await page.screenshot({ path: path.join(out, 'rare-result.png') });
  await page.click('#ev-continue');
  await page.setViewportSize({ width: 390, height: 844 }); await page.click('#nav [data-tab="life"]'); await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(out, 'mobile-life.png') });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  console.log(JSON.stringify({ tabs: tabs.length, errors, overflow }));
  await browser.close(); process.exitCode = errors.length ? 1 : 0;
})();
