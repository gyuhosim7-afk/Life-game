/* Event context and effect application */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;

  const getStat = (P, k) => (P.s[k] !== undefined ? P.s[k] : P.tr[k] !== undefined ? P.tr[k] : 0);
  LU.getStat = getStat;
  LU.statAvg = (P, keys) => LU.avg(keys.map(k => getStat(P, k)));

  // Chance of success given stats vs difficulty. Never certain, never impossible.
  LU.chanceOf = (P, keys, diff, luckW = 0.15) => {
    const v = LU.statAvg(P, keys);
    const luck = (getStat(P, 'luck') - 50) * luckW;
    return clamp(LU.sigmoid((v + luck - diff) / 11), 0.04, 0.96);
  };

  LU.monthlyRefIncome = () => {
    const G = LU.G; const C = G.world.countries[G.P.country];
    return (C ? C.gdpc : 20000) / 12;
  };

  LU.ctx = (extra = {}) => {
    const G = LU.G, P = G.P, W = G.world;
    const C = W.countries[P.country];
    const job = P.job ? LU.JOB[P.job.id] : null;
    const age = Math.floor((G.T - P.birthT) / 12);
    const c = {
      G, P, W, C, T: G.T, age, job, js: P.job, eco: W.eco, R, d: {}, changes: [], year: LU.yOf(G.T),
      jobCat: job ? job.cat : null,
      inc: LU.monthlyRefIncome(),
      s: (k) => getStat(P, k),
      has: (f) => !!P.flags[f],
      isJob: (...ids) => !!(job && ids.includes(job.id)),
      inCat: (...cats) => !!(job && cats.includes(job.cat)),
      chance: (keys, diff, lw) => LU.chanceOf(P, keys, diff, lw),
      check: (keys, diff, lw) => R.chance(LU.chanceOf(P, keys, diff, lw)),
      fx: (obj) => { LU.applyFx(c, obj); return c; },
      rel: (pred) => P.rels.find(r => r.alive && r.status === 'active' && pred(r)),
      spouse: () => P.spouseId ? P.rels.find(r => r.id === P.spouseId && r.alive) : null,
      kids: () => P.rels.filter(r => r.type === 'child' && r.alive),
      netWorth: () => LU.Fin.netWorth(P),
      tech: (k) => W.tech[k] || 0,
      cname: C ? C.name : '',
    };
    Object.assign(c, extra);
    return c;
  };

  const fmtD = (v, money) => (money ? (v >= 0 ? '+' : '') + LU.fmtMoney(v) : (v >= 0 ? '+' : '') + (Math.abs(v) < 10 ? Math.round(v * 10) / 10 : Math.round(v)));

  LU.changeStat = (P, k, d, c) => {
    if (P.s[k] !== undefined) {
      const before = P.s[k];
      P.s[k] = clamp(P.s[k] + d, 0, P.cap[k] || 100);
      if (d > 0 && P.s[k] > P.pot[k]) P.pot[k] = Math.min(P.cap[k] || 100, P.pot[k] + d * 0.5);
      const real = P.s[k] - before;
      if (c && Math.abs(real) >= 0.05) c.changes.push(`${LU.statName(k)} ${fmtD(real)}`);
    } else if (P.tr[k] !== undefined) {
      P.tr[k] = clamp(P.tr[k] + d, 0, 100);
      if (c) c.changes.push(`성격:${LU.statName(k)} ${fmtD(d)}`);
    }
  };

  // Apply an effect object. Values may be functions of c.
  LU.applyFx = (c, fx) => {
    if (!fx) return;
    const P = c.P, G = c.G, W = c.W;
    const val = (v) => (typeof v === 'function' ? v(c) : Array.isArray(v) ? R.float(v[0], v[1]) : v);
    for (const key of Object.keys(fx)) {
      const v = fx[key];
      switch (key) {
        case 's': case 't':
          for (const k of Object.keys(v)) LU.changeStat(P, k, val(v[k]), c);
          break;
        case 'money': {
          const m = Math.round(val(v));
          P.fin.cash += m; if (m) c.changes.push(`현금 ${fmtD(m, true)}`);
          break;
        }
        case 'moneyInc': { // multiples of monthly reference income
          const m = Math.round(val(v) * c.inc);
          P.fin.cash += m; if (m) c.changes.push(`현금 ${fmtD(m, true)}`);
          break;
        }
        case 'moneyPct': { // percent of positive net worth
          const nw = Math.max(0, LU.Fin.netWorth(P));
          const m = Math.round(nw * val(v) / 100);
          P.fin.cash += m; if (m) c.changes.push(`재산 ${fmtD(m, true)}`);
          break;
        }
        case 'body': { const d = val(v); P.hp.body = clamp(P.hp.body + d, 0, 100); c.changes.push(`신체 건강 ${fmtD(d)}`); break; }
        case 'mental': { const d = val(v); P.hp.mental = clamp(P.hp.mental + d, 0, 100); c.changes.push(`정신 건강 ${fmtD(d)}`); break; }
        case 'stress': { const d = val(v); P.hp.stress = clamp(P.hp.stress + d, 0, 100); c.changes.push(`스트레스 ${fmtD(d)}`); break; }
        case 'happy': { const d = val(v); P.mood = clamp(P.mood + d, -60, 60); c.changes.push(`행복 ${fmtD(d)}`); break; }
        case 'fame': { const d = val(v); P.fame = clamp(P.fame + d, 0, 150); c.changes.push(`명성 ${fmtD(d)}`); break; }
        case 'impact': { const d = val(v); P.impact += d; c.changes.push(`세계 영향력 ${fmtD(d)}`); break; }
        case 'karma': P.karma += val(v); break;
        case 'perf': if (P.job) { const d = val(v); P.job.perf = clamp(P.job.perf + d, 0, 1.2); c.changes.push(`업무 성과 ${fmtD(d * 100)}`); } break;
        case 'flag': [].concat(v).forEach(f => (P.flags[f] = G.T)); break;
        case 'unflag': [].concat(v).forEach(f => delete P.flags[f]); break;
        case 'cnt': for (const k of Object.keys(v)) P.counts[k] = (P.counts[k] || 0) + val(v[k]); break;
        case 'world': {
          const C = v.country ? W.countries[v.country] : c.C; if (!C) break;
          const map = { stab: 'stability', mil: 'military', edu: 'edu', sci: 'science', unrest: 'unrest', health: 'healthcare', culture: 'culture' };
          for (const k of Object.keys(v)) {
            if (k === 'country') continue;
            const d = val(v[k]);
            if (k === 'econ') { C.gdpc *= 1 + d / 100; c.changes.push(`${C.name} 경제 ${fmtD(d)}%`); }
            else if (k === 'approval') { C.gov.approval = clamp(C.gov.approval + d, 0, 100); c.changes.push(`정부 지지율 ${fmtD(d)}`); }
            else if (k === 'legit') { C.gov.legitimacy = clamp(C.gov.legitimacy + d, 0, 100); }
            else if (map[k]) { C[map[k]] = clamp(C[map[k]] + d, 0, 100); c.changes.push(`${C.name} ${({ stab: '안정성', mil: '군사력', edu: '교육 수준', sci: '과학 수준', unrest: '사회 불안', health: '의료 수준', culture: '문화' })[k]} ${fmtD(d)}`); }
          }
          break;
        }
        case 'tech': for (const k of Object.keys(v)) { const d = val(v[k]); W.tech[k] = clamp(W.tech[k] + d, 0, 100); c.changes.push(`세계 ${LU.TECHS[k].name} 기술 ${fmtD(d)}`); } break;
        case 'eco': {
          if (v.cycle) W.eco.cycle = clamp(W.eco.cycle + val(v.cycle), -1.5, 1.5);
          if (v.stock) W.eco.stock *= 1 + val(v.stock) / 100;
          if (v.re) W.eco.re *= 1 + val(v.re) / 100;
          break;
        }
        case 'ach': [].concat(v).forEach(id => LU.Ach.unlock(id)); break;
        case 'tl': LU.tl(typeof v === 'function' ? v(c) : v, fx.tlKind || 'event'); break;
        case 'hist': LU.hist(typeof v === 'function' ? v(c) : v, fx.histCat || 'people', true); break;
        case 'news': LU.World.addNews(typeof v === 'function' ? v(c) : v, fx.newsCat || 'people', true); break;
        case 'disease': LU.Health.contract(P, v, c); break;
        case 'cure': LU.Health.cure(P, v, c); break;
        case 'loseJob': if (P.job) { LU.Career.leaveJob(P, v === true ? '해고' : v); c.changes.push('직장을 잃었다'); } break;
        case 'relAll': P.rels.forEach(r => { if (r.alive && r.status === 'active') r.closeness = clamp(r.closeness + val(v), 0, 100); }); break;
        case 'spouse': { const sp = c.spouse(); if (sp) LU.Rel.mod(sp, v, c); break; }
        case 'family': P.rels.forEach(r => { if (r.fam && r.alive) LU.Rel.mod(r, v); }); if (v.closeness) c.changes.push(`가족 친밀도 ${fmtD(v.closeness)}`); break;
        case 'record': P.records.push({ T: G.T, text: val(v) }); break;
        case 'discovery': P.discoveries.push({ T: G.T, text: val(v) }); break;
        case 'invention': P.inventions.push({ T: G.T, text: val(v) }); break;
        case 'prize': P.prizes.push({ T: G.T, text: val(v) }); break;
        case 'work': P.works.push({ T: G.T, text: val(v) }); break;
        case 'company': { // modify player's main company
          const co = LU.Biz.mainCompany(P); if (!co) break;
          for (const k of Object.keys(v)) {
            const d = val(v[k]);
            if (k === 'cash') co.cash += d; else if (k === 'shareMul') co.share *= d; else if (k === 'tech') co.tech = clamp(co.tech + d, 0, 150);
            else if (k === 'rep') co.reputation = clamp(co.reputation + d, 0, 100); else if (k === 'emp') co.employees = Math.max(1, Math.round(co.employees + d));
          }
          c.changes.push(`${co.name} 상태 변화`);
          break;
        }
        case 'tlKind': case 'histCat': case 'newsCat': break;
        default: break;
      }
    }
  };

  // Format changes array for UI
  LU.fmtChanges = (arr) => {
    const merged = {};
    const order = [];
    arr.forEach(s => {
      const m = s.match(/^(.*) ([+-][\d.]+)$/);
      if (m && !s.includes('$')) { if (!(m[1] in merged)) { merged[m[1]] = 0; order.push(m[1]); } merged[m[1]] += parseFloat(m[2]); }
      else { order.push(s); merged[s] = null; }
    });
    return order.map(k => merged[k] === null ? k : `${k} ${merged[k] >= 0 ? '+' : ''}${Math.abs(merged[k]) < 10 ? Math.round(merged[k] * 10) / 10 : Math.round(merged[k])}`);
  };
})();
