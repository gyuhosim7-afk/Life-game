/* Player monthly simulation: stat growth, health, mortality, happiness */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;

  const Player = LU.Player = {};
  const SCHOOL_STATS = ['int', 'lrn', 'mem', 'foc', 'comprehend', 'math', 'lang', 'history', 'logic', 'social', 'recall', 'attention', 'bio', 'physics', 'chem', 'writing'];

  Player.ageY = (P, T = LU.G.T) => Math.floor((T - P.birthT) / 12);
  Player.ageF = (P, T = LU.G.T) => (T - P.birthT) / 12;

  Player.trainMap = (P, age) => {
    const m = {};
    const add = (keys, v) => keys.forEach(k => (m[k] = (m[k] || 0) + v));
    let focus = P.focus;
    const F = LU.FOCUS[focus] || LU.FOCUS.rest;
    if (age < 6) add(LU.FOCUS.play.stats, 1.2);
    if (focus === 'selfdev' && P.trainStat) add([P.trainStat], 3.5);
    else add(F.stats, 1.5);
    if (P.job && !P.job.paused) {
      const j = LU.JOB[P.job.id];
      if (j) add(j.trains, focus === 'work' || focus === 'research' || focus === 'create' ? 1.4 : 1.0);
    }
    const en = P.edu.enrolled;
    if (en) {
      const prog = LU.EDU_PROGRAMS[en.type];
      const studyBoost = focus === 'study' ? 1.6 : focus === 'research' ? 1.2 : 0.8;
      if (prog && prog.school) add(SCHOOL_STATS, 0.55 * studyBoost);
      if (en.field && LU.MAJORS[en.field]) add(LU.MAJORS[en.field].stats, 1.3 * studyBoost);
      if (prog && prog.stats) add(prog.stats, 1.2 * studyBoost);
    }
    return m;
  };

  // Grow/decline stats over `months` (default 1)
  Player.growStats = (P, T, months = 1, fast = false) => {
    const age = Player.ageF(P, T);
    const train = Player.trainMap(P, age);
    const lrnF = 0.6 + (P.s.lrn || 30) / 125;
    const selF = 1.25 - (P.s.sel || 30) / 200;
    for (const st of LU.STATS) {
      const k = st.key; if (k === 'luck') continue;
      const cur = P.s[k], pot = P.pot[k], cap = P.cap[k] || 100;
      const tr = train[k] || 0;
      let g = 0;
      if (st.cat === 'pro') {
        const ceil = Math.min(cap, pot * 1.25 + 10);
        const room = clamp((ceil - cur) / 30, 0.02, 1.5);
        g = (age < 10 ? 0.12 : 0.25) * tr * room * lrnF + (age > 5 ? 0.002 : 0);
      } else {
        let rate;
        if (st.cat === 'physical') rate = age < 20 ? 0.5 : age < 30 ? 0.18 : 0.02;
        else if (st.cat === 'social') rate = age < 6 ? 0.25 : age < 25 ? 0.28 : age < 60 ? 0.1 : 0.03;
        else rate = age < 6 ? 0.45 : age < 18 ? 0.42 : age < 25 ? 0.22 : age < 60 ? 0.06 : 0.01;
        const roomN = clamp((pot - cur) / 40, 0, 1.5);
        const ceilT = Math.min(cap, pot * 1.15 + 10);
        const roomT = clamp((ceilT - cur) / 30, 0.02, 1.5);
        g = rate * roomN * (st.cat === 'physical' ? 1 : lrnF) + 0.1 * tr * roomT * lrnF;
        // aging decline
        if (st.cat === 'physical' && age > 35) g -= 0.012 * (age - 35) / 10 * selF * (tr > 0 ? 0.6 : 1);
        if ((st.cat === 'basic' || st.cat === 'mental') && age > 68 && k !== 'wis') g -= 0.012 * (age - 68) / 10 * selF;
        if (k === 'wis' && age > 30) g += 0.01;
      }
      if (g !== 0) P.s[k] = clamp(cur + g * months, 0, cap);
      if (tr > 0 && P.s[k] > pot - 2 && pot < cap) P.pot[k] = Math.min(cap, pot + 0.006 * tr * months);
    }
    // trait drift from training (curiosity, altruism etc. appear in focus lists)
    for (const k of Object.keys(train)) if (P.tr[k] !== undefined) P.tr[k] = clamp(P.tr[k] + 0.02 * train[k] * months, 0, 100);
    // Reputation drifts toward fame-based level
    if (!fast) P.s.reputation = clamp(P.s.reputation + ((Math.min(100, P.fame) * 0.5 + 25) - P.s.reputation) * 0.002, 0, 100);
  };

  Player.tickMonth = () => {
    const G = LU.G, P = G.P;
    if (!P.alive) return;
    const age = Player.ageY(P);
    // Pending sibling births
    P.rels.forEach(r => { if (r.pendingBirth && G.T >= r.birthT) { r.pendingBirth = false; r.alive = true; LU.tl(`${r.role} ${r.name}이(가) 태어났다.`, 'family'); } });
    // focus auto-adjust for small children
    const F = LU.FOCUS[P.focus];
    if (!F || age < F.minAge || (F.maxAge && age > F.maxAge)) P.focus = age < 6 ? 'play' : age < 15 ? 'study' : 'rest';
    Player.growStats(P, G.T, 1);
    if ((G.T - P.birthT) % 12 === 0) { P.hist = P.hist || []; P.hist.push({ a: age, h: Math.round(P.happy), b: Math.round(P.hp.body) }); }
    LU.Edu.tick(P, age);
    LU.Career.tick(P, age);
    LU.Fin.tick(P, age);
    LU.Biz.tickPlayer(P);
    LU.Health.tick(P, age);
    LU.Rel.tick(P, age);
    LU.Family.tick(P, age);
    Player.happiness(P, age);
    P.ap = Math.min(12, (P.ap || 0) + 2);
    // fame decay
    P.fame = Math.max(0, P.fame - P.fame * 0.004);
    if (Player.mortality(P, age)) return;
  };

  Player.happiness = (P, age) => {
    const G = LU.G;
    const top = P.rels.filter(r => r.alive && r.status === 'active').sort((a, b) => b.closeness - a.closeness).slice(0, 5);
    const relScore = top.length ? LU.avg(top.map(r => r.closeness)) : 15;
    const sp = P.spouseId ? P.rels.find(r => r.id === P.spouseId && r.alive) : null;
    const living = LU.Fin.livingCost(P);
    const secure = P.independent ? clamp((LU.Fin.liquid(P) / Math.max(1, living)) * 4 + (P.fin.incomeM > living ? 30 : 0), 0, 100) : clamp(40 + P.household.cls * 10, 0, 100);
    const jobSat = P.job ? clamp(40 + P.job.perf * 40 + P.job.level * 4, 0, 100) : (age < 22 || P.retired ? 55 : 30);
    let h = P.hp.body * 0.16 + P.hp.mental * 0.18 + relScore * 0.2 + secure * 0.14 + jobSat * 0.1 + (sp ? sp.closeness * 0.08 : 3) - P.hp.stress * 0.18
      + (P.tr.optimism - 50) * 0.15 + LU.LIFESTYLES[P.lifestyle].happy + P.mood + 14;
    P.happy = clamp(P.happy * 0.8 + clamp(h, 0, 100) * 0.2, 0, 100);
    P.mood *= 0.9;
    G.happySum += P.happy; G.happyN += 1;
  };

  Player.annualRisk = (P, detail) => {
    const age = Player.ageY(P);
    const G = LU.G, W = G.world, C = W.countries[P.country];
    const ageF = Player.ageF(P);
    let annual = 4.5e-5 * Math.exp(0.0916 * ageF);
    const hc = C ? C.healthcare : 50;
    const childExtra = ageF < 5 ? 0.012 * Math.pow(1 - hc / 100, 2) * (LU.yOf(G.T) < 1970 ? 2 : 1) : 0;
    let mult = P.hp.body < 15 ? 6 : P.hp.body < 30 ? 3 : P.hp.body < 50 ? 1.6 : P.hp.body < 70 ? 1.1 : 0.85;
    mult *= Math.max(0.35, 1 - (W.tech.medical || 50) / 260) * LU.clamp(1 + (65 - hc) / 45, 0.6, 2.2);
    mult *= 1 + Math.max(0, P.hp.stress - 70) / 100;
    mult *= 1 - LU.LIFESTYLES[P.lifestyle].health * 2;
    let lethal = 0;
    for (const d of P.hp.diseases) { const D = LU.DISEASES[d.id]; if (D && D.lethal) lethal += D.lethal * (d.sev / 100) * (d.treated ? 0.35 : 1); }
    annual = annual * mult + lethal;
    const j = P.job ? LU.JOB[P.job.id] : null;
    if (j && j.danger) annual += j.danger * (1.2 - (P.s.survival || 0) / 200);
    if (C && C.atWar.length && age >= 18 && age < 50) annual += 0.002;
    if (W.pandemic) annual += 0.0004 * W.pandemic.sev / 50 * (ageF > 65 ? 4 : 1);
    annual += 0.0003; // accidents
    if (ageF < 15) annual *= 0.35; // childhood is protected so lives do not end too early
    annual += childExtra;
    if (P.flags.godmode) annual = 0;
    return detail ? { annual, lethal, j } : clamp(annual, 0, 0.98);
  };

  Player.mortality = (P, age) => {
    const { annual, lethal, j } = Player.annualRisk(P, true);
    const ageF = Player.ageF(P);
    const monthly = 1 - Math.pow(1 - clamp(annual, 0, 0.98), 1 / 12);
    if (R.chance(monthly)) {
      let cause;
      const ds = P.hp.diseases.filter(d => LU.DISEASES[d.id] && LU.DISEASES[d.id].lethal);
      if (ds.length && R.chance(Math.min(0.95, lethal / Math.max(annual, 1e-6)))) { const D = LU.DISEASES[R.weighted(ds, d => d.sev * LU.DISEASES[d.id].lethal).id]; cause = D.death || D.name; }
      else if (j && j.danger && R.chance(j.danger / annual)) cause = '직무 중 사고';
      else if (ageF > 78) cause = R.pick(['노환', '노환', '노환', '심부전', '폐렴']);
      else if (ageF < 5) cause = '영유아 질환';
      else cause = R.pick(['교통사고', '갑작스러운 심정지', '불의의 사고', '급성 질환']);
      LU.Life.die(cause);
      return true;
    }
    return false;
  };
})();
