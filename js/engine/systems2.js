/* Systems part 2: Relationships, Family, Business, Politics, Space, Travel */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;
  const ageOf = (x) => LU.Player.ageY(x);
  const country = (P) => LU.G.world.countries[P.country];

  LU.REL_TYPES = {
    parent: '부모', sibling: '형제자매', friend: '친구', lover: '연인', spouse: '배우자', child: '자녀', coworker: '동료', boss: '상사',
    rival: '경쟁자', mentor: '스승', mentee: '제자', partner: '사업 파트너', polAlly: '정치적 동료', researchPartner: '연구 파트너', famous: '유명 인물',
    grandchild: '손자녀', ex: '전 연인·배우자', inlaw: '인척',
  };
  LU.REL_ATTRS = { closeness: '친밀도', trust: '신뢰', liking: '호감', respect: '존경', conflict: '갈등', influence: '영향력', shared: '공동 경험', dependence: '의존도', cooperation: '협력도' };

  // ================= RELATIONSHIPS =================
  const Rel = LU.Rel = {};
  Rel.mod = (r, o, c) => {
    for (const k of Object.keys(o)) {
      if (!(k in LU.REL_ATTRS)) continue;
      const d = typeof o[k] === 'function' ? o[k]() : o[k];
      r[k] = k === 'shared' ? (r[k] || 0) + d : clamp((r[k] || 0) + d, 0, 100);
      if (c && k === 'closeness' && Math.abs(d) >= 1) c.changes.push(`${r.name} 친밀도 ${d >= 0 ? '+' : ''}${Math.round(d)}`);
    }
  };
  Rel.addHist = (r, text) => { r.history.push({ T: LU.G.T, text }); if (r.history.length > 30) r.history.shift(); };
  Rel.meet = (P, type, o = {}) => {
    const G = LU.G, C = country(P);
    const age = ageOf(P);
    const ad = o.ageDiff !== undefined ? o.ageDiff : type === 'boss' || type === 'mentor' ? R.int(8, 25) : type === 'mentee' ? -R.int(5, 20) : R.int(-4, 5);
    const gender = o.gender || (type === 'lover' || type === 'spouse' ? (P.gender === 'M' ? 'F' : 'M') : R.chance(0.5) ? 'M' : 'F');
    const r = LU.newRel(Object.assign({
      name: LU.genName((o.culture) || C.names, gender), gender, birthT: G.T - (Math.max(1, age + ad)) * 12 - R.int(0, 11), type,
      closeness: R.int(15, 40), trust: R.int(15, 45), liking: R.int(25, 55), respect: R.int(15, 50), country: P.country,
      job: o.job || (age + ad > 22 ? R.pick(LU.JOBS.filter(j => !j.special)).id : null), int: R.int(15, 95), cha: R.int(15, 95), wealth: C.gdpc * R.float(0.2, 5),
    }, o));
    delete r.origin; delete r.ageDiff;
    Rel.addHist(r, `${o.origin ? o.origin + '에서 ' : ''}처음 만났다.`);
    P.rels.push(r);
    // cap non-family relationships
    const nonFam = P.rels.filter(x => !x.fam && x.status === 'active' && x.alive && x.type !== 'spouse' && x.type !== 'lover');
    if (nonFam.length > 36) { const low = nonFam.sort((a, b) => a.closeness - b.closeness)[0]; low.status = 'ended'; }
    return r;
  };
  Rel.label = (r) => r.role || LU.REL_TYPES[r.type] || r.type;
  Rel.active = (P) => P.rels.filter(r => r.alive && r.status === 'active' && !r.pendingBirth);
  Rel.tick = (P, age) => {
    const G = LU.G;
    for (const r of P.rels) {
      if (!r.alive || r.pendingBirth) continue;
      const rAge = (G.T - r.birthT) / 12;
      // mortality for others
      let hz = 4.5e-5 * Math.exp(0.0916 * rAge) * 0.75 + 0.0002;
      if (rAge < 1) hz = 0.003;
      if (R.chance(1 - Math.pow(1 - clamp(hz, 0, 0.95), 1 / 12))) { Rel.die(P, r); continue; }
      if (r.status !== 'active') continue;
      const decay = r.fam ? 0.06 : r.type === 'spouse' ? 0.12 : r.type === 'lover' ? 0.3 : 0.28;
      r.closeness = clamp(r.closeness - decay + (r.type === 'spouse' && P.focus === 'family' ? 0.8 : 0) + (r.fam && P.focus === 'family' ? 0.5 : 0) + (P.focus === 'social' && !r.fam ? 0.25 : 0), 0, 100);
      r.conflict = clamp(r.conflict * 0.97 + (R.chance(0.02) ? R.int(3, 12) : 0), 0, 100);
      r.trust = clamp(r.trust + (r.closeness - r.trust) * 0.01 - r.conflict * 0.003, 0, 100);
      r.liking = clamp(r.liking + (r.closeness - r.liking) * 0.01 - r.conflict * 0.004, 0, 100);
      if (!r.fam && r.type !== 'spouse' && r.closeness < 3) { r.status = 'ended'; Rel.addHist(r, '자연스럽게 연락이 끊겼다.'); }
      if (r.type === 'lover' && r.closeness < 15 && R.chance(0.05)) { r.type = 'ex'; r.status = 'ended'; Rel.addHist(r, '헤어졌다.'); LU.logEvent(`연인 ${r.name}와(과) 헤어졌다.`, 'rel'); P.mood -= 8; }
      if (r.type === 'spouse' && r.closeness < 18 && r.conflict > 50 && R.chance(0.03)) LU.Events.startChain('divorce_crisis', { rid: r.id }, 0);
    }
  };
  Rel.die = (P, r) => {
    const G = LU.G;
    r.alive = false; r.deathT = G.T;
    Rel.addHist(r, '세상을 떠났다.');
    if (r.fam || r.type === 'spouse' || r.type === 'child' || r.closeness > 50) {
      LU.tl(`${Rel.label(r)} ${r.name}이(가) 세상을 떠났다. (${Math.floor((G.T - r.birthT) / 12)}세)`, 'family');
      P.mood -= r.type === 'child' ? 40 : r.type === 'spouse' ? 35 : r.fam ? 25 : 10;
      P.hp.stress = clamp(P.hp.stress + (r.fam || r.type === 'spouse' ? 20 : 5), 0, 100);
    }
    if (r.type === 'parent') LU.Events.startChain('parent_death', { rid: r.id }, 0);
    if (r.id === P.spouseId) { P.spouseId = null; P.flags.widowed = G.T; LU.Events.startChain('spouse_death', { rid: r.id }, 0); }
  };
  Rel.interact = (P, r, action) => {
    const G = LU.G; const c = LU.ctx(); const C = country(P);
    if (P.ap < 1) return { ok: false, msg: '이번 달은 더 이상 시간이 없습니다. (행동력 부족)' };
    let msg = '';
    const age = ageOf(P), rAge = ageOf(r);
    const cost = (n) => { P.ap -= n; };
    switch (action) {
      case 'talk': cost(1); Rel.mod(r, { closeness: R.int(2, 6), trust: R.int(0, 3), shared: 1 }); msg = `${r.name}와(과) 깊은 대화를 나눴다.`; LU.changeStat(P, 'comm', 0.3); break;
      case 'hangout': {
        cost(2); const money = C.gdpc * 0.002; P.fin.cash -= money;
        Rel.mod(r, { closeness: R.int(4, 10), liking: R.int(2, 6), shared: 2, conflict: -5 }); P.mood += 3;
        msg = `${r.name}와(과) ${R.pick(['여행을 다녀왔다', '맛있는 식사를 했다', '영화를 봤다', '운동을 함께 했다', '추억을 만들었다'])}. (비용 ${LU.fmtMoney(money)})`;
        Rel.addHist(r, '함께 즐거운 시간을 보냈다.'); break;
      }
      case 'gift': {
        const money = C.gdpc * 0.01; if (P.fin.cash < money) return { ok: false, msg: '현금이 부족합니다.' };
        cost(1); P.fin.cash -= money; Rel.mod(r, { closeness: R.int(3, 8), liking: R.int(4, 9) });
        msg = `${r.name}에게 선물을 했다. (${LU.fmtMoney(money)})`; break;
      }
      case 'help': {
        cost(1);
        if (r.closeness + r.trust < 70 && R.chance(0.6)) { Rel.mod(r, { closeness: -4 }); msg = `${r.name}은(는) 도움을 거절했다.`; break; }
        const kind = R.pick(['money', 'advice', 'job']);
        if (kind === 'money' && r.wealth > C.gdpc) { const m = Math.min(r.wealth * 0.05, C.gdpc * 0.3); P.fin.cash += m; r.wealth -= m; Rel.mod(r, { dependence: 5, closeness: -1 }); msg = `${r.name}이(가) ${LU.fmtMoney(m)}을(를) 빌려주었다.`; }
        else if (kind === 'job' && !P.job && r.job && LU.JOB[r.job]) { msg = `${r.name}이(가) ${LU.jobName(r.job)} 쪽 일자리를 소개해 주었다. (지원 성공률 상승)`; P.flags.referral = G.T; P.referralJob = r.job; }
        else { LU.changeStat(P, 'wis', 0.6); LU.changeStat(P, 'jud', 0.5); P.hp.stress = clamp(P.hp.stress - 6, 0, 100); msg = `${r.name}의 조언으로 마음이 한결 가벼워졌다.`; }
        Rel.mod(r, { trust: 2, shared: 1 }); break;
      }
      case 'apologize': cost(1); Rel.mod(r, { conflict: -R.int(10, 25), trust: 3, closeness: 2 }); msg = `${r.name}에게 진심으로 사과했다.`; break;
      case 'argue': cost(1); Rel.mod(r, { conflict: R.int(10, 25), closeness: -R.int(3, 8), respect: R.chance(0.5) ? 3 : -3 }); msg = `${r.name}와(과) 언성을 높이며 다퉜다.`; P.hp.stress += 3; break;
      case 'distance': r.status = 'ended'; Rel.addHist(r, '관계를 정리했다.'); msg = `${r.name}와(과)의 관계를 정리했다.`; break;
      case 'mentor': cost(2); LU.STATS.filter(s => s.cat === 'pro').sort(() => R.r() - 0.5).slice(0, 2).forEach(s => LU.changeStat(P, s.key, R.float(0.5, 1.5))); Rel.mod(r, { respect: 3, closeness: 2, shared: 1 }); msg = `${r.name}에게 가르침을 받았다.`; break;
      case 'confess': {
        if (age < 15) return { ok: false, msg: '아직 너무 어립니다.' };
        cost(1);
        const p = clamp((r.liking + r.closeness) / 160 + (P.s.cha - 50) / 200 + (P.s.luck - 50) / 400, 0.05, 0.9);
        if (R.chance(p)) { r.type = 'lover'; Rel.mod(r, { closeness: 15, liking: 10 }); Rel.addHist(r, '연인이 되었다.'); LU.tl(`${r.name}와(과) 연인이 되었다.`, 'love'); msg = `고백이 성공했다! ${r.name}와(과) 연인이 되었다.`; P.mood += 15; LU.Ach.unlock('first_love'); }
        else { Rel.mod(r, { closeness: -10, liking: -5 }); msg = `${r.name}은(는) 마음을 받아주지 않았다.`; P.mood -= 8; }
        break;
      }
      case 'propose': {
        if (age < 18) return { ok: false, msg: '18세 이상이어야 합니다.' };
        if (P.spouseId) return { ok: false, msg: '이미 배우자가 있습니다.' };
        cost(2);
        const p = clamp((r.closeness + r.trust) / 150 + (P.s.cha - 50) / 250, 0.1, 0.95);
        if (R.chance(p)) Family.marry(P, r); else { Rel.mod(r, { closeness: -12 }); msg = `${r.name}은(는) 아직 결혼할 준비가 되지 않았다고 했다.`; P.mood -= 10; }
        msg = msg || `${r.name}와(과) 결혼했다!`;
        break;
      }
      case 'breakup': r.type = 'ex'; r.status = 'ended'; Rel.addHist(r, '이별했다.'); msg = `${r.name}와(과) 이별했다.`; P.mood -= 6; break;
      case 'divorce': Family.divorce(P, r); msg = `${r.name}와(과) 이혼했다.`; break;
      case 'partner': {
        cost(2);
        const co = LU.Biz.mainCompany(P);
        if (!co) return { ok: false, msg: '운영 중인 기업이 없습니다.' };
        if (R.chance(clamp(r.trust / 100 + 0.2, 0.1, 0.9))) { r.type = 'partner'; co.efficiency = clamp(co.efficiency + R.int(3, 8), 0, 100); co.cash += r.wealth * 0.1; r.wealth *= 0.9; msg = `${r.name}이(가) 사업 파트너로 합류했다. (경영 효율 상승, 투자금 유입)`; Rel.addHist(r, '사업 파트너가 되었다.'); }
        else msg = `${r.name}은(는) 사업 제안을 정중히 거절했다.`;
        break;
      }
      case 'research': {
        cost(2); r.type = r.type === 'friend' || r.type === 'coworker' ? 'researchPartner' : r.type;
        LU.changeStat(P, 'research', R.float(0.5, 1.5)); LU.changeStat(P, 'researchAb', R.float(0.3, 1)); Rel.mod(r, { cooperation: 8, shared: 2 });
        msg = `${r.name}와(과) 공동 연구를 진행했다.`; P.counts.collab = (P.counts.collab || 0) + 1; break;
      }
      default: return { ok: false, msg: '알 수 없는 행동' };
    }
    Rel.addHist(r, msg);
    LU.logEvent(msg, 'rel');
    return { ok: true, msg };
  };
  Rel.socialize = (P) => {
    if (P.ap < 2) return { ok: false, msg: '행동력이 부족합니다.' };
    P.ap -= 2;
    const age = ageOf(P);
    const roll = R.r();
    let type = 'friend';
    if (age >= 16 && !P.spouseId && roll < 0.35 && !P.rels.some(r => r.type === 'lover' && r.alive && r.status === 'active')) type = 'lover_candidate';
    else if (age >= 22 && roll < 0.5) type = R.pick(['mentor', 'friend', 'partner', 'friend']);
    const r = Rel.meet(P, type === 'lover_candidate' ? 'friend' : type, { closeness: R.int(15, 35), liking: type === 'lover_candidate' ? R.int(45, 75) : R.int(25, 55), origin: R.pick(['모임', '동호회', '파티', '친구 소개', '여행지', '봉사 활동']), gender: type === 'lover_candidate' ? (P.gender === 'M' ? 'F' : 'M') : undefined });
    if (type === 'lover_candidate') r.crush = true;
    LU.changeStat(P, 'social', 0.4);
    const msg = `${r.name}(${Rel.label(r)})을(를) 새로 알게 되었다.${r.crush ? ' 묘하게 마음이 끌린다.' : ''}`;
    LU.logEvent(msg, 'rel');
    return { ok: true, msg };
  };

  // ================= FAMILY =================
  const Family = LU.Family = {};
  Family.marry = (P, r) => {
    const G = LU.G;
    r.type = 'spouse'; r.status = 'active'; P.spouseId = r.id; P.marriages++;
    Rel.mod(r, { closeness: 15, trust: 10 }); Rel.addHist(r, '결혼했다.'); r.marriedT = G.T;
    LU.tl(`${r.name}와(과) 결혼했다.`, 'love');
    P.mood += 25; P.independent = true;
    if (P.marriages > 1) LU.Ach.unlock('remarry');
    LU.Ach.unlock('married');
    const cost = country(P).gdpc * R.float(0.2, 0.6); P.fin.cash -= cost;
  };
  Family.divorce = (P, r) => {
    const G = LU.G;
    r.type = 'ex'; r.status = 'ended'; P.spouseId = null; P.divorces++;
    Rel.addHist(r, '이혼했다.'); LU.tl(`${r.name}와(과) 이혼했다.`, 'love');
    const nw = Math.max(0, LU.Fin.liquid(P)); const split = nw * 0.4;
    P.fin.cash -= Math.min(P.fin.cash, split); if (split > P.fin.cash) P.fin.bank = Math.max(0, P.fin.bank - (split - P.fin.cash));
    P.mood -= 20; P.hp.stress = clamp(P.hp.stress + 20, 0, 100);
    P.rels.filter(k => k.type === 'child' && k.alive).forEach(k => Rel.mod(k, { closeness: -10 }));
  };
  Family.newChild = (P, other) => {
    const G = LU.G, C = country(P);
    const g = R.chance(0.5) ? 'M' : 'F';
    const st = LU.genStats({});
    LU.STAT_KEYS.forEach(k => { st.pot[k] = clamp((P.pot[k] + st.pot[k] * 1.4) / 2.4 + R.gauss(0, 6), 5, st.cap[k]); });
    const fam = C.names === 'korean' ? (P.gender === 'M' ? P.name[0] : (other ? other.name[0] : P.name[0])) : null;
    let name = LU.genName(C.names, g);
    if (fam) name = fam + name.slice(1);
    else { const famName = (P.gender === 'M' ? P.name : other ? other.name : P.name).split(' ').slice(-1)[0]; name = name.split(' ')[0] + ' ' + famName; }
    const k = LU.newRel({ name, gender: g, birthT: G.T, type: 'child', fam: true, role: g === 'M' ? '아들' : '딸', closeness: 70, trust: 60, liking: 80, respect: 40, influence: 30, country: P.country, pot: st.pot, cap: st.cap, gifts: st.gifts, tr: LU.genTraits(P.tr), edu: 0, job: null, int: Math.round(st.pot.int), cha: Math.round(st.pot.cha), wealth: 0, otherParent: other ? other.name : null });
    P.rels.push(k);
    LU.tl(`${k.role} ${k.name}이(가) 태어났다.`, 'family');
    P.mood += 25;
    P.counts.kids = (P.counts.kids || 0) + 1;
    return k;
  };
  Family.tick = (P, age) => {
    const G = LU.G;
    const sp = P.spouseId ? P.rels.find(r => r.id === P.spouseId && r.alive) : null;
    if (sp && P.kidsWanted) {
      const mother = P.gender === 'F' ? P : sp;
      const mAge = mother === P ? age : ageOf(sp);
      const nKids = P.rels.filter(r => r.type === 'child').length;
      if (mAge >= 18 && mAge <= 45 && R.chance(0.014 * Math.pow(0.65, nKids) * (mAge > 38 ? 0.5 : 1) * (sp.closeness / 70))) LU.Events.startChain('child_birth', { other: sp.id }, 0);
    }
    if (LU.mOf(G.T) === 1) {
      for (const k of P.rels.filter(r => r.type === 'child' && r.alive)) Family.childYear(P, k);
      if (P.rels.some(r => r.type === 'parent' && r.alive)) P.household.wealth *= 1 + LU.G.world.eco.growth / 100 + R.gauss(0, 0.03);
    }
  };
  Family.childYear = (P, k) => {
    const G = LU.G, W = G.world;
    const a = ageOf(k);
    const intPot = k.pot ? LU.avg(['int', 'lrn', 'foc', 'dil'].map(x => k.pot[x])) : k.int;
    k.int = Math.round(clamp(intPot * clamp(a / 18, 0.1, 1), 1, 150));
    if (a === 6) k.edu = 1; if (a === 12) k.edu = 2; if (a === 15) k.edu = 3;
    if (a === 18) { if (R.chance(clamp(intPot / 90 + P.fin.bank / (country(P).gdpc * 20), 0.15, 0.95))) { k.uni = true; const best = LU.MAJOR_KEYS.map(m => [m, LU.avg(LU.MAJORS[m].stats.filter(s => k.pot && k.pot[s] !== undefined).map(s => k.pot[s]))]).sort((x, y) => y[1] - x[1]); k.major = R.pick(best.slice(0, 3))[0]; LU.logEvent(`${k.role} ${k.name}이(가) 대학교 ${LU.MAJORS[k.major].name}과에 진학했다.`, 'family'); } }
    if (a === 22 && k.uni) { k.edu = 4; if (R.chance(intPot / 160)) k.edu = 5; if (k.edu === 5 && R.chance(intPot / 200)) k.edu = 6; }
    if (!k.job && a >= (k.uni ? 23 : 19) && a < 65) {
      const fake = { s: {}, tr: k.tr || {}, edu: { level: k.edu, degrees: k.major ? [{ field: k.major }] : [], enrolled: null }, job: null, jobHist: [], jobsHad: [], discoveries: [], works: [], birthT: k.birthT };
      LU.STAT_KEYS.forEach(x => (fake.s[x] = k.pot ? k.pot[x] * 0.85 : 40));
      const opts = LU.JOBS.filter(j => !j.special && (!j.tech || Object.entries(j.tech).every(([t, v]) => W.tech[t] >= v)) && j.edu <= k.edu && (!j.fields || j.edu < 4 || (k.major && j.fields.includes(k.major))) && !j.deg && (!j.req || Object.entries(j.req).every(([s, v]) => (fake.s[s] ?? fake.tr[s] ?? 0) >= v)));
      if (opts.length) { const j = R.weighted(opts, x => 1 + LU.avg(x.stats.map(s => fake.s[s] ?? 40)) / 10); k.job = j.id; LU.logEvent(`${k.role} ${k.name}이(가) ${j.name}(으)로 취업했다.`, 'family'); Rel.addHist(k, `${j.name}(으)로 취업`); }
    }
    if (k.job) k.wealth = (k.wealth || 0) + (LU.JOB[k.job] ? LU.JOB[k.job].salary : 30) * 1000 * Math.pow(country(P).gdpc / 60000, 0.85) * 0.15;
    if (!k.married && a >= 24 && a < 50 && R.chance(0.12)) { k.married = true; LU.logEvent(`${k.role} ${k.name}이(가) 결혼했다.`, 'family'); LU.tl(`${k.role} ${k.name}의 결혼식이 열렸다.`, 'family'); P.mood += 10; Rel.addHist(k, '결혼'); }
    if (k.married && a < 45 && R.chance(0.13) && P.rels.filter(r => r.type === 'grandchild').length < 8) {
      const g = R.chance(0.5) ? 'M' : 'F';
      const gc = LU.newRel({ name: LU.genName(country(P).names, g), gender: g, birthT: G.T, type: 'grandchild', fam: true, role: g === 'M' ? '손자' : '손녀', closeness: 60, liking: 80, parentId: k.id });
      if (country(P).names === 'korean') gc.name = k.name[0] + gc.name.slice(1);
      P.rels.push(gc); k.kids = (k.kids || 0) + 1;
      LU.tl(`${k.name}의 ${gc.role} ${gc.name}이(가) 태어났다.`, 'family'); P.mood += 12;
    }
    if (a > 25 && R.chance(0.004)) { k.famous = true; LU.logEvent(`${k.role} ${k.name}이(가) 사회적으로 큰 명성을 얻었다!`, 'family'); P.mood += 10; }
  };

  // ================= BUSINESS =================
  const Biz = LU.Biz = {};
  Biz.DEV = {
    it: ['새 서비스', '개발'], ai: ['새 AI 모델', '개발'], semi: ['새 반도체 칩', '개발'], bio: ['신약', '개발'], energy: ['새 발전 기술', '개발'],
    space: ['새 로켓', '개발'], robot: ['새 로봇', '개발'], mfg: ['신제품', '개발'], auto: ['새 자동차', '개발'], fin: ['새 금융 상품', '개발'],
    retail: ['새 매장 브랜드', '개발'], food: ['새 메뉴', '개발'], ent: ['새 작품', '제작'], game: ['새 게임', '개발'], realestate: ['새 건물 단지', '개발'],
    telecom: ['새 통신 서비스', '개발'], media: ['새 콘텐츠', '제작'], fashion: ['새 컬렉션', '디자인'], agri: ['새 품종', '개발'], edu: ['새 강의', '제작'],
  };
  Biz.devName = (co) => (Biz.DEV[co.industry] || ['신제품', '개발'])[0];
  Biz.devNeed = (co) => Math.max(co.revenue * 2, (co.demand || 0) * 2, 3000);
  Biz.devWait = (co) => { const last = co.products.length ? co.products[co.products.length - 1].T : -1e9; return Math.max(0, 12 - (LU.G.T - last)); };
  Biz.staffPlan = (co) => {
    const per = (co.production || 0) / Math.max(1, co.employees);
    const ideal = per > 0 ? Math.max(1, Math.ceil((co.demand || 0) / per)) : co.employees;
    return { add: Math.max(1, ideal - co.employees), cut: Math.max(0, co.employees - ideal) };
  };
  Biz.acqTerms = (co, t) => {
    const addShare = (t.industry === co.industry ? t.share : t.share * 0.3) * 0.7;
    const opVal = Math.max(0, co.valuation - Math.max(0, co.cash - co.debt));
    return { addShare, cost: Math.max(t.valuation * 1.3, co.share > 0 ? opVal * addShare / co.share * 1.1 : 0) };
  };
  Biz.mainCompany = (P) => { const W = LU.G.world; for (const id of P.companies) { const co = W.companies.find(c => c.id === id); if (co && co.status === 'active' && co.player) return co; } return null; };
  Biz.list = (P) => P.companies.map(id => LU.G.world.companies.find(c => c.id === id)).filter(Boolean);
  Biz.minCapital = (P) => country(P).gdpc * 0.25;
  Biz.found = (P, industry, capital, name) => {
    const G = LU.G, W = G.world;
    const age = ageOf(P);
    if (age < 16) return { ok: false, msg: '16세 이상만 창업할 수 있습니다.' };
    if (P.ap < 3) return { ok: false, msg: '행동력이 부족합니다 (3 필요).' };
    if (capital < Biz.minCapital(P)) return { ok: false, msg: `최소 자본금 ${LU.fmtMoney(Biz.minCapital(P))}이 필요합니다.` };
    if (P.fin.cash + P.fin.bank < capital) return { ok: false, msg: '자금이 부족합니다. (대출을 받거나 저축하세요)' };
    let take = capital; const fc = Math.min(P.fin.cash, take); P.fin.cash -= fc; take -= fc; P.fin.bank -= take;
    P.ap -= 3;
    const I = LU.INDUSTRIES[industry];
    const skill = LU.statAvg(P, I.stats);
    // initial demand is about a third of the capital per month; how well the idea fits the market is luck plus skill
    const fit = clamp(Math.exp(R.gauss(-0.1 + (skill - 50) / 170, 0.6)), 0.2, 3.5);
    const size = LU.World.industrySize(industry);
    const co = LU.newCompany(industry, P.country, { name: name || undefined, player: true, cash: capital, employees: R.int(1, 3), tech: clamp((W.tech[I.tech] || 20) * (0.55 + skill / 140), 1, 120), share: capital * 0.35 / Math.max(1, size * 0.9), reputation: 35 + P.s.reputation * 0.15, public: false, founder: 'player', T: G.T });
    co.rd = 0; co.mkt = 0; co.rdBudget = 0; co.mktBudget = 0; co.founderSkill = skill; co.fit = fit; co.capital = capital; co.efficiency = clamp(40 + LU.statAvg(P, ['mgmt', 'orgMgmt', 'decide']) * 0.4, 20, 80);
    LU.World.valueCompany(co);
    W.companies.push(co); P.companies.push(co.id);
    const tech = ['it', 'ai', 'semi', 'bio', 'space', 'robot', 'game', 'energy'].includes(industry);
    if (!P.job || !['entrepreneur', 'startupFounder', 'ceo'].includes(P.job.id)) LU.Career.startJob(P, tech ? 'startupFounder' : 'entrepreneur', { employer: co.name, noColleagues: true });
    LU.tl(`${I.name} 기업 '${co.name}'을(를) 창업했다. (자본금 ${LU.fmtMoney(capital)})`, 'business');
    LU.hist(`${P.name}, ${co.name} 창업`, 'business', true);
    P.counts.founded = (P.counts.founded || 0) + 1;
    LU.Ach.checkSoon();
    LU.Events.startChain('startup', { cid: co.id }, R.int(2, 5));
    return { ok: true, msg: `'${co.name}' 창업 완료!`, co };
  };
  Biz.tickPlayer = (P) => {
    const C = country(P);
    for (const co of Biz.list(P)) {
      if (!co.player || co.status !== 'active') continue;
      co.founderSkill = LU.statAvg(P, LU.INDUSTRIES[co.industry].stats.concat(['mgmt', 'lead']));
      co.efficiency = LU.clamp(co.efficiency + ((40 + LU.statAvg(P, ['mgmt', 'orgMgmt', 'decide']) * 0.45) - co.efficiency) * 0.02, 10, 100);
      // founder compensation & dividends
      if (co.cash > 0 && co.revenue > 0) {
        const pay = Math.min(co.revenue * 0.03, C.gdpc * 25 / 12, co.cash * 0.05) * (co.ownerPct / 100 * 0.5 + 0.5);
        co.cash -= pay; P.fin.cash += pay * 0.72;
        P.fin.incomeM += pay;
      }
      if (co.debt > Math.max(co.valuation * 0.8, C.gdpc * 4) && !co.crisis) { co.crisis = LU.G.T; LU.Events.startChain('company_crisis', { cid: co.id }, 0); }
      if (co.cash > co.debt * 0.5 && co.crisis && LU.G.T - co.crisis > 24) co.crisis = null;
      if (!co.flagged1B && co.valuation >= 1e9) { co.flagged1B = true; LU.Events.startChain('unicorn', { cid: co.id }, 0); }
      if (!co.flagged100B && co.valuation >= 1e11) { co.flagged100B = true; LU.Events.startChain('global_company', { cid: co.id }, 0); }
      // the founder's rank follows the company's size
      if (P.job && ['entrepreneur', 'startupFounder'].includes(P.job.id) && co === Biz.mainCompany(P)) {
        const lv = co.employees >= 10000 ? 5 : co.employees >= 1000 ? 4 : co.employees >= 200 ? 3 : co.employees >= 50 ? 2 : co.employees >= 10 ? 1 : 0;
        if (lv > P.job.level) { P.job.level = lv; P.job.levelStart = LU.G.T; LU.tl(`회사가 커져 직원 ${co.employees.toLocaleString()}명이 되었다. ${LU.JOB[P.job.id].name} ${LU.JOB_LEVELS[lv]} 단계.`, 'career'); LU.Ach.checkSoon(); }
      }
      // player company affects industry/tech
      if (co.share > 0.05) LU.G.world.tech[LU.INDUSTRIES[co.industry].tech] += 0.002 * co.share * 10;
    }
  };
  Biz.act = (P, co, action, arg) => {
    const G = LU.G, W = G.world, C = country(P);
    if (!co || !co.player || co.status !== 'active') return { ok: false, msg: '운영 중인 기업이 아닙니다.' };
    const wage = LU.World.wage(W.countries[co.country] || C);
    let msg;
    switch (action) {
      case 'hire': { const n = arg || Math.max(1, Math.round(co.employees * 0.2)); const cost = n * wage * 0.08; if (co.cash < cost) return { ok: false, msg: '기업 현금 부족' }; co.cash -= cost; co.employees += n; msg = `직원 ${n}명을 채용했다.`; if (R.chance(0.2)) Rel.meet(P, 'coworker', { origin: co.name }); break; }
      case 'fire': { const n = Math.min(co.employees - 1, arg || Math.max(1, Math.round(co.employees * 0.2))); if (n <= 0) return { ok: false, msg: '더 줄일 수 없습니다.' }; co.employees -= n; co.cash -= n * wage * 0.15; co.reputation = clamp(co.reputation - 2, 0, 100); msg = `직원 ${n}명을 감원했다. (퇴직금 지급, 평판 하락)`; break; }
      case 'rd': co.rdBudget = Math.max(0, arg); msg = `월 연구개발 예산을 ${LU.fmtMoney(co.rdBudget)}로 설정했다.`; break;
      case 'rdLevel': co.rd = clamp(arg, 0, 0.3); co.rdBudget = 0; msg = `${Biz.devName(co)} ${(Biz.DEV[co.industry] || [0, '개발'])[1]}에 매출의 ${Math.round(co.rd * 100)}%를 쓰기로 했다.`; break;
      case 'mktLevel': co.mkt = clamp(arg, 0, 0.2); co.mktBudget = 0; msg = co.mkt ? `광고에 매출의 ${Math.round(co.mkt * 100)}%를 쓰기로 했다.` : '광고를 멈췄다.'; break;
      case 'mkt': co.mktBudget = Math.max(0, arg); msg = `월 마케팅 예산을 ${LU.fmtMoney(co.mktBudget)}로 설정했다.`; break;
      case 'invest': { const amt = Math.min(arg, P.fin.cash + P.fin.bank); if (amt <= 0) return { ok: false, msg: '투자할 개인 자금이 없습니다.' }; let t = amt; const fc = Math.min(P.fin.cash, t); P.fin.cash -= fc; t -= fc; P.fin.bank -= t; co.cash += amt; msg = `개인 자금 ${LU.fmtMoney(amt)}를 회사에 투입했다.`; break; }
      case 'withdraw': { const amt = Math.min(arg, co.cash * 0.5); if (amt <= 0) return { ok: false, msg: '인출 가능한 회사 현금이 없습니다.' }; co.cash -= amt; P.fin.cash += amt * 0.75 * co.ownerPct / 100; msg = `회사 돈에서 ${LU.fmtMoney(amt * 0.75 * co.ownerPct / 100)}을 가져왔다. (세금 떼고 내 몫만큼)`; break; }
      case 'raise': {
        if (P.ap < 2) return { ok: false, msg: '행동력 부족' }; P.ap -= 2;
        const amt = Math.max(co.valuation * 0.25, 2e5);
        const p = clamp(0.2 + (LU.statAvg(P, ['persuade', 'negot', 'comm']) - 45) / 80 + co.growth * 4 + (co.reputation - 50) / 200 + (W.eco.cycle) * 0.1, 0.05, 0.9);
        if (R.chance(p)) { const dil = amt / (co.valuation + amt); co.ownerPct *= (1 - dil); co.cash += amt; msg = `투자 유치 성공! ${LU.fmtMoney(amt)} 확보 (지분 ${(dil * 100).toFixed(1)}% 희석, 현재 지분 ${co.ownerPct.toFixed(1)}%)`; LU.tl(`${co.name}, ${LU.fmtMoney(amt)} 투자 유치`, 'business'); P.counts.raised = (P.counts.raised || 0) + 1; }
        else msg = `투자자들이 아직 확신하지 못했다. 투자 유치 실패 (성공 확률 ${Math.round(p * 100)}%)`;
        break;
      }
      case 'product': {
        if (P.ap < 2) return { ok: false, msg: '행동력 부족' };
        if (Biz.devWait(co) > 0) return { ok: false, msg: `직전 ${Biz.devName(co)}이(가) 나온 지 얼마 안 됐다. ${Biz.devWait(co)}개월 뒤에 내놓을 수 있다.` };
        const need = Biz.devNeed(co);
        if (co.research < need) return { ok: false, msg: `${Biz.devName(co)}이(가) 아직 완성되지 않았다 (${Math.floor(co.research / need * 100)}%). 개발 투자를 늘리면 빨라진다.` };
        P.ap -= 2; co.research -= need;
        const relW = co.tech / Math.max(8, LU.G.world.tech[LU.INDUSTRIES[co.industry].tech] || 10);
        const q = clamp(relW * 55 + (LU.statAvg(P, ['cre', 'design', 'marketing', 'original'].concat(LU.INDUSTRIES[co.industry].stats)) - 40) * 0.6 + R.gauss(0, 12), 1, 150);
        const names = ['프로', '맥스', '원', '에어', '퀀텀', '넥스트', '제로', '플러스', '울트라', '라이트'];
        const pname = `${co.name.split(' ')[0]} ${R.pick(names)} ${co.products.length + 1}`;
        co.products.push({ name: pname, quality: Math.round(q), T: G.T });
        // the bigger the company already is, the less one product can move its share
        const raw = clamp(1 + (q - 60) / 110 + R.gauss(0, 0.12), 0.7, q > 95 ? 2 : 1.5);
        const mult = raw > 1 ? 1 + (raw - 1) * clamp(1 - co.share / 0.06, 0.05, 1) : raw;
        co.share *= mult; co.reputation = clamp(co.reputation + (q - 55) / 6, 0, 100);
        if (co.fit != null) co.fit = clamp(co.fit * clamp(1 + (q - 60) / 250, 0.85, 1.2), 0.15, 3);
        msg = `${Biz.devName(co)} '${pname}' 출시! 완성도 ${Math.round(q)}점, ${q > 70 ? '시장이 열광했다' : q > 45 ? '반응은 무난했다' : '반응이 차가웠다'}. 손님이 ${mult >= 1 ? `${Math.round((mult - 1) * 100)}% 늘었다` : `${Math.round((1 - mult) * 100)}% 줄었다`}.`;
        LU.tl(`${co.name} 신제품 '${pname}' 출시 (품질 ${Math.round(q)})`, 'business');
        if (q > 90) { LU.World.addNews(`${co.name}의 '${pname}', 업계 판도를 바꾸다`, 'business', true); P.counts.hitProducts = (P.counts.hitProducts || 0) + 1; }
        break;
      }
      case 'expand': {
        const target = W.countries[arg]; if (!target || co.overseas.includes(arg) || arg === co.country) return { ok: false, msg: '진출할 수 없는 국가입니다.' };
        const cost = Math.max(target.gdpc * 15, co.valuation * 0.05, co.revenue * 3);
        if (co.cash < cost) return { ok: false, msg: `진출 비용 ${LU.fmtMoney(cost)}가 필요합니다.` };
        co.cash -= cost; co.overseas.push(arg); if (!P.visited.includes(arg)) P.visited.push(arg);
        msg = `${target.name} 시장에 진출했다. (비용 ${LU.fmtMoney(cost)})`; LU.tl(`${co.name}, ${target.name} 진출`, 'business'); break;
      }
      case 'ipo': {
        if (co.public) return { ok: false, msg: '이미 상장된 기업입니다.' };
        if (co.valuation < 2e8 || co.profit <= 0) return { ok: false, msg: '상장 조건: 기업가치 2,700억 원 이상, 흑자 경영' };
        const raised = co.valuation * 0.2; co.public = true; co.cash += raised; co.ownerPct *= 0.8;
        P.fame = clamp(P.fame + 10, 0, 150);
        msg = `${co.name} 증시 상장 성공! ${LU.fmtMoney(raised)} 조달`; LU.tl(`${co.name} 기업 공개(IPO)`, 'business'); LU.hist(`${co.name} 상장 (${LU.fmtMoney(co.valuation)})`, 'business', true); LU.Ach.unlock('ipo');
        break;
      }
      case 'acquire': {
        const t = W.companies.find(x => x.id === arg);
        if (!t || t.status !== 'active' || t.player) return { ok: false, msg: '인수 대상이 아닙니다.' };
        // you pay at least what the customers you take over are worth to your own company (no buying value cheaply)
        const { addShare, cost } = Biz.acqTerms(co, t);
        if (co.lastAcq != null && G.T - co.lastAcq < 12) return { ok: false, msg: '지난 인수를 아직 소화하는 중이다. 1년에 한 번만 인수할 수 있다.' };
        if (co.cash < cost) return { ok: false, msg: `인수 자금 ${LU.fmtMoney(cost)} 필요 (회사 현금 부족)` };
        const after = co.share + addShare;
        if (after > 0.2) return { ok: false, msg: '독점 규제 당국이 인수를 막았다. 합치면 세계 시장의 20%를 넘는다.' };
        co.cash -= cost; co.employees += t.employees; co.tech = Math.max(co.tech, t.tech) + 2;
        co.share += addShare; co.lastAcq = G.T;
        t.status = 'acquired'; t.endT = G.T; t.acquiredBy = co.id;
        msg = `${t.name}을(를) ${LU.fmtMoney(cost)}에 인수했다!`; LU.tl(`${co.name}, ${t.name} 인수`, 'business'); LU.World.addNews(`${co.name}, ${t.name} 전격 인수`, 'business', true); LU.hist(`${co.name}의 ${t.name} 인수`, 'business', true);
        P.counts.acquired = (P.counts.acquired || 0) + 1; break;
      }
      case 'sell': {
        const price = co.valuation * co.ownerPct / 100 * R.float(0.85, 1.2);
        co.player = false; co.ownerPct = 0; co.founder = co.founder === 'player' ? 'player' : co.founder; co.soldByPlayer = true;
        P.fin.cash += price * 0.8;
        P.companies = P.companies.filter(id => id !== co.id);
        if (P.job && ['entrepreneur', 'startupFounder', 'ceo'].includes(P.job.id) && !Biz.mainCompany(P)) LU.Career.leaveJob(P, '회사 매각');
        msg = `${co.name}을(를) ${LU.fmtMoney(price)}에 매각했다. (세후 ${LU.fmtMoney(price * 0.8)})`; LU.tl(msg, 'business'); P.counts.exits = (P.counts.exits || 0) + 1;
        break;
      }
      case 'close': {
        co.status = 'closed'; co.endT = G.T; P.fin.cash += Math.max(0, co.cash - co.debt) * co.ownerPct / 100;
        if (co.debt > co.cash) { P.flags.bizFail = G.T; P.counts.bizFails = (P.counts.bizFails || 0) + 1; }
        P.companies = P.companies.filter(id => id !== co.id);
        if (P.job && ['entrepreneur', 'startupFounder'].includes(P.job.id) && !Biz.mainCompany(P)) LU.Career.leaveJob(P, '폐업');
        msg = `${co.name}을(를) 폐업했다.`; LU.tl(msg, 'business'); break;
      }
      default: return { ok: false, msg: '?' };
    }
    LU.World.valueCompany(co);
    LU.logEvent(msg, 'business');
    LU.Ach.checkSoon();
    return { ok: true, msg };
  };

  // ================= POLITICS =================
  const Politics = LU.Politics = {};
  Politics.OFFICES = {
    lawmaker: { name: '국회의원', job: 'lawmaker', minAge: 25, diff: 52, term: 48, cost: 0.6 },
    mayor: { name: '시장', job: 'mayor', minAge: 30, diff: 58, term: 48, cost: 1.2 },
    governor: { name: '지방자치단체장', job: 'governor', minAge: 30, diff: 60, term: 48, cost: 1.5 },
    president: { name: '대통령', job: 'president', minAge: 40, diff: 74, term: 60, cost: 8, maxTerms: 2 },
  };
  Politics.canRun = (P, office) => {
    const O = Politics.OFFICES[office]; const C = country(P); const why = [];
    if (ageOf(P) < O.minAge) why.push(`${O.minAge}세 이상`);
    if (!['democracy', 'transitional'].includes(C.regime)) why.push(`현재 ${C.name}은(는) ${LU.REGIMES[C.regime]} — 자유 선거 없음`);
    if (!P.politics.party) why.push('정당 가입 필요');
    if (P.s.politics < 30) why.push('정치 능력 30 이상');
    if (office === 'president' && !P.politics.offices.length && !(P.job && ['lawmaker', 'mayor', 'governor', 'minister'].includes(P.job.id)) && P.fame < 60) why.push('공직 경력 또는 명성 60 이상');
    if (P.job && P.job.id === O.job) why.push('이미 재임 중');
    if (P.flags.campaigning) why.push('선거 운동 진행 중');
    return { ok: why.length === 0, why };
  };
  Politics.joinParty = (P, name) => { P.politics.party = name; LU.tl(`${name}에 입당했다.`, 'politics'); LU.Rel.meet(P, 'polAlly', { origin: name }); return { ok: true, msg: `${name}에 입당했다.` }; };
  Politics.run = (P, office) => {
    const chk = Politics.canRun(P, office); if (!chk.ok) return { ok: false, msg: chk.why.join(', ') };
    const O = Politics.OFFICES[office]; const C = country(P);
    const cost = C.gdpc * O.cost;
    if (P.fin.cash + P.fin.bank < cost * 0.3) return { ok: false, msg: `선거 자금이 부족합니다. (최소 ${LU.fmtMoney(cost * 0.3)})` };
    if (P.ap < 3) return { ok: false, msg: '행동력 부족 (3 필요)' };
    P.ap -= 3; P.flags.campaigning = LU.G.T; P.politics.campaigns++;
    LU.tl(`${O.name} 선거에 출마를 선언했다.`, 'politics');
    LU.Events.startChain('campaign', { office, cost }, R.int(2, 4));
    return { ok: true, msg: `${O.name} 선거 출마! 몇 달 후 선거가 치러집니다.` };
  };
  Politics.voteShare = (P, office, boost = 0) => {
    const O = Politics.OFFICES[office]; const C = country(P);
    const party = C.parties.find(p => p.name === P.politics.party);
    const base = LU.statAvg(P, ['persuade', 'comm', 'politics', 'cha', 'reputation', 'lead']) + Math.min(P.fame, 100) * 0.25 + (party ? party.support * 0.3 : 0) + (party && party.name === C.gov.party ? (C.gov.approval - 50) * 0.3 : 0) + boost;
    return clamp(LU.sigmoid((base - O.diff) / 9), 0.03, 0.97);
  };
  Politics.takeOffice = (P, office) => {
    const O = Politics.OFFICES[office]; const C = country(P);
    LU.Career.startJob(P, O.job, { noColleagues: true });
    P.politics.termStart = LU.G.T; P.politics.termEnd = LU.G.T + O.term; P.politics.approval = 55; P.politics.wins++;
    P.politics.terms = (P.politics.terms || {}); P.politics.terms[office] = (P.politics.terms[office] || 0) + 1;
    if (office === 'president') { C.gov.leader = P.name; C.gov.party = P.politics.party; C.gov.since = LU.G.T; C.gov.approval = 60; C.gov.nextElection = LU.G.T + O.term; LU.hist(`${P.name}, ${C.name} 대통령 취임`, 'politics', true); LU.World.addNews(`${C.name} 신임 대통령 ${P.name} 취임`, 'politics', true); P.fame = clamp(P.fame + 30, 0, 150); }
    else LU.hist(`${P.name}, ${O.name} 당선`, 'politics', true);
    LU.Rel.meet(P, 'polAlly', { origin: O.name + ' 캠프' });
  };
  Politics.officeTick = (P, j) => {
    const G = LU.G, C = country(P);
    if (j.special === 'elected') {
      P.politics.approval = clamp((P.politics.approval || 50) + (C.growthLast - 2) * 0.1 + (P.job.perf - 0.5) * 1.2 + R.gauss(0, 1.2) + (50 - (P.politics.approval || 50)) * 0.02, 2, 98);
      if (j.id === 'president') { C.gov.approval = P.politics.approval; C.gov.leader = P.name; }
      if (G.T >= P.politics.termEnd) LU.Events.startChain('term_end', { office: j.office }, 0);
    } else if (j.special === 'appointed') {
      if (G.T - P.job.start > 36 && R.chance(0.02)) LU.Events.startChain('cabinet_reshuffle', {}, 0);
    }
  };

  // ================= SPACE =================
  const Space = LU.Space = {};
  Space.canApply = (P) => {
    const W = LU.G.world, C = country(P), why = [], a = ageOf(P);
    if (a < 24 || a > 50) why.push('24~50세');
    if (P.edu.level < 4) why.push('학사 이상');
    if (P.hp.body < 65) why.push('신체 건강 65 이상');
    if (P.s.endur < 40) why.push('지구력 40 이상');
    if (P.s.wil < 45) why.push('정신력 45 이상');
    if (W.tech.space < 3.5) why.push('인류가 아직 유인 우주 비행 기술을 갖추지 못함');
    if (!(C.spaceYear && C.spaceYear <= LU.yOf(LU.G.T)) && W.tech.space < 25) why.push(`${C.name}에 유인 우주 프로그램이 없음 (세계 우주 기술 25 이상이면 국제 프로그램 지원 가능)`);
    if (P.space.astronaut) why.push('이미 우주비행사');
    if (P.space.applied && LU.G.T - P.space.applied < 24) why.push('최근 지원 이력 (2년 후 재지원)');
    if (P.hp.diseases.some(d => LU.DISEASES[d.id].serious)) why.push('중대한 질환');
    return { ok: why.length === 0, why };
  };
  Space.apply = (P) => {
    const chk = Space.canApply(P); if (!chk.ok) return { ok: false, msg: chk.why.join(', ') };
    if (P.ap < 2) return { ok: false, msg: '행동력 부족' };
    P.ap -= 2; P.space.applied = LU.G.T;
    LU.tl('우주비행사 선발 프로그램에 지원했다.', 'space');
    LU.Events.startChain('astronaut', {}, R.int(3, 6));
    return { ok: true, msg: '우주비행사 선발에 지원했습니다. 몇 달 내로 선발 결과가 나옵니다.' };
  };
  Space.missionLevel = () => { const s = LU.G.world.tech.space; return s >= 78 ? 'deep' : s >= 55 ? 'mars' : s >= 8 ? 'moon' : 'orbit'; };

  // ================= TRAVEL =================
  const Travel = LU.Travel = {};
  const portableJobs = ['freelancer', 'writer', 'youtuber', 'streamer', 'investor', 'painter', 'composer', 'cartoonist', 'indieResearcher', 'photographer', 'entrepreneur', 'startupFounder'];
  Travel.trip = (P, cid) => {
    const W = LU.G.world, C = W.countries[cid];
    if (!C || !C.alive) return { ok: false, msg: '갈 수 없는 국가' };
    if (ageOf(P) < 16 && !P.flags.familyTrip) return { ok: false, msg: '16세 이후 혼자 여행할 수 있습니다.' };
    if (P.ap < 2) return { ok: false, msg: '행동력 부족 (2 필요)' };
    const cost = (C.gdpc * 0.03 + country(P).gdpc * 0.02) * LU.LIFESTYLES[P.lifestyle].cost;
    if (P.fin.cash + P.fin.bank < cost) return { ok: false, msg: `여행 경비 ${LU.fmtMoney(cost)}가 부족합니다.` };
    if (C.atWar.length) return { ok: false, msg: `${C.name}은(는) 현재 전쟁 중이라 여행이 제한됩니다.` };
    P.ap -= 2; let t = cost; const fc = Math.min(P.fin.cash, t); P.fin.cash -= fc; P.fin.bank -= (t - fc);
    const first = !P.visited.includes(cid);
    if (first) P.visited.push(cid);
    P.mood += first ? 12 : 6; P.hp.stress = clamp(P.hp.stress - 15, 0, 100);
    LU.changeStat(P, 'ada', 0.6); LU.changeStat(P, 'lang', 0.5); LU.changeStat(P, 'history', 0.3);
    if (first) LU.tl(`${C.name}을(를) 처음 여행했다.`, 'travel');
    if (R.chance(0.25)) Rel.meet(P, 'friend', { origin: `${C.name} 여행`, culture: C.names, country: cid });
    if (R.chance(0.08)) LU.Events.startChain('travel_encounter', { cid }, 0);
    LU.Ach.checkSoon();
    return { ok: true, msg: `${C.name} 여행을 다녀왔다. (${LU.fmtMoney(cost)})${first ? ' — 첫 방문!' : ''}` };
  };
  Travel.moveTo = (P, cid, study = false) => {
    const W = LU.G.world, C = W.countries[cid];
    if (!C) return { ok: false, msg: '?' };
    if (!study && P.job && !portableJobs.includes(P.job.id)) LU.Career.leaveJob(P, '해외 이주');
    const from = country(P);
    P.country = cid; P.city = R.pick(C.cities);
    if (!P.visited.includes(cid)) P.visited.push(cid);
    if (!study) { LU.tl(`${from.name}에서 ${C.name} ${P.city}(으)로 이주했다.`, 'travel'); P.politics.party = null; }
    LU.changeStat(P, 'ada', 2);
    P.rels.forEach(r => { if (!r.fam && r.type !== 'spouse' && r.status === 'active') r.closeness *= 0.7; });
    return { ok: true, msg: `${C.name}(으)로 이주했습니다.` };
  };
})();
