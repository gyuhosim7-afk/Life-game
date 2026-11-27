/* Personality-gated special choices injected into existing events, plus extra detail events */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;
  const E = (o) => LU.ev(Object.assign({ cat: 'life', p: 0.006 }, o));
  const addChoice = (evId, choice) => { const ev = LU.EVENTS[evId]; if (ev && ev.choices) ev.choices.push(Object.assign({ special: true }, choice)); };

  // ---------- 성격 특성 전용 선택지 ----------
  addChoice('war:outbreak', { t: '종군 기자로 최전선을 기록한다', trait: ['adventure', 70], req: (c) => c.age >= 18, hideIfLocked: true, check: { stats: ['cou', 'writing', 'survival'], diff: 50 }, ok: { fx: { fame: 15, s: { journal: 4, writing: 3 }, work: '전쟁 르포' }, r: '당신의 기록은 전쟁의 참상을 세계에 알렸다.', next: ['front', [4, 9]] }, fail: { fx: { body: -20, stress: 20 }, r: '포화 속에서 가까스로 살아 돌아왔다.', next: ['front', [4, 9]] } });
  addChoice('coup:start', { t: '부상자를 위한 임시 구호소를 연다', trait: ['altruism', 70], req: (c) => c.age >= 16, hideIfLocked: true, fx: { karma: 6, cnt: { saved: 12 }, s: { empathy: 2 } }, run: (c) => { c.d.support = (c.d.support || 0) - 3; return '진영을 가리지 않고 다친 사람들을 돌봤다.'; }, next: ['outcome', [1, 3]] });
  addChoice('econ_crisis:s', { t: '대출까지 끌어 레버리지 투자를 한다', trait: ['risk', 72], req: (c) => c.age >= 20, hideIfLocked: true, run: (c) => { const amt = c.C.gdpc * 2; LU.Fin.addLoan(c.P, amt, '투자 대출', c.W.eco.rate + 4, 60); c.P.fin.cash -= amt; c.P.fin.fund += amt / c.W.eco.stock; c.fx({ t: { risk: 3 } }); return `${LU.fmtMoney(amt)}를 빌려 폭락장에 베팅했다. 회복이 빠르면 대박, 아니면…`; }, next: ['recovery', [14, 30]] });
  addChoice('pandemic:s', { t: '바이러스의 기원을 추적하는 시민 과학 프로젝트를 만든다', trait: ['curiosity', 75], req: (c) => c.age >= 16, hideIfLocked: true, check: { stats: ['analysis', 'bio', 'computer'], diff: 45 }, ok: { fx: { fame: 8, impact: 4, s: { bio: 3, stat: 3 } }, r: '수십만 명이 참여한 데이터가 방역에 활용되었다.', next: ['peak', [4, 10]] }, fail: { fx: { s: { bio: 1 } }, r: '관심을 끌지 못했다.', next: ['peak', [4, 10]] } });
  addChoice('masterpiece:s', { t: '모든 관습을 부수는 실험적 형식에 도전한다', trait: ['creativeT', 72], run: (c) => { c.d.q = 25; c.fx({ s: { original: 5, cre: 3 }, stress: 10 }); return '아무도 시도하지 않은 방식이다. 찬사와 비난이 동시에 쏟아질 것이다.'; }, next: ['release', [10, 26]] });
  addChoice('teen_rebel', { t: '스스로 돈을 벌며 홀로서기를 선언한다', trait: ['independ', 70], fx: { t: { independ: 6, responsib: 4 }, s: { sel: 3, per: 2 }, moneyInc: 1 }, r: '부모님도 결국 인정했다. 누구보다 빨리 어른이 되었다.' });
  addChoice('kid_bully', { t: '반 전체를 설득해 괴롭힘 반대 모임을 만든다', trait: ['leaderT', 68], check: { stats: ['persuade', 'lead'], diff: 30 }, ok: { fx: { s: { lead: 4, persuade: 3 }, t: { altruism: 3 } }, r: '반 분위기가 완전히 바뀌었다. 모두가 당신을 따랐다.' }, fail: { fx: { stress: 8 }, r: '아직은 힘이 부족했다.' } });
  addChoice('alien_contact:s', { t: '외계 구조물에 직접 탑승하는 사절을 자원한다', trait: ['adventure', 80], check: { stats: ['cou', 'diploAb', 'ada'], diff: 60 }, ok: { run: (c) => { c.d.rel = 55; c.fx({ fame: 40, s: { cou: 5 } }); return '인류 최초로 외계 구조물 안에 들어섰다. 그들은 당신을 환대했다.'; }, next: ['exchange', [3, 10]] }, fail: { run: (c) => { c.d.rel = 15; c.fx({ body: -20 }); return '탑승은 실패했지만, 그 용기는 그들에게 전해졌다.'; }, next: ['exchange', [6, 14]] } });
  addChoice('young_startup_idea', { t: '퇴사하고 오늘 당장 시작한다', trait: ['risk', 65], req: (c) => c.age >= 18, hideIfLocked: true, run: (c) => { if (c.P.job) LU.Career.leaveJob(c.P, '창업 준비'); c.fx({ flag: 'wantsStartup', t: { risk: 3, ambition: 3 }, s: { mgmt: 2 } }); return '배수진을 쳤다. 기업 메뉴에서 창업하자.'; } });
  addChoice('job_boss_conflict', { t: '경쟁심에 불타 압도적인 성과로 증명한다', trait: ['compete', 70], check: (c) => ({ stats: c.job.stats, diff: 50 }), ok: { fx: { perf: 0.25, s: { reputation: 4 } }, r: '누가 진짜 실력자인지 모두가 알게 되었다.' }, fail: { fx: { stress: 15 }, r: '무리하다 지쳐버렸다.' } });
  addChoice('a_midlife', { t: '모든 걸 내려놓고 세계를 떠돈다', trait: ['adventure', 72], cost: (c) => c.C.gdpc * 0.4, run: (c) => { const n = R.sample(Object.keys(c.W.countries).filter(k => c.W.countries[k].alive && !c.P.visited.includes(k)), 3); n.forEach(k => c.P.visited.push(k)); c.fx({ happy: 15, stress: -25, s: { ada: 4, lang: 3 } }); LU.Ach.checkSoon(); return `${n.map(k => c.W.countries[k].name).join(', ')}을(를) 떠돌았다. 다시 태어난 기분이다.`; } });
  addChoice('h_overwork', { t: '"아직 할 수 있다" — 정신력으로 버틴다', trait: ['stable', 75], fx: { stress: -8, s: { wil: 2 } }, r: '흔들리지 않는 마음이 몸을 붙잡았다.' });
  addChoice('love_blind_date', { t: '분위기를 주도하며 대화를 이끈다', trait: ['sociable', 72], req: (c) => true, run: (c) => { const r = LU.Rel.meet(c.P, 'lover', { closeness: 50, liking: 75, origin: '소개팅' }); c.fx({ happy: 14, ach: 'first_love' }); LU.tl(`소개팅에서 ${r.name}을(를) 만나 연애를 시작했다.`, 'love'); return `${r.name}이(가) 당신의 매력에 빠졌다.`; } });
  addChoice('crime_case:s', { t: '직접 증거를 수집해 진실을 밝힌다', trait: ['responsib', 72], check: { stats: ['intel', 'observe', 'cou'], diff: 55 }, ok: { run: (c) => { c.d.whistle = true; c.fx({ fame: 15, s: { intel: 4 } }); return '당신이 모은 증거가 사건의 결정적 열쇠가 되었다.'; }, next: ['trial', [4, 10]] }, fail: { run: (c) => { c.d.coop = true; c.fx({ stress: 20 }); return '위험한 상황에 처했지만 무사히 빠져나왔다.'; }, next: ['trial', [4, 10]] } });

  // ---------- 추가 세부 이벤트 ----------
  E({ id: 'm_inflation', title: '치솟는 물가', minAge: 18, p: 0.02, cd: 48, cond: (c) => c.W.eco.inflation > 6 && c.P.independent, condText: '인플레이션 6% 이상', text: (c) => `물가가 연 ${c.W.eco.inflation.toFixed(1)}%씩 오르고 있다. 장바구니가 가벼워졌다. 은행 예금의 실질 가치가 녹아내린다.`,
    choices: [
      { t: '예금을 실물 자산(부동산·펀드)으로 옮긴다', run: (c) => { const amt = c.P.fin.bank * 0.4; c.P.fin.bank -= amt; c.P.fin.fund += amt / c.W.eco.stock; return `${LU.fmtMoney(amt)}를 펀드로 옮겼다.`; } },
      { t: '생활 수준을 낮춘다', run: (c) => { c.P.lifestyle = 'frugal'; c.fx({ happy: -3, s: { sel: 2 } }); return '허리띠를 졸라맸다.'; } },
      { t: '임금 인상을 요구한다', req: (c) => !!c.P.job && c.job.salary > 0, reqText: '직장인', check: { stats: ['negot', 'persuade'], diff: 48 }, ok: { run: (c) => { c.P.job.payMult = (c.P.job.payMult || 1) * 1.08; return '연봉 8% 인상을 얻어냈다.'; } }, fail: { r: '회사는 동결을 고수했다.' } },
    ] });
  E({ id: 'm_re_boom', title: '부동산 급등', minAge: 20, p: 0.02, cd: 60, cond: (c) => c.P.fin.props.length > 0 && c.W.eco.re > 160, condText: '부동산 보유 · 부동산 지수 상승기', text: (c) => `부동산 가격이 폭등했다. 보유한 부동산의 가치가 ${LU.fmtMoney(LU.Fin.propsValue(c.P))}에 달한다.`,
    choices: [
      { t: '고점이라 판단하고 일부 매각한다', run: (c) => { const p = c.P.fin.props.find(x => !x.home) || c.P.fin.props[0]; return LU.Act.sellProp(c.P, p.id).msg; } },
      { t: '더 오를 것이다, 보유한다', fx: { t: { risk: 2 } }, r: '시장의 흐름에 몸을 맡겼다.' },
    ] });
  E({ id: 'work_rival', title: '라이벌', cat: 'career', p: 0.006, cd: 60, cond: (c) => !!c.job && !!c.rel(r => r.type === 'rival'), text: (c) => { const r = c.rel(r => r.type === 'rival'); return `라이벌 ${r.name}이(가) 같은 승진 자리를 노리고 있다. 사사건건 부딪힌다.`; },
    choices: [
      { t: '정정당당하게 실력으로 겨룬다', check: (c) => ({ stats: c.job.stats, diff: 52 }), ok: { fx: { perf: 0.2 }, run: (c) => { const r = c.rel(x => x.type === 'rival'); if (r) LU.Rel.mod(r, { respect: 15, conflict: -10 }); return '승부에서 이겼다. 라이벌도 당신을 인정했다.'; } }, fail: { fx: { perf: -0.05, stress: 8 }, r: '이번에는 졌다. 다음을 노린다.' } },
      { t: '손을 내밀어 협력한다', check: { stats: ['empathy', 'comm', 'negot'], diff: 48 }, ok: { run: (c) => { const r = c.rel(x => x.type === 'rival'); if (r) { r.type = 'coworker'; LU.Rel.mod(r, { closeness: 20, conflict: -30, cooperation: 25 }); } c.fx({ perf: 0.1 }); return '적이 동료가 되었다. 둘이 힘을 합치자 성과가 폭발했다.'; } }, fail: { r: '라이벌은 손을 뿌리쳤다.' } },
    ] });
  E({ id: 'space_anomaly', title: '위성 이상 현상', cat: 'space', p: 0.006, cd: 72, cond: (c) => !!c.job && (c.job.sector === 'space' || ['astronomer', 'physicist', 'meteorologist'].includes(c.job.id)), condText: '우주·천문 관련 직업', text: () => '궤도 위성의 관측 데이터에서 설명할 수 없는 이상 현상이 포착되었다. 장비 오작동일까, 미지의 천체일까?',
    choices: [
      { t: '정밀 분석한다', check: { stats: ['analysis', 'astro', 'space'], diff: 50 }, ok: { run: (c) => { if (R.chance(0.3)) { LU.Events.startChain('new_planet', {}, R.int(2, 6)); return '예상치 못한 천체의 흔적이다! 추가 연구가 시작되었다.'; } c.fx({ s: { astro: 2, space: 2 }, perf: 0.1, discovery: '위성 관측 이상 현상 규명' }); return '새로운 우주 기상 현상을 규명했다.'; } }, fail: { fx: { s: { analysis: 1 } }, r: '단순한 센서 오류였다.' } },
      { t: '보고만 하고 넘긴다', r: '-' },
    ] });
  E({ id: 'new_market', title: '새로운 시장', cat: 'business', p: 0.004, cd: 120, cond: (c) => !!LU.Biz.mainCompany(c.P), condText: '기업 경영 중', text: (c) => `기술 발전으로 ${LU.INDUSTRIES[LU.Biz.mainCompany(c.P).industry].name} 분야에 완전히 새로운 시장이 열리고 있다. 선점하면 판도를 바꿀 수 있다.`,
    choices: [
      { t: '전사적 역량으로 선점한다', check: { stats: ['mgmt', 'decide', 'cre'], diff: 52 }, ok: { fx: { company: { shareMul: 2, rep: 6 } }, r: '새 시장의 1인자가 되었다.' }, fail: { fx: { company: { cash: (c) => -LU.Biz.mainCompany(c.P).cash * 0.3 } }, r: '시장이 생각보다 늦게 열렸다. 큰 비용만 들었다.' } },
      { t: '경쟁사의 움직임을 지켜본다', r: '후발 주자의 이점을 노린다.' },
    ] });
  E({ id: 'school_competition', title: '전교 1등 경쟁', cat: 'school', minAge: 10, maxAge: 18, p: 0.008, cd: 36, cond: (c) => !!c.P.edu.enrolled && LU.EDU_PROGRAMS[c.P.edu.enrolled.type].school && c.P.edu.gpa > 3.4, text: '전교 1등 자리를 두고 라이벌과 치열한 경쟁이 붙었다.',
    choices: [
      { t: '밤새워 공부해 이긴다', check: { stats: ['int', 'foc', 'per'], diff: 42 }, ok: { run: (c) => { c.P.edu.enrolled.gpa = clamp(c.P.edu.enrolled.gpa + 0.3, 0, 4.5); c.fx({ happy: 8, s: { mem: 1 } }); return '전교 1등! 선생님들이 주목하기 시작했다.'; } }, fail: { fx: { stress: 10 }, r: '아쉽게 2등이었다.' } },
      { t: '라이벌과 스터디 그룹을 만든다', run: (c) => { LU.Rel.meet(c.P, 'friend', { closeness: 45, origin: '학교', ageDiff: 0 }); c.fx({ s: { coop: 2, lrn: 1 } }); return '경쟁자가 최고의 친구가 되었다.'; } },
    ] });

  // ---------- Automatic condition summaries for the event screen ----------
  const ageTxt = (ev) => (ev.minAge !== undefined || ev.maxAge !== undefined ? `${ev.minAge ?? 0}~${ev.maxAge ?? ''}세` : '');
  Object.values(LU.EVENTS).forEach(ev => {
    if (ev.condText) return;
    const parts = [];
    const a = ageTxt(ev); if (a) parts.push(a);
    if (ev.cat === 'career') parts.push('현재 직업 관련');
    if (ev.cat === 'school') parts.push('재학 중');
    if (ev.chain) { const m = LU.CHAINS[ev.chain]; if (m && m.condText) return; parts.push(m && m.major ? '세계 또는 인생의 상황에 따라 발생한 연쇄 사건' : '이전 사건의 후속 전개'); }
    if (ev.once) parts.push('일생에 한 번');
    if (parts.length) ev.condText = parts.join(' · ');
  });
})();
