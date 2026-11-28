/* Independent world simulation: economy, countries, politics, companies, NPCs, technology */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;

  const World = LU.World = {};

  World.addNews = (text, cat = 'world', player = false, country = null) => {
    const W = LU.G.world;
    W.news.unshift({ T: LU.G.T, text, cat, player, country });
    if (W.news.length > 400) W.news.length = 400;
  };
  const news = World.addNews;
  const playerCountry = () => (LU.G.P && LU.G.P.alive ? LU.G.P.country : null);
  const startChain = (id, data, delay) => { if (LU.Events && LU.G.P && LU.G.P.alive) LU.Events.startChain(id, data || {}, delay || 0); };

  World.refGDP = () => {
    if (!LU._refGDP) LU._refGDP = LU.sum(LU.COUNTRY_DEFS.map(d => d.gdp2020 * d.pop2020 * 1e6));
    return LU._refGDP;
  };
  World.wealthIdx = () => {
    const W = LU.G.world;
    if (W._wi && W._wiT === LU.G.T) return W._wi;
    const tot = LU.sum(Object.values(W.countries).filter(c => c.alive).map(c => c.gdpc * c.pop * 1e6));
    W._wi = tot / World.refGDP(); W._wiT = LU.G.T; return W._wi;
  };
  World.industrySize = (ind) => {
    const W = LU.G.world; const I = LU.INDUSTRIES[ind];
    const tf = 0.15 + Math.pow((W.tech[I.tech] || 10) / 60, 1.3);
    const eco = 1 + W.eco.cycle * 0.08 - (W.eco.phase === 'crisis' ? 0.15 : 0);
    return I.size * 1e9 / 12 * tf * eco * World.wealthIdx();
  };

  // Valuation: net cash plus the larger of an earnings value (P/E) and a revenue value.
  // Growth and margin raise the multiples; a business that makes no money is worth little more than its cash.
  World.valueCompany = (co) => {
    const I = LU.INDUSTRIES[co.industry];
    const gA = clamp(co.growth || 0, -0.05, 0.08) * 12;
    if (co.profitAvg == null) co.profitAvg = co.profit || 0;
    const pe = clamp(12 + gA * 30 + I.margin * 25 + co.tech / 40, 4, 45);
    // small private businesses sell for far lower multiples than large listed companies
    const liq = clamp(0.35 + Math.log10(1 + Math.max(0, co.revenue * 12) / 1e6) * 0.22 + (co.public ? 0.15 : 0), 0.35, 1);
    const earn = Math.max(0, co.profitAvg * 12) * pe * liq;
    const revV = Math.max(0, co.revenue * 12) * clamp(0.25 + gA * 1.5 + I.margin * 2, 0.15, 5) * liq;
    co.valuation = Math.max(1e3, Math.max(0, co.cash - co.debt) + Math.max(earn, revV));
    return co.valuation;
  };

  // Overseas markets add demand in proportion to their economy relative to home, with diminishing returns (at most x2).
  World.reach = (co) => {
    if (!co.overseas || !co.overseas.length) return 1;
    const W = LU.G.world; const home = W.countries[co.country]; const hg = home ? Math.max(1, home.gdpc * home.pop) : 1;
    const add = co.overseas.reduce((a, id) => { const c = W.countries[id]; return a + (c ? Math.min(1, c.gdpc * c.pop / hg) * 0.3 : 0); }, 0);
    return 1 + (1 - Math.exp(-add / 2));
  };
  World.prodFactor = (C) => clamp(Math.pow(Math.max(200, C.gdpc) / 30000, 0.6), 0.1, 1.7);
  World.wage = (C) => 55000 * World.prodFactor(C);

  World.tickCompany = (co) => {
    if (co.status !== 'active') return;
    const W = LU.G.world; const I = LU.INDUSTRIES[co.industry];
    const C = W.countries[co.country] || W.countries.US;
    const size = World.industrySize(co.industry) * World.reach(co);
    // labour productivity and wages follow the country's income level
    const pf = World.prodFactor(C);
    const rpe = 180000 * pf * (1 + co.tech / 120);
    const target = size * co.share;
    // demand: market share x reputation x how well the product fits the market
    const fit = co.fit ?? 1;
    const demand = target * (0.7 + co.reputation / 170) * fit;
    const production = co.employees * rpe / 12 * (0.7 + co.efficiency / 220);
    const capacity = clamp(production / Math.max(1, demand), 0, 1);
    const prevRev = co.revenue;
    co.revenue = Math.min(demand, production); co.demand = demand; co.production = production;
    const wage = World.wage(C);
    const payroll = co.employees * wage / 12;
    // gross margin = industry margin + 25%, scaled by management efficiency (65 = normal)
    const gross = co.revenue * (I.margin + 0.25) * (0.75 + co.efficiency / 260);
    const overhead = co.player ? 300 + C.gdpc * 0.02 + co.employees * wage * 0.12 / 12 : 0;
    const rdSpend = co.revenue * co.rd + (co.rdBudget || 0);
    const mktSpend = co.revenue * co.mkt + (co.mktBudget || 0);
    const interest = co.debt * 0.07 / 12;
    co.profit = gross - payroll - overhead - rdSpend - mktSpend - interest;
    co.profitAvg = (co.profitAvg ?? co.profit) * 0.85 + co.profit * 0.15;
    co.cash += co.profit;
    // technology
    const wt = W.tech[I.tech] || 10;
    co.research += rdSpend;
    const pull = co.tech < wt ? (wt - co.tech) * 0.004 : co.tech > wt * 1.25 ? -(co.tech - wt * 1.25) * 0.02 : 0;
    co.tech = clamp(co.tech + 0.005 + 0.35 * Math.log10(1 + rdSpend / 1e4) * (1 - co.tech / 170) + (co.player ? 0.12 * (co.founderSkill || 30) / 100 : 0) + pull, 0, 150);
    // market share: only companies better than the state of the art, or that market well, gain share; small ones are volatile
    const relW = co.tech / Math.max(8, wt);
    const small = co.share < 2e-4 ? 1 : co.share < 0.01 ? 0.6 : 0.25;
    const reachK = 0.3 + 0.7 * small; // reputation and ads move a small company much more than a giant
    let gr = 0.018 * small * (relW - 1) + 0.006 * reachK * (co.reputation - 55) / 45 + Math.min(0.012, mktSpend / (co.revenue + 2e3) * 0.06) * reachK + W.eco.cycle * 0.004 + R.gauss(0, 0.004 + 0.02 * small);
    // competitors push back harder the larger the share (a leader settles around 5-10% of the world market)
    if (co.share > 0.03) gr -= (co.share - 0.03) * 0.3;
    co.capacity = capacity;
    if (capacity < 0.85) gr = Math.min(gr, 0.002);
    co.share = clamp(co.share * (1 + gr), 1e-10, 0.35);
    if (co.fit != null) co.fit = clamp(co.fit * Math.exp(R.gauss(-0.002, 0.04)), 0.15, 4);
    co.growth = prevRev > 0 ? clamp((co.revenue - prevRev) / prevRev, -0.3, 0.3) * 0.3 + (co.growth || 0) * 0.7 : 0;
    co.reputation = clamp(co.reputation + R.gauss(0, 0.4) + (co.profit > 0 ? 0.02 : -0.04), 0, 100);
    // NPC management
    if (!co.player) {
      const needed = target / (rpe / 12);
      co.employees = Math.max(5, Math.round(co.employees + (needed - co.employees) * 0.04));
      if (co.cash < -Math.max(1e6, co.valuation * 0.3)) { World.bankrupt(co); return; }
    } else {
      // losses are covered by borrowing until the bank stops lending
      if (co.cash < 0) {
        co.debt += -co.cash; co.cash = 0;
        const credit = Math.max(co.revenue * 12 * 0.5, co.valuation * 0.5, (co.capital || 0) * 1.5, C.gdpc * 0.5);
        co.distress = (co.debt > credit) ? (co.distress || 0) + 1 : Math.max(0, (co.distress || 0) - 1);
        if (co.distress >= 6) { World.valueCompany(co); World.bankrupt(co, '부채 상환 불능'); return; }
      } else {
        co.distress = Math.max(0, (co.distress || 0) - 1);
        if (co.debt > 0 && co.cash > Math.max(co.revenue, 1e4) * 3) { const pay = Math.min(co.debt, co.cash - Math.max(co.revenue, 1e4) * 2); co.debt -= pay; co.cash -= pay; }
      }
    }
    World.valueCompany(co);
  };

  World.bankrupt = (co, reason = '자금난') => {
    co.status = 'bankrupt'; co.endT = LU.G.T;
    if (co.player && LU.G.P) {
      const P = LU.G.P;
      P.flags.bizFail = LU.G.T; P.counts.bizFails = (P.counts.bizFails || 0) + 1;
      P.companies = P.companies.filter(id => id !== co.id);
      // the founder's personal guarantee covers part of the remaining debt
      const guarantee = Math.min(co.debt * 0.3, Math.max(0, LU.Fin.liquid(P)));
      if (guarantee > 0) LU.Fin.spend(P, guarantee);
      LU.tl(`${co.name}이(가) 파산했다. 개인 보증으로 ${LU.fmtMoney(guarantee)}을 갚았다.`, 'business');
      if (P.job && ['entrepreneur', 'startupFounder', 'ceo'].includes(P.job.id) && !LU.Biz.mainCompany(P)) LU.Career.leaveJob(P, '회사 파산');
    }
    news(`${co.name}, ${reason}으로 파산 신청`, 'business', co.player);
    LU.hist(`${co.name} 파산`, 'business', co.player);
    if (LU.G.P) {
      const P = LU.G.P;
      if (P.fin.holdings[co.id]) { delete P.fin.holdings[co.id]; LU.logEvent && LU.logEvent(`보유 중이던 ${co.name} 주식이 휴지 조각이 되었다.`, 'money'); }
    }
  };

  World.tickEconomyMonth = () => {
    const G = LU.G, W = G.world, e = W.eco;
    e.trend = e.trend || e.stock;
    e.trend *= 1.005;
    const crisis = G.T < e.crisisUntil;
    e.cycle = clamp(e.cycle + R.gauss(0, 0.05) - e.cycle * 0.025 - (crisis ? 0.03 : 0), -1.5, 1.5);
    e.inflShock = (e.inflShock || 0) * 0.93;
    e.growth = 2.6 + e.cycle * 2.5 - (crisis ? 4 : 0) - (W.pandemic ? 2 : 0);
    e.inflation = clamp(2.3 + e.cycle * 1.2 + e.inflShock, -1.5, 30);
    e.rate = clamp(e.inflation + 0.8 + e.cycle * 0.5, 0.1, 22);
    e.unemp = clamp(5.5 - e.cycle * 2.5 + (crisis ? 4 : 0) + (W.tech.automation > 70 ? (W.tech.automation - 70) * 0.08 : 0), 2, 28);
    const ret = 0.006 + e.cycle * 0.004 + R.gauss(0, 0.035) + (e.stock / e.trend > 1.5 ? -0.01 : 0) + (e.stock / e.trend < 0.6 ? 0.01 : 0);
    e.lastRet = ret;
    e.stock = Math.max(5, e.stock * (1 + ret));
    e.re = Math.max(10, e.re * (1 + 0.003 + e.cycle * 0.003 + R.gauss(0, 0.008) - (crisis ? 0.01 : 0)));
    e.oil = clamp(e.oil * (1 + R.gauss(0, 0.05)) - (e.oil - 100) * 0.02, 20, 400);
    e.priceIdx *= 1 + e.inflation / 1200;
    if (!crisis) {
      let p = 0.0011 + (e.cycle < -0.4 ? 0.004 : 0) + (e.stock / e.trend > 1.6 ? 0.006 : 0);
      if (R.chance(p)) World.startCrisis();
    }
    e.phase = crisis ? 'crisis' : e.cycle > 0.5 ? 'boom' : e.cycle < -0.5 ? 'recession' : 'normal';
    if (e.oil > 200 && R.chance(0.05)) { e.inflShock += 3; news('국제 유가 급등, 세계적 인플레이션 우려', 'economy'); }
  };

  World.startCrisis = () => {
    const G = LU.G, W = G.world, e = W.eco;
    e.crisisUntil = G.T + R.int(12, 30);
    const crash = R.float(0.25, 0.5);
    e.stock *= 1 - crash; e.re *= 1 - crash * 0.4; e.cycle = Math.min(e.cycle, -0.8);
    news(`세계 금융시장 붕괴: 주가 지수 ${Math.round(crash * 100)}% 폭락, 대규모 경제 위기 시작`, 'economy');
    LU.hist(`세계 금융 위기 발생 (주가 ${Math.round(crash * 100)}% 폭락)`, 'economy');
    W.companies.filter(c => c.status === 'active').forEach(c => { c.cash -= Math.abs(c.revenue) * R.float(0, 4); });
    startChain(crash > 0.38 ? 'market_crash' : 'econ_crisis', { crash: Math.round(crash * 100) });
  };

  World.tickMonth = () => {
    const W = LU.G.world;
    World.tickEconomyMonth();
    for (const co of W.companies) World.tickCompany(co);
    if (W.pandemic && LU.G.T >= W.pandemic.until) {
      news(`${W.pandemic.name} 대유행 종식 선언`, 'health'); LU.hist(`${W.pandemic.name} 대유행 종식`, 'health'); W.pandemic = null;
    }
    if (LU.mOf(LU.G.T) === 1) World.tickYear();
  };

  // ---------- yearly ----------
  World.tickYear = () => {
    const G = LU.G, W = G.world, year = LU.yOf(G.T);
    const alive = Object.values(W.countries).filter(c => c.alive);
    World.techYear(year);
    alive.forEach(c => World.countryYear(c, year));
    World.internationalYear(alive);
    World.globalEventsYear(year);
    World.npcYear(year);
    World.companiesYear(year);
    // clean up dead companies list (keep recent)
    if (W.companies.length > 160) W.companies = W.companies.filter(c => c.status === 'active' || c.player || (G.T - (c.endT || 0)) < 120);
  };

  World.techYear = (year) => {
    const W = LU.G.world;
    const sciAvg = LU.avg(Object.values(W.countries).filter(c => c.alive).map(c => c.science));
    LU.TECH_KEYS.forEach(k => {
      const t = LU.TECHS[k]; const lv = W.tech[k];
      let d = (100 - lv) * Math.max(lv, 1.5) / 100 / t.sc * 0.85 * (0.6 + sciAvg / 120) * R.float(0.5, 1.5);
      if (W.pandemic && k === 'medical') d *= 1.6;
      if (W.aliens.contact) d *= 1.5;
      W.tech[k] = clamp(lv + d, 0, 100);
      const ms = Math.min(4, Math.floor(W.tech[k] / 20));
      if (ms > W.techMs[k]) {
        W.techMs[k] = ms;
        const txt = `기술 이정표: ${t.name} 분야 — ${t.ms[ms]}`;
        news(txt, 'tech'); LU.hist(txt, 'tech');
        if (R.chance(0.35)) startChain('tech_revolution', { field: k, ms });
        if (k === 'automation' && ms >= 2) startChain('industry_shift', { field: k });
        // new jobs announcement
        LU.JOBS.filter(j => j.newJob && j.tech && j.tech[k] && j.tech[k] <= W.tech[k] && !W['jobAnn_' + j.id]).forEach(j => { W['jobAnn_' + j.id] = 1; news(`신직업 등장: '${j.name}' 수요 급증`, 'tech'); });
      }
    });
    // Space firsts (world, by NPCs) — player can beat them
    const sp = W.tech.space;
    const tryFirst = (key, thr, txt) => {
      if (!W.space[key] && sp >= thr && R.chance(0.25)) {
        W.space[key] = true;
        const ca = Object.values(W.countries).filter(c => c.alive && c.spaceYear && c.spaceYear <= year).sort((a, b) => b.science * b.econ - a.science * a.econ)[0] || Object.values(W.countries)[0];
        const npc = W.npcs.find(n => n.alive && n.field === 'explorer') || null;
        const msg = `${ca.name}, ${txt}${npc ? ` (${npc.name})` : ''}`;
        news(msg, 'space'); LU.hist(msg, 'space');
        if (npc) { npc.fame = clamp(npc.fame + 30, 0, 100); npc.achievements.push(txt); }
      }
    };
    tryFirst('orbit', 3, '인류 최초 유인 궤도 비행 성공');
    tryFirst('moon', 9, '인류 최초 달 착륙 성공');
    tryFirst('mars', 60, '인류 최초 화성 유인 착륙 성공');
    tryFirst('deep', 82, '인류 최초 외행성계 유인 탐사 성공');
  };

  World.countryYear = (c, year) => {
    const G = LU.G, W = G.world, e = W.eco;
    const isPC = c.id === playerCountry();
    // economy
    const hist = year < 2020 && c.histG !== undefined;
    const conv = !hist && c.gdpc < 30000 ? Math.log(30000 / c.gdpc) * 0.25 : 0;
    let g = (hist ? c.histG * 0.85 : c.trend * 0.55) + conv + (e.growth - 2.6) * 0.8 + (c.stability - 55) * 0.03 + R.gauss(0, 1.3);
    if (c.atWar.length) g -= 3.5;
    if (c.sanctions > 0) { g -= c.sanctions * 0.05; c.sanctions = Math.max(0, c.sanctions - 10); }
    if (c.regime === 'military') g -= 1.2;
    if (c.regime === 'transitional') g -= 1;
    if (W.pandemic) g -= 2.5;
    c.growthLast = g;
    c.gdpc = Math.max(200, c.gdpc * (1 + g / 100));
    const pg = c.popG ?? (c.popG = clamp(c.trend > 3 ? 0.012 : c.trend > 1.7 ? 0.004 : -0.002, -0.006, 0.015));
    c.pop = Math.max(0.5, c.pop * (1 + pg + R.gauss(0, 0.002)));
    c.econ = LU.econIndex(c);
    // society
    c.unrest = clamp(c.unrest * 0.65 + Math.max(0, 50 - c.stability) * 0.35 + Math.max(0, -g) * 3 + R.gauss(0, 4) + (100 - c.gov.legitimacy) * 0.05, 0, 100);
    const pull = { democracy: 68, authoritarian: 55, monarchy: 60, military: 40, transitional: 42 }[c.regime];
    c.stability = clamp(c.stability + (g - 2) * 0.6 + (c.gov.approval - 50) * 0.04 - c.unrest * 0.04 + (pull - c.stability) * 0.12 + R.gauss(0, 3), 2, 98);
    c.gov.approval = clamp(c.gov.approval + (g - 2) * 2 + R.gauss(0, 6) + (50 - c.gov.approval) * 0.15, 3, 97);
    c.gov.legitimacy = clamp(c.gov.legitimacy + (c.regime === 'democracy' ? 1 : -0.5) + R.gauss(0, 2), 5, 100);
    c.edu = clamp(c.edu + 0.25 + (c.gdpc > 20000 ? 0.1 : 0) + R.gauss(0, 0.3), 5, 100);
    c.science = clamp(c.science + 0.2 + R.gauss(0, 0.4), 5, 100);
    c.healthcare = clamp(c.healthcare + 0.3 + R.gauss(0, 0.3), 5, 100);
    c.military = clamp(c.military + R.gauss(0, 1.5) + (c.atWar.length ? 2 : 0), 5, 100);
    c.influence = clamp(c.econ * 0.5 + c.military * 0.3 + c.culture * 0.2, 0, 100);
    if (c.unrest > 55 && R.chance(0.5)) news(`${c.name} 전역에서 대규모 시위 발생 (사회 불안 ${Math.round(c.unrest)})`, 'politics', false, c.id);
    // elections
    if (c.regime === 'democracy' && c.gov.nextElection && G.T >= c.gov.nextElection) World.election(c);
    // regime events
    const robust = c.regime === 'democracy' && c.stability > 55;
    const pCoup = robust ? 0.0008 : 0.004 + Math.max(0, 40 - c.stability) * 0.002 + (c.gov.legitimacy < 30 ? 0.02 : 0) + (c.regime === 'military' ? 0.02 : 0);
    if (R.chance(pCoup)) { World.coup(c); return; }
    if ((c.regime === 'authoritarian' || c.regime === 'military' || c.regime === 'monarchy') && c.stability < 28 && c.unrest > 55 && R.chance(0.08)) { World.revolution(c); return; }
    if (c.stability < 12 && R.chance(0.1)) { World.collapse(c); return; }
    if (c.stability < 18 && c.pop > 20 && W.newCountries < 4 && R.chance(0.012)) { World.split(c); return; }
    if (R.chance(c.regime === 'democracy' ? 0.03 : 0.015)) World.reform(c);
    // disasters
    if (R.chance(c.quake)) World.disaster(c, 'earthquake');
    else if (R.chance(0.012 + Math.max(0, year - 2000) * 0.0003 * (1 - (W.tech.env || 0) / 130))) World.disaster(c, 'climate');
    else if (R.chance(0.006)) World.disaster(c, 'mega');
  };

  World.election = (c) => {
    const G = LU.G, P = G.P;
    const isPC = P && P.alive && c.id === P.country;
    c.gov.nextElection = G.T + c.gov.termYears * 12;
    if (isPC && P.job && P.job.id === 'president') return; // player handles own reelection
    const incWin = R.chance(c.gov.approval / 100 + 0.05);
    const prevParty = c.gov.party;
    if (!incWin && c.parties.length > 1) {
      const others = c.parties.filter(p => p.name !== prevParty);
      c.gov.party = R.weighted(others, p => p.support + 5).name;
    }
    const cand = G.world.npcs.find(n => n.alive && n.country === c.id && n.field === 'politics' && LU.yOf(G.T - n.birthT) > 40 && !n.leader);
    if (G.world.npcs.some(n => n.leader === c.id)) G.world.npcs.forEach(n => { if (n.leader === c.id) n.leader = null; });
    if (!incWin || R.chance(0.4)) {
      if (cand && R.chance(0.6)) { c.gov.leader = cand.name; cand.leader = c.id; cand.fame = clamp(cand.fame + 25, 0, 100); cand.achievements.push(`${c.name} 국가 지도자 선출`); }
      else c.gov.leader = LU.genName(c.names, R.chance(0.7) ? 'M' : 'F');
      c.gov.since = G.T; c.gov.approval = R.int(50, 65);
    }
    c.parties.forEach(p => (p.support = clamp(p.support + R.gauss(0, 5) + (p.name === c.gov.party ? 3 : -1), 3, 70)));
    news(`${c.name} 선거 결과: ${c.gov.party}${incWin ? ' 재집권' : ' 정권 교체'}, ${c.gov.leader} 정부 출범`, 'politics', false, c.id);
    if (isPC) startChain('national_election', { party: c.gov.party, change: !incWin });
  };

  World.coup = (c) => {
    const G = LU.G, P = G.P;
    if (P && P.alive && c.id === P.country) {
      c.flags.coupPending = G.T;
      news(`${c.name}에서 군부 일부가 정부 기능을 장악하려 시도하고 있다는 보도`, 'politics', false, c.id);
      startChain('coup', { strength: R.int(35, 75), country: c.id });
      return;
    }
    const ok = R.chance(0.5);
    if (ok) World.applyRegime(c, 'military', '쿠데타 성공으로 군사 정권 수립');
    else { c.stability = clamp(c.stability + 5, 0, 100); news(`${c.name} 쿠데타 시도 실패, 헌정 질서 유지`, 'politics', false, c.id); LU.hist(`${c.name} 쿠데타 시도 실패`, 'politics'); }
  };

  World.applyRegime = (c, regime, reason) => {
    const G = LU.G;
    const old = c.regime; c.regime = regime;
    c.gov.leader = LU.genName(c.names, 'M'); c.gov.since = G.T;
    if (regime === 'military') { c.stability = clamp(c.stability - 15, 5, 100); c.gov.legitimacy = 20; c.gdpc *= 0.95; c.sanctions = 60; c.parties = [{ name: '군사평의회', support: 100 }]; c.gov.party = '군사평의회'; c.gov.nextElection = null; }
    if (regime === 'democracy') { c.gov.legitimacy = 65; c.gov.termYears = 5; c.gov.nextElection = G.T + 12 * R.int(1, 2); c.parties = R.sample(LU.PARTY_NAMES, 3).map(n => ({ name: n, support: 33 })); c.gov.party = c.parties[0].name; c.unrest = clamp(c.unrest - 25, 0, 100); }
    if (regime === 'transitional') { c.gov.legitimacy = 35; c.gov.nextElection = G.T + 24; c.gov.termYears = 5; if (!c.parties.length || c.parties[0].support === 100) c.parties = R.sample(LU.PARTY_NAMES, 3).map(n => ({ name: n, support: 33 })); }
    if (regime === 'authoritarian') { c.gov.legitimacy = 40; c.parties = [{ name: '집권당', support: 100 }]; c.gov.party = '집권당'; c.gov.nextElection = null; }
    Object.keys(c.rel).forEach(k => { const o = G.world.countries[k]; if (!o) return; const d = regime === 'military' ? -15 : regime === 'democracy' ? 8 : -3; c.rel[k] = clamp(c.rel[k] + d, -100, 100); o.rel[c.id] = c.rel[k]; });
    news(`${c.name}: ${reason} (${LU.REGIMES[old]} → ${LU.REGIMES[regime]})`, 'politics', false, c.id);
    LU.hist(`${c.name} 정치 체제 변화: ${LU.REGIMES[old]} → ${LU.REGIMES[regime]} (${reason})`, 'politics');
  };

  World.revolution = (c) => {
    const P = LU.G.P;
    if (P && P.alive && c.id === P.country) { startChain('revolution', { country: c.id }); return; }
    World.applyRegime(c, R.chance(0.6) ? 'democracy' : 'transitional', '시민 혁명');
  };
  World.collapse = (c) => {
    const P = LU.G.P;
    World.applyRegime(c, 'transitional', '정부 붕괴');
    c.stability = clamp(c.stability + 10, 0, 100);
    if (P && P.alive && c.id === P.country) startChain('gov_collapse', { country: c.id });
  };
  World.reform = (c) => {
    const P = LU.G.P;
    if (P && P.alive && c.id === P.country && R.chance(0.6)) { startChain('reform', { country: c.id }); return; }
    c.stability = clamp(c.stability + 5, 0, 100); c.gov.legitimacy = clamp(c.gov.legitimacy + 5, 0, 100);
    news(`${c.name} 정부, 대대적인 국가 개혁안 발표`, 'politics', false, c.id);
  };

  World.split = (c) => {
    const G = LU.G, W = G.world, P = G.P;
    const id = c.id + (W.newCountries + 2);
    const city = c.cities.length > 2 ? c.cities.splice(R.int(1, c.cities.length - 1), 1)[0] : c.cities[0] + ' 신도시';
    const nameStem = city.replace(/시$/, '');
    const n = LU.deepClone(c);
    Object.assign(n, { id, name: `${nameStem} 공화국`, cities: [city, city + ' 외곽', '신' + nameStem], pop: c.pop * R.float(0.12, 0.3), founded: G.T, regime: 'transitional', stability: 35, rel: {}, atWar: [], flags: {} });
    c.pop -= n.pop; c.stability = clamp(c.stability - 8, 0, 100);
    n.gov = { leader: LU.genName(c.names, 'M'), party: '독립연합', approval: 60, legitimacy: 50, since: G.T, termYears: 5, nextElection: G.T + 24, leaderNpc: null };
    n.parties = [{ name: '독립연합', support: 55 }, { name: '재통합당', support: 45 }];
    Object.keys(W.countries).forEach(k => { const v = k === c.id ? -40 : (c.rel[k] || 0) * 0.5; n.rel[k] = v; W.countries[k].rel[id] = v; });
    W.countries[id] = n; W.newCountries++;
    news(`국가 분열: ${c.name}에서 ${n.name}이 독립을 선언했다`, 'politics', false, c.id);
    LU.hist(`${c.name} 분열, 새로운 국가 ${n.name} 탄생`, 'politics');
    if (P && P.alive && P.country === c.id) {
      startChain('split', { country: c.id, newId: id, newName: n.name, city });
    }
  };

  World.disaster = (c, kind) => {
    const P = LU.G.P;
    const sev = R.int(20, 90);
    const label = kind === 'earthquake' ? `규모 ${(5.5 + sev / 30).toFixed(1)} 대지진` : kind === 'climate' ? R.pick(['기록적 폭우와 홍수', '대형 산불', '극한 폭염', '초대형 태풍', '대가뭄']) : R.pick(['초대형 쓰나미', '거대 화산 분화', '초강력 허리케인', '대규모 산사태']);
    c.gdpc *= 1 - sev / 1500; c.stability = clamp(c.stability - sev / 15, 0, 100);
    news(`${c.name} ${R.pick(c.cities)} 일대 ${label} 발생 — 피해 규모 ${sev > 70 ? '막대' : sev > 45 ? '심각' : '보통'}`, 'disaster', false, c.id);
    LU.hist(`${c.name} ${label}`, 'disaster');
    if (P && P.alive && P.country === c.id && (sev > 35 || kind !== 'climate')) startChain(kind === 'earthquake' ? 'earthquake' : kind === 'climate' ? 'climate' : 'mega_disaster', { sev, label, country: c.id });
  };

  World.internationalYear = (alive) => {
    const G = LU.G, W = G.world, pc = playerCountry();
    // relations drift
    alive.forEach(a => alive.forEach(b => {
      if (a.id >= b.id) return;
      let v = (a.rel[b.id] ?? 0) + R.gauss(0, 3.5) + (15 - (a.rel[b.id] ?? 0)) * 0.03;
      if (a.regime === 'democracy' && b.regime === 'democracy') v += 0.6;
      a.rel[b.id] = b.rel[a.id] = clamp(v, -100, 100);
    }));
    // ongoing wars
    W.wars = W.wars.filter(w => {
      const A = W.countries[w.a], B = W.countries[w.b];
      if (!A || !B || !A.alive || !B.alive) return false;
      if (R.chance(0.35 + (LU.yOf(G.T - w.start)) * 0.1)) {
        A.atWar = A.atWar.filter(x => x !== B.id); B.atWar = B.atWar.filter(x => x !== A.id);
        A.rel[B.id] = B.rel[A.id] = -20;
        news(`${A.name}–${B.name} 전쟁 종식, 평화 협정 체결`, 'war'); LU.hist(`${A.name}–${B.name} 평화 협정`, 'war');
        if (pc === A.id || pc === B.id) startChain('war_end', { a: A.id, b: B.id }, 0);
        return false;
      }
      A.stability -= 3; B.stability -= 3;
      return true;
    });
    // new wars
    if (W.wars.length < 2) {
      for (const a of alive) for (const b of alive) {
        if (a.id >= b.id || a.atWar.includes(b.id)) continue;
        if ((a.rel[b.id] ?? 0) < -55 && R.chance(0.012 * 24 / alive.length)) {
          W.wars.push({ a: a.id, b: b.id, start: G.T });
          a.atWar.push(b.id); b.atWar.push(a.id);
          W.eco.cycle -= 0.3; W.eco.inflShock = (W.eco.inflShock || 0) + 2;
          news(`세계적 긴장 고조: ${a.name}과 ${b.name} 사이에 무력 충돌 발발`, 'war'); LU.hist(`${a.name}–${b.name} 전쟁 발발`, 'war');
          if (pc === a.id || pc === b.id) startChain('war', { a: a.id, b: b.id, enemy: pc === a.id ? b.id : a.id });
          else if (R.chance(0.5)) startChain('war_world', { a: a.id, b: b.id });
          break;
        }
      }
    }
    // diplomatic crises
    alive.forEach(a => {
      if (R.chance(0.02 * 24 / alive.length)) {
        const b = R.pick(alive.filter(x => x.id !== a.id));
        if (!b || (a.rel[b.id] ?? 0) > 20) return;
        a.rel[b.id] = b.rel[a.id] = clamp((a.rel[b.id] ?? 0) - 20, -100, 100);
        news(`${a.name}–${b.name} 외교 위기: 대사 소환 및 무역 제재 경고`, 'diplomacy');
        if (pc === a.id || pc === b.id) startChain('diplo_crisis', { a: a.id, b: b.id, other: pc === a.id ? b.id : a.id });
      }
    });
    // treaties
    if (R.chance(0.25)) {
      const a = R.pick(alive), b = R.pick(alive);
      if (a.id !== b.id && (a.rel[b.id] ?? 0) > 35) { a.rel[b.id] = b.rel[a.id] = clamp(a.rel[b.id] + 10, -100, 100); news(`${a.name}·${b.name} 자유무역 협정 체결`, 'diplomacy'); }
    }
    if (R.chance(0.05)) {
      const topic = R.pick(['기후 변화 대응', '우주 자원 개발', 'AI 안전', '핵 비확산', '해양 보호', '전염병 대응']);
      news(`세계 주요국, '${topic}' 국제 협약 체결`, 'diplomacy'); LU.hist(`국제 협약: ${topic}`, 'diplomacy');
      if (R.chance(0.5)) startChain('treaty', { topic });
    }
  };

  World.globalEventsYear = (year) => {
    const G = LU.G, W = G.world;
    if (!W.pandemic && (G.T - (W.lastPandemic || -999)) > 300 && R.chance(0.014)) {
      const name = R.pick(['신종 호흡기 바이러스', '변이 인플루엔자', '미확인 출혈열', '신종 코로나바이러스', '고병원성 조류 독감']);
      const sev = R.int(30, 90);
      W.pandemic = { name, start: G.T, sev, until: G.T + R.int(18, 40) }; W.lastPandemic = G.T;
      W.eco.cycle -= 0.6; W.eco.stock *= 0.8;
      news(`세계보건기구, '${name}' 세계적 대유행 선언`, 'health'); LU.hist(`세계적 전염병: ${name}`, 'health');
      startChain('pandemic', { name, sev });
    }
    if (R.chance(0.006)) {
      const size = R.int(150, 2500);
      news(`천문대, 지구 근접 궤도의 지름 ${size}m 소행성 발견`, 'space');
      startChain('asteroid', { size, risk: R.chance(0.3) });
    }
    if (W.tech.space > 4 && W.tech.space < 85 && R.chance(0.05)) {
      const a = R.pick(Object.values(W.countries).filter(c => c.alive && c.science > 60)) || null;
      if (a) { news(`${a.name}, 새로운 대형 우주 개발 계획 발표 — 국제 우주 경쟁 가열`, 'space'); startChain('space_race', { country: a.id }); }
    }
    if (R.chance(0.03)) { const ev = R.pick(['해수면 상승 가속', '극지방 빙하 급감', '생물 다양성 위기', '대기 오염 개선 성공', '사막화 확대']); news(`세계 환경 보고서: ${ev}`, 'env'); if (R.chance(0.5)) startChain('env_change', { ev }); }
    if (R.chance(0.06)) {
      const ev = R.pick(['원격 근무 보편화', '저출산·고령화 가속', '주 4일 근무제 확산', '1인 가구 급증', '세대 간 갈등 심화', '디지털 화폐 확산', '기본소득 실험 확대', '평생 학습 열풍']);
      news(`사회 변화: ${ev}`, 'society'); LU.hist(`사회 변화: ${ev}`, 'society');
      if (R.chance(0.35)) startChain('social_change', { ev });
    }
    if (R.chance(0.07)) {
      const alive = Object.values(W.countries).filter(c => c.alive);
      const from = R.pick(alive), to = R.pick(alive);
      if (from.id !== to.id) {
        const n = R.float(0.2, 3); from.pop -= n; to.pop += n;
        news(`대규모 인구 이동: ${from.name}에서 ${to.name}(으)로 약 ${n.toFixed(1)}백만 명 이주`, 'society');
        if (playerCountry() === from.id || playerCountry() === to.id) startChain('migration', { from: from.id, to: to.id });
      }
    }
    // Alien discovery by others (extremely rare; player can do it first)
    if (!W.aliens.signal && W.tech.space > 30 && R.chance(0.0004)) {
      W.aliens.signal = true; news('세계 천문학계, 외계 지적 신호로 추정되는 반복 패턴 수신 발표', 'space'); LU.hist('인류, 외계 지적 신호 최초 수신', 'space');
      startChain('alien_world', { kind: 'signal' });
    }
    if (!W.aliens.life && W.tech.space > 55 && R.chance(0.0006)) {
      W.aliens.life = true; news('탐사선, 외계 미생물 화석 증거 발견 — 인류 역사적 순간', 'space'); LU.hist('외계 생명체 흔적 최초 발견', 'space');
      startChain('alien_world', { kind: 'life' });
    }
  };

  World.npcYear = (year) => {
    const G = LU.G, W = G.world;
    W.npcs.forEach(n => {
      if (!n.alive) return;
      const age = LU.yOf(G.T - n.birthT);
      const hz = 4.5e-5 * Math.exp(0.0916 * age) * (1 - (W.tech.medical || 50) / 300) + 0.0004;
      if (R.chance(hz)) {
        n.alive = false; n.deathT = G.T;
        if (n.fame > 55) { news(`세계적 ${n.title} ${n.name}, ${age}세로 별세`, 'people'); LU.hist(`${n.title} ${n.name} 사망 (${age}세)`, 'people'); }
        if (n.leader) { const c = W.countries[n.leader]; if (c) c.gov.leader = LU.genName(c.names, 'M'); n.leader = null; }
        // relationship with player
        const r = G.P && G.P.rels.find(x => x.npcId === n.id && x.alive);
        if (r) { r.alive = false; r.deathT = G.T; LU.logEvent && LU.logEvent(`알고 지내던 ${n.name}이(가) 세상을 떠났다.`, 'rel'); }
        return;
      }
      if (age < 18 || age > 85) return;
      const p = n.talent / 100 * 0.12;
      if (R.chance(p)) {
        let txt = null;
        switch (n.field) {
          case 'science': { const f = R.pick(LU.TECH_KEYS); W.tech[f] = clamp(W.tech[f] + R.float(0.3, 1.5), 0, 100); txt = `${LU.TECHS[f].name} 분야 획기적 연구 발표`; if (R.chance(0.15) && n.fame > 50) { txt = '국제 과학상 수상'; n.fame += 15; } break; }
          case 'business': { if (!n.company && R.chance(0.4)) { const ind = R.pick(LU.INDUSTRY_KEYS); const co = LU.newCompany(ind, n.country, { founder: n.id, cash: R.float(1e6, 5e7), employees: R.int(10, 200), share: R.float(0.0005, 0.005), public: false }); W.companies.push(co); n.company = co.id; txt = `${co.name} 창업`; } else txt = '대규모 투자 성공'; n.wealth *= R.float(1.2, 3); break; }
          case 'politics': txt = R.pick(['주요 정책 입안 주도', '국제 회의 기조 연설', '당 대표 선출']); break;
          case 'arts': txt = R.pick(['세계적 히트작 발표', '국제 영화제 수상', '베스트셀러 출간', '세계 투어 매진']); break;
          case 'sports': txt = R.pick(['세계 선수권 우승', '세계 신기록 수립', '올림픽 금메달']); break;
          case 'military': txt = R.pick(['국방 개혁 주도', '평화 유지 임무 지휘']); break;
          case 'medical': txt = R.pick(['신약 개발 성공', '난치병 치료법 발표']); W.tech.medical = clamp(W.tech.medical + 0.4, 0, 100); break;
          case 'explorer': txt = R.pick(['극지 횡단 성공', '심해 탐사 기록 경신', '미지의 동굴 발견']); break;
        }
        if (txt) {
          n.achievements.push(txt); n.fame = clamp(n.fame + R.float(3, 12), 0, 100);
          if (n.fame > 45 && R.chance(0.6)) news(`${W.countries[n.country] ? W.countries[n.country].name : ''} ${n.title} ${n.name}, ${txt}`, 'people');
        }
      }
    });
    const living = W.npcs.filter(n => n.alive).length;
    for (let i = living; i < 48; i++) W.npcs.push(LU.newNPC({ age: R.int(18, 35), fame: 10 }));
    if (W.npcs.length > 140) W.npcs = W.npcs.filter(n => n.alive || n.fame > 60 || (G.P && G.P.rels.some(r => r.npcId === n.id))).slice(-140);
  };

  World.companiesYear = (year) => {
    const G = LU.G, W = G.world;
    const active = W.companies.filter(c => c.status === 'active');
    // new companies in growing industries
    const births = R.int(0, 3);
    for (let i = 0; i < births; i++) {
      const ind = R.weighted(LU.INDUSTRY_KEYS, k => 1 + (W.tech[LU.INDUSTRIES[k].tech] || 0) / 30);
      const cids = Object.keys(W.countries).filter(k => W.countries[k].alive);
      const country = R.weighted(cids, k => W.countries[k].econ);
      const co = LU.newCompany(ind, country, { cash: R.float(5e5, 2e7), employees: R.int(5, 120), share: R.float(0.0002, 0.003), public: false, reputation: R.int(30, 60) });
      W.companies.push(co);
      if (R.chance(0.3)) news(`신생 기업 ${co.name}(${LU.INDUSTRIES[ind].name}) 설립`, 'business');
    }
    // acquisitions
    if (R.chance(0.35) && active.length > 10) {
      const big = active.filter(c => !c.player).sort((a, b) => b.valuation - a.valuation).slice(0, 15);
      const buyer = R.pick(big);
      const target = R.pick(active.filter(c => !c.player && c.industry === buyer.industry && c.id !== buyer.id && c.valuation < buyer.valuation * 0.4));
      if (buyer && target) {
        buyer.share += target.share; buyer.employees += target.employees; buyer.cash -= target.valuation * 0.6; buyer.tech = Math.max(buyer.tech, target.tech);
        target.status = 'acquired'; target.endT = G.T; target.acquiredBy = buyer.id;
        news(`${buyer.name}, ${target.name} 인수 (${LU.fmtMoney(target.valuation)})`, 'business');
        LU.hist(`${buyer.name}의 ${target.name} 대규모 인수`, 'business');
        if (G.P && G.P.fin.holdings[target.id]) { const sh = G.P.fin.holdings[target.id]; G.P.fin.cash += sh * target.valuation / target.sharesOut * 1.25; delete G.P.fin.holdings[target.id]; LU.logEvent && LU.logEvent(`보유하던 ${target.name} 주식이 인수 프리미엄과 함께 현금화되었다.`, 'money'); }
      }
    }
    // IPOs
    active.filter(c => !c.public && !c.player && c.valuation > 5e8 && R.chance(0.2)).forEach(c => { c.public = true; news(`${c.name}, 증시 상장 (기업가치 ${LU.fmtMoney(c.valuation)})`, 'business'); });
    // industry leader news
    if (R.chance(0.3)) {
      const top = active.sort((a, b) => b.valuation - a.valuation)[0];
      if (top) news(`세계 최대 기업 순위 1위: ${top.name} (${LU.fmtMoney(top.valuation)})`, 'business');
    }
  };

  World.richest = () => {
    const W = LU.G.world;
    const npcMax = Math.max(0, ...W.npcs.filter(n => n.alive).map(n => n.wealth));
    const coMax = Math.max(0, ...W.companies.filter(c => c.status === 'active' && !c.player).map(c => c.valuation * 0.3));
    return Math.max(npcMax, coMax);
  };
})();
