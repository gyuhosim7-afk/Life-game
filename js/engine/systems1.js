/* Systems part 1: Health, Finance, Education, Career */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;
  const ageOf = (P) => LU.Player.ageY(P);
  const country = (P) => LU.G.world.countries[P.country];

  // ================= HEALTH =================
  // prob(age) monthly onset; lethal = annual mortality added at sev 100
  LU.DISEASES = {
    cold: { name: '감기', p: () => 0.025, heal: 1, body: 3, minor: true },
    flu: { name: '독감', p: () => 0.005, heal: 2, body: 8, minor: true, lethal: 0.01 },
    injury: { name: '골절상', p: (a, P) => 0.0015 + (P.focus === 'exercise' ? 0.001 : 0), heal: 3, body: 12, minor: true },
    burnout: { name: '번아웃 증후군', p: (a, P) => (P.hp.stress > 75 && a > 16 ? 0.03 : 0), heal: 6, body: 5, mental: 15, chronic: true },
    depression: { name: '우울증', p: (a, P) => (a > 12 && P.hp.mental < 38 ? 0.02 : a > 12 ? 0.0006 : 0), heal: 12, mental: 20, chronic: true, lethal: 0.004, serious: true },
    anxiety: { name: '불안 장애', p: (a, P) => (a > 12 && P.hp.stress > 65 ? 0.008 : 0.0002), heal: 10, mental: 12, chronic: true },
    hypertension: { name: '고혈압', death: '고혈압 합병증', p: (a, P) => (a > 35 ? 0.0012 * (a - 35) / 10 * (P.lifestyle === 'luxury' ? 1.5 : 1) : 0), body: 4, chronic: true, lethal: 0.008 },
    diabetes: { name: '당뇨병', death: '당뇨 합병증', p: (a) => (a > 35 ? 0.0008 * (a - 35) / 10 : 0), body: 6, chronic: true, lethal: 0.01, serious: true },
    heart: { name: '심장 질환', p: (a) => (a > 45 ? 0.0004 * Math.exp((a - 45) / 15) : 0), body: 15, chronic: true, lethal: 0.09, serious: true },
    cancer: { name: '암', p: (a) => (a > 30 ? 0.00011 * Math.exp((a - 30) / 14) : 0.00002), body: 20, chronic: true, lethal: 0.22, serious: true, hidden: true },
    stroke: { name: '뇌졸중', p: (a) => (a > 55 ? 0.00025 * Math.exp((a - 55) / 12) : 0), body: 25, chronic: true, lethal: 0.12, serious: true },
    dementia: { name: '치매', p: (a) => (a > 68 ? 0.0005 * Math.exp((a - 68) / 7) : 0), mental: 10, chronic: true, lethal: 0.03, serious: true, statLoss: ['mem', 'recall', 'int', 'jud'] },
    rare: { name: '희귀 난치병', p: () => 0.00003, body: 20, chronic: true, lethal: 0.15, serious: true },
    pandemicInf: { name: '감염병', p: () => { const W = LU.G.world; return W.pandemic ? 0.006 * W.pandemic.sev / 50 : 0; }, heal: 2, body: 18, lethal: 0.05, serious: true },
  };

  const Health = LU.Health = {};
  Health.contract = (P, id, c) => {
    const D = LU.DISEASES[id]; if (!D) return;
    const ex = P.hp.diseases.find(d => d.id === id);
    if (ex) { ex.sev = clamp(ex.sev + 15, 0, 100); return; }
    const d = { id, sev: R.int(20, 55), since: LU.G.T, treated: false, known: !D.hidden, months: 0 };
    P.hp.diseases.push(d);
    P.hp.body = clamp(P.hp.body - (D.body || 0), 0, 100);
    if (D.mental) P.hp.mental = clamp(P.hp.mental - D.mental, 0, 100);
    if (c) c.changes.push(`질병: ${D.name}`);
    if (D.serious && d.known) LU.Events.startChain('disease', { id, name: D.name }, 0);
    else if (D.minor) LU.logEvent(`${D.name}에 걸렸다.`, 'health');
  };
  Health.cure = (P, id, c) => {
    const i = P.hp.diseases.findIndex(d => d.id === id || id === 'all');
    if (i >= 0) { const D = LU.DISEASES[P.hp.diseases[i].id]; P.hp.diseases.splice(i, 1); if (c) c.changes.push(`${D.name} 완치`); if (D.serious) P.counts.cured = (P.counts.cured || 0) + 1; if (id === 'cancer') P.flags.cancerSurvivor = LU.G.T; }
  };
  Health.treatChance = (P, D) => {
    const W = LU.G.world, C = country(P);
    return clamp(0.25 + W.tech.medical / 200 + C.healthcare / 300 - (D.lethal || 0) * 1.2, 0.08, 0.95);
  };
  Health.tick = (P, age) => {
    const C = country(P);
    const F = LU.FOCUS[P.focus] || {};
    let target = 62 + P.s.health * 0.2 + P.s.con * 0.1 - Math.max(0, age - 45) * 0.45 - P.hp.stress * 0.1 + (P.hp.care - 50) * 0.15 + (F.body || 0) * 4 + LU.LIFESTYLES[P.lifestyle].health * 100;
    for (const d of P.hp.diseases) { const D = LU.DISEASES[d.id]; target -= (D.body || 0) * d.sev / 60 * (d.treated ? 0.4 : 1); }
    P.hp.body = clamp(P.hp.body + (clamp(target, 1, 100) - P.hp.body) * 0.06, 0, 100);
    // stress
    const j = P.job ? LU.JOB[P.job.id] : null;
    let st = (j ? (j.difficulty / 55) * (P.focus === 'work' ? 1.6 : 1) * (1 + P.job.level * 0.1) : 0) + (P.edu.enrolled && age > 14 ? 0.6 : 0);
    if (LU.Fin.debt(P) > Math.max(1, P.fin.incomeM) * 24) st += 2.5;
    if (P.fin.missed > 0) st += 2;
    st += (F.stress || 0);
    st -= (P.s.wil - 40) / 40 + (P.tr.stable - 50) / 50;
    P.hp.stress = clamp(P.hp.stress + st + (12 - P.hp.stress) * 0.12, 0, 100);
    P.hp.mental = clamp(P.hp.mental + ((85 - P.hp.stress * 0.45 + (P.happy - 50) * 0.3 + (F.mental || 0) * 3) - P.hp.mental) * 0.07, 0, 100);
    P.hp.sleep = clamp(90 - P.hp.stress * 0.5 + (P.focus === 'rest' ? 10 : 0), 10, 100);
    P.hp.care = clamp(P.hp.care + (P.s.sel - 45) * 0.01 - 0.05, 0, 100);
    // diseases progression
    for (let i = P.hp.diseases.length - 1; i >= 0; i--) {
      const d = P.hp.diseases[i], D = LU.DISEASES[d.id];
      d.months++;
      if (D.heal && d.months >= D.heal && (!D.chronic || d.treated || R.chance(0.08))) {
        P.hp.diseases.splice(i, 1);
        if (D.serious) { LU.logEvent(`${D.name}에서 회복했다.`, 'health'); P.counts.cured = (P.counts.cured || 0) + 1; }
        continue;
      }
      if (D.chronic) d.sev = clamp(d.sev + (d.treated ? -0.6 : 0.9) + R.gauss(0, 0.5), 1, 100);
      if (D.chronic && d.treated && d.sev < 4 && !['hypertension', 'diabetes', 'dementia'].includes(d.id)) { Health.cure(P, d.id); LU.logEvent(`${D.name}이(가) 완치되었다.`, 'health'); continue; }
      if (D.statLoss) D.statLoss.forEach(k => (P.s[k] = Math.max(0, P.s[k] - d.sev / 400)));
      if (!d.known && d.sev > 45) { d.known = true; LU.Events.startChain('disease', { id: d.id, name: D.name, late: true }, 0); }
    }
    // new diseases
    for (const id of Object.keys(LU.DISEASES)) {
      const D = LU.DISEASES[id];
      if (P.hp.diseases.some(d => d.id === id)) continue;
      let p = D.p(age, P);
      if (!p) continue;
      p *= (1.3 - P.s.health / 120) * (1.2 - P.hp.care / 200) * (P.s.health < 20 ? 1.5 : 1);
      if (R.chance(p)) Health.contract(P, id);
    }
  };

  // ================= FINANCE =================
  const Fin = LU.Fin = {};
  Fin.fundValue = (P) => P.fin.fund * LU.G.world.eco.stock;
  Fin.sharePrice = (co) => co.valuation / co.sharesOut;
  Fin.stocksValue = (P) => { let v = 0; const W = LU.G.world; for (const [cid, sh] of Object.entries(P.fin.holdings)) { const co = W.companies.find(c => c.id === cid); if (co && co.status === 'active') v += sh * Fin.sharePrice(co); } return v; };
  Fin.propValue = (p) => p.base * (LU.G.world.eco.re / p.reAt) * (p.mult || 1);
  Fin.propsValue = (P) => LU.sum(P.fin.props.map(Fin.propValue));
  Fin.companyEquity = (P) => LU.sum(P.companies.map(id => { const co = LU.G.world.companies.find(c => c.id === id); return co && co.status === 'active' ? co.valuation * co.ownerPct / 100 : 0; }));
  Fin.debt = (P) => LU.sum(P.fin.loans.map(l => l.principal));
  Fin.liquid = (P) => P.fin.cash + P.fin.bank;
  Fin.netWorth = (P) => P.fin.cash + P.fin.bank + Fin.fundValue(P) + Fin.stocksValue(P) + Fin.propsValue(P) + Fin.companyEquity(P) - Fin.debt(P);
  Fin.dependents = (P) => P.rels.filter(r => r.alive && ((r.type === 'child' && LU.Player.ageY(r) < 20) || (r.id === P.spouseId && !r.job))).length;
  Fin.livingCost = (P) => {
    const C = country(P);
    const base = C.gdpc * 0.035 * LU.LIFESTYLES[P.lifestyle].cost * (1 + 0.28 * Fin.dependents(P)) * (LU.G.world.eco.inflShock ? 1 + LU.G.world.eco.inflShock / 100 : 1);
    const housing = P.fin.props.some(p => p.home) ? C.gdpc * 0.002 : C.gdpc * 0.011 * (LU.LIFESTYLES[P.lifestyle].cost > 1.5 ? 1.8 : 1);
    return base + housing;
  };
  Fin.taxRate = (P, annualIncome) => { const C = country(P); return clamp(C.tax * clamp(annualIncome / (C.gdpc * 1.5), 0.25, 1.7), 0, 0.6); };
  Fin.salary = (P) => {
    if (!P.job) return 0;
    const j = LU.JOB[P.job.id]; const C = country(P);
    if (!j || !j.salary) return 0;
    return j.salary * 1000 * LU.LEVEL_PAY[P.job.level] * Math.pow(C.gdpc / 60000, 0.85) * (0.85 + P.job.perf * 0.3) * (P.job.payMult || 1) / 12;
  };
  Fin.tick = (P, age) => {
    const G = LU.G, W = G.world, C = country(P), f = P.fin;
    // household (childhood)
    if (!P.independent) {
      const hh = P.household;
      hh.wealth *= 1 + (W.eco.growth / 100 + R.gauss(0, 0.04)) / 12;
      if (age >= 8 && LU.mOf(G.T) === 1) f.cash += C.gdpc * 0.004 * LU.WEALTH_CLASSES[hh.cls].mult * R.float(0.5, 1.5) * (age / 10); // allowance
      const shouldIndep = (age >= 19 && (P.job || !P.edu.enrolled)) || age >= 25 || !!P.spouseId || !P.rels.some(r => r.type === 'parent' && r.alive);
      if (shouldIndep && age >= 15) {
        P.independent = true;
        const gift = Math.min(hh.wealth * 0.08, C.gdpc * LU.WEALTH_CLASSES[hh.cls].mult * 0.5);
        f.cash += gift; hh.wealth -= gift;
        LU.tl(`부모님 곁을 떠나 독립했다.${gift > 1000 ? ` (독립 자금 ${LU.fmtMoney(gift)})` : ''}`, 'life');
      }
      // job income still counts
      if (P.job) { const sal = Fin.salary(P); f.cash += sal * (1 - Fin.taxRate(P, sal * 12)); f.incomeM = sal; }
      return;
    }
    let income = 0;
    const sal = Fin.salary(P); income += sal;
    if (P.retired && P.pension) income += P.pension;
    // safety net: informal work / public assistance when there is no regular income
    const ageNow = age;
    if (!P.job && !P.retired && !P.edu.enrolled && ageNow < 65) { income += C.gdpc * 0.02; if (C.healthcare > 60 || C.regime === 'democracy') income += C.gdpc * 0.008; }
    if (ageNow >= 65 && !P.pension && !P.job) income += C.gdpc * 0.012;
    // rental income
    for (const p of f.props) if (!p.home) income += Fin.propValue(p) * 0.004;
    const tax = (sal + (P.retired ? P.pension : 0)) * Fin.taxRate(P, (sal + (P.pension || 0)) * 12);
    const cost = Fin.livingCost(P);
    // tuition
    let tuition = 0;
    if (P.edu.enrolled) { const prog = LU.EDU_PROGRAMS[P.edu.enrolled.type]; if (prog && prog.tuition) tuition = C.gdpc * prog.tuition / 12 * (P.edu.enrolled.scholar ? 0.3 : 1) * (P.edu.enrolled.abroad ? 1.8 : 1); }
    // kids education
    const kidsCost = P.rels.filter(r => r.type === 'child' && r.alive && LU.Player.ageY(r) < 22).length * C.gdpc * 0.006;
    // loans
    let loanPay = 0;
    for (const l of f.loans) {
      const interest = l.principal * l.rate / 1200;
      const pay = Math.min(l.principal + interest, l.payment);
      l.principal = Math.max(0, l.principal + interest - pay);
      loanPay += pay;
    }
    f.loans = f.loans.filter(l => l.principal > 1);
    const bankInt = f.bank * Math.max(0, W.eco.rate - 1) / 1200;
    f.bank += bankInt;
    f.cash += income - tax - cost - tuition - kidsCost - loanPay;
    f.incomeM = income; f.expenseM = tax + cost + tuition + kidsCost + loanPay;
    // shortfall handling
    if (f.cash < 0) {
      const need = -f.cash;
      const fromBank = Math.min(f.bank, need); f.bank -= fromBank; f.cash += fromBank;
      if (f.cash < 0 && f.fund > 0) { const fv = Fin.fundValue(P); const take = Math.min(fv, -f.cash); f.fund -= take / W.eco.stock; f.cash += take; }
      if (f.cash < 0) {
        const debtNow = Fin.debt(P);
        const limit = Math.max(C.gdpc * 0.5, f.incomeM * 18) + Fin.propsValue(P) * 0.5;
        if (debtNow < limit) { Fin.addLoan(P, -f.cash + C.gdpc * 0.02, '생활비 대출', W.eco.rate + 6); }
        else {
          f.missed++;
          P.hp.stress = clamp(P.hp.stress + 4, 0, 100);
          if (f.missed >= 3 && (!P.flags.debtCrisisT || G.T - P.flags.debtCrisisT > 36)) { P.flags.debtCrisisT = G.T; LU.Events.startChain('debt_crisis', {}, 0); }
        }
        f.cash = Math.max(f.cash, 0);
      }
    } else if (f.missed > 0) f.missed = Math.max(0, f.missed - 1);
    // auto-saving: excess cash beyond 6 months of cost moves to bank
    if (f.autoSave !== false && f.cash > cost * 6) { const mv = f.cash - cost * 6; f.cash -= mv; f.bank += mv; }
    const nw = Fin.netWorth(P); if (nw > f.peak) f.peak = nw;
  };
  Fin.addLoan = (P, amount, name, rate, months = 120) => {
    const r = rate / 1200;
    const payment = r > 0 ? amount * r / (1 - Math.pow(1 + r, -months)) : amount / months;
    P.fin.loans.push({ id: LU.uid('loan'), name, principal: amount, rate, payment, start: LU.G.T });
    P.fin.cash += amount;
  };

  // ================= EDUCATION =================
  LU.EDU_PROGRAMS = {
    elementary: { name: '초등학교', dur: 72, level: 1, school: true, auto: true },
    middle: { name: '중학교', dur: 36, level: 2, school: true, auto: true },
    high: { name: '고등학교', dur: 36, level: 3, school: true, auto: true, tuition: 0.01 },
    uni: { name: '대학교(학사)', dur: 48, level: 4, req: 3, exam: 52, major: true, tuition: 0.12 },
    md: { name: '의과대학', dur: 72, level: 4, req: 3, exam: 74, fixedMajor: 'med', deg: 'md', tuition: 0.2 },
    milacademy: { name: '사관학교', dur: 48, level: 4, req: 3, exam: 58, fixedMajor: 'mil', deg: 'mil', tuition: 0, stats: ['military', 'lead', 'endur'] },
    master: { name: '대학원(석사)', dur: 24, level: 5, req: 4, exam: 58, major: true, tuition: 0.12 },
    phd: { name: '박사 과정', dur: 60, level: 6, req: 5, exam: 64, major: true, tuition: 0.03, stats: ['research', 'researchAb'] },
    jd: { name: '법학전문대학원', dur: 36, level: 5, req: 4, exam: 66, fixedMajor: 'law', deg: 'jd', tuition: 0.2 },
    vocational: { name: '직업 훈련 과정', dur: 12, level: 0, req: 0, exam: 25, major: true, tuition: 0.03 },
    flight: { name: '비행 훈련 학교', dur: 18, level: 0, req: 3, exam: 50, tuition: 0.25, stats: ['pilot', 'react', 'meteo'], deg: 'pilot' },
    lifelong: { name: '평생 교육 과정', dur: 24, level: 0, req: 0, exam: 10, major: true, tuition: 0.02, minAge: 30 },
  };
  const Edu = LU.Edu = {};
  Edu.enroll = (P, type, field, opts = {}) => {
    const prog = LU.EDU_PROGRAMS[type];
    P.edu.enrolled = { type, field: prog.fixedMajor || field || null, start: LU.G.T, dur: prog.dur, progress: 0, gpa: 3.0, abroad: opts.abroad || null, scholar: !!opts.scholar, paused: false };
    if (prog.major || prog.fixedMajor) P.edu.major = P.edu.enrolled.field;
    if (!prog.auto) LU.tl(`${opts.abroad ? LU.G.world.countries[opts.abroad].name + ' ' : ''}${prog.name}${P.edu.enrolled.field ? ` (${LU.MAJORS[P.edu.enrolled.field].name})` : ''}에 입학했다.`, 'edu');
    else LU.tl(`${prog.name}에 입학했다.`, 'edu');
    if (opts.abroad) { P.homeCountry = P.homeCountry || P.country; LU.Travel.moveTo(P, opts.abroad, true); P.edu.abroad++; }
    // classmates
    const n = prog.school ? R.int(1, 3) : R.int(1, 2);
    for (let i = 0; i < n; i++) LU.Rel.meet(P, 'friend', { closeness: R.int(20, 45), origin: prog.name, ageDiff: 0 });
  };
  Edu.examChance = (P, type) => {
    const prog = LU.EDU_PROGRAMS[type];
    const keys = type === 'phd' || type === 'master' ? ['int', 'researchAb', 'lrn', 'analysis'] : type === 'milacademy' ? ['int', 'con', 'wil', 'lead'] : type === 'flight' ? ['react', 'foc', 'con', 'int'] : ['int', 'lrn', 'mem', 'foc'];
    const v = LU.statAvg(P, keys) + (P.edu.gpa - 3) * 8;
    return clamp(LU.sigmoid((v + (P.s.luck - 50) * 0.1 - prog.exam) / 9), 0.03, 0.97);
  };
  Edu.canEnroll = (P, type) => {
    const prog = LU.EDU_PROGRAMS[type]; const age = ageOf(P);
    if (P.edu.enrolled) return { ok: false, why: '이미 재학 중' };
    if (prog.auto) return { ok: false, why: '자동 진학 과정' };
    if (age < 16 && type !== 'vocational') return { ok: false, why: '나이 부족' };
    if (prog.minAge && age < prog.minAge) return { ok: false, why: `${prog.minAge}세 이상` };
    if ((prog.req || 0) > P.edu.level) return { ok: false, why: `${LU.EDU_NAMES[prog.req]} 이상 필요` };
    if (type === 'phd' && P.edu.level < 5 && !(P.edu.level === 4 && P.edu.gpa >= 3.8)) return { ok: false, why: '석사 학위(또는 학사 GPA 3.8 이상) 필요' };
    if (prog.deg && P.edu.degrees.some(d => d.deg === prog.deg)) return { ok: false, why: '이미 취득' };
    return { ok: true };
  };
  Edu.tick = (P, age) => {
    const G = LU.G, C = country(P);
    const en = P.edu.enrolled;
    // automatic schooling
    if (!en) {
      const next = age >= 6 && P.edu.level === 0 && !P.flags.noSchool ? 'elementary' : age >= 12 && P.edu.level === 1 && !P.flags.leftSchool ? 'middle' : age >= 15 && P.edu.level === 2 && !P.flags.leftSchool ? 'high' : null;
      if (next) {
        // in poor contexts a child may not continue (event decides)
        if (next !== 'elementary' && C.edu < 55 && P.household.cls <= 1 && !P.flags.schoolChecked) { P.flags.schoolChecked = G.T; LU.Events.startChain('school_access', { next }, 0); return; }
        Edu.enroll(P, next);
      }
      return;
    }
    if (en.paused) return;
    const prog = LU.EDU_PROGRAMS[en.type];
    en.progress++;
    const study = P.focus === 'study' ? 0.7 : P.focus === 'research' ? 0.45 : P.focus === 'selfdev' ? 0.2 : P.focus === 'work' && P.job ? -0.35 : -0.15;
    const tgt = clamp(1.4 + LU.statAvg(P, ['int', 'lrn', 'foc', 'dil']) / 100 * 2.6 + study + R.gauss(0, 0.25) - (P.hp.stress > 80 ? 0.4 : 0), 0, 4.5);
    en.gpa = clamp(en.gpa * 0.9 + tgt * 0.1, 0, 4.5);
    P.edu.gpa = en.gpa;
    if (!prog.school && en.gpa < 1.6 && en.progress > 6 && R.chance(0.03)) LU.Events.startChain('academic_warning', {}, 0);
    if (en.progress >= en.dur) Edu.graduate(P);
  };
  Edu.graduate = (P) => {
    const G = LU.G; const en = P.edu.enrolled; const prog = LU.EDU_PROGRAMS[en.type];
    P.edu.enrolled = null;
    if (prog.level > P.edu.level) P.edu.level = prog.level;
    const deg = { type: prog.name, level: prog.level, field: en.field, T: G.T, gpa: Math.round(en.gpa * 100) / 100, deg: prog.deg || null, abroad: en.abroad || null };
    if (!prog.school) P.edu.degrees.push(deg);
    if (en.type === 'phd') P.flags.phd = G.T;
    LU.tl(`${prog.name}${en.field ? ` ${LU.MAJORS[en.field].name}` : ''} 과정을 졸업했다. (GPA ${deg.gpa})`, 'edu');
    if (en.abroad && P.homeCountry) LU.Events.startChain('abroad_return', { home: P.homeCountry }, 0);
    if (en.type === 'high') LU.Events.startChain('after_high', {}, 0);
    else if (!prog.school) LU.Events.startChain('graduation', { type: en.type, field: en.field, gpa: deg.gpa }, 0);
    LU.Ach.checkSoon();
  };
  Edu.drop = (P, why = '자퇴') => {
    const en = P.edu.enrolled; if (!en) return;
    const prog = LU.EDU_PROGRAMS[en.type];
    P.edu.lastDropped = { type: en.type, field: en.field, progress: en.progress, T: LU.G.T };
    P.edu.enrolled = null; P.edu.dropout = true;
    if (prog.school) P.flags.leftSchool = LU.G.T;
    LU.tl(`${prog.name}을(를) ${why}했다.`, 'edu');
  };

  // ================= CAREER =================
  const Career = LU.Career = {};
  Career.monthsIn = (P, ids) => LU.sum(P.jobHist.filter(h => ids.includes(h.id)).map(h => (h.end || LU.G.T) - h.start)) + (P.job && ids.includes(P.job.id) ? LU.G.T - P.job.start : 0);
  Career.eligible = (P, j) => {
    const why = []; const W = LU.G.world; const age = ageOf(P);
    if (age < j.minAge) why.push(`${j.minAge}세 이상`);
    if (j.special === 'elected') why.push('선거를 통해서만 취임 가능 (정치 메뉴)');
    if (j.special === 'appointed') why.push('정부의 임명으로만 가능');
    if (j.special === 'astronaut') why.push('우주비행사 선발 프로그램을 통해서만 가능 (직업 메뉴의 우주 프로그램)');
    if (j.special === 'founder') why.push('기업 창업으로 시작 (기업 메뉴)');
    if (P.edu.level < j.edu) why.push(`${LU.EDU_NAMES[j.edu]} 이상`);
    if (j.fields && j.edu >= 4) { const fs = P.edu.degrees.map(d => d.field).concat(P.edu.enrolled ? [] : []); if (!fs.some(f => j.fields.includes(f))) why.push(`전공: ${j.fields.map(f => LU.MAJORS[f].name).slice(0, 4).join('/')}${j.fields.length > 4 ? ' 등' : ''}`); }
    if (j.deg && !P.edu.degrees.some(d => d.deg === j.deg)) why.push({ md: '의사 면허(의과대학)', jd: '변호사 자격(법학전문대학원)', mil: '사관학교', pilot: '비행 자격' }[j.deg]);
    if (j.tech) for (const [k, v] of Object.entries(j.tech)) if ((W.tech[k] || 0) < v) why.push(`세계 ${LU.TECHS[k].name} 기술 ${v} 이상`);
    if (j.req) for (const [k, v] of Object.entries(j.req)) if (LU.getStat(P, k) < v) why.push(`${LU.statName(k)} ${v} 이상`);
    if (j.special === 'promote') { if (Career.monthsIn(P, j.from) < j.fromMonths) why.push(`${j.from.map(LU.jobName).join('/')} 경력 ${Math.round(j.fromMonths / 12)}년`); }
    if (j.id === 'professor' && P.discoveries.length + P.works.length < 1 && Career.monthsIn(P, ['physicist', 'mathematician', 'chemist', 'biologist', 'astronomer', 'aiResearcher', 'economist', 'polResearcher', 'computerScientist', 'geneticist', 'researchDoctor', 'indieResearcher']) < 24) why.push('연구 경력 2년 또는 연구 성과');
    if (j.id === 'pilot' && !P.edu.degrees.some(d => d.deg === 'pilot') && !P.edu.degrees.some(d => d.deg === 'mil')) why.push('비행 훈련 학교 또는 사관학교');
    if (P.job && P.job.id === j.id) why.push('현재 직업');
    return { ok: why.length === 0, why };
  };
  Career.applyChance = (P, j) => {
    const W = LU.G.world;
    const fit = LU.statAvg(P, j.stats);
    let p = 0.5 + (fit - j.difficulty) / 45 + (P.s.reputation - 40) / 300 - (W.eco.unemp - 6) * 0.025 + (P.s.luck - 50) / 400 + (P.edu.gpa - 3) * 0.05;
    if (j.auto && W.tech.automation > 50) p -= j.auto * (W.tech.automation - 50) / 100;
    if (j.sector === 'space') p += (W.tech.space - 30) / 200;
    if (j.cat === 'labor') p += 0.25;
    if (P.jobsHad.includes(j.id)) p += 0.1;
    return clamp(p, 0.04, 0.93);
  };
  Career.startJob = (P, id, opts = {}) => {
    const G = LU.G;
    if (P.job) Career.leaveJob(P, '이직');
    const j = LU.JOB[id];
    P.job = { id, level: opts.level || 0, start: G.T, levelStart: G.T, perf: 0.5, warn: 0, employer: opts.employer || null, payMult: 1 };
    if (!P.jobsHad.includes(id)) P.jobsHad.push(id);
    P.retired = false;
    LU.tl(`${j.name}(으)로 일을 시작했다.${opts.employer ? ` (${opts.employer})` : ''}`, 'career');
    if (!opts.noColleagues && !j.special) {
      LU.Rel.meet(P, 'boss', { closeness: R.int(15, 35), origin: j.name });
      for (let i = 0; i < R.int(1, 2); i++) LU.Rel.meet(P, 'coworker', { closeness: R.int(15, 40), origin: j.name });
      if (R.chance(0.3)) LU.Rel.meet(P, 'rival', { closeness: 10, conflict: 30, origin: j.name });
    }
    if (P.jobsHad.length === 1) LU.Ach.unlock('first_job');
    LU.Ach.checkSoon();
  };
  Career.leaveJob = (P, reason = '퇴사') => {
    if (!P.job) return;
    const j = LU.JOB[P.job.id];
    P.jobHist.push({ id: P.job.id, start: P.job.start, end: LU.G.T, topLevel: P.job.level, reason });
    LU.tl(`${j.name} 일을 그만두었다. (${reason}, ${LU.JOB_LEVELS[P.job.level]})`, 'career');
    if (j.office) { P.politics.offices.push({ office: j.office, end: LU.G.T }); }
    P.job = null;
  };
  Career.retire = (P) => {
    const C = country(P);
    const years = LU.sum(P.jobHist.map(h => (h.end - h.start) / 12)) + (P.job ? (LU.G.T - P.job.start) / 12 : 0);
    const lastSal = P.job ? Career.peakSalaryEstimate(P) : C.gdpc * 0.3 / 12;
    if (P.job) Career.leaveJob(P, '은퇴');
    P.retired = true; P.retiredT = LU.G.T;
    P.pension = Math.max(C.gdpc * 0.15 / 12, lastSal * clamp(years / 40, 0.1, 1) * 0.45);
    LU.tl(`은퇴했다. (월 연금 ${LU.fmtMoney(P.pension)})`, 'career');
  };
  Career.peakSalaryEstimate = (P) => Math.max(Fin.salary(P), country(P).gdpc * 0.4 / 12);
  Career.promote = (P) => {
    const j = LU.JOB[P.job.id];
    P.job.level++; P.job.levelStart = LU.G.T;
    LU.tl(`${j.name} ${LU.JOB_LEVELS[P.job.level]} 단계로 승진했다.`, 'career');
    if (P.job.level >= 4) LU.hist(`${P.name}, ${j.name} 분야 ${LU.JOB_LEVELS[P.job.level]}에 오르다`, 'people', true);
    LU.Ach.checkSoon();
  };
  Career.tick = (P, age) => {
    const G = LU.G, W = G.world;
    if (!P.job) return;
    const j = LU.JOB[P.job.id];
    if (!j) { P.job = null; return; }
    const js = P.job;
    const workLike = P.focus === 'work' || (P.focus === 'research' && ['science', 'medical'].includes(j.cat)) || (P.focus === 'research' && ['professor', 'indieResearcher', 'policyResearcher', 'polResearcher', 'economist'].includes(j.id)) || (P.focus === 'create' && (j.artist || j.cat === 'arts')) || (P.focus === 'exercise' && (j.athlete || j.cat === 'sports')) || (P.focus === 'social' && ['politics', 'business'].includes(j.cat));
    const target = LU.statAvg(P, j.stats) / 100 * 0.85 + (workLike ? 0.2 : 0.05) - js.level * 0.035 - (P.hp.stress > 80 ? 0.1 : 0) - (P.hp.body < 40 ? 0.1 : 0) + (P.s.dil - 50) / 400 + R.gauss(0, 0.05) - (P.edu.enrolled && !LU.EDU_PROGRAMS[P.edu.enrolled.type].school ? 0.08 : 0);
    js.perf = clamp(js.perf * 0.88 + target * 0.12, 0, 1.2);
    P.fame = clamp(P.fame + (j.fame || 0) * (1 + js.level * 0.6) * (0.5 + js.perf), 0, 150);
    if (j.special === 'elected' || j.special === 'appointed') return LU.Politics.officeTick(P, j);
    if (j.special === 'founder' || j.special === 'investor') return;
    const atLevel = G.T - js.levelStart;
    if (js.level < 5 && atLevel >= LU.LEVEL_MONTHS[js.level]) {
      const p = 0.08 * clamp((js.perf - 0.38) * 3, 0, 2.2) * (1 + (P.s.luck - 50) / 200) * (js.level >= 4 ? 0.35 : 1);
      if (R.chance(p)) LU.Events.startChain('promotion', { from: js.level }, 0);
    }
    if (js.perf < 0.3) js.warn++; else js.warn = Math.max(0, js.warn - 0.5);
    if (js.warn >= 8) { LU.Events.startChain('fired', { reason: 'perf' }, 0); js.warn = 0; }
    if (W.eco.phase === 'crisis' && j.cat !== 'politics' && j.cat !== 'military' && R.chance(0.006 + j.auto * 0.01)) LU.Events.startChain('fired', { reason: 'layoff' }, 0);
    if (j.auto > 0.4 && W.tech.automation > 55 && R.chance(j.auto * (W.tech.automation - 55) / 100 * 0.01)) LU.Events.startChain('fired', { reason: 'automation' }, 0);
  };
})();
