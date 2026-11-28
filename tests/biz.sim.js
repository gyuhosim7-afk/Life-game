/* Company balance check: founds companies with founders of different ability and plays a simple
   "active founder" strategy (hire to capacity, R&D, new products, raise when short), then reports
   survival, valuation and founder wealth after 5/10/20 years.
   Usage: node tests/biz.sim.js [trials per level] */
const { load } = require('./harness');
const { LU } = load();
const N = Number(process.argv[2] || 30);
const R = Math.random;
const choose = () => { const v = LU.Events.view(); if (!v) { LU.G.pending = null; return; } const o = v.choices.filter(c => c.ok); LU.Events.choose((o.length ? o[Math.floor(R() * o.length)] : v.choices[0]).i); };
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const out = {};
for (const level of [25, 50, 75]) {
  const rows = { 5: [], 10: [], 20: [] };
  for (let t = 0; t < N; t++) {
    LU.G = null; LU.Game.newLife({ year: 1990, country: 'KR' });
    const G = LU.G; const P = G.P; P.flags = P.flags || {};
    let g = 0; while (G.status === 'alive' && LU.Player.ageY(P) < 28 && g++ < 1e5) { if (G.pending) choose(); else LU.Game.tick(); }
    if (G.status !== 'alive') { t--; continue; }
    LU.STAT_KEYS.forEach(k => { P.s[k] = level + (R() - 0.5) * 10; });
    P.immortal = true;
    const cap = LU.Biz.minCapital(P) * 3; P.fin.cash += cap; P.ap = 10;
    const r = LU.Biz.found(P, LU.INDUSTRY_KEYS[Math.floor(R() * LU.INDUSTRY_KEYS.length)], cap);
    if (!r.ok) { t--; continue; }
    const co = r.co; const start = LU.Fin.netWorth(P);
    for (let m = 1; m <= 240; m++) {
      let gg = 0; while (G.pending && gg++ < 20) choose();
      if (G.status !== 'alive') break;
      if (co.status === 'active' && co.player) {
        P.ap = Math.max(P.ap, 6);
        if (m % 3 === 0 && co.capacity < 0.9 && co.cash > 0) LU.Biz.act(P, co, 'hire', Math.max(1, Math.round(co.employees * 0.2)));
        else if (m % 3 === 0 && co.production > co.demand * 1.4 && co.employees > 1) LU.Biz.act(P, co, 'fire', Math.max(1, Math.round(co.employees * 0.2)));
        if (m % 12 === 1) LU.Biz.act(P, co, 'rd', co.revenue * 0.08);
        if (m % 6 === 0) LU.Biz.act(P, co, 'product');
        if (m % 12 === 6 && co.cash < co.revenue * 3) LU.Biz.act(P, co, 'raise');
      }
      LU.Game.tick();
      if (rows[m / 12]) rows[m / 12].push({ alive: co.status === 'active' && co.player, val: co.status === 'active' ? co.valuation : 0, own: co.ownerPct, nw: LU.Fin.netWorth(P), x: LU.Fin.netWorth(P) / start });
    }
  }
  out[level] = {};
  for (const y of [5, 10, 20]) {
    const a = rows[y]; if (!a.length) continue;
    out[level][y + 'y'] = {
      survive: (a.filter(x => x.alive).length / a.length * 100).toFixed(0) + '%',
      valMed: LU.fmtMoney(pct(a.map(x => x.val), 0.5)), valP90: LU.fmtMoney(pct(a.map(x => x.val), 0.9)),
      nwMed: LU.fmtMoney(pct(a.map(x => x.nw), 0.5)), nwX_med: pct(a.map(x => x.x), 0.5).toFixed(1), nwX_p10: pct(a.map(x => x.x), 0.1).toFixed(1), nwX_p90: pct(a.map(x => x.x), 0.9).toFixed(1),
      lose: (a.filter(x => x.x < 1).length / a.length * 100).toFixed(0) + '%',
    };
  }
}
console.log(JSON.stringify(out, null, 1));
