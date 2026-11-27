/* Player actions callable from UI. Every action returns {ok, msg}. */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;
  const Fin = LU.Fin;
  const country = (P) => LU.G.world.countries[P.country];
  const ok = (msg) => { LU.logEvent(msg, 'action'); return { ok: true, msg }; };
  const no = (msg) => ({ ok: false, msg });

  // ---------- Finance ----------
  Fin.spend = (P, amt) => {
    amt = Math.max(0, Math.min(amt, Fin.liquid(P)));
    const fc = Math.min(P.fin.cash, amt); P.fin.cash -= fc;
    P.fin.bank -= (amt - fc);
    return amt;
  };
  const _addLoan = Fin.addLoan;
  Fin.addLoan = (P, amount, name, rate, months) => { P.flags.hadLoan = LU.G.T; return _addLoan(P, amount, name, rate, months); };

  // Real Korean Lotto 6/45 odds
  LU.LOTTO = [
    { rank: 1, p: 1 / 8145060, mult: () => R.float(60, 300), name: '1등' },
    { rank: 2, p: 1 / 1357510, mult: () => R.float(1.5, 3), name: '2등' },
    { rank: 3, p: 1 / 35724, mult: () => 0.05, name: '3등' },
    { rank: 4, p: 1 / 733, mult: () => 0.0015, name: '4등' },
    { rank: 5, p: 1 / 45, mult: () => 0.00015, name: '5등' },
  ];
  Fin.lotteryTicket = (P, n = 1) => {
    const C = country(P);
    P.counts.tickets = (P.counts.tickets || 0) + n;
    let best = null, won = 0;
    for (let i = 0; i < n; i++) {
      const x = R.r(); let acc = 0;
      for (const L of LU.LOTTO) { acc += L.p; if (x < acc) { if (!best || L.rank < best.rank) best = L; if (L.rank > 1) won += C.gdpc * L.mult(); break; } }
    }
    if (best && best.rank === 1) {
      const prize = C.gdpc * best.mult();
      LU.Events.startChain('lottery', { prize, odds: best.p }, 0);
      const ch = LU.G.chains.find(x => x.id === 'lottery'); if (ch) ch.trigger = { id: 'lotto_ticket', p: best.p, rarity: 'legendary', title: '복권 1등 당첨' };
      return `복권 ${n}장 구입… 그리고 믿을 수 없는 일이 일어났다!`;
    }
    if (won > 0) { P.fin.cash += won; P.counts.lotteryWins = (P.counts.lotteryWins || 0) + 1; return `복권 ${n}장 중 ${best.name} 당첨! ${LU.fmtMoney(won)} (확률 ${LU.fmtOdds(best.p)})`; }
    return `복권 ${n}장 모두 꽝. (1등 확률 ${LU.fmtOdds(LU.LOTTO[0].p)})`;
  };
  LU.Act = {};
  const Act = LU.Act;
  Act.lottery = (P, n) => {
    const C = country(P); const cost = C.gdpc * 0.0001 * n;
    if (LU.Player.ageY(P) < 19) return no('19세 이상만 구입할 수 있습니다.');
    if (Fin.liquid(P) < cost) return no('돈이 부족합니다.');
    Fin.spend(P, cost);
    return ok(Fin.lotteryTicket(P, n));
  };
  Act.deposit = (P, amt) => { amt = Math.min(amt, P.fin.cash); if (amt <= 0) return no('현금이 없습니다.'); P.fin.cash -= amt; P.fin.bank += amt; return ok(`${LU.fmtMoney(amt)} 예금했다.`); };
  Act.withdraw = (P, amt) => { amt = Math.min(amt, P.fin.bank); if (amt <= 0) return no('예금이 없습니다.'); P.fin.bank -= amt; P.fin.cash += amt; return ok(`${LU.fmtMoney(amt)} 인출했다.`); };
  Act.buyFund = (P, amt) => { amt = Math.min(amt, Fin.liquid(P)); if (amt <= 0) return no('투자할 자금이 없습니다.'); Fin.spend(P, amt); P.fin.fund += amt / LU.G.world.eco.stock; return ok(`지수 펀드에 ${LU.fmtMoney(amt)} 투자했다.`); };
  Act.sellFund = (P, frac = 1) => { const v = Fin.fundValue(P) * frac; if (v <= 0) return no('보유 펀드가 없습니다.'); P.fin.fund *= (1 - frac); P.fin.cash += v; return ok(`펀드를 ${LU.fmtMoney(v)}에 매도했다.`); };
  Act.buyStock = (P, cid, amt) => {
    const co = LU.G.world.companies.find(c => c.id === cid);
    if (!co || co.status !== 'active' || !co.public) return no('상장 기업이 아닙니다.');
    amt = Math.min(amt, Fin.liquid(P)); if (amt <= 0) return no('자금이 부족합니다.');
    Fin.spend(P, amt); P.fin.holdings[cid] = (P.fin.holdings[cid] || 0) + amt / Fin.sharePrice(co);
    return ok(`${co.name} 주식 ${LU.fmtMoney(amt)} 매수`);
  };
  Act.sellStock = (P, cid) => {
    const co = LU.G.world.companies.find(c => c.id === cid); const sh = P.fin.holdings[cid];
    if (!co || !sh) return no('보유하지 않은 주식');
    const v = sh * Fin.sharePrice(co); delete P.fin.holdings[cid]; P.fin.cash += v;
    return ok(`${co.name} 주식 전량 매도: ${LU.fmtMoney(v)}`);
  };
  LU.PROP_TYPES = [
    { id: 'studio', name: '소형 주택', price: 2, rentable: true }, { id: 'apt', name: '아파트', price: 5, rentable: true },
    { id: 'house', name: '단독 주택', price: 8, rentable: true }, { id: 'shop', name: '상가', price: 10, rentable: true, biz: true },
    { id: 'building', name: '빌딩', price: 60, rentable: true, biz: true }, { id: 'land', name: '토지', price: 4, rentable: false },
  ];
  Act.buyProp = (P, typeId, useLoan) => {
    const C = country(P); const T = LU.PROP_TYPES.find(x => x.id === typeId);
    if (!T) return no('?');
    if (LU.Player.ageY(P) < 19) return no('19세 이상');
    const price = C.gdpc * T.price * R.float(0.9, 1.15) * (LU.G.world.eco.re / 100);
    const down = useLoan ? price * 0.3 : price;
    if (Fin.liquid(P) < down) return no(`${useLoan ? '계약금' : '구입 자금'} ${LU.fmtMoney(down)}이(가) 필요합니다.`);
    Fin.spend(P, down);
    if (useLoan) Fin.addLoan(P, price - down, `${T.name} 담보 대출`, LU.G.world.eco.rate + 1.5, 300), P.fin.cash -= price - down;
    const home = !P.fin.props.some(p => p.home) && !T.biz;
    P.fin.props.push({ id: LU.uid('prop'), name: `${P.city} ${T.name}`, type: T.name, base: price, reAt: LU.G.world.eco.re, mult: 1, home, country: P.country, T: LU.G.T });
    if (home) LU.tl(`${P.city}에 ${T.name}을(를) 마련했다. (내 집)`, 'money');
    LU.Ach.checkSoon();
    return ok(`${T.name}을(를) ${LU.fmtMoney(price)}에 구입했다.${home ? ' (거주용)' : ' (임대 수익 발생)'}`);
  };
  Act.sellProp = (P, pid) => {
    const i = P.fin.props.findIndex(p => p.id === pid); if (i < 0) return no('?');
    const p = P.fin.props[i]; const v = Fin.propValue(p) * 0.97; P.fin.props.splice(i, 1); P.fin.cash += v;
    return ok(`${p.name}을(를) ${LU.fmtMoney(v)}에 매각했다.`);
  };
  Act.loan = (P, amt) => {
    const C = country(P);
    const limit = Math.max(C.gdpc * 0.3, P.fin.incomeM * 24) + Fin.propsValue(P) * 0.5 - Fin.debt(P);
    if (LU.Player.ageY(P) < 19) return no('19세 이상');
    if (amt > limit) return no(`대출 한도 초과 (한도 ${LU.fmtMoney(Math.max(0, limit))})`);
    const rate = LU.G.world.eco.rate + 3 + (P.flags.bankrupt ? 6 : 0) - (P.s.trust - 50) / 25;
    Fin.addLoan(P, amt, '개인 대출', clamp(rate, 1, 30), 120);
    return ok(`${LU.fmtMoney(amt)} 대출 (연 ${rate.toFixed(1)}%)`);
  };
  Act.repay = (P, lid) => {
    const l = P.fin.loans.find(x => x.id === lid); if (!l) return no('?');
    const amt = Math.min(l.principal, Fin.liquid(P)); if (amt <= 0) return no('상환할 돈이 없습니다.');
    Fin.spend(P, amt); l.principal -= amt; P.fin.loans = P.fin.loans.filter(x => x.principal > 1);
    return ok(`${LU.fmtMoney(amt)} 상환했다.`);
  };
  Act.donate = (P, amt) => {
    amt = Math.min(amt, Fin.liquid(P)); if (amt <= 0) return no('기부할 돈이 없습니다.');
    Fin.spend(P, amt); P.counts.donated = (P.counts.donated || 0) + amt;
    P.karma += Math.min(20, Math.log10(amt + 1)); LU.changeStat(P, 'reputation', Math.min(8, Math.log10(amt + 1) * 0.8));
    P.mood += 5;
    if (amt > country(P).gdpc * 100) { LU.hist(`${P.name}, ${LU.fmtMoney(amt)} 기부`, 'society', true); P.fame = clamp(P.fame + 5, 0, 150); }
    LU.Ach.checkSoon();
    return ok(`${LU.fmtMoney(amt)}를 기부했다.`);
  };

  // ---------- Health ----------
  Act.checkup = (P) => {
    const C = country(P); const cost = C.gdpc * 0.005;
    if (Fin.liquid(P) < cost && P.independent) return no('검진 비용이 부족합니다.');
    if (P.independent) Fin.spend(P, cost);
    P.hp.care = clamp(P.hp.care + 8, 0, 100);
    const hid = P.hp.diseases.filter(d => !d.known);
    hid.forEach(d => { d.known = true; LU.Events.startChain('disease', { id: d.id, name: LU.DISEASES[d.id].name }, 0); });
    P.hp.lastCheck = LU.G.T;
    return ok(hid.length ? `건강 검진 결과 ${hid.map(d => LU.DISEASES[d.id].name).join(', ')} 발견! 조기 발견이 다행이다.` : '건강 검진 결과 특별한 이상이 없다.');
  };
  Act.treat = (P, did) => {
    const d = P.hp.diseases.find(x => x.id === did); if (!d) return no('?');
    const D = LU.DISEASES[did]; const C = country(P);
    const cost = C.gdpc * (D.serious ? 0.08 : 0.01) * (1.2 - C.healthcare / 100);
    if (Fin.liquid(P) < cost && P.independent) return no(`치료비 ${LU.fmtMoney(cost)}가 필요합니다.`);
    if (P.ap < 1) return no('행동력 부족');
    P.ap -= 1; if (P.independent) Fin.spend(P, cost);
    if (R.chance(LU.Health.treatChance(P, D) + (D.minor ? 0.4 : 0))) { if (!D.chronic || D.minor) { LU.Health.cure(P, did); return ok(`${D.name} 치료에 성공했다.`); } d.treated = true; d.sev *= 0.6; return ok(`${D.name} 치료가 효과를 보이고 있다. (중증도 감소)`); }
    d.treated = true; return ok(`${D.name} 치료를 받았지만 큰 차도가 없다.`);
  };
  Act.vacation = (P) => {
    const C = country(P); const cost = C.gdpc * 0.02 * LU.LIFESTYLES[P.lifestyle].cost;
    if (P.ap < 2) return no('행동력 부족 (2)');
    if (Fin.liquid(P) < cost) return no('휴가 비용이 부족합니다.');
    P.ap -= 2; Fin.spend(P, cost);
    P.hp.stress = clamp(P.hp.stress - 25, 0, 100); P.hp.mental = clamp(P.hp.mental + 8, 0, 100); P.mood += 8;
    if (P.job) P.job.perf = clamp(P.job.perf - 0.02, 0, 1.2);
    return ok(`휴가를 다녀왔다. 스트레스가 크게 줄었다. (${LU.fmtMoney(cost)})`);
  };
  Act.therapy = (P) => {
    const C = country(P); const cost = C.gdpc * 0.01;
    if (P.ap < 1) return no('행동력 부족');
    if (Fin.liquid(P) < cost && P.independent) return no('상담 비용이 부족합니다.');
    P.ap -= 1; if (P.independent) Fin.spend(P, cost);
    P.hp.mental = clamp(P.hp.mental + 12, 0, 100); P.hp.stress = clamp(P.hp.stress - 10, 0, 100);
    const dep = P.hp.diseases.find(d => ['depression', 'anxiety', 'burnout'].includes(d.id)); if (dep) dep.treated = true;
    return ok('심리 상담을 받았다. 마음이 한결 가벼워졌다.');
  };

  // ---------- Education ----------
  Act.enroll = (P, type, field, abroad) => {
    const chk = LU.Edu.canEnroll(P, type); if (!chk.ok) return no(chk.why);
    if (P.ap < 2) return no('행동력 부족 (2)');
    const prog = LU.EDU_PROGRAMS[type];
    const C = abroad ? LU.G.world.countries[abroad] : country(P);
    const tuition = C.gdpc * (prog.tuition || 0) * (abroad ? 1.8 : 1);
    P.ap -= 2;
    const p = LU.Edu.examChance(P, type) * (abroad ? 0.85 : 1);
    if (!R.chance(p)) { P.mood -= 6; return { ok: true, msg: `${prog.name} 입학 시험에 불합격했다. (합격 확률 ${Math.round(p * 100)}%)` }; }
    if (P.job && !['partTime', 'freelancer'].includes(P.job.id) && ['md', 'phd', 'milacademy'].includes(type)) LU.Career.leaveJob(P, '학업 전념');
    LU.Edu.enroll(P, type, field, { abroad });
    if (P.edu.gpa > 3.9 && R.chance(0.4)) P.edu.enrolled.scholar = true;
    return ok(`${prog.name} 합격! (합격 확률 ${Math.round(p * 100)}%)${P.edu.enrolled.scholar ? ' 장학금도 받았다!' : ''}`);
  };
  Act.resume = (P) => { const en = P.edu.enrolled; if (!en || !en.paused) return no('휴학 중이 아닙니다.'); en.paused = false; delete P.flags.onLeave; return ok('복학했다.'); };
  Act.leave = (P) => { const en = P.edu.enrolled; if (!en || en.paused) return no('재학 중이 아닙니다.'); if (LU.EDU_PROGRAMS[en.type].school) return no('의무 교육 과정은 휴학할 수 없습니다.'); en.paused = true; P.flags.onLeave = LU.G.T; return ok('휴학했다.'); };
  Act.dropout = (P) => { if (!P.edu.enrolled) return no('재학 중이 아닙니다.'); LU.Edu.drop(P, '자퇴'); return ok('학교를 그만두었다.'); };
  Act.changeMajor = (P, field) => {
    const en = P.edu.enrolled; if (!en || !LU.EDU_PROGRAMS[en.type].major) return no('전공 변경이 불가능한 과정입니다.');
    if (en.field === field) return no('같은 전공');
    en.field = field; P.edu.major = field; en.progress = Math.max(0, en.progress - 12); en.gpa = Math.max(2.5, en.gpa - 0.3);
    LU.tl(`전공을 ${LU.MAJORS[field].name}(으)로 변경했다.`, 'edu');
    return ok(`${LU.MAJORS[field].name}(으)로 전공을 바꿨다. (1년 늦어짐)`);
  };
  Act.ged = (P) => {
    if (P.edu.level >= 3) return no('이미 고등학교 졸업 이상');
    if (LU.Player.ageY(P) < 16) return no('16세 이상');
    if (P.ap < 2) return no('행동력 부족');
    P.ap -= 2;
    const p = LU.chanceOf(P, ['int', 'lrn', 'mem'], 38);
    if (R.chance(p)) { P.edu.level = 3; LU.tl('검정고시에 합격해 고졸 학력을 인정받았다.', 'edu'); LU.Ach.checkSoon(); return ok(`검정고시 합격! (확률 ${Math.round(p * 100)}%)`); }
    return { ok: true, msg: `검정고시 불합격 (확률 ${Math.round(p * 100)}%)` };
  };

  // ---------- Career ----------
  Act.apply = (P, jobId) => {
    const j = LU.JOB[jobId]; if (!j) return no('?');
    const el = LU.Career.eligible(P, j); if (!el.ok) return no('자격 미달: ' + el.why.join(', '));
    if (P.ap < 1) return no('행동력 부족');
    P.ap -= 1;
    let p = LU.Career.applyChance(P, j);
    if (P.flags.referral && P.referralJob === jobId && LU.G.T - P.flags.referral < 24) p = clamp(p + 0.2, 0, 0.95);
    if (R.chance(p)) {
      const lvl = Math.max(0, Math.min(2, Math.floor((LU.Career.monthsIn(P, [jobId])) / 36)));
      LU.Career.startJob(P, jobId, { level: lvl, employer: LU.Career.employerName(P, j) });
      return ok(`${j.name} 합격! (합격 확률 ${Math.round(p * 100)}%)`);
    }
    P.mood -= 3;
    return { ok: true, msg: `${j.name} 불합격… (합격 확률 ${Math.round(p * 100)}%)` };
  };
  LU.Career.employerName = (P, j) => {
    const W = LU.G.world;
    const ind = { science: ['ai', 'semi', 'it', 'bio', 'energy', 'space', 'robot'], medical: ['bio'], business: ['fin', 'retail', 'mfg'], arts: ['ent', 'media', 'game'], sports: ['ent'], labor: ['retail', 'mfg', 'food'] }[j.cat];
    if (!ind) return null;
    const cands = W.companies.filter(c => c.status === 'active' && !c.player && ind.includes(c.industry) && c.country === P.country);
    return cands.length && R.chance(0.7) ? R.pick(cands).name : null;
  };
  Act.quit = (P) => { if (!P.job) return no('직업이 없습니다.'); const j = LU.JOB[P.job.id]; if (j.special === 'elected') return no('선출직은 임기 중 사퇴할 수 없습니다. (사임은 임기 만료 시)'); LU.Career.leaveJob(P, '퇴사'); return ok('일을 그만두었다.'); };
  Act.retire = (P) => { if (LU.Player.ageY(P) < 50) return no('50세 이상부터 은퇴할 수 있습니다.'); if (P.retired && !P.job) return no('이미 은퇴'); LU.Career.retire(P); LU.Ach.unlock('retired'); return ok('은퇴했다.'); };
  Act.becomeInvestor = (P) => { if (Fin.liquid(P) + Fin.fundValue(P) < country(P).gdpc * 5) return no(`전업 투자자가 되려면 투자 가능 자산 ${LU.fmtMoney(country(P).gdpc * 5)} 이상이 필요합니다.`); LU.Career.startJob(P, 'investor', { noColleagues: true }); return ok('전업 투자자가 되었다.'); };

  // ---------- Lifestyle ----------
  Act.setFocus = (P, f, stat) => { const F = LU.FOCUS[f]; if (!F) return no('?'); const a = LU.Player.ageY(P); if (a < F.minAge || (F.maxAge && a > F.maxAge)) return no(`${F.minAge}세 이상${F.maxAge ? `, ${F.maxAge}세 이하` : ''}`); P.focus = f; if (f === 'selfdev') P.trainStat = stat || P.trainStat || 'int'; return { ok: true, msg: `생활 방침: ${F.name}${f === 'selfdev' ? ` (${LU.statName(P.trainStat)})` : ''}` }; };
  Act.setLifestyle = (P, l) => { if (!LU.LIFESTYLES[l]) return no('?'); if (!P.independent) return no('독립 후 선택할 수 있습니다.'); P.lifestyle = l; return { ok: true, msg: `생활 수준: ${LU.LIFESTYLES[l].name}` }; };
  Act.kidsWanted = (P, v) => { P.kidsWanted = !!v; return { ok: true, msg: v ? '자녀 계획: 원함' : '자녀 계획: 원하지 않음' }; };
  Act.adopt = (P) => {
    if (LU.Player.ageY(P) < 25) return no('25세 이상');
    const cost = country(P).gdpc * 0.3; if (Fin.liquid(P) < cost) return no(`입양 비용 ${LU.fmtMoney(cost)}`);
    Fin.spend(P, cost); const k = LU.Family.newChild(P, LU.ctx().spouse()); k.birthT = LU.G.T - R.int(1, 8) * 12; k.adopted = true; k.role += '(입양)';
    LU.Ach.checkSoon(); return ok(`${k.name}을(를) 입양했다.`);
  };
  Act.emigrate = (P, cid) => {
    const C = LU.G.world.countries[cid];
    if (!C || !C.alive || cid === P.country) return no('?');
    if (LU.Player.ageY(P) < 18) return no('18세 이상');
    const cost = C.gdpc * 0.15; if (Fin.liquid(P) < cost) return no(`이주 비용 ${LU.fmtMoney(cost)}`);
    if (P.ap < 3) return no('행동력 부족 (3)');
    P.ap -= 3; Fin.spend(P, cost);
    if (P.edu.enrolled && !LU.EDU_PROGRAMS[P.edu.enrolled.type].school) LU.Edu.drop(P, '해외 이주로 자퇴');
    LU.Travel.moveTo(P, cid);
    LU.Ach.checkSoon();
    return ok(`${C.name}(으)로 이주했다.`);
  };
})();

/* Curated choices: job offers and this year's focus options, both personalised */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;
  const TRAIT_FOR_CAT = { science: 'curiosity', medical: 'altruism', politics: 'leaderT', military: 'cou', business: 'ambition', arts: 'creativeT', sports: 'compete', other: 'adventure', labor: 'responsib' };

  // Score every job the player could actually get, return the best few as offers.
  LU.Career.offers = (P, n = 4, reroll = 0) => {
    const G = LU.G;
    const majors = P.edu.degrees.map(d => d.field).concat(P.edu.major ? [P.edu.major] : []);
    const seed = LU.yOf(G.T) * 7 + reroll * 131;
    const rnd = (id) => { let h = seed; for (const ch of id) h = (h * 33 + ch.charCodeAt(0)) | 0; return (Math.abs(h) % 1000) / 1000; };
    const cand = LU.JOBS.filter(j => !j.special && (!P.job || P.job.id !== j.id) && LU.Career.eligible(P, j).ok);
    const scored = cand.map(j => {
      const fit = LU.statAvg(P, j.stats);
      let sc = fit;
      if (j.fields && j.fields.some(f => majors.includes(f))) sc += 18;
      if (P.jobsHad.some(id => LU.JOB[id] && LU.JOB[id].cat === j.cat)) sc += 8;
      if (P.jobsHad.includes(j.id)) sc += 4;
      const tk = TRAIT_FOR_CAT[j.cat]; if (tk) sc += (P.tr[tk] - 50) * 0.25;
      if (j.edu >= 4 && P.edu.level >= 4) sc += 6; // graduates look for graduate jobs
      if (j.cat === 'labor' && P.edu.level >= 4) sc -= 15;
      if (j.newJob) sc += 5;
      sc += rnd(j.id) * 14;
      const ch = LU.Career.applyChance(P, j); sc += ch * 40;
      return { id: j.id, sc, chance: LU.Career.applyChance(P, j), fit };
    }).sort((a, b) => b.sc - a.sc);
    // at most two offers from one job family, so the list shows different paths
    const out = [], perCat = {};
    for (const o of scored) { const cat = LU.JOB[o.id].cat; if ((perCat[cat] || 0) >= 2) continue; perCat[cat] = (perCat[cat] || 0) + 1; out.push(o); if (out.length >= n) break; }
    return out;
  };
  LU.Career.currentOffers = (P) => {
    const G = LU.G;
    if (!P.offers || G.T - P.offers.T >= 12 || P.offers.lvl !== P.edu.level) P.offers = { T: G.T, lvl: P.edu.level, reroll: 0, list: LU.Career.offers(P, 4, 0).map(o => o.id) };
    return P.offers.list.filter(id => LU.JOB[id] && LU.Career.eligible(P, LU.JOB[id]).ok && (!P.job || P.job.id !== id));
  };
  LU.Act.moreOffers = (P) => {
    if (P.ap < 1) return { ok: false, msg: '이번 달은 더 알아볼 시간이 없다. (행동력 부족)' };
    P.ap -= 1; P.offers = P.offers || { T: LU.G.T, lvl: P.edu.level, reroll: 0, list: [] };
    P.offers.reroll++; P.offers.list = LU.Career.offers(P, 4, P.offers.reroll).map(o => o.id);
    return { ok: true, msg: '다른 일자리를 알아봤다.' };
  };

  // Life-stage aware focus suggestions (always includes the current focus)
  LU.focusOptions = (P) => {
    const a = LU.Player.ageY(P);
    const F = LU.FOCUS;
    const can = Object.keys(F).filter(k => a >= F[k].minAge && (!F[k].maxAge || a <= F[k].maxAge));
    const j = P.job ? LU.JOB[P.job.id] : null;
    const sc = {};
    can.forEach(k => (sc[k] = 1));
    const add = (k, v) => { if (k in sc) sc[k] += v; };
    if (P.edu.enrolled) add('study', 6);
    if (j) { add('work', 5); if (['science', 'medical'].includes(j.cat)) add('research', 4); if (j.artist || j.cat === 'arts') add('create', 4); if (j.athlete) add('exercise', 4); }
    if (!j && !P.edu.enrolled && a >= 18) { add('selfdev', 3); add('social', 2); }
    if (P.hp.stress > 55 || P.hp.body < 45) add('rest', 5);
    if (P.spouseId || P.rels.some(r => r.type === 'child' && r.alive && LU.Player.ageY(r) < 18)) add('family', 3.5);
    if (P.rels.filter(r => r.alive && r.status === 'active' && !r.fam).length < 3) add('social', 2.5);
    if (P.s.cre > 55) add('create', 2);
    if (P.tr.altruism > 65) add('volunteer', 2);
    if (a >= 60) { add('hobby', 3); add('family', 2); add('work', -2); }
    if (a < 13) { add('play', 3); add('exercise', 1.5); }
    add('exercise', P.hp.body < 60 ? 2 : 0.5);
    const list = Object.entries(sc).sort((x, y) => y[1] - x[1]).map(([k]) => k).slice(0, 4);
    if (!list.includes(P.focus) && can.includes(P.focus)) list[list.length - 1] = P.focus;
    return list;
  };
})();
