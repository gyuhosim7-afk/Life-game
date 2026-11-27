/* Career events: generic workplace events, category-specific events, job-specific events, office policy */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;
  const J = (cats, o) => LU.ev(Object.assign({ cat: 'career', p: 0.007 }, o, {
    cond: (c) => !!c.job && (cats === '*' || [].concat(cats).includes(c.job.cat)) && (!o.cond || o.cond(c)),
  }));
  const JID = (ids, o) => LU.ev(Object.assign({ cat: 'career', p: 0.006 }, o, { cond: (c) => c.isJob(...[].concat(ids)) && (!o.cond || o.cond(c)) }));
  const nonFounder = (c) => !['entrepreneur', 'startupFounder', 'investor'].includes(c.job.id) && !c.job.special;

  // ========== 공통 직장 이벤트 ==========
  J('*', { id: 'job_big_project', title: '중요 프로젝트', cond: nonFounder, text: (c) => `${c.job.name}로서 회사의 사활이 걸린 프로젝트를 맡을 기회가 생겼다.`,
    choices: [
      { t: '책임자로 나선다', check: (c) => ({ stats: c.job.stats, diff: 48 + c.js.level * 4 }), ok: { fx: { perf: 0.2, s: { lead: 2 }, rep: 2, moneyInc: 1 }, r: '프로젝트 대성공! 승진 가도에 올랐다.' }, fail: { fx: { perf: -0.1, stress: 12 }, r: '프로젝트가 실패했다. 책임을 통감한다.' } },
      { t: '팀원으로 기여한다', fx: { perf: 0.06, s: { coop: 1 } }, r: '든든한 팀원으로 인정받았다.' },
      { t: '업무 과중을 이유로 고사한다', fx: { stress: -5, perf: -0.03 }, r: '-' },
    ] });
  J('*', { id: 'job_boss_conflict', title: '상사와의 갈등', cond: (c) => nonFounder(c) && c.js.level < 4, text: '상사가 당신의 아이디어를 자기 것처럼 보고했다.',
    choices: [
      { t: '정면으로 문제를 제기한다', check: { stats: ['cou', 'persuade', 'reputation'], diff: 48 }, ok: { fx: { perf: 0.08, s: { reputation: 3 } }, r: '공로를 인정받았다. 상사는 사과했다.' }, fail: { fx: { perf: -0.1, stress: 15 }, run: (c) => { const b = c.rel(r => r.type === 'boss'); if (b) LU.Rel.mod(b, { conflict: 30, closeness: -10 }); return '분위기만 험악해졌다.'; } } },
      { t: '참고 넘어간다', fx: { stress: 8, s: { per: 1 } }, r: '다음에는 기록을 남기기로 했다.' },
      { t: '이직을 준비한다', fx: { flag: 'jobHunting' }, r: '마음이 떠났다.' },
    ] });
  J('*', { id: 'job_mistake', title: '치명적 실수', cond: nonFounder, text: '중요한 업무에서 큰 실수를 저질렀다. 아직 아무도 모른다.',
    choices: [
      { t: '즉시 보고하고 수습한다', check: { stats: ['probsolve', 'trust', 'comm'], diff: 42 }, ok: { fx: { s: { trust: 3 }, perf: 0.02 }, r: '정직함 덕분에 오히려 신뢰를 얻었다.' }, fail: { fx: { perf: -0.12, stress: 10 }, r: '문책을 받았다.' } },
      { t: '조용히 덮는다', oddsF: () => 0.6, ok: { fx: { karma: -3, stress: 6 }, r: '아무도 눈치채지 못했다.' }, fail: { fx: { perf: -0.3, s: { trust: -8, reputation: -5 } }, r: '은폐 사실이 드러나 큰 징계를 받았다.' } },
    ] });
  J('*', { id: 'job_scout', title: '스카우트 제안', p: 0.004, cond: (c) => nonFounder(c) && c.js.perf > 0.6, text: (c) => `경쟁사에서 ${c.job.name} 자리로 연봉 40% 인상을 제시하며 스카우트 제안을 해왔다.`,
    choices: [
      { t: '이직한다', run: (c) => { const id = c.job.id, lv = c.js.level; LU.Career.startJob(c.P, id, { level: Math.min(5, lv + (R.chance(0.4) ? 1 : 0)) }); c.P.job.payMult = 1.4; return '새 직장에서 더 나은 대우를 받게 되었다.'; } },
      { t: '현 직장에 역제안을 요구한다', check: { stats: ['negot', 'persuade'], diff: 48 }, ok: { run: (c) => { c.P.job.payMult = (c.P.job.payMult || 1) * 1.25; return '연봉 25% 인상으로 잔류했다.'; } }, fail: { fx: { perf: -0.05 }, r: '회사는 붙잡지 않았다. 관계가 어색해졌다.' } },
      { t: '의리를 지킨다', fx: { s: { trust: 3 } }, run: (c) => { const b = c.rel(r => r.type === 'boss'); if (b) LU.Rel.mod(b, { trust: 10, respect: 5 }); return '회사가 당신의 충성심을 기억할 것이다.'; } },
    ] });
  J('*', { id: 'job_burnout', title: '번아웃 직전', cond: (c) => c.P.hp.stress > 65, text: '매일 야근이다. 출근길 지하철에서 이유 없이 눈물이 났다.',
    choices: [
      { t: '장기 휴가를 신청한다', fx: { stress: -30, perf: -0.08, happy: 6 }, r: '한 달간 아무것도 하지 않았다. 살 것 같다.' },
      { t: '업무를 위임한다', check: { stats: ['lead', 'orgMgmt'], diff: 40 }, ok: { fx: { stress: -15, s: { orgMgmt: 2 } }, r: '일을 나누는 법을 배웠다.' }, fail: { fx: { stress: 5 }, r: '결국 내가 다 해야 했다.' } },
      { t: '그만둔다', run: (c) => { LU.Career.leaveJob(c.P, '번아웃으로 퇴사'); c.fx({ stress: -35, happy: 5 }); return '사표를 냈다. 해방감과 불안이 동시에 밀려온다.'; } },
    ] });
  J('*', { id: 'job_training', title: '사내 교육', cond: nonFounder, text: '회사가 전문 교육 프로그램 참여 기회를 제공한다.',
    choices: [
      { t: '해외 연수에 지원한다', check: { stats: ['lang', 'lrn'], diff: 40 }, ok: { run: (c) => { c.job.stats.forEach(k => LU.changeStat(c.P, k, 3, c)); const dest = R.pick(Object.keys(c.W.countries).filter(k => k !== c.P.country)); if (!c.P.visited.includes(dest)) c.P.visited.push(dest); return `${c.W.countries[dest].name}에서 연수를 받았다.`; } }, fail: { r: '선발되지 못했다.' } },
      { t: '사내 교육만 듣는다', run: (c) => { c.job.stats.forEach(k => LU.changeStat(c.P, k, 1.2, c)); return '실무 능력이 올랐다.'; } },
    ] });
  J('*', { id: 'job_coworker_help', title: '동료의 부탁', cond: (c) => !!c.rel(r => r.type === 'coworker'), text: (c) => { const r = c.rel(r => r.type === 'coworker'); c.d.rid = r.id; return `동료 ${r.name}이(가) 마감을 못 맞출 것 같다며 도움을 요청한다.`; },
    choices: [
      { t: '야근하며 돕는다', fx: { stress: 6 }, run: (c) => { const r = c.P.rels.find(x => x.id === c.d.rid); LU.Rel.mod(r, { closeness: 12, trust: 10, cooperation: 10 }); return '든든한 동료를 얻었다.'; } },
      { t: '내 일이 먼저다', run: (c) => { const r = c.P.rels.find(x => x.id === c.d.rid); LU.Rel.mod(r, { closeness: -5 }); return '-'; } },
    ] });
  J('*', { id: 'job_unfair', title: '부당한 지시', cond: nonFounder, text: '상부에서 법적으로 문제가 될 수 있는 지시가 내려왔다.',
    choices: [
      { t: '거부한다', check: { stats: ['cou', 'law'], diff: 45 }, ok: { fx: { s: { reputation: 4, trust: 4 }, karma: 3 }, r: '원칙을 지켰다. 결국 회사도 지시를 철회했다.' }, fail: { fx: { perf: -0.15, stress: 15 }, r: '눈 밖에 났다.' } },
      { t: '시키는 대로 한다', fx: { karma: -4, perf: 0.05, stress: 8 }, r: '찜찜함이 남는다.' },
      { t: '내부 고발한다', start: () => ({ chain: 'crime_case', data: {}, delay: [1, 3] }), r: '거대한 사건의 서막이었다.' },
    ] });
  J('*', { id: 'job_award', title: '올해의 직원', p: 0.003, cond: (c) => c.js.perf > 0.75, text: '올해의 우수 직원으로 선정되었다!', choices: [{ t: '감사히 받는다', fx: { happy: 8, s: { reputation: 3 }, moneyInc: 1.5, perf: 0.05 }, r: '동료들의 박수를 받았다.' }] });
  J('*', { id: 'job_side_project', title: '사이드 프로젝트', p: 0.003, cond: (c) => c.s('cre') > 45, text: '업무 외 시간에 하던 사이드 프로젝트가 의외의 반응을 얻고 있다.',
    choices: [{ t: '본격적으로 키운다', fx: { flag: 'wantsStartup', s: { cre: 2, mgmt: 1 } }, r: '창업의 씨앗이 되었다.' }, { t: '취미로 남긴다', fx: { happy: 4 }, r: '-' }] });

  // ========== 과학·기술 ==========
  J('science', { id: 'sci_paper', title: '논문 심사', text: '수년간 준비한 논문이 최고 권위 학술지 심사를 받고 있다.',
    choices: [{ t: '결과를 기다린다', check: { stats: ['research', 'writing', 'analysis'], diff: 50 }, ok: { fx: { fame: 3, perf: 0.15, s: { research: 2 }, cnt: { papers: 1 } }, r: '게재 승인! 학계의 주목을 받았다.' }, fail: { fx: { stress: 10, s: { per: 2 } }, r: '리젝트. 심사평을 반영해 다시 도전한다.' } }] });
  J('science', { id: 'sci_grant_cut', title: '연구비 삭감', cond: (c) => c.W.eco.phase !== 'boom', text: '정부 예산 축소로 연구비가 절반으로 깎였다.',
    choices: [
      { t: '기업 연구비를 유치한다', check: { stats: ['persuade', 'comm', 'research'], diff: 48 }, ok: { fx: { perf: 0.08 }, r: '기업 후원으로 연구를 이어갔다.' }, fail: { fx: { perf: -0.08, stress: 10 }, r: '연구 규모를 줄여야 했다.' } },
      { t: '핵심 연구에만 집중한다', fx: { s: { plan: 2, foc: 1 } }, r: '선택과 집중.' },
    ] });
  J('science', { id: 'sci_conference', title: '국제 학회', text: '국제 학회 발표자로 초청받았다.',
    choices: [{ t: '발표한다', check: { stats: ['comm', 'lang', 'research'], diff: 45 }, ok: { run: (c) => { c.fx({ fame: 3, s: { comm: 2 } }); LU.Rel.meet(c.P, 'researchPartner', { origin: '국제 학회', culture: R.pick(Object.keys(LU.NAMES)), closeness: 30 }); return '해외 연구자와 공동 연구를 약속했다.'; } }, fail: { fx: { stress: 6 }, r: '질문 공세에 진땀을 뺐다.' } }] });
  J('science', { id: 'sci_ethics', title: '연구 윤리', text: '실험 데이터가 가설과 맞지 않는다. 몇 개만 빼면 완벽한 결과가 나올 것 같다.',
    choices: [
      { t: '있는 그대로 보고한다', fx: { s: { trust: 3, critical: 2 }, karma: 3 }, run: (c) => { if (R.chance(0.15)) LU.Events.startChain('breakthrough', {}, R.int(3, 8)); return '이상한 데이터가 오히려 새로운 발견의 실마리였다.'; } },
      { t: '데이터를 조작한다', oddsF: () => 0.65, ok: { fx: { perf: 0.15, fame: 2, karma: -8 }, r: '논문은 통과됐다. 양심은 통과하지 못했다.' }, fail: { fx: { perf: -0.5, s: { reputation: -25, trust: -15 }, fame: -10 }, run: (c) => { LU.Career.leaveJob(c.P, '연구 부정 적발'); return '연구 부정이 적발되어 학계에서 퇴출되었다.'; } } },
    ] });
  J('science', { id: 'sci_patent', title: '특허 출원', p: 0.003, text: '연구 결과가 산업적으로 가치가 있어 보인다. 특허를 낼 수 있겠다.',
    choices: [{ t: '특허를 출원한다', check: { stats: ['eng', 'law', 'original'], diff: 45 }, ok: { fx: { moneyInc: 6, invention: '연구 특허' }, r: '특허가 등록되어 기술료 수입이 생겼다.' }, fail: { r: '선행 특허가 있었다.' } }, { t: '논문으로만 공개한다', fx: { s: { reputation: 2 } }, r: '-' }] });
  J('science', { id: 'sci_ai_tool', title: 'AI 연구 도구', cond: (c) => c.tech('ai') > 45, text: '새로 나온 AI 연구 보조 도구가 연구 방식을 바꾸고 있다.',
    choices: [{ t: '적극 도입한다', fx: { s: { ai: 3, computer: 2 }, perf: 0.08 }, r: '연구 속도가 두 배가 되었다.' }, { t: '전통적인 방식을 고수한다', fx: { s: { critical: 2 } }, r: '-' }] });
  J('science', { id: 'sci_lab_accident', title: '실험실 사고', p: 0.002, cond: (c) => ['chemist', 'biologist', 'physicist', 'materialsEngineer', 'energyResearcher', 'semiResearcher'].includes(c.job.id), text: '실험 중 장비가 과열되며 작은 화재가 발생했다.',
    choices: [{ t: '침착하게 대응한다', check: { stats: ['jud', 'react'], diff: 40 }, ok: { fx: { s: { reputation: 2, lead: 1 } }, r: '빠른 대처로 피해를 막았다.' }, fail: { fx: { body: -15, perf: -0.05 }, r: '가벼운 화상을 입었다.' } }] });

  // ========== 의료 ==========
  J('medical', { id: 'med_emergency', title: '응급 상황', text: '새벽 3시, 위중한 환자가 실려 왔다. 담당 의료진은 당신뿐이다.',
    choices: [{ t: '최선을 다한다', check: { stats: ['med', 'decide', 'foc', 'dex'], diff: 50 }, ok: { fx: { perf: 0.12, karma: 4, cnt: { saved: 1 }, s: { med: 1 } }, r: '환자가 기적적으로 살아났다.' }, fail: { fx: { stress: 18, mental: -8 }, r: '최선을 다했지만 환자를 잃었다. 오래도록 잊지 못할 것이다.' } }] });
  J('medical', { id: 'med_lawsuit', title: '의료 소송', p: 0.002, text: '치료 결과에 불만을 품은 환자 가족이 소송을 제기했다.',
    choices: [{ t: '기록을 근거로 대응한다', check: { stats: ['law', 'med', 'comm'], diff: 45 }, ok: { r: '과실이 없음이 입증되었다.' }, fail: { fx: { moneyInc: -8, stress: 15 }, r: '일부 배상 판결이 나왔다.' } }, { t: '진심으로 사과하고 합의한다', fx: { moneyInc: -3, karma: 2 }, r: '-' }] });
  J('medical', { id: 'med_rare_case', title: '희귀 질환 환자', text: '어떤 의사도 원인을 찾지 못한 환자가 찾아왔다.',
    choices: [{ t: '끝까지 파고든다', check: { stats: ['med', 'analysis', 'reason'], diff: 55 }, ok: { fx: { fame: 4, perf: 0.12, s: { med: 2 }, cnt: { saved: 1 } }, run: (c) => { if (R.chance(0.15)) LU.Events.startChain('breakthrough', {}, R.int(4, 10)); return '진단에 성공했다! 의학 저널에 증례가 실렸다.'; } }, fail: { fx: { s: { med: 1 } }, r: '상급 병원으로 의뢰했다.' } }] });
  J('medical', { id: 'med_volunteer', title: '해외 의료 봉사', p: 0.003, text: '의료 혜택이 닿지 않는 지역에서 봉사할 의료진을 찾는다.',
    choices: [{ t: '참여한다', fx: { karma: 6, s: { empathy: 3, survival: 1 }, cnt: { saved: 40 }, perf: -0.03 }, run: (c) => { const d = R.pick(Object.values(c.W.countries).filter(x => x.alive && x.gdpc < 5000)); if (d && !c.P.visited.includes(d.id)) c.P.visited.push(d.id); return `${d ? d.name : '오지'}에서 수백 명을 진료했다.`; } }, { t: '다음 기회에', r: '-' }] });
  J('medical', { id: 'med_cover', title: '동료의 실수', text: '동료 의료진이 실수로 환자에게 잘못된 약을 투여한 것을 목격했다. 다행히 큰 문제는 없었다.',
    choices: [{ t: '보고한다', fx: { s: { trust: 3 }, karma: 2 }, run: (c) => { const r = c.rel(r => r.type === 'coworker'); if (r) LU.Rel.mod(r, { closeness: -15, conflict: 20 }); return '절차대로 처리했다. 환자 안전 시스템이 개선되었다.'; } }, { t: '덮어준다', fx: { karma: -3 }, run: (c) => { const r = c.rel(r => r.type === 'coworker'); if (r) LU.Rel.mod(r, { closeness: 10, dependence: 10 }); return '동료는 고마워했다.'; } }] });
  J('medical', { id: 'med_thanks', title: '감사 편지', p: 0.004, text: '수년 전 치료했던 환자에게서 손편지가 왔다. "덕분에 딸의 결혼식을 볼 수 있었습니다."', choices: [{ t: '편지를 간직한다', fx: { happy: 10, stress: -8, t: { altruism: 2 } }, r: '이 일을 하는 이유를 다시 떠올렸다.' }] });

  // ========== 정치·사회 ==========
  J('politics', { id: 'pol_scandal', title: '스캔들', p: 0.003, cond: (c) => c.P.fame > 15, text: '언론이 당신의 과거 발언을 문제 삼아 연일 보도하고 있다.',
    choices: [
      { t: '진솔하게 사과한다', check: { stats: ['comm', 'trust'], diff: 45 }, ok: { fx: { s: { trust: 3 } }, r: '사과가 받아들여졌다.' }, fail: { fx: { s: { reputation: -6 }, fame: -3 }, r: '비난이 계속되었다.' } },
      { t: '가짜 뉴스라고 반박한다', oddsF: (c) => 0.5, ok: { fx: { s: { reputation: 2 } }, r: '지지층이 결집했다.' }, fail: { fx: { s: { reputation: -10 }, stress: 15 }, r: '추가 폭로가 이어졌다.' } },
    ] });
  J('politics', { id: 'pol_bill', title: '법안 발의', cond: (c) => c.isJob('lawmaker', 'politician', 'minister', 'policyResearcher', 'governor', 'mayor'), text: '오랫동안 준비해 온 법안을 발의할 때가 되었다.',
    choices: [
      { t: '교육 개혁 법안', check: { stats: ['politics', 'persuade'], diff: 50 }, ok: { fx: { world: { edu: 2 }, impact: 3, perf: 0.12, cnt: { bills: 1 } }, r: '법안이 통과되었다!' }, fail: { r: '부결되었다.' } },
      { t: '과학기술 투자 법안', check: { stats: ['politics', 'persuade'], diff: 50 }, ok: { fx: { world: { sci: 2 }, impact: 3, perf: 0.12, cnt: { bills: 1 } }, r: '법안이 통과되었다!' }, fail: { r: '부결되었다.' } },
      { t: '복지 확대 법안', check: { stats: ['politics', 'persuade'], diff: 50 }, ok: { fx: { world: { stab: 2, approval: 2 }, impact: 3, perf: 0.12, cnt: { bills: 1 } }, r: '법안이 통과되었다!' }, fail: { r: '부결되었다.' } },
      { t: '의료 개혁 법안', check: { stats: ['politics', 'persuade', 'med'], diff: 52 }, ok: { fx: { world: { health: 2 }, impact: 3, perf: 0.12, cnt: { bills: 1 } }, r: '법안이 통과되었다!' }, fail: { r: '부결되었다.' } },
    ] });
  J('politics', { id: 'pol_bribe', title: '검은돈', p: 0.003, text: '한 기업인이 두툼한 봉투를 내밀며 "작은 성의"라고 한다.',
    choices: [
      { t: '단호히 거절한다', fx: { s: { trust: 4, reputation: 2 }, karma: 4 }, r: '청렴함을 지켰다.' },
      { t: '받는다', oddsF: () => 0.7, ok: { fx: { moneyInc: 20, karma: -10 }, r: '아무도 모를 것이다... 아마도.' }, fail: { fx: { s: { reputation: -30, trust: -20 }, fame: -10, flag: 'prison' }, run: (c) => { LU.Career.leaveJob(c.P, '뇌물 수수로 파면'); return '수사 끝에 뇌물 수수 혐의로 기소되었다.'; } } },
    ] });
  J('politics', { id: 'pol_debate', title: 'TV 토론', cond: (c) => c.isJob('politician', 'lawmaker', 'mayor', 'governor', 'president', 'minister'), text: '생방송 TV 토론에 나서게 되었다. 상대는 노련한 토론가다.',
    choices: [{ t: '데이터로 승부한다', check: { stats: ['logic', 'analysis', 'comm'], diff: 50 }, ok: { fx: { fame: 4, perf: 0.1, s: { reputation: 3 } }, run: (c) => { if (c.P.politics.approval !== undefined) c.P.politics.approval += 4; return '압승! 지지율이 올랐다.'; } }, fail: { fx: { fame: 1, perf: -0.05 }, r: '말실수가 화제가 되었다.' } }, { t: '감성에 호소한다', check: { stats: ['cha', 'empathy', 'persuade'], diff: 50 }, ok: { fx: { fame: 5, perf: 0.1 }, r: '시청자들의 마음을 움직였다.' }, fail: { fx: { perf: -0.05 }, r: '진정성이 없어 보였다.' } }] });
  J('politics', { id: 'pol_local', title: '지역 민원', cond: (c) => c.isJob('mayor', 'governor', 'lawmaker', 'civilServant'), text: '지역 주민들이 공장 건설 반대 시위를 벌이고 있다. 일자리 창출과 환경 보호가 충돌한다.',
    choices: [
      { t: '공장 건설을 승인한다', fx: { world: { econ: 0.3 }, perf: 0.05 }, run: (c) => { if (c.P.politics.approval !== undefined) c.P.politics.approval -= 3; return '일자리는 늘었지만 반발이 컸다.'; } },
      { t: '주민 편에 선다', fx: { karma: 2 }, run: (c) => { if (c.P.politics.approval !== undefined) c.P.politics.approval += 4; return '주민들의 지지를 얻었다.'; } },
      { t: '공론화 위원회를 만든다', check: { stats: ['mediate', 'orgMgmt'], diff: 48 }, ok: { fx: { s: { mediate: 3 }, perf: 0.1 }, r: '모두가 납득하는 절충안이 나왔다.' }, fail: { r: '논의는 공전했다.' } },
    ] });
  JID(['lawyer', 'prosecutor'], { id: 'law_big_case', title: '세기의 재판', text: '전국이 주목하는 대형 사건을 맡게 되었다.',
    choices: [{ t: '모든 것을 걸고 변론한다', check: { stats: ['law', 'persuade', 'logic', 'critical'], diff: 56 }, ok: { fx: { fame: 10, perf: 0.2, moneyInc: 10, s: { reputation: 6 } }, r: '승소! 법조계의 스타가 되었다.' }, fail: { fx: { fame: 2, stress: 15 }, r: '패소했다. 하지만 최선을 다했다.' } }] });
  JID('judge', { id: 'judge_dilemma', title: '판결의 무게', text: '법 조문대로라면 무거운 형량이다. 하지만 피고의 사정이 딱하다.',
    choices: [{ t: '법대로 판결한다', fx: { s: { law: 2, jud: 2 } }, r: '법은 엄정해야 한다.' }, { t: '정상을 참작한다', fx: { s: { empathy: 2, wis: 2 } }, r: '판결문에 인간적인 고민을 담았다. 판례로 남았다.' }] });
  JID(['diplomat', 'milDiplomat', 'intlOrgStaff'], { id: 'dip_post', title: '해외 공관 발령', text: '해외 공관으로 발령이 났다.',
    choices: [{ t: '부임한다', run: (c) => { const d = R.pick(Object.keys(c.W.countries).filter(k => k !== c.P.country && c.W.countries[k].alive)); if (!c.P.visited.includes(d)) c.P.visited.push(d); c.fx({ s: { lang: 4, diplomacy: 3 }, perf: 0.05 }); LU.tl(`${c.W.countries[d].name} 공관에 부임했다.`, 'career'); return `${c.W.countries[d].name}에서 3년간 근무했다.`; } }] });

  // ========== 군사 ==========
  J('military', { id: 'mil_exercise', title: '대규모 합동 훈련', text: '연합군 합동 훈련에 참가하게 되었다.',
    choices: [{ t: '모범을 보인다', check: { stats: ['military', 'endur', 'lead'], diff: 45 }, ok: { fx: { perf: 0.12, s: { military: 2, lead: 1 } }, r: '훈련 우수자로 표창을 받았다.' }, fail: { fx: { body: -5 }, r: '혹독한 훈련이었다.' } }] });
  J('military', { id: 'mil_peacekeeping', title: '평화유지군 파견', p: 0.003, text: '분쟁 지역 평화유지 임무에 자원할 인원을 모집한다.',
    choices: [{ t: '자원한다', check: { stats: ['survival', 'diploAb', 'cou'], diff: 48 }, ok: { fx: { fame: 4, perf: 0.15, karma: 4, s: { lang: 2, diplomacy: 2 } }, run: (c) => { c.P.rescues += R.int(0, 10); return '현지 주민들의 신뢰를 얻으며 임무를 완수했다.'; } }, fail: { fx: { body: -20, stress: 20 }, r: '임무 중 부상을 입고 귀국했다.' } }, { t: '남는다', r: '-' }] });
  J('military', { id: 'mil_leak', title: '기밀 유출 의혹', p: 0.002, text: '부대 내 기밀 유출 사건이 터졌다. 당신이 접근 권한을 가진 문서였다.',
    choices: [{ t: '결백을 입증한다', check: { stats: ['intel', 'logic', 'trust'], diff: 45 }, ok: { fx: { s: { trust: 3 } }, r: '진범을 찾아냈다.' }, fail: { fx: { perf: -0.2, stress: 20 }, r: '의혹은 남았고 진급이 늦어졌다.' } }] });
  J('military', { id: 'mil_disaster', title: '재난 지원 출동', p: 0.004, text: '대형 산불 진화 지원에 부대가 투입되었다.', choices: [{ t: '앞장선다', start: () => ({ chain: 'rescue', data: { why: '대형 산불' }, delay: [0, 0] }), fx: { s: { cou: 2 } }, r: '불길 속으로 향했다.' }] });

  // ========== 사업·금융 ==========
  J('business', { id: 'biz_contract', title: '대형 계약', text: '회사의 운명을 바꿀 대형 계약 협상 자리에 나섰다.',
    choices: [{ t: '협상에 임한다', check: { stats: ['negot', 'persuade', 'analysis'], diff: 52 }, ok: { fx: { perf: 0.18, moneyInc: 2, company: { shareMul: 1.25 } }, r: '계약 성사! 박수가 쏟아졌다.' }, fail: { fx: { perf: -0.08 }, r: '경쟁사에 계약을 뺏겼다.' } }] });
  J('business', { id: 'biz_insider', title: '내부 정보', p: 0.003, text: '우연히 인수합병 정보를 미리 알게 되었다. 해당 주식을 사면 큰돈을 벌 수 있다.',
    choices: [{ t: '사지 않는다', fx: { s: { trust: 2 }, karma: 3 }, r: '규칙을 지켰다.' }, { t: '몰래 산다', oddsF: () => 0.6, ok: { fx: { moneyInc: 25, karma: -8 }, r: '큰 수익을 냈다.' }, fail: { fx: { moneyInc: -10, s: { reputation: -20 }, flag: 'prison' }, run: (c) => { if (c.P.job) LU.Career.leaveJob(c.P, '내부자 거래 적발'); return '금융 당국에 적발되어 처벌받았다.'; } } }] });
  J('business', { id: 'biz_presentation', title: '이사회 보고', cond: (c) => c.js.level >= 2, text: '이사회 앞에서 신사업 전략을 발표하게 되었다.',
    choices: [{ t: '대담한 비전을 제시한다', check: { stats: ['persuade', 'cre', 'mgmt'], diff: 52 }, ok: { fx: { perf: 0.15, s: { lead: 2 } }, r: '이사회가 기립박수를 쳤다.' }, fail: { fx: { perf: -0.06 }, r: '너무 앞서갔다는 평가를 받았다.' } }, { t: '안정적인 계획을 제시한다', fx: { perf: 0.05 }, r: '무난하게 통과되었다.' }] });
  J('business', { id: 'biz_bad_invest', title: '투자 판단', cond: (c) => c.isJob('investor', 'vc', 'finAnalyst', 'banker', 'ceo'), text: '모두가 열광하는 신생 기업에 투자할지 결정해야 한다.',
    choices: [{ t: '과감히 투자한다', oddsF: (c) => LU.chanceOf(c.P, ['finance', 'analysis', 'jud'], 55), ok: { fx: { moneyInc: 30, perf: 0.2, fame: 3 }, r: '10배 수익! 업계의 전설이 되었다.' }, fail: { fx: { moneyInc: -12, perf: -0.15 }, r: '회사가 1년 만에 무너졌다.' } }, { t: '실사를 더 한다', fx: { s: { analysis: 2 } }, r: '신중함이 미덕이다.' }] });
  JID('investor', { id: 'inv_market', title: '시장의 흐름', p: 0.01, cd: 12, text: (c) => `전업 투자자로서 시장을 분석한다. 현재 시장: ${({ boom: '호황', normal: '보합', recession: '침체', crisis: '위기' })[c.W.eco.phase]}.`,
    choices: [
      { t: '공격적으로 운용한다', run: (c) => { const base = Math.max(c.inc * 12, LU.Fin.liquid(c.P) * 0.3); const r = (c.W.eco.cycle * 0.1 + R.gauss(0.04, 0.15)) * (0.6 + LU.statAvg(c.P, ['finance', 'analysis', 'jud']) / 100); c.P.fin.cash += base * r; c.fx({ s: { finance: 1 } }); return `${r >= 0 ? '수익' : '손실'} ${LU.fmtMoney(Math.abs(base * r))}.`; } },
      { t: '보수적으로 운용한다', run: (c) => { const base = Math.max(c.inc * 12, LU.Fin.liquid(c.P) * 0.3); const r = R.gauss(0.015, 0.04) * (0.6 + LU.statAvg(c.P, ['finance', 'analysis']) / 100); c.P.fin.cash += base * r; return `${r >= 0 ? '수익' : '손실'} ${LU.fmtMoney(Math.abs(base * r))}.`; } },
    ] });

  // ========== 예술·미디어 ==========
  J('arts', { id: 'art_review', title: '평론가의 혹평', text: '유명 평론가가 당신의 신작을 "진부하다"고 혹평했다.',
    choices: [{ t: '비판을 수용하고 성장한다', fx: { s: { cre: 2, original: 2, wil: 1 } }, r: '다음 작품은 달랐다.' }, { t: '공개적으로 반박한다', check: { stats: ['persuade', 'writing'], diff: 50 }, ok: { fx: { fame: 5 }, r: '논쟁이 오히려 홍보가 되었다.' }, fail: { fx: { s: { reputation: -4 } }, r: '옹졸해 보였다.' } }, { t: '무시한다', fx: { stress: 3 }, r: '-' }] });
  J('arts', { id: 'art_fandom', title: '팬덤', cond: (c) => c.P.fame > 25, text: '팬클럽이 생겼다. 팬레터와 선물이 쏟아진다.',
    choices: [{ t: '팬미팅을 연다', fx: { fame: 5, happy: 8, moneyInc: 2 }, r: '팬들과 소중한 시간을 보냈다.' }, { t: '작품으로 보답한다', fx: { s: { cre: 2 } }, run: (c) => { c.P.focus = 'create'; return '창작에 몰두했다.'; } }] });
  J('arts', { id: 'art_plagiarism', title: '표절 시비', p: 0.002, text: '당신의 작품이 다른 작품을 표절했다는 의혹이 제기되었다.',
    choices: [{ t: '창작 과정을 공개한다', check: { stats: ['original', 'trust'], diff: 45 }, ok: { fx: { s: { trust: 3 } }, r: '의혹이 깨끗이 해소되었다.' }, fail: { fx: { fame: -5, s: { reputation: -8 } }, r: '의혹은 완전히 사라지지 않았다.' } }] });
  J('arts', { id: 'art_slump', title: '슬럼프', text: '아무것도 떠오르지 않는다. 백지 앞에서 몇 주째 멈춰 있다.',
    choices: [{ t: '여행을 떠난다', cost: (c) => c.C.gdpc * 0.03, fx: { s: { cre: 3 }, stress: -12 }, r: '낯선 풍경에서 영감을 얻었다.' }, { t: '억지로라도 매일 작업한다', fx: { s: { per: 3, dil: 2 } }, r: '꾸준함이 슬럼프를 이겼다.' }, { t: '잠시 손을 놓는다', fx: { stress: -8, perf: -0.05 }, r: '-' }] });
  J('arts', { id: 'art_contest', title: '공모전', text: '권위 있는 국제 공모전 마감이 다가온다.',
    choices: [{ t: '출품한다', check: (c) => ({ stats: c.job.stats, diff: 52 }), ok: { fx: { fame: 8, moneyInc: 3, prize: '국제 공모전 수상', perf: 0.15 }, r: '대상 수상!' }, fail: { fx: { s: { per: 1 } }, r: '입선에 그쳤다.' } }] });
  J('arts', { id: 'art_collab', title: '협업 제안', text: '다른 분야의 유명 아티스트가 협업을 제안했다.',
    choices: [{ t: '함께한다', fx: { fame: 4, s: { cre: 2, coop: 2 } }, run: (c) => { LU.Rel.meet(c.P, 'partner', { origin: '예술 협업', closeness: 35 }); return '새로운 장르를 개척했다.'; } }, { t: '내 길을 간다', r: '-' }] });
  JID(['journalist', 'broadcaster'], { id: 'news_scoop', title: '특종', text: '권력층의 비리를 입증할 문서를 입수했다. 보도하면 큰 파장이 예상된다.',
    choices: [{ t: '보도한다', check: { stats: ['journal', 'cou', 'intel'], diff: 52 }, ok: { fx: { fame: 12, impact: 5, perf: 0.2, prize: '언론상', world: { legit: -5 } }, r: '특종이 세상을 바꿨다.' }, fail: { fx: { stress: 20, perf: -0.1 }, r: '소송과 압박에 시달렸다.' } }, { t: '더 확인한다', fx: { s: { critical: 2 } }, r: '-' }] });
  JID(['youtuber', 'streamer'], { id: 'creator_hate', title: '악플', text: '최근 영상에 악플이 쏟아지고 있다.',
    choices: [{ t: '정면 돌파 라이브', check: { stats: ['comm', 'wil', 'cha'], diff: 45 }, ok: { fx: { fame: 6 }, r: '구독자가 오히려 늘었다.' }, fail: { fx: { mental: -10, fame: -3 }, r: '상처만 남았다.' } }, { t: '잠시 휴식한다', fx: { stress: -15, fame: -2 }, r: '-' }] });

  // ========== 스포츠 ==========
  J('sports', { id: 'sp_injury', title: '부상', cond: (c) => !!c.job.athlete, text: '경기 중 무릎에서 불길한 소리가 났다.',
    choices: [{ t: '수술과 재활에 전념한다', fx: { body: -15, s: { wil: 3 } }, run: (c) => { LU.Health.contract(c.P, 'injury'); return '긴 재활이 시작되었다.'; } }, { t: '진통제를 맞고 뛴다', oddsF: () => 0.5, ok: { fx: { perf: 0.1, fame: 3 }, r: '투혼의 아이콘이 되었다.' }, fail: { fx: { body: -30, s: { athletic: -8 } }, r: '부상이 악화되었다.' } }] });
  J('sports', { id: 'sp_transfer', title: '이적 제안', cond: (c) => !!c.job.athlete && c.js.level >= 2, text: '해외 명문 구단에서 거액의 이적 제안이 왔다.',
    choices: [{ t: '이적한다', run: (c) => { const d = R.pick(Object.values(c.W.countries).filter(x => x.alive && x.id !== c.P.country && x.gdpc > 20000)); if (d) { const lv = c.js.level, id = c.job.id; LU.Travel.moveTo(c.P, d.id); LU.Career.startJob(c.P, id, { level: lv }); c.P.job.payMult = 1.6; } c.fx({ fame: 6 }); return d ? `${d.name}의 명문 구단으로 이적했다.` : '이적이 무산되었다.'; } }, { t: '고향 팀에 남는다', fx: { s: { trust: 3, reputation: 3 } }, r: '팬들의 영원한 사랑을 받게 되었다.' }] });
  J('sports', { id: 'sp_doping', title: '금지 약물의 유혹', p: 0.002, cond: (c) => !!c.job.athlete, text: '동료가 "절대 안 걸린다"며 경기력 향상 약물을 권한다.',
    choices: [{ t: '거절한다', fx: { s: { trust: 3 }, karma: 3 }, r: '깨끗한 선수로 남았다.' }, { t: '사용한다', oddsF: () => 0.55, ok: { fx: { s: { athletic: 6 }, karma: -6 }, r: '기록이 좋아졌다.' }, fail: { fx: { fame: -15, s: { reputation: -25 } }, run: (c) => { LU.Career.leaveJob(c.P, '도핑 적발로 영구 제명'); return '도핑 검사에 적발되어 선수 생명이 끝났다.'; } } }] });
  J('sports', { id: 'sp_national', title: '국가대표 발탁', cond: (c) => !!c.job.athlete && c.js.level >= 1 && !c.has('nationalTeam'), text: '국가대표팀 소집 명단에 이름이 올랐다!',
    choices: [{ t: '태극마크(국가대표)의 무게를 견딘다', fx: { fame: 8, flag: 'nationalTeam', perf: 0.1, happy: 12 }, r: '국가를 대표하는 선수가 되었다.' }] });
  J('sports', { id: 'sp_retire', title: '은퇴 고민', cond: (c) => !!c.job.athlete && c.age >= 32, text: '몸이 예전 같지 않다. 은퇴를 고민할 때가 왔다.',
    choices: [{ t: '은퇴하고 지도자의 길로', run: (c) => { LU.Career.leaveJob(c.P, '선수 은퇴'); if (c.s('lead') > 35) LU.Career.startJob(c.P, 'sportsCoach', { noColleagues: false }); c.fx({ fame: 3 }); return '선수 생활을 마무리했다.'; } }, { t: '한 시즌만 더', fx: { body: -5 }, r: '마지막 불꽃을 태운다.' }] });
  J('sports', { id: 'sp_sponsor', title: '스폰서 계약', cond: (c) => !!c.job.athlete && c.P.fame > 20, text: '글로벌 스포츠 브랜드가 후원 계약을 제안했다.', choices: [{ t: '계약한다', fx: { moneyInc: 20, fame: 4 }, r: '광고 모델이 되었다.' }] });
  JID('proGamer', { id: 'pg_final', title: '월드 챔피언십 결승', p: 0.004, text: 'e스포츠 월드 챔피언십 결승 무대. 수천만 명이 지켜본다.', choices: [{ t: '승부를 건다', check: { stats: ['react', 'decide', 'foc'], diff: 58 }, ok: { fx: { fame: 15, moneyInc: 15, ach: 'world_champion', record: 'e스포츠 세계 챔피언' }, r: '세계 챔피언!' }, fail: { fx: { fame: 4 }, r: '준우승.' } }] });

  // ========== 기타·일반 직종 ==========
  J(['labor', 'other'], { id: 'lab_customer', title: '진상 손님', cond: (c) => ['retailWorker', 'partTime', 'chef', 'cookAssistant', 'callCenter', 'courier', 'driver'].includes(c.job.id), text: '손님이 말도 안 되는 요구를 하며 소리를 지른다.',
    choices: [{ t: '침착하게 응대한다', check: { stats: ['empathy', 'per', 'comm'], diff: 38 }, ok: { fx: { perf: 0.08, s: { per: 2 } }, r: '손님이 사과하고 돌아갔다.' }, fail: { fx: { stress: 10 }, r: '끝내 본사에 민원이 접수되었다.' } }, { t: '할 말은 한다', fx: { stress: -3, perf: -0.05 }, r: '속은 시원했다.' }] });
  J(['labor', 'other'], { id: 'lab_cert', title: '자격증 도전', text: '자격증을 따면 더 좋은 일자리로 옮길 수 있다.',
    choices: [{ t: '퇴근 후 공부한다', check: { stats: ['lrn', 'dil', 'per'], diff: 40 }, ok: { fx: { perf: 0.1, s: { lrn: 1 } }, run: (c) => { c.P.job.payMult = (c.P.job.payMult || 1) * 1.15; c.job.stats.forEach(k => LU.changeStat(c.P, k, 2, c)); return '합격! 수당이 올랐다.'; } }, fail: { fx: { stress: 5 }, r: '불합격. 다음 회차를 노린다.' } }, { t: '지금으로 충분하다', r: '-' }] });
  J('labor', { id: 'lab_union', title: '노동조합', text: '동료들이 노동 조건 개선을 위한 단체 행동을 준비하고 있다.',
    choices: [{ t: '앞장선다', check: { stats: ['lead', 'persuade', 'cou'], diff: 45 }, ok: { run: (c) => { c.P.job.payMult = (c.P.job.payMult || 1) * 1.1; c.fx({ s: { lead: 2 }, t: { responsib: 2 } }); return '임금 인상을 쟁취했다.'; } }, fail: { fx: { perf: -0.1 }, r: '회사의 눈 밖에 났다.' } }, { t: '조용히 지지한다', r: '-' }] });
  J(['labor', 'other'], { id: 'lab_automation', title: '자동화의 그림자', cond: (c) => c.job.auto > 0.4 && c.tech('automation') > 40, text: (c) => `회사에 ${c.job.name} 업무를 대신할 자동화 기계가 시범 도입되었다.`,
    choices: [{ t: '기계를 다루는 기술을 배운다', fx: { s: { robot: 3, computer: 2, ada: 2 } }, run: (c) => { if (c.tech('robot') > 45 && R.chance(0.4)) { LU.Career.startJob(c.P, 'robotTechnician'); return '로봇 정비사로 직무를 전환했다!'; } return '대체되지 않을 사람이 되기로 했다.'; } }, { t: '불안하다', fx: { stress: 10 }, r: '-' }] });
  JID('teacher', { id: 'tch_student', title: '문제 학생', text: '수업 시간마다 반항하는 학생이 있다. 그런데 그 아이의 눈빛에서 외로움이 보인다.',
    choices: [{ t: '방과 후 따로 이야기한다', check: { stats: ['empathy', 'teach', 'comm'], diff: 42 }, ok: { fx: { karma: 4, perf: 0.12, happy: 8 }, run: (c) => { LU.Rel.meet(c.P, 'mentee', { origin: '제자', closeness: 50, respect: 70, ageDiff: -25 }); return '아이가 마음을 열었다. 평생의 제자가 되었다.'; } }, fail: { fx: { stress: 8 }, r: '아직은 마음을 열지 않는다.' } }, { t: '규칙대로 처리한다', r: '-' }] });
  JID('professor', { id: 'prof_student_success', title: '제자의 성공', p: 0.004, text: '당신이 가르친 제자가 세계적인 연구 성과를 발표했다. 감사의 말에 당신의 이름이 있었다.', choices: [{ t: '자랑스럽다', fx: { happy: 12, fame: 4, s: { reputation: 4 } }, r: '스승으로서 가장 큰 보람이다.' }] });
  JID('chef', { id: 'chef_star', title: '미식 가이드의 방문', p: 0.004, text: '미식 가이드 평가원이 몰래 다녀갔다는 소문이 돌았다.', choices: [{ t: '평소대로 최선을 다한다', check: { stats: ['cook', 'cre', 'dex'], diff: 58 }, ok: { fx: { fame: 12, moneyInc: 10, prize: '미식 가이드 별', perf: 0.2 }, r: '별을 받았다! 예약이 1년 치 밀렸다.' }, fail: { r: '이번에는 아니었다.' } }] });
  JID('pilot', { id: 'pilot_emergency', title: '비상 착륙', p: 0.002, text: '비행 중 엔진 하나가 멈췄다. 승객 300명의 목숨이 당신 손에 달렸다.', choices: [{ t: '비상 착륙을 시도한다', check: { stats: ['pilot', 'decide', 'wil', 'react'], diff: 55 }, ok: { run: (c) => { c.P.rescues += 300; c.fx({ fame: 25, karma: 5 }); LU.Events.startChain('national_hero', { why: '여객기 비상 착륙 성공' }, 1); return '완벽한 비상 착륙! 전원 무사하다.'; } }, fail: { fx: { body: -30, stress: 30 }, r: '거친 착륙으로 부상자가 나왔지만 사망자는 없었다.' } }] });
  JID('police', { id: 'police_case', title: '미제 사건', text: '10년 된 미제 사건의 새로운 단서를 발견했다.', choices: [{ t: '끝까지 추적한다', check: { stats: ['observe', 'reason', 'intel'], diff: 52 }, ok: { fx: { fame: 8, perf: 0.2, s: { reputation: 5 } }, r: '진범을 검거했다!' }, fail: { fx: { stress: 10 }, r: '단서가 끊겼다.' } }] });
  JID('farmer', { id: 'farm_harvest', title: '수확철', p: 0.01, cd: 12, text: (c) => `올해 날씨는 ${R.pick(['풍년이 들 만큼 좋았다', '가뭄이 심했다', '평년 수준이었다'])}.`, choices: [{ t: '수확한다', run: (c) => { const r = R.gauss(1, 0.35) * (0.6 + c.s('agri') / 100); c.P.fin.cash += c.inc * 2 * r; return r > 1.1 ? '풍년! 수입이 크게 늘었다.' : r < 0.8 ? '흉작이었다.' : '평년작이었다.'; } }] });
  JID(['explorer', 'archaeoExplorer'], { id: 'exp_expedition', title: '탐험 계획', text: '아무도 가보지 못한 곳으로의 탐험을 계획한다.',
    choices: [{ t: '극지 탐험', check: { stats: ['survival', 'endur', 'explore'], diff: 55 }, ok: { fx: { fame: 8, s: { survival: 3 } }, run: (c) => { if (R.chance(0.2)) LU.Events.startChain('world_record', {}, 1); return '극점 도달 성공!'; } }, fail: { fx: { body: -20 }, r: '눈보라 속에서 철수했다.' } }, { t: '정글 탐험', check: { stats: ['survival', 'explore', 'observe'], diff: 52 }, ok: { fx: { fame: 6 }, run: (c) => { if (R.chance(0.2)) LU.Events.startChain('new_civilization', {}, R.int(1, 4)); return '미지의 생물과 유적을 발견했다.'; } }, fail: { fx: { body: -15 }, run: (c) => { if (R.chance(0.3)) LU.Health.contract(c.P, 'flu'); return '열병에 걸려 돌아왔다.'; } } }, { t: '심해 탐사', check: { stats: ['ocean', 'cou', 'explore'], diff: 55 }, ok: { fx: { fame: 7, discovery: '심해 신종 생물 발견' }, r: '신종 생물을 발견했다!' }, fail: { fx: { stress: 15 }, r: '장비 고장으로 귀환했다.' } }] });
  JID('religiousLeader', { id: 'rel_crisis', title: '신도의 고민', text: '삶의 의미를 잃었다는 신도가 찾아왔다.', choices: [{ t: '밤새 이야기를 들어준다', fx: { karma: 4, s: { empathy: 2, wis: 2 } }, r: '그는 다시 살아갈 힘을 얻었다.' }] });
  JID('architect', { id: 'arch_landmark', title: '랜드마크 설계 공모', text: '도시의 새 랜드마크 설계 공모가 열렸다.', choices: [{ t: '참가한다', check: { stats: ['arch', 'design', 'cre', 'eng'], diff: 56 }, ok: { fx: { fame: 12, moneyInc: 15, work: '도시 랜드마크 설계', perf: 0.2 }, hist: (c) => `${c.P.name} 설계 랜드마크 준공`, r: '당선! 도시의 스카이라인을 바꾸었다.' }, fail: { r: '2등에 그쳤다.' } }] });
  JID('inventor', { id: 'inv_garage', title: '차고 발명실', p: 0.008, text: '차고를 개조한 작업실에서 오늘도 무언가를 만든다.', choices: [{ t: '새 아이디어에 도전', start: () => ({ chain: 'invention', data: {}, delay: [0, 0] }), r: '번뜩임이 찾아왔다.' }, { t: '기존 발명품을 개선', fx: { s: { eng: 2 } }, r: '-' }] });
  JID('envActivist', { id: 'env_campaign', title: '환경 캠페인', text: '대규모 환경 보호 캠페인을 기획한다.', choices: [{ t: '전국적 캠페인', check: { stats: ['persuade', 'comm', 'orgMgmt'], diff: 50 }, ok: { fx: { fame: 8, impact: 5, tech: { env: 0.5 } }, r: '수십만 명이 동참했다.' }, fail: { r: '관심을 끌지 못했다.' } }] });

  // ========== 정치 지도자 정책 (반복) ==========
  JID('president', { id: 'pres_policy', title: '국정 운영', p: 0.06, cd: 10, text: (c) => `대통령 집무실. ${c.cname}의 경제 성장률 ${c.C.growthLast.toFixed(1)}%, 안정성 ${Math.round(c.C.stability)}, 지지율 ${Math.round(c.P.politics.approval)}%. 올해 국정의 최우선 과제는?`,
    choices: [
      { t: '경제 부양책', fx: { world: { econ: 1.5 }, eco: { cycle: 0.05 }, cnt: { policies: 1 } }, run: (c) => { c.P.politics.approval += 3; return '경기가 살아났다.'; } },
      { t: '교육·과학 투자', fx: { world: { edu: 3, sci: 3 }, tech: { computer: 0.5 }, cnt: { policies: 1 }, impact: 2 }, r: '미래를 위한 투자를 단행했다.' },
      { t: '복지 확대', fx: { world: { stab: 4, health: 2 }, cnt: { policies: 1 } }, run: (c) => { c.P.politics.approval += 4; c.C.gdpc *= 0.995; return '국민의 삶이 나아졌다. 재정 부담은 늘었다.'; } },
      { t: '국방 강화', fx: { world: { mil: 4 }, cnt: { policies: 1 } }, r: '군사력이 강화되었다.' },
      { t: '외교 관계 개선', check: { stats: ['diplomacy', 'diploAb'], diff: 50 }, ok: { run: (c) => { Object.keys(c.C.rel).forEach(k => { c.C.rel[k] = clamp(c.C.rel[k] + 8, -100, 100); if (c.W.countries[k]) c.W.countries[k].rel[c.C.id] = c.C.rel[k]; }); c.fx({ cnt: { policies: 1 }, impact: 3 }); return '주변국과의 관계가 크게 개선되었다.'; } }, fail: { r: '외교 성과가 미미했다.' } },
      { t: '우주 개발', req: (c) => c.tech('space') > 5, reqText: '우주 기술 5 이상', fx: { tech: { space: 1.5 }, cnt: { policies: 1 }, impact: 2 }, run: (c) => { c.C.spaceYear = c.C.spaceYear || c.year; return '국가 우주 프로그램에 대규모 예산을 투입했다.'; } },
      { t: '환경 정책', fx: { tech: { env: 1 }, cnt: { policies: 1 }, impact: 2 }, run: (c) => { c.P.politics.approval += 1; return '탄소 중립 로드맵을 발표했다.'; } },
    ] });
  JID(['mayor', 'governor'], { id: 'local_policy', title: '지역 정책', p: 0.03, cd: 12, text: (c) => `${c.P.city} 지역 예산 집행 방향을 정해야 한다. 현재 지지율 ${Math.round(c.P.politics.approval)}%.`,
    choices: [
      { t: '교통 인프라', fx: { perf: 0.1, cnt: { policies: 1 } }, run: (c) => { c.P.politics.approval += 3; return '새 지하철 노선이 개통되었다.'; } },
      { t: '청년 일자리', fx: { perf: 0.1, cnt: { policies: 1 }, world: { econ: 0.2 } }, run: (c) => { c.P.politics.approval += 2; return '청년 창업 지원 센터가 문을 열었다.'; } },
      { t: '노인 복지', fx: { perf: 0.1, cnt: { policies: 1 }, karma: 2 }, run: (c) => { c.P.politics.approval += 2; return '어르신들의 삶이 나아졌다.'; } },
      { t: '문화·관광', fx: { perf: 0.08, cnt: { policies: 1 } }, run: (c) => { c.P.politics.approval += 2; c.C.culture = clamp(c.C.culture + 0.5, 0, 100); return '지역 축제가 명소가 되었다.'; } },
    ] });
})();
