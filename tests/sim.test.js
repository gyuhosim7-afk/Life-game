/* Headless simulation test: plays many full lives choosing random options and
   reports errors, lifespan, event frequency and content counts.
   Usage: node tests/sim.test.js [lives] */
const { load } = require('./harness');
const { LU, store } = load();

const N = Number(process.argv[2] || 30);
const errors = [];
const origErr = console.error;
console.error = (...a) => { errors.push(a.map(String).join(' ')); };

// ---------- content counts ----------
const counts = {
  stats: LU.STATS.length, traits: LU.TRAITS.length, jobs: LU.JOBS.length, countries: LU.COUNTRY_DEFS.length,
  events: Object.keys(LU.EVENTS).length, chains: Object.keys(LU.CHAINS).length, majorTypes: Object.keys(LU.MAJOR_TYPES).length,
  rare: LU.RARE_IDS.length, achievements: LU.ACH.length, industries: LU.INDUSTRY_KEYS.length, techs: LU.TECH_KEYS.length,
};
console.log('CONTENT', JSON.stringify(counts));
const fail = [];
if (counts.stats < 100) fail.push('stats < 100');
if (counts.jobs < 100) fail.push('jobs < 100');
if (counts.majorTypes < 40) fail.push('major types < 40: ' + counts.majorTypes);
if (counts.achievements < 200) fail.push('achievements < 200: ' + counts.achievements);
if (counts.events < 300) fail.push('events < 300: ' + counts.events);
const missingMajors = []; for (let i = 1; i <= 50; i++) if (!LU.MAJOR_TYPES[i]) missingMajors.push(i);
if (missingMajors.length) fail.push('missing major numbers: ' + missingMajors.join(','));

// every chain referenced by startChain/start must exist
const allSrc = require('fs').readdirSync(__dirname + '/../js', { recursive: true }).filter(f => f.endsWith('.js')).map(f => require('fs').readFileSync(__dirname + '/../js/' + f, 'utf8')).join('\n');
const refs = new Set([...allSrc.matchAll(/startChain\('([a-z_0-9]+)'/g)].map(m => m[1]).concat([...allSrc.matchAll(/chain: '([a-z_0-9]+)'/g)].map(m => m[1])).concat([...allSrc.matchAll(/start: '([a-z_0-9]+)'/g)].map(m => m[1])));
const missingChains = [...refs].filter(r => !LU.CHAINS[r]);
if (missingChains.length) fail.push('missing chains: ' + missingChains.join(','));

// ---------- play lives ----------
const res = { ages: [], interactive: 0, auto: 0, years: 0, majors: {}, rare: 0, ach: 0, jobs: 0, deaths: {}, chainsMax: 0, nw: [], types: {} };
const seen = {};
for (let life = 0; life < N; life++) {
  LU.G = null;
  LU.Game.newLife({});
  const G = LU.G;
  let guard = 0;
  while (G.status === 'alive' && guard++ < 200000) {
    if (G.pending) {
      const v = LU.Events.view();
      if (!v) { G.pending = null; continue; }
      seen[v.id] = (seen[v.id] || 0) + 1;
      const opts = v.choices.filter(c => c.ok);
      const pick = v.id.startsWith('disease:') && opts.length ? opts[0] : opts.length ? opts[Math.floor(Math.random() * opts.length)] : v.choices[0];
      try { LU.Events.choose(pick ? pick.i : 0); } catch (e) { errors.push(`choose ${v.id}: ${e.stack}`); G.pending = null; }
      res.interactive++;
      continue;
    }
    // occasionally perform random player actions like a real player
    const P = G.P; const age = LU.Player.ageY(P);
    try {
      if (!P.job && age >= 18 && !P.edu.enrolled && Math.random() < 0.15) { const js = LU.JOBS.filter(j => LU.Career.eligible(P, j).ok); if (js.length) LU.Act.apply(P, js[Math.floor(Math.random() * js.length)].id); }
      if (Math.random() < 0.05) {
        const acts = [
          () => { const js = LU.JOBS.filter(j => LU.Career.eligible(P, j).ok); if (js.length && (!P.job || Math.random() < 0.2)) LU.Act.apply(P, js[Math.floor(Math.random() * js.length)].id); },
          () => { if (age >= 18 && !P.edu.enrolled && P.edu.level >= 3 && P.edu.level < 6) { const t = ['uni', 'master', 'phd', 'jd', 'md', 'vocational'][Math.floor(Math.random() * 6)]; LU.Act.enroll(P, t, LU.MAJOR_KEYS[Math.floor(Math.random() * LU.MAJOR_KEYS.length)]); } },
          () => { const fs = Object.keys(LU.FOCUS); LU.Act.setFocus(P, fs[Math.floor(Math.random() * fs.length)], LU.STAT_KEYS[Math.floor(Math.random() * 113)]); },
          () => { const r = LU.Rel.active(P); if (r.length) LU.Rel.interact(P, r[Math.floor(Math.random() * r.length)], ['talk', 'hangout', 'gift', 'help', 'confess', 'propose', 'mentor', 'research'][Math.floor(Math.random() * 8)]); },
          () => { if (age > 16) LU.Rel.socialize(P); },
          () => { if (age > 20 && Math.random() < 0.3 && !LU.Biz.mainCompany(P)) LU.Biz.found(P, LU.INDUSTRY_KEYS[Math.floor(Math.random() * 20)], LU.Biz.minCapital(P) * 1.2); },
          () => { const co = LU.Biz.mainCompany(P); if (co) { const a = ['hire', 'rd', 'mkt', 'product', 'raise', 'invest', 'ipo', 'withdraw'][Math.floor(Math.random() * 8)]; LU.Biz.act(P, co, a, a === 'rd' || a === 'mkt' ? co.revenue * 0.05 : a === 'invest' ? P.fin.cash * 0.3 : a === 'withdraw' ? co.cash * 0.1 : 3); } },
          () => { if (age > 25) { if (!P.politics.party) LU.Politics.joinParty(P, LU.G.world.countries[P.country].parties[0].name); else LU.Politics.run(P, ['lawmaker', 'mayor', 'governor', 'president'][Math.floor(Math.random() * 4)]); } },
          () => { if (age > 24) LU.Space.apply(P); },
          () => { LU.Act.buyFund(P, P.fin.cash * 0.3); },
          () => { LU.Act.checkup(P); },
          () => { if (age > 18) LU.Travel.trip(P, Object.keys(LU.G.world.countries)[Math.floor(Math.random() * 24)]); },
          () => { LU.Act.lottery(P, 1); },
          () => { if (Math.random() < 0.2) LU.Act.buyProp(P, 'apt', true); },
          () => { if (age > 62 && P.job) LU.Act.retire(P); },
        ];
        acts[Math.floor(Math.random() * acts.length)]();
      }
      LU.Game.tick();
    } catch (e) { errors.push(`tick: ${e.stack}`); break; }
    res.chainsMax = Math.max(res.chainsMax, G.chains.length);
  }
  const P = G.P;
  res.ages.push(P.deathAge);
  res.years += P.deathAge;
  res.deaths[P.cause] = (res.deaths[P.cause] || 0) + 1;
  Object.keys(P.major).forEach(k => (res.majors[k] = (res.majors[k] || 0) + 1));
  res.rare += P.rare.length;
  res.ach += Object.keys(G.ach).length;
  res.jobs += P.jobsHad.length;
  res.nw.push(LU.Fin.netWorth(P));
  res.auto += G.eventLog.filter(e => e.auto).length;
  const rec = G.lastRecord; if (rec) res.types[rec.type] = (res.types[rec.type] || 0) + 1;
  // round-trip save
  try { LU.save(); const g2 = JSON.parse(store[LU.SAVE_KEY]); if (!g2.P) errors.push('save missing P'); } catch (e) { errors.push('save: ' + e); }
  // heir continuation occasionally
  if (life % 5 === 1) { const kid = P.rels.find(r => r.type === 'child' && r.alive && LU.Player.ageY(r) >= 16); if (kid) { try { LU.Game.continueAsHeir(kid.id); for (let m = 0; m < 240 && LU.G.status === 'alive'; m++) { if (LU.G.pending) { const v = LU.Events.view(); LU.Events.choose(v.choices.find(c => c.ok)?.i ?? 0); } else LU.Game.tick(); } } catch (e) { errors.push('heir: ' + e.stack); } } }
}
const ages = res.ages.slice().sort((a, b) => a - b);
console.log('LIVES', N, 'avg age', (res.years / N).toFixed(1), 'median', ages[Math.floor(N / 2)], 'min', ages[0], 'max', ages[N - 1]);
console.log('interactive events/yr', (res.interactive / res.years).toFixed(2), 'auto/yr', (res.auto / res.years).toFixed(2));
console.log('avg majors types', (Object.values(res.majors).reduce((a, b) => a + b, 0) / N).toFixed(1), 'rare/life', (res.rare / N).toFixed(2), 'ach/life', (res.ach / N).toFixed(1), 'jobs/life', (res.jobs / N).toFixed(1));
console.log('majors seen', JSON.stringify(res.majors));
console.log('deaths', JSON.stringify(res.deaths));
console.log('life types', JSON.stringify(res.types));
console.log('networth median', LU.fmtMoney(res.nw.sort((a, b) => a - b)[Math.floor(N / 2)]), 'max chains', res.chainsMax);
console.log('distinct interactive events seen', Object.keys(seen).length);
console.error = origErr;
const uniqErr = [...new Set(errors)];
if (uniqErr.length) { console.log('ERRORS (' + errors.length + '):'); uniqErr.slice(0, 25).forEach(e => console.log(' - ' + e.split('\n').slice(0, 4).join(' | '))); }
if (fail.length) console.log('CONTENT FAIL:', fail.join('; '));
process.exitCode = uniqErr.length || fail.length ? 1 : 0;
