/* Exhaustive event coverage: for several life states, force every event whose condition holds
   (plus every chain's first stage with sample data) and try every choice. Reports runtime errors.
   Usage: node tests/events.test.js */
const { load } = require('./harness');
const { LU } = load();
const errors = [];
console.error = (...a) => errors.push(a.map(String).join(' '));

function makeState(kind) {
  LU.G = null; LU.Game.newLife({ year: 1990, country: 'KR', gender: kind === 'child' ? 'F' : 'M' });
  const G = LU.G, P = G.P;
  const months = kind === 'child' ? 96 : kind === 'elder' ? 900 : 420;
  P.flags.godmode = 1;
  for (let i = 0; i < months; i++) { while (G.pending) { const v = LU.Events.view(); LU.Events.choose(v.choices.find(c => c.ok)?.i ?? 0); } LU.Game.tick(); }
  while (G.pending) { const v = LU.Events.view(); LU.Events.choose(v.choices.find(c => c.ok)?.i ?? 0); }
  if (kind !== 'child') {
    P.edu.level = 6; P.edu.degrees.push({ type: '박사', level: 6, field: 'physics', T: G.T, deg: 'md' }, { type: 'JD', level: 5, field: 'law', T: G.T, deg: 'jd' });
    LU.STAT_KEYS.forEach(k => (P.s[k] = Math.max(P.s[k], 60)));
    P.fin.cash += 5e6; P.ap = 12;
    const sp = LU.Rel.meet(P, 'lover', { closeness: 80 }); LU.Family.marry(P, sp); LU.Family.newChild(P, sp).birthT -= 12 * 10;
    LU.Biz.found(P, 'ai', 1e6);
    LU.Rel.meet(P, 'rival', {}); LU.Rel.meet(P, 'coworker', {}); LU.Rel.meet(P, 'boss', {});
    P.fin.props.push({ id: 'pp', name: 'x', type: '아파트', base: 1e5, reAt: G.world.eco.re, mult: 1, home: true, country: P.country, T: G.T });
  }
  const jobs = { sci: 'astronomer', pol: 'president', astro: 'astronaut', art: 'singer', sport: 'footballer', elder: 'professor', child: null, mil: 'officer', med: 'surgeon', biz: 'banker' };
  if (jobs[kind]) { LU.Career.startJob(P, jobs[kind], { level: 3, noColleagues: true }); P.politics.party = G.world.countries[P.country].parties[0].name; P.politics.termEnd = G.T + 60; P.politics.terms = { president: 1 }; P.politics.approval = 50; }
  P.space.missions.push({ type: 'orbit', T: G.T });
  return JSON.stringify(G);
}
const sample = {
  war: { a: 'KR', b: 'JP', enemy: 'JP' }, war_end: { a: 'KR', b: 'JP' }, war_world: { a: 'US', b: 'CN' }, diplo_crisis: { a: 'KR', b: 'JP', other: 'JP' },
  coup: { strength: 55, country: 'KR' }, revolution: { country: 'KR' }, gov_collapse: { country: 'KR' }, reform: { country: 'KR' },
  split: { country: 'KR', newId: 'KR2', newName: '부산 공화국', city: '부산' }, new_nation: { newId: 'KR', newName: '대한민국' },
  econ_crisis: { crash: 35 }, market_crash: { crash: 45 }, earthquake: { sev: 60, label: '규모 7.5 대지진' }, climate: { sev: 50, label: '대홍수' }, mega_disaster: { sev: 80, label: '초대형 쓰나미' },
  pandemic: { name: '신종 바이러스', sev: 60 }, asteroid: { size: 800, risk: true }, tech_revolution: { field: 'ai', ms: 2 }, industry_shift: { field: 'automation' },
  space_race: { country: 'US' }, treaty: { topic: '기후' }, env_change: { ev: '해수면 상승' }, social_change: { ev: '원격 근무' }, migration: { from: 'JP', to: 'KR' },
  alien_world: { kind: 'signal' }, national_election: { party: 'x', change: true }, disease: { id: 'cancer', name: '암' }, parent_death: { rid: 'none' }, spouse_death: { rid: 'none' },
  campaign: { office: 'lawmaker', cost: 1000 }, term_end: { office: 'president' }, lottery: { prize: 1e7, odds: 1 / 8145060 }, inheritance: { amount: 1e8 },
  school_access: { next: 'middle' }, graduation: { type: 'uni', field: 'physics', gpa: 3.5 }, abroad_return: { home: 'KR' }, promotion: { from: 1 }, fired: { reason: 'layoff' },
  travel_encounter: { cid: 'JP' }, national_hero: { why: '테스트' }, rescue: { why: '화재' }, alien_life: { where: '화성' },
};
let tried = 0;
const kinds = ['sci', 'pol', 'astro', 'art', 'sport', 'elder', 'child', 'mil', 'med', 'biz'];
for (const kind of kinds) {
  const snap = makeState(kind);
  for (const ev of Object.values(LU.EVENTS)) {
    const isStart = !ev.chain || ev.stage === LU.CHAINS[ev.chain].start;
    if (!isStart) continue;
    LU.G = JSON.parse(snap);
    const c = LU.ctx({ d: ev.chain ? Object.assign({}, sample[ev.chain] || {}) : {} });
    let condOk = true; try { condOk = !ev.cond || ev.cond(c); } catch (e) { condOk = false; }
    if (!condOk) continue;
    const nChoices = ev.choices ? ev.choices.length : 1;
    for (let i = 0; i < nChoices; i++) {
      LU.G = JSON.parse(snap);
      try {
        if (ev.chain) { const ch = LU.Events.startChain(ev.chain, Object.assign({}, sample[ev.chain] || {}), 0); if (!ch) continue; ch.stage = ev.stage; LU.G.pending = { id: ev.id, cid: ch.cid, T: LU.G.T }; }
        else if (ev.start) { LU.Events.force(ev.id); if (!LU.G.pending) continue; }
        else if (ev.choices) LU.G.pending = { id: ev.id, cid: null, T: LU.G.T };
        else { LU.Events.applyAuto(ev, LU.ctx(), null); tried++; continue; }
        const v = LU.Events.view(); if (!v) continue;
        if (!v.choices[i]) continue;
        LU.Events.choose(v.choices[i].i); tried++;
        // follow the chain to its end, taking the first available choice
        for (let step = 0; step < 8; step++) {
          for (let m = 0; m < 80 && !LU.G.pending && LU.G.chains.length; m++) { LU.G.T++; LU.Events.process(); }
          if (!LU.G.pending) break;
          const v2 = LU.Events.view(); if (!v2) break;
          LU.Events.choose((v2.choices.find(x => x.ok) || v2.choices[0]).i);
        }
      } catch (e) { errors.push(`[${kind}] ${ev.id} #${i}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); }
    }
  }
}
const uniq = [...new Set(errors)];
console.log('choices exercised:', tried, 'errors:', uniq.length);
uniq.slice(0, 40).forEach(e => console.log(' -', e));
process.exitCode = uniq.length ? 1 : 0;
