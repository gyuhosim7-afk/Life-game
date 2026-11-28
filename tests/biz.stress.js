/* Exploit check: a top founder (all stats 90) plays as aggressively as possible for 40 years:
   max development and ads, hire to demand, release products, expand to every country it can afford,
   buy every company it can afford, raise money every year, list when allowed.
   Prints the distribution of the company value and the founder's peak net worth.
   Usage: node tests/biz.stress.js [trials] */
const { load } = require('./harness');
const { LU } = load();
const N = Number(process.argv[2] || 12);
const choose = () => { const v = LU.Events.view(); if (!v) { LU.G.pending = null; return; } const o = v.choices.filter(c => c.ok); LU.Events.choose((o[0] || v.choices[0]).i); };
const res = [];
for (let t = 0; t < N; t++) {
  LU.G = null; LU.Game.newLife({ year: 1985, country: 'KR' });
  const G = LU.G, P = G.P;
  while (G.status === 'alive' && LU.Player.ageY(P) < 25) { if (G.pending) choose(); else LU.Game.tick(); }
  if (G.status !== 'alive') { t--; continue; }
  LU.STAT_KEYS.forEach(k => { P.s[k] = 90; }); P.immortal = true;
  P.fin.cash += LU.Biz.minCapital(P) * 10; P.ap = 20;
  const ind = LU.INDUSTRY_KEYS[t % LU.INDUSTRY_KEYS.length];
  const co = LU.Biz.found(P, ind, LU.Biz.minCapital(P) * 10).co;
  LU.Biz.act(P, co, 'rdLevel', 0.15); LU.Biz.act(P, co, 'mktLevel', 0.08);
  let peak = 0, peakVal = 0, maxShare = 0;
  for (let m = 1; m <= 480 && co.status === 'active' && co.player; m++) {
    let g = 0; while (G.pending && g++ < 20) choose();
    P.ap = 20;
    const plan = LU.Biz.staffPlan(co);
    if ((co.capacity || 0) < 0.95 && co.cash > plan.add * 5000) LU.Biz.act(P, co, 'hire', plan.add);
    else if (plan.cut > 0 && co.production > co.demand * 1.3) LU.Biz.act(P, co, 'fire', plan.cut);
    LU.Biz.act(P, co, 'product');
    if (m % 12 === 0) LU.Biz.act(P, co, 'raise');
    if (m % 6 === 0) Object.keys(G.world.countries).forEach(id => { if (G.world.countries[id].alive) LU.Biz.act(P, co, 'expand', id); });
    if (m % 6 === 3) G.world.companies.filter(x => x.status === 'active' && !x.player).sort((a, b) => b.valuation - a.valuation).forEach(x => LU.Biz.act(P, co, 'acquire', x.id));
    if (!co.public) LU.Biz.act(P, co, 'ipo');
    LU.Game.tick();
    peak = Math.max(peak, LU.Fin.netWorth(P)); peakVal = Math.max(peakVal, co.valuation); maxShare = Math.max(maxShare, co.share);
  }
  const top = Math.max(...G.world.companies.filter(c => c.status === 'active' && !c.player).map(c => c.valuation));
  res.push({ ind, alive: co.status === 'active', peakNW: peak, peakVal, maxShare, overseas: co.overseas.length, worldTop: top });
}
res.sort((a, b) => b.peakNW - a.peakNW);
res.forEach(r => console.log(r.ind.padEnd(10), r.alive ? '생존' : '파산', '최고 재산', LU.fmtMoney(r.peakNW).padStart(10), '최고 기업가치', LU.fmtMoney(r.peakVal).padStart(10), '최대 점유율', (r.maxShare * 100).toFixed(2) + '%', '진출', r.overseas, '세계 1위 기업', LU.fmtMoney(r.worldTop)));
