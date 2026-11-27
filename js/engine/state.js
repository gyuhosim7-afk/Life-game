/* Game state creation: world init, birth generation, save/load */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;

  LU.genName = (culture, gender) => {
    const pool = LU.NAMES[culture] || LU.NAMES.english;
    const fam = R.pick(pool[0]);
    const given = R.pick(gender === 'F' ? pool[2] : pool[1]);
    return pool[3] === 'fg' ? (culture === 'korean' ? fam + given : fam + ' ' + given) : given + ' ' + fam;
  };

  const popAt = (d, y) => {
    const g = Math.pow(d.pop2020 / d.pop1950, 1 / 70) - 1;
    if (y <= 2020) return d.pop1950 * Math.pow(1 + g, y - 1950);
    const g2 = clamp(g * 0.35 - 0.003, -0.006, 0.015);
    return d.pop2020 * Math.pow(1 + g2, y - 2020);
  };
  const gdpAt = (d, y) => {
    if (y <= 2020) return d.gdp1950 * Math.pow(d.gdp2020 / d.gdp1950, (y - 1950) / 70);
    return d.gdp2020 * Math.pow(1 + d.growth / 100, y - 2020);
  };
  const regimeAt = (d, y) => { let r = d.regimeHist[0][1]; for (const [yy, rr] of d.regimeHist) if (y >= yy) r = rr; return r; };
  LU.econIndex = (c) => clamp((Math.log10(Math.max(1e8, c.gdpc * c.pop * 1e6)) - 10) * 20, 0, 100);

  LU.newCountry = (d, year, T) => {
    const regime = regimeAt(d, year);
    const baseStab = { democracy: 70, authoritarian: 55, monarchy: 62, military: 38, transitional: 35 }[regime];
    const c = {
      id: d.id, name: d.name, names: d.names, cities: d.cities.slice(), lang: d.lang,
      pop: popAt(d, year), gdpc: gdpAt(d, year), trend: d.growth, histG: (Math.pow(d.gdp2020 / d.gdp1950, 1 / 70) - 1) * 100, regime,
      stability: clamp(baseStab + R.gauss(0, 8), 15, 95), military: clamp(d.mil + R.gauss(0, 4), 5, 100),
      edu: clamp(d.edu - Math.max(0, 2020 - year) * 0.25 + R.gauss(0, 3), 10, 100),
      science: clamp(d.sci - Math.max(0, 2020 - year) * 0.2 + R.gauss(0, 3), 10, 100),
      culture: d.culture, resources: d.resources, healthcare: clamp(d.health - Math.max(0, 2020 - year) * 0.3, 10, 100),
      tax: d.tax, quake: d.quake, conscript: d.conscript, industries: d.industries.slice(), spaceYear: d.space, urban: clamp(d.urban - Math.max(0, 2020 - year) * 0.004, 0.08, 0.95), regions: d.regions.slice(),
      unrest: 10, sanctions: 0, atWar: [], alive: true, founded: null, rel: {},
      gov: { leader: LU.genName(d.names, R.chance(0.8) ? 'M' : 'F'), party: null, approval: R.int(40, 60), legitimacy: R.int(45, 80), since: T, termYears: regime === 'democracy' ? 5 : 0, nextElection: regime === 'democracy' ? T + R.int(6, 60) : null, leaderNpc: null },
      parties: [], growthLast: 0, flags: {},
    };
    if (regime === 'democracy' || regime === 'transitional') {
      const names = R.sample(LU.PARTY_NAMES, R.int(2, 4));
      let tot = 0; c.parties = names.map(n => { const s = R.int(10, 50); tot += s; return { name: n, support: s }; });
      c.parties.forEach(p => (p.support = Math.round(p.support / tot * 100)));
      c.gov.party = c.parties[0].name;
    } else {
      c.parties = [{ name: regime === 'monarchy' ? '왕실' : regime === 'military' ? '군사평의회' : '집권당', support: 100 }];
      c.gov.party = c.parties[0].name;
    }
    c.econ = LU.econIndex(c);
    c.influence = clamp(c.econ * 0.5 + c.military * 0.3 + c.culture * 0.2, 0, 100);
    return c;
  };

  LU.newCompany = (industry, country, opts = {}) => {
    const W = LU.G.world;
    const pre = R.pick(LU.COMPANY_PREFIX), suf = R.pick(LU.COMPANY_SUFFIX[industry]);
    let name = opts.name || pre + ' ' + suf;
    if (!opts.name && W.companies.some(c => c.name === name)) name = pre + R.pick(['', '글로벌 ', '뉴 ']) + suf + ' ' + R.int(2, 99);
    const tech = opts.tech ?? clamp((W.tech[LU.INDUSTRIES[industry].tech] || 30) * R.float(0.7, 1.15), 1, 100);
    const co = {
      id: LU.uid('co'), name, industry, country, founder: opts.founder || null, player: !!opts.player, ownerPct: opts.player ? 100 : 0,
      cash: opts.cash ?? R.float(5e6, 5e9), employees: opts.employees ?? R.int(200, 50000), tech, reputation: opts.reputation ?? R.int(30, 75),
      share: opts.share ?? R.float(0.005, 0.08), research: 0, production: 50, efficiency: R.int(45, 80), growth: 0,
      revenue: 0, profit: 0, valuation: 0, public: opts.public ?? R.chance(0.6), sharesOut: 1e8, foundedT: opts.T ?? LU.G.T,
      status: 'active', overseas: [], products: [], rd: 0.08, mkt: 0.05, history: [], debt: 0,
    };
    LU.World.valueCompany(co);
    return co;
  };

  LU.newNPC = (opts = {}) => {
    const W = LU.G.world, T = LU.G.T;
    const cids = Object.keys(W.countries).filter(k => W.countries[k].alive);
    const country = opts.country || R.weighted(cids, k => Math.sqrt(W.countries[k].pop));
    const C = W.countries[country];
    const gender = opts.gender || (R.chance(0.5) ? 'M' : 'F');
    const fields = ['science', 'politics', 'business', 'arts', 'sports', 'military', 'medical', 'explorer'];
    const field = opts.field || R.pick(fields);
    const ageY = opts.age ?? R.int(22, 70);
    const titles = { science: ['물리학자', '생물학자', '천문학자', 'AI 연구자', '화학자', '수학자'], politics: ['정치인', '외교관', '시민운동가'], business: ['기업가', '투자자', '경영자'], arts: ['작가', '영화 감독', '가수', '화가', '작곡가'], sports: ['축구 선수', '테니스 선수', '육상 선수', '수영 선수'], military: ['장군', '전략가'], medical: ['의사', '의료 연구자'], explorer: ['탐험가', '우주비행사', '해양 탐험가'] };
    return {
      id: LU.uid('npc'), name: LU.genName(C.names, gender), gender, country, birthT: T - ageY * 12 - R.int(0, 11), field,
      title: R.pick(titles[field]), fame: clamp(R.gauss(opts.fame ?? 25, 15), 1, 95), wealth: Math.exp(R.float(11, 19)),
      talent: clamp(R.gauss(60, 15), 20, 100), achievements: [], alive: true, deathT: null, metPlayer: false,
    };
  };

  LU.newWorld = (year, T) => {
    const W = {
      countries: {}, eco: { cycle: R.gauss(0, 0.3), phase: 'normal', growth: 2.5, inflation: 2.5, rate: 3.5, unemp: 6, stock: 100, re: 100, oil: 100, crisisUntil: 0, priceIdx: 1 },
      tech: {}, techMs: {}, companies: [], npcs: [], news: [], history: [], aliens: { signal: false, life: false, contact: false, relation: 0 },
      firsts: {}, pandemic: null, wars: [], startYear: year, newCountries: 0, space: { orbit: false, moon: false, mars: false, deep: false },
    };
    LU.G.world = W;
    LU.COUNTRY_DEFS.forEach(d => (W.countries[d.id] = LU.newCountry(d, year, T)));
    const ids = Object.keys(W.countries);
    ids.forEach(a => ids.forEach(b => { if (a < b) { const v = Math.round(clamp(R.gauss(20, 30), -80, 90)); W.countries[a].rel[b] = v; W.countries[b].rel[a] = v; } }));
    LU.TECH_KEYS.forEach(k => { W.tech[k] = clamp(LU.techAt(k, year) + R.gauss(0, 1.5), 0.5, 99); W.techMs[k] = Math.floor(W.tech[k] / 20); });
    // historical firsts already achieved
    if (year > 1961) W.space.orbit = true;
    if (year > 1969) W.space.moon = true;
    LU.INDUSTRY_KEYS.forEach(ind => {
      const n = R.int(2, 4);
      for (let i = 0; i < n; i++) {
        const cands = ids.filter(id => W.countries[id].industries.includes(ind));
        const country = cands.length && R.chance(0.75) ? R.pick(cands) : R.pick(ids);
        W.companies.push(LU.newCompany(ind, country, { T: T - R.int(12, 600) }));
      }
    });
    for (let i = 0; i < 48; i++) W.npcs.push(LU.newNPC());
    W.companies.forEach(co => { if (R.chance(0.6)) { const f = W.npcs.find(n => n.field === 'business' && !n.company); if (f) { co.founder = f.id; f.company = co.id; } } });
    return W;
  };

  const genStats = (opts) => {
    const pot = {}, cap = {}, s = {};
    const gifts = opts.gifts || R.sample(LU.STAT_KEYS, R.chance(0.15) ? 3 : R.chance(0.5) ? 2 : 1);
    const parentBoost = opts.parentBoost || 0;
    LU.STATS.forEach(st => {
      let p = R.gauss(48 + parentBoost, 14);
      if (st.cat === 'pro') p = R.gauss(55 + parentBoost, 14);
      if (gifts.includes(st.key)) p += R.float(25, 45);
      pot[st.key] = clamp(p, 8, gifts.includes(st.key) ? 150 : 100);
      cap[st.key] = gifts.includes(st.key) ? 150 : 100;
      s[st.key] = st.cat === 'physical' ? R.float(1, 4) : st.cat === 'pro' ? 0 : R.float(0.5, 3);
    });
    s.luck = clamp(R.gauss(50, 15), 1, 100); pot.luck = s.luck; // luck is innate
    s.cha = clamp(R.gauss(30, 12), 1, 100);
    return { pot, cap, s, gifts };
  };
  LU.genStats = genStats;

  LU.genTraits = (base) => {
    const t = {};
    LU.TRAIT_KEYS.forEach(k => (t[k] = clamp(R.gauss(base && base[k] !== undefined ? (base[k] + 50) / 2 : 50, 17), 2, 98)));
    return t;
  };

  LU.newRel = (o) => Object.assign({
    id: LU.uid('p'), name: '이름 없음', gender: 'M', birthT: LU.G.T - 25 * 12, type: 'friend', fam: false,
    closeness: 30, trust: 30, liking: 30, respect: 30, conflict: 0, influence: 10, shared: 0, dependence: 0, cooperation: 20,
    history: [], alive: true, status: 'active', job: null, wealth: 0, country: LU.G.P ? LU.G.P.country : 'KR', metT: LU.G.T,
    int: R.int(20, 90), cha: R.int(20, 90),
  }, o);

  // Create a fresh life. opts: {name, gender, year, keepWorld, heir(childRel), country}
  LU.newLife = (opts = {}) => {
    const prev = LU.G;
    let year, birthT;
    if (opts.keepWorld && prev && prev.world) {
      birthT = prev.T; year = LU.yOf(birthT);
    } else {
      year = opts.year || R.int(1940, 2040); birthT = year * 12 + R.int(0, 11);
    }
    const G = {
      version: LU.VERSION, T: birthT, seq: (prev && opts.keepWorld) ? prev.seq : 1, lifeNo: ((prev && prev.lifeNo) || 0) + 1,
      world: null, P: null, chains: [], eventLog: [], timeline: [], ach: {}, evState: { once: {}, last: {}, count: {} },
      pending: null, status: 'alive', generation: opts.heir ? ((prev && prev.generation) || 1) + 1 : 1, dynasty: opts.heir && prev ? (prev.dynasty || []).concat([prev.P.name]) : [],
      startedReal: Date.now(), happySum: 0, happyN: 0, worldStartYear: null,
    };
    LU.G = G;
    if (opts.keepWorld && prev && prev.world) {
      G.world = prev.world; G.world.news = G.world.news.slice(0, 100);
      if (!opts.heir && prev.P) prev.P.companies.forEach(cid => { const co = G.world.companies.find(c => c.id === cid); if (co) { co.player = false; co.rdBudget = 0; co.mktBudget = 0; } });
    } else LU.newWorld(year, birthT);
    G.worldStartYear = G.world.startYear;
    const W = G.world;
    const alive = Object.keys(W.countries).filter(k => W.countries[k].alive);
    const country = opts.country && W.countries[opts.country] ? opts.country : R.weighted(alive, k => Math.pow(W.countries[k].pop, 0.7));
    const C = W.countries[country];
    const gender = opts.gender || (R.chance(0.5) ? 'M' : 'F');

    if (opts.heir) return LU.makeHeir(opts.heir, prev);

    const rural = R.chance(1 - (C.urban ?? 0.7));
    const wc = R.weighted(LU.WEALTH_CLASSES, w => w.w * (rural ? [2.2, 1.4, 0.7, 0.3, 0.15, 0.05][w.id] : 1) * (C.gdpc < 3000 ? [2, 1.3, 0.6, 0.3, 0.2, 0.1][w.id] : 1));
    const env = R.weighted(LU.FAMILY_ENV);
    const parentBoost = (wc.id - 2) * 1.5 + R.gauss(0, 3);
    const st = genStats({ parentBoost });
    const P = {
      id: 'player', name: opts.name || LU.genName(C.names, gender), gender, birthT, alive: true, deathT: null, cause: null,
      country, city: rural ? `${R.pick(C.regions || ['남부'])} 지역 농촌` : R.pick(C.cities), rural, birthCountry: country, birthCity: null, visited: [country],
      s: st.s, pot: st.pot, cap: st.cap, gifts: st.gifts, tr: LU.genTraits(),
      hp: { body: clamp(R.gauss(85, 8), 40, 100), mental: 80, stress: 10, sleep: 80, diseases: [], care: 50 },
      happy: 60, mood: 0, fame: 0, impact: 0, karma: 0,
      fin: { cash: 0, bank: 0, fund: 0, holdings: {}, props: [], loans: [], incomeM: 0, expenseM: 0, missed: 0, peak: 0 },
      household: { cls: wc.id, clsName: wc.name, wealth: C.gdpc * wc.mult * R.float(2, 4), env: env.id, envName: env.name },
      edu: { level: 0, degrees: [], enrolled: null, gpa: 3.0, major: null, dropout: false, abroad: 0 },
      job: null, jobHist: [], jobsHad: [], retired: false, pension: 0,
      rels: [], spouseId: null, marriages: 0, divorces: 0, kidsWanted: true,
      companies: [], politics: { party: null, offices: [], campaigns: 0, wins: 0, losses: 0, policies: 0, termStart: null },
      space: { applied: false, astronaut: false, missions: [], training: 0, firsts: [] },
      focus: 'play', trainStat: null, lifestyle: 'normal', ap: 4,
      flags: {}, counts: {}, major: {}, rare: [], discoveries: [], inventions: [], prizes: [], records: [], works: [], rescues: 0,
      deathAge: null, independent: false,
    };
    P.birthCity = P.city;
    if (env.dil) P.pot.dil = clamp(P.pot.dil + env.dil, 0, P.cap.dil);
    if (env.wil) P.pot.wil = clamp(P.pot.wil + env.wil, 0, P.cap.wil);
    if (env.wis) P.pot.wis = clamp(P.pot.wis + env.wis, 0, P.cap.wis);
    if (env.independ) P.tr.independ = clamp(P.tr.independ + env.independ, 0, 100);
    P.hp.stress += env.stress; P.happy += env.happy;
    if (R.chance(0.03)) { P.hp.body -= 25; P.pot.health -= 20; P.flags.weakBorn = birthT; }
    G.P = P;

    // Parents
    const parentJobPool = LU.JOBS.filter(j => !j.special && !j.newJob && j.edu <= (wc.id >= 3 ? 6 : wc.id >= 2 ? 4 : 3) && (!j.tech || Object.entries(j.tech).every(([k, v]) => W.tech[k] >= v)));
    const mkParent = (g, type) => {
      const pj = R.weighted(parentJobPool, j => (wc.id <= 1 ? (j.cat === 'labor' || j.cat === 'other' ? 5 : 0.6) : wc.id >= 4 ? (j.cat === 'business' || j.cat === 'medical' || j.cat === 'politics' ? 5 : 1) : 2));
      return LU.newRel({ name: LU.genName(C.names, g), gender: g, birthT: birthT - R.int(22, 40) * 12, type: 'parent', fam: true, closeness: R.int(55, 90), trust: R.int(50, 90), liking: R.int(55, 90), respect: R.int(40, 80), influence: 60, job: pj.id, wealth: P.household.wealth / 2, edu: Math.min(6, pj.edu + R.int(0, 1)), int: R.int(25, 90), cha: R.int(25, 90), country });
    };
    const dad = mkParent('M', 'parent'), mom = mkParent('F', 'parent');
    if (P.household.env === 'single') { (R.chance(0.7) ? dad : mom).status = 'absent'; }
    if (P.household.env === 'conflict') { dad.conflict = 40; mom.conflict = 30; }
    dad.role = '아버지'; mom.role = '어머니';
    P.rels.push(dad, mom);
    if (P.household.env === 'grand') P.rels.push(LU.newRel({ name: LU.genName(C.names, 'F'), gender: 'F', birthT: birthT - R.int(50, 65) * 12, type: 'parent', fam: true, role: '할머니', closeness: 80, liking: 85, influence: 50 }));
    // Siblings
    const nSib = year < 1970 ? R.int(0, 5) : year < 2000 ? R.int(0, 3) : R.weighted([{ v: 0, w: 4 }, { v: 1, w: 5 }, { v: 2, w: 2 }, { v: 3, w: 0.5 }]).v;
    for (let i = 0; i < nSib; i++) {
      const older = R.chance(0.5); const g = R.chance(0.5) ? 'M' : 'F';
      const sib = LU.newRel({ name: LU.genName(C.names, g).replace(/^\S+\s/, m => m), gender: g, birthT: older ? birthT - R.int(12, 120) : birthT + R.int(14, 100), type: 'sibling', fam: true, role: (older ? (g === 'M' ? '형제(손위)' : '자매(손위)') : (g === 'M' ? '남동생' : '여동생')), closeness: R.int(35, 80), liking: R.int(30, 85), conflict: R.int(0, 25), unborn: !older });
      if (!older) sib.alive = false, sib.pendingBirth = true;
      P.rels.push(sib);
    }
    if (C.names === 'korean') P.rels.forEach(r => { if (r.type === 'sibling') r.name = P.name[0] + r.name.slice(1); });
    // Parents share family name for Korean; for others use family name of father
    if (C.names === 'korean') { dad.name = P.name[0] + dad.name.slice(1); }
    else { const fam = P.name.split(' ').slice(-1)[0]; dad.name = dad.name.split(' ')[0] + ' ' + fam; P.rels.forEach(r => { if (r.type === 'sibling') r.name = r.name.split(' ')[0] + ' ' + fam; }); }

    const lt = LU.lifeTable(C, W, year);
    G.birthStats = lt;
    LU.tl(`${year}년 ${LU.mOf(birthT)}월, ${C.name} ${P.city}의 ${P.household.clsName} ${P.household.envName}에서 ${gender === 'M' ? '남자아이' : '여자아이'}로 태어났다.`, 'birth', `이 시뮬레이션에서 ${year}년 ${C.name}에 태어난 아이의 기대수명은 약 ${lt.e0.toFixed(1)}세, 5세 전 사망 확률은 ${(lt.u5 * 100).toFixed(1)}%로 계산된다.`);
    LU.hist(`${P.name}, ${C.name} ${P.city}에서 출생`, 'people', true, true);
    LU.World.addNews(`[${LU.eraOf(year)}] ${year}년, 세계는 ${Object.keys(W.countries).length}개 주요 국가가 경쟁하는 시대다.`, 'world');
    return G;
  };

  // Continue as an adult child of the previous player
  LU.makeHeir = (child, prev) => {
    const G = LU.G; const W = G.world;
    const C = W.countries[child.country] && W.countries[child.country].alive ? W.countries[child.country] : W.countries[prev.P.country];
    const st = child.pot ? { pot: child.pot, cap: child.cap || {}, gifts: child.gifts || [], s: {} } : genStats({});
    LU.STATS.forEach(x => { if (!st.cap[x.key]) st.cap[x.key] = 100; st.s[x.key] = x.cat === 'physical' ? 3 : x.cat === 'pro' ? 0 : 2; });
    const P = {
      id: 'player', name: child.name, gender: child.gender, birthT: child.birthT, alive: true, deathT: null, cause: null,
      country: C.id, city: R.pick(C.cities), birthCountry: C.id, birthCity: null, visited: [C.id],
      s: st.s, pot: st.pot, cap: st.cap, gifts: st.gifts, tr: child.tr || LU.genTraits(prev.P.tr),
      hp: { body: 85, mental: 75, stress: 25, sleep: 75, diseases: [], care: 55 }, happy: 55, mood: -10, fame: Math.min(30, (prev.P.fame || 0) * 0.2), impact: 0, karma: 0,
      fin: { cash: 0, bank: 0, fund: 0, holdings: {}, props: [], loans: [], incomeM: 0, expenseM: 0, missed: 0, peak: 0 },
      household: { cls: 2, clsName: '상속 가문', wealth: 0, env: 'normal', envName: '부모를 여읜 가정' },
      edu: { level: Math.min(6, child.edu || 3), degrees: [], enrolled: null, gpa: 3.2, major: child.major || null, dropout: false, abroad: 0 },
      job: null, jobHist: [], jobsHad: [], retired: false, pension: 0, rels: [], spouseId: null, marriages: 0, divorces: 0, kidsWanted: true,
      companies: [], politics: { party: null, offices: [], campaigns: 0, wins: 0, losses: 0, policies: 0, termStart: null },
      space: { applied: false, astronaut: false, missions: [], training: 0, firsts: [] }, focus: 'study', trainStat: null, lifestyle: 'normal', ap: 4,
      flags: { heir: G.T }, counts: {}, major: {}, rare: [], discoveries: [], inventions: [], prizes: [], records: [], works: [], rescues: 0, deathAge: null, independent: true,
    };
    P.birthCity = P.city; G.P = P;
    // accelerate growth up to current age
    const months = G.T - P.birthT;
    for (let m = 0; m < months; m += 3) LU.Player.growStats(P, P.birthT + m, 3, true);
    if (P.edu.level >= 4) P.edu.degrees.push({ type: LU.EDU_NAMES[Math.min(P.edu.level, 6)], level: P.edu.level, field: child.major || R.pick(LU.MAJOR_KEYS), T: G.T - 60 });
    if (P.edu.level >= 4 && !P.edu.major) P.edu.major = P.edu.degrees[0].field;
    if (P.edu.major) LU.MAJORS[P.edu.major].stats.forEach(k => { if (LU.STAT[k]) P.s[k] = clamp(P.s[k] + 25, 0, P.cap[k]); });
    // Inheritance: estate share
    const share = prev.inheritance && prev.inheritance[child.id] || 0;
    P.fin.cash = share;
    // Keep player companies under the heir
    (prev.P.companies || []).forEach(cid => { const co = W.companies.find(c => c.id === cid); if (co && co.status === 'active') { P.companies.push(cid); co.heir = true; } });
    // Family: siblings from previous player's other children, deceased parent
    const parentRel = LU.newRel({ name: prev.P.name, gender: prev.P.gender, birthT: prev.P.birthT, type: 'parent', fam: true, role: prev.P.gender === 'M' ? '아버지' : '어머니', alive: false, closeness: child.closeness || 60, liking: 70, respect: 70, deathT: G.T });
    P.rels.push(parentRel);
    prev.P.rels.filter(r => r.type === 'child' && r.id !== child.id && r.alive).forEach(s => P.rels.push(Object.assign(LU.deepClone(s), { type: 'sibling', role: s.gender === 'M' ? '형제' : '자매', fam: true })));
    if (prev.P.spouseId) { const sp = prev.P.rels.find(r => r.id === prev.P.spouseId); if (sp && sp.alive) P.rels.push(Object.assign(LU.deepClone(sp), { type: 'parent', role: sp.gender === 'M' ? '아버지' : '어머니', fam: true })); }
    if (child.job && LU.JOB[child.job]) P.job = { id: child.job, level: Math.min(3, Math.floor((LU.yOf(G.T - child.birthT) - 22) / 6)), start: G.T, levelStart: G.T, perf: 0.55, warn: 0, employer: null };
    if (P.job && P.job.level < 0) P.job.level = 0;
    if (P.job) { P.jobsHad.push(P.job.id); }
    LU.tl(`${prev.P.name}의 뒤를 이어 ${G.generation}대째 인생을 시작했다. (상속: ${LU.fmtMoney(share)})`, 'birth');
    LU.hist(`${P.name}, 선대 ${prev.P.name}의 가문을 잇다`, 'people', true);
    return G;
  };

  // --- logging helpers ---
  LU.tl = (text, kind = 'life', note) => {
    const G = LU.G; const P = G.P;
    const age = P ? Math.floor((G.T - P.birthT) / 12) : 0;
    const e = { T: G.T, age, text, kind }; if (note) e.note = note;
    G.timeline.push(e);
  };
  // Period life table computed from the game's own mortality model (no diseases, average health)
  LU.lifeTable = (C, W, year) => {
    const hc = C ? C.healthcare : 50, med = Math.max(0.35, 1 - (W.tech.medical || 50) / 260) * clamp(1 + (65 - hc) / 45, 0.6, 2.2);
    let surv = 1, e0 = 0, u5 = 0;
    for (let a = 0; a < 125; a++) {
      let q = 4.5e-5 * Math.exp(0.0916 * a) * med * (a >= 40 ? 1.55 : 1);
      q += 0.0003;
      if (a < 15) q *= 0.35;
      if (a < 5) q += 0.012 * Math.pow(1 - hc / 100, 2) * (year < 1970 ? 2 : 1);
      q = Math.min(1, q);
      e0 += surv * (1 - q / 2);
      surv *= 1 - q;
      if (a === 4) u5 = 1 - surv;
    }
    return { e0, u5 };
  };
  LU.hist = (text, cat = 'world', player = false, quiet = false) => {
    const W = LU.G.world;
    W.history.push({ T: LU.G.T, text, cat, player });
    if (W.history.length > 2500) W.history.splice(0, W.history.length - 2500);
    if (player && !quiet && LU.G.P) LU.G.P.impact += 1;
  };

  // --- Save / Load ---
  LU.save = () => {
    if (!LU.G) return false;
    LU.G.savedAt = Date.now();
    return LU.store.set(LU.SAVE_KEY, LU.G);
  };
  LU.load = () => {
    const G = LU.store.get(LU.SAVE_KEY, null);
    if (!G || !G.P) return null;
    LU.G = G; return G;
  };
  LU.hasSave = () => { const G = LU.store.get(LU.SAVE_KEY, null); return !!(G && G.P && G.status === 'alive'); };
  LU.getArchive = () => LU.store.get(LU.ARCHIVE_KEY, []);
  LU.getMeta = () => LU.store.get(LU.META_KEY, { lives: 0, rareSeen: {}, achAll: {}, bestScore: 0, totalYears: 0 });
  LU.setMeta = (m) => LU.store.set(LU.META_KEY, m);
})();
