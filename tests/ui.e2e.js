/* Browser smoke test: plays the real UI, visits every tab, resolves events, until death.
   Usage: node tests/ui.e2e.js [outDir] */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const out = process.argv[2] || path.join(__dirname, 'shots');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.screenshot({ path: path.join(out, '01-title.png') });
  await page.click('[data-action="title-new"]');
  await page.waitForSelector('[data-action="start-life"]');
  await page.screenshot({ path: path.join(out, '02-birth.png'), fullPage: true });
  await page.click('[data-action="start-life"]');
  await page.waitForSelector('#game-screen:not(.hidden)');
  await page.evaluate(() => { LU.settings.speed = 4; });

  const tabs = await page.$$eval('#nav [data-tab]', (els) => els.map((e) => e.dataset.tab));
  let events = 0, shotEvent = false;
  const resolveEvents = async () => {
    for (let k = 0; k < 30; k++) {
      const overlay = await page.$('#rare-overlay');
      if (overlay) { await page.screenshot({ path: path.join(out, `rare-${Date.now()}.png`) }); await overlay.click(); continue; }
      const choice = await page.$('#ev-choices [data-choice]:not([disabled])');
      if (choice) {
        if (!shotEvent) { await page.screenshot({ path: path.join(out, '04-event.png') }); }
        await choice.click(); events++;
        await page.waitForSelector('#ev-continue', { timeout: 3000 });
        if (!shotEvent) { await page.screenshot({ path: path.join(out, '05-event-result.png') }); shotEvent = true; }
        await page.click('#ev-continue');
        continue;
      }
      const cont = await page.$('#ev-continue');
      if (cont) { await cont.click(); continue; }
      break;
    }
  };
  let round = 0, dead = false;
  while (round++ < 160) {
    if (await page.$('#page-screen:not(.hidden)')) { dead = true; break; }
    await resolveEvents();
    // occasionally take actions through the UI
    const a = await page.evaluate(() => LU.Player.ageY(LU.G.P));
    if (round % 7 === 0 && a >= 19) {
      await page.click('#nav [data-tab="jobs"]');
      const btn = await page.$('[data-action="apply"]');
      if (btn) await btn.click();
    }
    if (round % 11 === 0 && a >= 16) { await page.click('#nav [data-tab="rels"]'); const b = await page.$('[data-action="rel"]'); if (b) await b.click(); }
    if (round === 5 || round === 40) {
      for (const t of tabs) { await resolveEvents(); await page.click(`#nav [data-tab="${t}"]`); await page.waitForTimeout(30); if (round === 40) await page.screenshot({ path: path.join(out, `tab-${t}.png`), fullPage: false }); }
      await page.click('#nav [data-tab="life"]');
    }
    await page.click('[data-adv="120"]');
    for (let w = 0; w < 200; w++) {
      await page.waitForTimeout(25);
      if (await page.$('#ev-choices [data-choice], #ev-continue, #rare-overlay')) { await resolveEvents(); }
      const st = await page.evaluate(() => ({ running: LU.UI.running, status: LU.G.status }));
      if (st.status !== 'alive') break;
      if (!st.running && !(await page.$('#modal-root .modal'))) break;
    }
    if (round === 3) await page.screenshot({ path: path.join(out, '03-game.png') });
  }
  await page.waitForTimeout(300);
  dead = !!(await page.$('#page-screen:not(.hidden)'));
  await page.screenshot({ path: path.join(out, '06-death.png'), fullPage: true });
  const info = await page.evaluate(() => ({ age: LU.G.P.deathAge, cause: LU.G.P.cause, ach: Object.keys(LU.G.ach).length, status: LU.G.status }));
  // mobile layout check
  if (dead) {
    await page.click('[data-action="reborn-same"]');
    await page.click('[data-action="start-life"]');
  }
  const m = page;
  await m.setViewportSize({ width: 390, height: 844 });
  await m.waitForTimeout(300);
  await m.screenshot({ path: path.join(out, '07-mobile.png') });
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  console.log(JSON.stringify({ events, dead, info, rounds: round, mobileOverflow: overflow, errors: errors.slice(0, 20) }, null, 1));
  await browser.close();
  process.exitCode = errors.length ? 1 : 0;
})();
