/* Event helpers + system chains (education, career, health, family, money, politics) */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;

  // ---- shared helpers for event authors ----
  const H = LU.EH = {};
  H.A = (ch, min = 15) => Object.assign({}, ch, { req: (c) => c.age >= min && (!ch.req || ch.req(c)), hideIfLocked: true });
  H.Kid = (t, fx, r, extra = {}) => Object.assign({ t, req: (c) => c.age < 15, hideIfLocked: true, fx, r }, extra);
  H.Jc = (cats, ch) => Object.assign({}, ch, { req: (c) => c.inCat(...[].concat(cats)) && (!ch.req || ch.req(c)), hideIfLocked: true, special: true });
  H.Jid = (ids, ch) => Object.assign({}, ch, { req: (c) => c.isJob(...[].concat(ids)) && (!ch.req || ch.req(c)), hideIfLocked: true, special: true });
  H.cn = (id) => (LU.G.world.countries[id] ? LU.G.world.countries[id].name : '어느 나라');
  H.pick = (arr) => R.pick(arr);
  const { A, Kid, Jc } = H;

  const majorChoices = (c) => {
    const P = c.P;
    return LU.MAJOR_KEYS.filter(m => m !== 'med' && m !== 'mil' && m !== 'cook').map(m => [m, LU.avg(LU.MAJORS[m].stats.map(k => LU.getStat(P, k) + (P.pot[k] || 50) * 0.3))]).sort((a, b) => b[1] - a[1]);
  };
  H.majorChoices = majorChoices;

  // ================= EDUCATION =================
  LU.chain('school_access', { title: '학교에 계속 다닐 수 있을까', cat: 'school' }, {
    s: {
      text: (c) => `집안 형편이 어려워 ${c.d.next === 'middle' ? '중학교' : '고등학교'} 진학이 불투명해졌다. 부모님은 일손이 필요하다고 하신다.`,
      choices: [
        { t: '어떻게든 학교에 다니겠다고 설득한다', check: { stats: ['persuade', 'wil', 'int'], diff: 30 }, ok: { r: '부모님이 허락하셨다. 학업을 계속한다.', fx: { s: { wil: 2 }, t: { ambition: 3 } } }, fail: { r: '결국 학교를 그만두고 일을 돕게 되었다.', fx: { flag: 'leftSchool', s: { endur: 3, str: 2 }, t: { responsib: 4 }, happy: -8 } } },
        { t: '가족을 위해 학업을 접고 일을 돕는다', fx: { flag: 'leftSchool', s: { endur: 3, dil: 3 }, t: { responsib: 6, altruism: 3 }, moneyInc: 2 }, r: '어린 나이에 생계를 돕기 시작했다. 배움에 대한 아쉬움이 남는다.' },
        { t: '장학금을 알아본다', check: { stats: ['int', 'lrn', 'luck'], diff: 38 }, ok: { r: '지역 장학 재단의 도움으로 학교에 계속 다니게 되었다!', fx: { s: { lrn: 2 }, happy: 8 } }, fail: { r: '장학금을 받지 못했다. 학교를 쉬어야 했다.', fx: { flag: 'leftSchool', happy: -6 } } },
      ],
    },
  });

  LU.chain('after_high', { title: '고등학교 졸업 이후', cat: 'school' }, {
    s: {
      text: (c) => `고등학교를 졸업했다. (GPA ${c.P.edu.gpa.toFixed(2)}) 이제 인생의 첫 번째 큰 갈림길이다. 적성 분석에 따르면 ${majorChoices(c).slice(0, 3).map(x => LU.MAJORS[x[0]].name).join(', ')} 분야가 잘 맞을 것 같다.`,
      choices: [
        ...[0, 1, 2].map(i => ({
          t: (c) => `대학 입시: ${LU.MAJORS[majorChoices(c)[i][0]].name} 전공 지원`, oddsF: (c) => LU.Edu.examChance(c.P, 'uni'),
          ok: { run: (c) => { const m = majorChoices(c)[i][0]; LU.Edu.enroll(c.P, 'uni', m); c.fx({ happy: 10 }); return `합격! ${LU.MAJORS[m].name}과 신입생이 되었다.`; } },
          fail: { r: '불합격했다. 재수를 하거나 다른 길을 찾아야 한다. (교육 메뉴에서 다시 지원 가능)', fx: { happy: -10, stress: 10, s: { wil: 1 } } },
        })),
        { t: '의과대학 지원 (최상위 난이도)', req: (c) => LU.statAvg(c.P, ['int', 'lrn', 'mem']) > 45, reqText: '지능·학습·기억 평균 45 이상', oddsF: (c) => LU.Edu.examChance(c.P, 'md'), ok: { run: (c) => { LU.Edu.enroll(c.P, 'md'); c.fx({ happy: 15, fame: 1 }); return '의과대학에 합격했다! 6년간의 긴 여정이 시작된다.'; } }, fail: { r: '의대 입시에서 떨어졌다.', fx: { happy: -12, stress: 12 } } },
        { t: '사관학교 지원', oddsF: (c) => LU.Edu.examChance(c.P, 'milacademy'), ok: { run: (c) => { LU.Edu.enroll(c.P, 'milacademy'); return '사관학교 생도가 되었다. 규율과 훈련의 나날이 시작된다.'; } }, fail: { r: '사관학교 입시에 실패했다.', fx: { happy: -6 } } },
        { t: '바로 취업 전선에 뛰어든다', run: (c) => { c.P.focus = 'work'; c.fx({ t: { independ: 4 } }); return '사회로 나갈 준비를 한다. 직업 메뉴에서 일자리에 지원하자.'; } },
        { t: '직업 훈련 과정에 등록한다', run: (c) => { const best = ['cook', 'design', 'cs', 'mech', 'agri', 'art'].map(m => [m, LU.avg(LU.MAJORS[m].stats.map(k => LU.getStat(c.P, k)))]).sort((a, b) => b[1] - a[1])[0][0]; LU.Edu.enroll(c.P, 'vocational', best); return `${LU.MAJORS[best].name} 직업 훈련 과정을 시작했다.`; } },
        { t: '1년간 세상을 경험하며 방황(갭이어)', fx: { s: { ada: 3, wis: 2, social: 2 }, t: { adventure: 5, curiosity: 3 }, stress: -15, happy: 5 }, r: '정답 없는 1년을 보냈다. 조금은 나를 알게 된 것 같다.' },
      ],
    },
  });

  LU.chain('graduation', { title: '졸업과 새로운 시작', cat: 'school' }, {
    s: {
      text: (c) => `${LU.EDU_PROGRAMS[c.d.type].name}${c.d.field ? ' ' + LU.MAJORS[c.d.field].name : ''} 과정을 마쳤다. 졸업식장에서 앞으로의 길을 생각한다.`,
      choices: [
        { t: '취업에 집중한다', fx: { s: { plan: 1 } }, run: (c) => { c.P.focus = 'work'; return '이력서를 다듬기 시작했다. 직업 메뉴에서 지원할 수 있다.'; } },
        { t: '상위 과정 진학에 도전한다', req: (c) => ['uni', 'master', 'jd'].includes(c.d.type), reqText: '학사 또는 석사 졸업', oddsF: (c) => LU.Edu.examChance(c.P, c.d.type === 'uni' ? 'master' : 'phd'), ok: { run: (c) => { const t = c.d.type === 'uni' ? 'master' : 'phd'; LU.Edu.enroll(c.P, t, c.d.field || c.P.edu.major); return `${LU.EDU_PROGRAMS[t].name}에 합격했다!`; } }, fail: { r: '대학원 입시에 실패했다.', fx: { stress: 8 } } },
        { t: '해외 유학을 떠난다', req: (c) => ['uni', 'master'].includes(c.d.type), reqText: '학사 또는 석사 졸업', oddsF: (c) => LU.Edu.examChance(c.P, c.d.type === 'uni' ? 'master' : 'phd') * 0.8, ok: { run: (c) => { const dest = R.pick(['US', 'GB', 'DE', 'JP', 'FR', 'CA', 'SE', 'AU'].filter(x => x !== c.P.country)); const t = c.d.type === 'uni' ? 'master' : 'phd'; LU.Edu.enroll(c.P, t, c.d.field || c.P.edu.major, { abroad: dest }); return `${H.cn(dest)} 대학원 유학이 결정됐다!`; } }, fail: { r: '유학 심사에서 탈락했다.', fx: { stress: 6 } } },
        { t: '잠시 쉬며 여행한다', fx: { stress: -20, happy: 8, s: { ada: 1 } }, r: '긴 학업을 마치고 숨을 골랐다.' },
      ],
    },
  });

  LU.chain('academic_warning', { title: '학사 경고', cat: 'school' }, {
    s: {
      text: (c) => `성적이 바닥이다. (현재 GPA ${c.P.edu.gpa.toFixed(2)}) 학교에서 학사 경고장이 날아왔다.`,
      choices: [
        { t: '이를 악물고 공부에 매진한다', run: (c) => { c.P.focus = 'study'; c.P.edu.enrolled && (c.P.edu.enrolled.gpa += 0.4); c.fx({ s: { dil: 2, wil: 2 }, stress: 12 }); return '생활 방침을 "공부"로 바꾸고 도서관에 살기 시작했다.'; } },
        { t: '휴학하고 재정비한다', run: (c) => { const en = c.P.edu.enrolled; if (en) { en.paused = true; c.P.flags.onLeave = c.T; } return '휴학계를 냈다. 교육 메뉴에서 복학할 수 있다.'; }, fx: { stress: -15 } },
        { t: '전공을 바꾼다', run: (c) => { const en = c.P.edu.enrolled; const m = majorChoices(c).find(x => x[0] !== (en && en.field)); if (en && m) { en.field = m[0]; en.gpa = 2.6; en.progress = Math.max(0, en.progress - 12); c.P.edu.major = m[0]; } return `${LU.MAJORS[m[0]].name}(으)로 전공을 바꿨다. 1년이 늦어졌지만 마음이 편하다.`; }, fx: { happy: 4 } },
        { t: '학교를 그만둔다', run: (c) => { LU.Edu.drop(c.P, '자퇴'); return '학교를 떠났다. 다른 길이 있을 것이다.'; }, fx: { t: { independ: 5, risk: 3 } } },
      ],
    },
  });

  LU.chain('abroad_return', { title: '유학 이후의 선택', cat: 'school' }, {
    s: {
      text: (c) => `유학 과정을 마쳤다. 고국 ${H.cn(c.d.home)}(으)로 돌아갈 것인가, 이곳에 정착할 것인가?`,
      choices: [
        { t: '고국으로 돌아간다', run: (c) => { LU.Travel.moveTo(c.P, c.d.home, true); return '귀국했다. 해외 경험은 큰 자산이 될 것이다.'; }, fx: { s: { lang: 2 }, rep: 1 } },
        { t: '현지에 정착한다', run: (c) => { c.P.homeCountry = null; return `${c.cname}에서 새로운 삶을 시작하기로 했다.`; }, fx: { s: { ada: 3 }, t: { independ: 3 } } },
      ],
    },
  });

  // ================= CAREER =================
  LU.chain('promotion', { title: '승진 제안', cat: 'career' }, {
    s: {
      cond: (c) => !!c.P.job,
      text: (c) => `${c.job.name}(으)로서의 성과를 인정받아 ${LU.JOB_LEVELS[c.js.level + 1]} 단계로의 승진을 제안받았다. 더 많은 책임과 보상이 따른다.`,
      choices: [
        { t: '기꺼이 수락한다', run: (c) => { LU.Career.promote(c.P); c.fx({ happy: 10, s: { lead: 1 }, rep: 1 }); return `${LU.JOB_LEVELS[c.P.job.level]} 단계로 승진했다!`; } },
        { t: '연봉 협상을 시도한 뒤 수락한다', check: { stats: ['negot', 'persuade'], diff: 50 }, ok: { run: (c) => { LU.Career.promote(c.P); c.P.job.payMult = (c.P.job.payMult || 1) * 1.12; return '협상 성공! 추가 연봉 인상과 함께 승진했다.'; } }, fail: { run: (c) => { LU.Career.promote(c.P); c.P.job.perf -= 0.05; return '협상은 실패했고 분위기가 어색해졌지만 승진은 했다.'; } } },
        { t: '지금 자리가 좋다며 사양한다', fx: { stress: -10, happy: 2 }, run: (c) => { c.P.job.levelStart = c.T; return '승진을 사양했다. 워라밸을 지켰다.'; } },
      ],
    },
  });
  LU.chain('fired', { title: '실직 위기', cat: 'career' }, {
    s: {
      cond: (c) => !!c.P.job,
      text: (c) => c.d.reason === 'layoff' ? `경기 침체로 회사가 대규모 구조조정을 단행했다. ${c.job.name} 자리도 대상이 되었다.` : c.d.reason === 'automation' ? `자동화 기술의 확산으로 ${c.job.name} 업무가 기계로 대체되기 시작했다. 해고 통보를 받았다.` : `계속된 저조한 성과로 회사가 ${c.job.name} 계약 종료를 통보했다.`,
      choices: [
        { t: '받아들이고 재취업을 준비한다', run: (c) => { LU.Career.leaveJob(c.P, c.d.reason === 'perf' ? '해고' : c.d.reason === 'automation' ? '자동화로 인한 실직' : '구조조정'); c.P.focus = 'study'; c.fx({ happy: -12, stress: 15, s: { ada: 2 } }); return '실업자가 되었다. 새로운 기술을 배우며 기회를 노린다.'; } },
        { t: '마지막으로 상사를 설득한다', check: { stats: ['persuade', 'negot', 'reputation'], diff: 58 }, ok: { r: '설득에 성공해 자리를 지켰다. 하지만 기회는 한 번뿐이다.', fx: { perf: 0.15, stress: 10 } }, fail: { run: (c) => { LU.Career.leaveJob(c.P, '해고'); c.fx({ happy: -15, stress: 18 }); return '설득은 통하지 않았다. 짐을 싸야 했다.'; } } },
        { t: '이참에 창업을 결심한다', run: (c) => { LU.Career.leaveJob(c.P, '퇴사 후 창업 준비'); c.fx({ t: { risk: 5, independ: 5 }, flag: 'wantsStartup' }); return '위기를 기회로! 기업 메뉴에서 창업할 수 있다.'; } },
        { t: '부당 해고로 법적 대응한다', req: (c) => c.d.reason !== 'perf', reqText: '구조조정·자동화 해고만', check: { stats: ['law', 'persuade', 'wil'], diff: 50 }, ok: { run: (c) => { const m = LU.Fin.salary(c.P) * 10; LU.Career.leaveJob(c.P, '합의 퇴사'); c.fx({ money: m }); return `소송 끝에 ${LU.fmtMoney(m)}의 합의금을 받았다.`; } }, fail: { run: (c) => { LU.Career.leaveJob(c.P, '해고'); c.fx({ stress: 20, moneyInc: -2 }); return '소송에서 졌다. 비용만 날렸다.'; } } },
      ],
    },
  });

  // ================= HEALTH =================
  LU.chain('disease', { title: '진단', cat: 'health', multi: true }, {
    s: {
      cond: (c) => c.P.hp.diseases.some(d => d.id === c.d.id),
      text: (c) => `${c.d.late ? '몸에 이상을 느껴 병원을 찾았더니, 병이 이미 꽤 진행되어 있었다. ' : ''}진단 결과: ${c.d.name}. 의사는 치료 방법을 설명해 주었다. (치료 성공 가능성은 의료 기술과 국가 의료 수준에 따라 달라진다)`,
      choices: [
        {
          t: '표준 치료를 받는다', cost: (c) => c.C.gdpc * 0.08 * (1.2 - c.C.healthcare / 100), oddsF: (c) => LU.Health.treatChance(c.P, LU.DISEASES[c.d.id]),
          ok: { run: (c) => { const d = c.P.hp.diseases.find(x => x.id === c.d.id); if (d) { d.treated = true; d.sev *= 0.5; } c.fx({ happy: 5 }); return '치료가 효과를 보이고 있다. 꾸준히 관리하면 좋아질 것이다.'; } },
          fail: { run: (c) => { const d = c.P.hp.diseases.find(x => x.id === c.d.id); if (d) { d.treated = true; d.sev *= 0.85; } c.fx({ stress: 10, body: -5 }); return '치료 반응이 기대보다 약하다. 장기전이 될 것 같다.'; } },
        },
        {
          t: '최첨단·실험적 치료에 도전한다', cost: (c) => c.C.gdpc * 0.6, oddsF: (c) => clamp(LU.Health.treatChance(c.P, LU.DISEASES[c.d.id]) + 0.2, 0, 0.97),
          ok: { run: (c) => { LU.Health.cure(c.P, c.d.id, c); c.fx({ happy: 15 }); return '기적 같은 치료 효과! 병이 사라졌다.'; } },
          fail: { run: (c) => { const d = c.P.hp.diseases.find(x => x.id === c.d.id); if (d) { d.treated = true; d.sev = clamp(d.sev + 5, 0, 100); } c.fx({ body: -10, stress: 15 }); return '실험적 치료가 부작용을 일으켰다.'; } },
        },
        { t: '생활 습관을 바꾸고 스스로 관리한다', run: (c) => { c.P.hp.care = clamp(c.P.hp.care + 25, 0, 100); c.P.lifestyle = c.P.lifestyle === 'luxury' ? 'comfy' : c.P.lifestyle; const d = c.P.hp.diseases.find(x => x.id === c.d.id); if (d && !LU.DISEASES[d.id].lethal) d.treated = true; c.fx({ s: { sel: 3, health: 1 } }); return '식단과 운동, 수면을 바꿨다. 건강 관리 수준이 크게 올랐다.'; } },
        { t: '치료를 거부한다', fx: { t: { risk: 3 }, stress: 5 }, r: '치료를 받지 않기로 했다. 병의 진행을 지켜볼 수밖에 없다.' },
      ],
    },
  });

  // ================= FAMILY =================
  LU.chain('parent_death', { title: '부모님과의 이별', cat: 'family', multi: true }, {
    s: {
      text: (c) => { const r = c.P.rels.find(x => x.id === c.d.rid); return `${r ? r.role + ' ' + r.name : '부모님'}께서 세상을 떠나셨다. 함께한 시간들이 주마등처럼 스친다.`; },
      run0: null,
      choices: [
        { t: '정성을 다해 장례를 치른다', cost: (c) => c.C.gdpc * 0.15, fx: { family: { closeness: 8 }, t: { responsib: 3 }, happy: -5 }, run: (c) => H.inherit(c, 1), r: '' },
        { t: '유산 문제를 차분히 정리한다', run: (c) => H.inherit(c, 1.0), fx: { s: { law: 1, finance: 1 } } },
        { t: '형제자매와 유산 분배를 두고 다툰다', req: (c) => c.P.rels.some(r => r.type === 'sibling' && r.alive), reqText: '형제자매 필요', check: { stats: ['negot', 'law', 'persuade'], diff: 50 }, ok: { run: (c) => H.inherit(c, 1.6), fx: { family: { closeness: -20, conflict: 30 } } }, fail: { run: (c) => H.inherit(c, 0.6), fx: { family: { closeness: -25, conflict: 40 }, stress: 15 } } },
        { t: '유산의 일부를 부모님 이름으로 기부한다', run: (c) => H.inherit(c, 0.5), fx: { karma: 5, s: { reputation: 3 }, fame: 2, t: { altruism: 5 } } },
      ],
    },
  });
  H.inherit = (c, mult) => {
    const P = c.P, hh = P.household;
    const parentsAlive = P.rels.filter(r => r.type === 'parent' && r.alive && r.status !== 'absent').length;
    const sibs = P.rels.filter(r => r.type === 'sibling' && r.alive).length;
    const portion = parentsAlive > 0 ? 0.35 : 1;
    const estate = Math.max(0, hh.wealth) * portion;
    hh.wealth -= estate;
    const share = estate / (sibs + 1) * mult;
    c.fx({ money: share });
    if (share > 1e7) { LU.tl(`대규모 유산 ${LU.fmtMoney(share)}을(를) 상속받았다.`, 'money'); }
    return share > 100 ? `${LU.fmtMoney(share)}의 유산을 상속받았다.` : '남겨진 재산은 거의 없었다. 남은 것은 추억뿐이다.';
  };
  LU.chain('spouse_death', { title: '배우자의 죽음', cat: 'family' }, {
    s: {
      text: (c) => { const r = c.P.rels.find(x => x.id === c.d.rid); return `평생의 동반자 ${r ? r.name : ''}이(가) 먼저 세상을 떠났다. 집 안의 모든 것이 그 사람을 떠올리게 한다.`; },
      choices: [
        { t: '슬픔을 견디며 자녀들과 의지한다', fx: { family: { closeness: 10 }, happy: -15, s: { wil: 2 } }, r: '가족이 서로의 버팀목이 되었다.' },
        { t: '일에 몰두하며 잊으려 한다', fx: { perf: 0.1, stress: 15, happy: -10 }, r: '일에 파묻혀 지냈다. 슬픔은 사라지지 않았다.' },
        { t: '상담을 받으며 천천히 회복한다', cost: (c) => c.C.gdpc * 0.03, fx: { mental: 12, stress: -12, s: { wis: 2 } }, r: '상실을 받아들이는 법을 배웠다.' },
      ],
    },
  });
  LU.chain('child_birth', { title: '새 생명의 탄생', cat: 'family' }, {
    s: {
      cond: (c) => !!c.spouse(),
      text: () => '가족에게 새 생명이 찾아왔다! 아기가 건강하게 태어났다.',
      choices: [
        { t: '육아에 전념한다 (일·학업 소홀)', run: (c) => { const k = LU.Family.newChild(c.P, c.spouse()); k.closeness = 90; c.P.focus = 'family'; c.fx({ spouse: { closeness: 10 }, perf: -0.1, happy: 10 }); return `${k.name}이(가) 태어났다. 생활 방침을 "가족과 시간"으로 바꿨다.`; } },
        { t: '일과 육아의 균형을 잡는다', run: (c) => { const k = LU.Family.newChild(c.P, c.spouse()); c.fx({ stress: 8, spouse: { closeness: 5 } }); return `${k.name}이(가) 태어났다. 바쁘지만 행복한 날들이다.`; } },
        { t: '배우자에게 육아를 맡기고 일에 집중한다', run: (c) => { const k = LU.Family.newChild(c.P, c.spouse()); k.closeness = 50; c.fx({ spouse: { closeness: -8, conflict: 10 }, perf: 0.05 }); return `${k.name}이(가) 태어났다. 아이의 첫 순간들을 많이 놓치고 있다.`; } },
      ],
    },
  });
  LU.chain('divorce_crisis', { title: '흔들리는 결혼', cat: 'family' }, {
    s: {
      cond: (c) => !!c.spouse(),
      text: (c) => `${c.spouse().name}와(과)의 갈등이 극에 달했다. 대화는 끊겼고 서로를 원망한다.`,
      choices: [
        { t: '부부 상담을 받는다', cost: (c) => c.C.gdpc * 0.02, check: { stats: ['empathy', 'comm', 'mediate'], diff: 45 }, ok: { fx: { spouse: { closeness: 25, conflict: -40, trust: 10 }, happy: 8 }, r: '진심을 나누며 관계를 회복했다.' }, fail: { fx: { spouse: { conflict: 10 } }, r: '상담도 큰 도움이 되지 않았다.' } },
        { t: '이혼한다', run: (c) => { LU.Family.divorce(c.P, c.spouse()); return '이혼 서류에 도장을 찍었다. 재산이 분할되었다.'; } },
        { t: '아이들을 위해 참고 산다', fx: { stress: 15, happy: -8, t: { responsib: 3 } }, r: '겉으로는 평온한 가정을 유지했다.' },
      ],
    },
  });

  // ================= MONEY =================
  LU.chain('debt_crisis', { title: '빚더미', cat: 'money' }, {
    s: {
      text: (c) => `더 이상 빚을 감당할 수 없다. 총 부채 ${LU.fmtMoney(LU.Fin.debt(c.P))}. 독촉 전화가 끊이지 않는다.`,
      choices: [
        { t: '개인 파산을 신청한다', run: (c) => { c.P.fin.loans = []; c.P.fin.props = c.P.fin.props.slice(0, 0); c.P.fin.missed = 0; c.P.fin.cash = 0; c.P.fin.bank = 0; c.P.fin.fund = 0; c.P.fin.holdings = {}; c.P.lifestyle = 'frugal'; c.fx({ flag: 'bankrupt', s: { reputation: -10, trust: -5 }, stress: -20, happy: -10 }); c.P.counts.bankrupt = (c.P.counts.bankrupt || 0) + 1; LU.tl('개인 파산을 신청했다.', 'money'); return '모든 재산을 잃었지만 빚에서 해방되었다. 다시 시작이다.'; } },
        { t: '채무 조정을 협상한다', check: { stats: ['negot', 'finance', 'persuade'], diff: 48 }, ok: { run: (c) => { c.P.fin.loans.forEach(l => { l.principal *= 0.6; l.rate *= 0.6; l.payment *= 0.5; }); c.P.fin.missed = 0; return '채무 조정에 성공했다. 숨통이 트였다.'; } }, fail: { fx: { stress: 15 }, r: '협상은 결렬되었다.' } },
        { t: '가족에게 도움을 청한다', req: (c) => c.P.rels.some(r => r.fam && r.alive && r.wealth > c.C.gdpc), reqText: '여유 있는 가족 필요', run: (c) => { const r = c.P.rels.filter(r => r.fam && r.alive).sort((a, b) => b.wealth - a.wealth)[0]; const m = Math.min(r.wealth * 0.4, LU.Fin.debt(c.P)); c.fx({ money: m }); r.wealth -= m; LU.Rel.mod(r, { dependence: 15, respect: -10 }); c.P.fin.missed = 0; return `${r.name}이(가) ${LU.fmtMoney(m)}를 도와주었다.`; } },
      ],
    },
  });

  LU.chain('travel_encounter', { title: '여행지에서 생긴 일', cat: 'travel' }, {
    s: {
      text: (c) => `${H.cn(c.d.cid)} 여행 중 뜻밖의 일이 벌어졌다. ${R.pick(['길을 잃은 노인을 도와드렸더니 현지 유력 인사였다.', '현지 시장에서 흥미로운 사업 아이템을 발견했다.', '지갑을 도둑맞았다.', '우연히 들른 박물관에서 오래된 유물에 매료되었다.'])}`,
      choices: [
        { t: '인연을 소중히 이어간다', run: (c) => { LU.Rel.meet(c.P, 'friend', { origin: '여행지', closeness: 45, country: c.d.cid, culture: LU.G.world.countries[c.d.cid].names }); return '국경을 넘는 우정이 생겼다.'; }, fx: { s: { lang: 1, social: 1 } } },
        { t: '사업 아이디어를 메모한다', fx: { s: { mgmt: 1, cre: 2 }, flag: 'bizIdea' }, r: '언젠가 써먹을 아이디어를 얻었다.' },
        { t: '다음 일정으로 이동한다', fx: { s: { ada: 1 } }, r: '여행은 계속된다.' },
      ],
    },
  });

  // ================= BUSINESS (non-major) =================
  LU.chain('startup', { title: '창업 초기', cat: 'business' }, {
    s: {
      cond: (c) => !!LU.Biz.mainCompany(c.P),
      text: (c) => `${LU.Biz.mainCompany(c.P).name}의 첫 고객을 확보해야 한다. 자금은 빠르게 줄어들고 있다.`,
      choices: [
        { t: '직접 발로 뛰며 영업한다', check: { stats: ['persuade', 'social', 'per'], diff: 45 }, ok: { fx: { company: { shareMul: 2.5, rep: 5 }, s: { persuade: 1 } }, r: '첫 대형 고객 계약 성공!', next: ['compete', [6, 14]] }, fail: { fx: { company: { rep: -2 }, stress: 10 }, r: '문전박대의 연속이었다.', next: ['compete', [6, 14]] } },
        { t: '제품 완성도에 집중한다', check: { stats: ['eng', 'prog', 'design', 'cre'], diff: 45 }, ok: { fx: { company: { tech: 8 } }, r: '제품의 기술력이 크게 향상됐다.', next: ['compete', [6, 14]] }, fail: { fx: { company: { cash: -1e4 } }, r: '개발이 지연되고 있다.', next: ['compete', [6, 14]] } },
        { t: '지인 네트워크로 초기 투자를 받는다', check: { stats: ['social', 'trust', 'persuade'], diff: 42 }, ok: { run: (c) => { const co = LU.Biz.mainCompany(c.P); const m = c.C.gdpc * 2; co.cash += m; co.ownerPct *= 0.9; return `엔젤 투자 ${LU.fmtMoney(m)} 유치 (지분 10% 양도)`; }, next: ['compete', [6, 14]] }, fail: { r: '아직 투자할 사람이 없었다.', next: ['compete', [6, 14]] } },
      ],
    },
    compete: {
      cond: (c) => !!LU.Biz.mainCompany(c.P),
      text: (c) => { const co = LU.Biz.mainCompany(c.P); return `${co.name}과(와) 비슷한 서비스를 내세운 경쟁 기업이 등장했다. 대기업 자본을 등에 업었다는 소문이다.`; },
      choices: [
        { t: '가격 경쟁으로 맞선다', fx: { company: { shareMul: 1.3, cash: (c) => -c.C.gdpc * 0.5 } }, r: '출혈 경쟁이 시작되었다.' },
        { t: '틈새 시장에 집중한다', check: { stats: ['mgmt', 'analysis', 'marketing'], diff: 50 }, ok: { fx: { company: { shareMul: 1.6, rep: 4 } }, r: '확고한 고객층을 만들었다.' }, fail: { fx: { company: { shareMul: 0.8 } }, r: '시장이 생각보다 작았다.' } },
        { t: '경쟁사와 협력을 제안한다', check: { stats: ['negot', 'diploAb'], diff: 55 }, ok: { fx: { company: { shareMul: 1.4, tech: 3 } }, r: '전략적 제휴가 성사됐다.' }, fail: { r: '경쟁사가 제안을 거절했다.' } },
      ],
    },
  });
  LU.chain('company_crisis', { title: '경영 위기', cat: 'business', multi: true }, {
    s: {
      cond: (c) => { const co = LU.G.world.companies.find(x => x.id === c.d.cid); return co && co.status === 'active' && co.player; },
      text: (c) => { const co = LU.G.world.companies.find(x => x.id === c.d.cid); return `${co.name}의 부채가 ${LU.fmtMoney(co.debt)}에 달했다. 은행은 상환을 요구하고 직원들은 동요한다.`; },
      choices: [
        { t: '대규모 구조조정을 단행한다', run: (c) => { const co = LU.G.world.companies.find(x => x.id === c.d.cid); co.employees = Math.max(1, Math.round(co.employees * 0.6)); co.rdBudget *= 0.5; co.mktBudget *= 0.5; co.reputation -= 8; c.fx({ stress: 15 }); return '인력 40%를 감축했다. 비용은 줄었지만 회사 분위기는 침체됐다.'; } },
        { t: '사재를 털어 회사를 살린다', run: (c) => { const co = LU.G.world.companies.find(x => x.id === c.d.cid); const m = Math.min(LU.Fin.liquid(c.P), co.debt); c.P.fin.cash -= Math.min(c.P.fin.cash, m); c.P.fin.bank -= Math.max(0, m - c.P.fin.cash); co.debt -= m; c.fx({ t: { responsib: 5 } }); return `개인 자금 ${LU.fmtMoney(m)}로 빚을 갚았다.`; } },
        { t: '회사를 매각한다', run: (c) => { const co = LU.G.world.companies.find(x => x.id === c.d.cid); co.valuation = Math.max(1e4, co.valuation - co.debt); return LU.Biz.act(c.P, co, 'sell').msg; } },
        { t: '파산을 선언한다', run: (c) => { const co = LU.G.world.companies.find(x => x.id === c.d.cid); LU.World.bankrupt(co, '경영 악화'); c.P.companies = c.P.companies.filter(id => id !== co.id); c.P.flags.bizFail = c.T; c.P.counts.bizFails = (c.P.counts.bizFails || 0) + 1; if (c.P.job && ['entrepreneur', 'startupFounder'].includes(c.P.job.id)) LU.Career.leaveJob(c.P, '파산'); c.fx({ happy: -20, stress: 20, s: { reputation: -5, wis: 3 } }); return '회사가 문을 닫았다. 실패는 쓰라렸지만 많은 것을 배웠다.'; } },
      ],
    },
  });

  // ================= POLITICS (system) =================
  LU.chain('campaign', { title: '선거 운동', cat: 'politics', multi: true }, {
    s: {
      text: (c) => `${LU.Politics.OFFICES[c.d.office].name} 선거일이 다가온다. 현재 예상 득표 우위 확률 ${Math.round(LU.Politics.voteShare(c.P, c.d.office) * 100)}%. 마지막 선거 전략을 정해야 한다.`,
      choices: [
        { t: '정책 중심 캠페인', oddsF: (c) => LU.Politics.voteShare(c.P, c.d.office, (LU.statAvg(c.P, ['int', 'politics', 'econ']) - 50) * 0.3), ok: { run: (c) => H.winOffice(c) }, fail: { run: (c) => H.loseOffice(c) } },
        { t: '대규모 미디어 광고 (선거 자금 투입)', cost: (c) => c.d.cost, oddsF: (c) => LU.Politics.voteShare(c.P, c.d.office, 12), ok: { run: (c) => H.winOffice(c) }, fail: { run: (c) => H.loseOffice(c) } },
        { t: '발로 뛰는 풀뿌리 유세', oddsF: (c) => LU.Politics.voteShare(c.P, c.d.office, (LU.statAvg(c.P, ['endur', 'social', 'empathy']) - 50) * 0.35), ok: { run: (c) => H.winOffice(c), fx: { s: { social: 2 } } }, fail: { run: (c) => H.loseOffice(c) } },
        { t: '상대 후보 약점 공략 (네거티브)', oddsF: (c) => LU.Politics.voteShare(c.P, c.d.office, 8), ok: { run: (c) => H.winOffice(c), fx: { s: { reputation: -6, trust: -4 } } }, fail: { run: (c) => H.loseOffice(c), fx: { s: { reputation: -10 } } } },
      ],
    },
  });
  H.winOffice = (c) => {
    delete c.P.flags.campaigning;
    LU.Politics.takeOffice(c.P, c.d.office);
    c.fx({ happy: 20, fame: 8 });
    LU.tl(`${LU.Politics.OFFICES[c.d.office].name} 선거에서 당선되었다!`, 'politics');
    return `당선! ${LU.Politics.OFFICES[c.d.office].name}(으)로 취임했다.`;
  };
  H.loseOffice = (c) => {
    delete c.P.flags.campaigning; c.P.politics.losses++;
    c.fx({ happy: -12, stress: 10, s: { wil: 1 } });
    LU.tl(`${LU.Politics.OFFICES[c.d.office].name} 선거에서 낙선했다.`, 'politics');
    return '낙선했다. 정치의 벽은 높았다.';
  };
  LU.chain('term_end', { title: '임기 만료', cat: 'politics' }, {
    s: {
      cond: (c) => c.P.job && LU.JOB[c.P.job.id].office === c.d.office,
      text: (c) => `${LU.Politics.OFFICES[c.d.office].name} 임기가 끝나간다. 현재 지지율 ${Math.round(c.P.politics.approval)}%.`,
      choices: [
        { t: '재선에 도전한다', req: (c) => { const O = LU.Politics.OFFICES[c.d.office]; return !O.maxTerms || (c.P.politics.terms[c.d.office] || 0) < O.maxTerms; }, reqText: '연임 제한', oddsF: (c) => clamp(c.P.politics.approval / 100 * 0.6 + LU.Politics.voteShare(c.P, c.d.office) * 0.4, 0.05, 0.95), ok: { run: (c) => { const O = LU.Politics.OFFICES[c.d.office]; c.P.politics.termEnd = c.T + O.term; c.P.politics.terms[c.d.office]++; c.P.politics.wins++; LU.tl(`${O.name} 재선 성공`, 'politics'); if (c.d.office === 'president') LU.hist(`${c.P.name} 대통령 재선`, 'politics', true); c.fx({ fame: 5, happy: 10 }); return '재선에 성공했다!'; } }, fail: { run: (c) => { LU.Career.leaveJob(c.P, '재선 실패'); c.P.politics.losses++; c.fx({ happy: -10 }); return '재선에 실패하고 자리에서 물러났다.'; } } },
        { t: '명예롭게 퇴임한다', run: (c) => { LU.Career.leaveJob(c.P, '임기 만료'); c.fx({ s: { reputation: 3 }, stress: -20 }); return '임기를 마치고 물러났다.'; } },
      ],
    },
  });
  LU.chain('cabinet_reshuffle', { title: '개각', cat: 'politics' }, {
    s: {
      cond: (c) => c.isJob('minister'),
      text: () => '대통령이 개각을 단행한다는 소식이다. 장관직 유지 여부가 불투명하다.',
      choices: [
        { t: '성과를 내세워 유임을 요청한다', check: { stats: ['politics', 'persuade', 'reputation'], diff: 55 }, ok: { r: '유임이 결정되었다.', fx: { perf: 0.1 } }, fail: { run: (c) => { LU.Career.leaveJob(c.P, '개각으로 교체'); return '장관직에서 교체되었다.'; } } },
        { t: '스스로 사임한다', run: (c) => { LU.Career.leaveJob(c.P, '사임'); c.fx({ s: { reputation: 2 } }); return '자진 사임했다.'; } },
      ],
    },
  });
  LU.chain('national_election', { title: '국가 선거', cat: 'politics' }, {
    s: {
      cond: (c) => c.age >= 18,
      text: (c) => `${c.cname} 전국 선거가 치러졌다. ${c.d.party}${c.d.change ? '이(가) 정권 교체에 성공했다' : '이(가) 재집권했다'}. 투표소로 향하는 시민들의 표정이 다양하다.`,
      choices: [
        { t: '투표에 참여했다', fx: { t: { responsib: 1 }, cnt: { votes: 1 } }, r: '한 표의 힘을 믿는다.' },
        { t: '선거 운동을 도왔다', fx: { s: { politics: 1.5, persuade: 1 }, cnt: { votes: 1 } }, run: (c) => { if (!c.P.politics.party && R.chance(0.5)) LU.Politics.joinParty(c.P, c.d.party); return '정치에 한 걸음 가까워졌다.'; } },
        { t: '정치에 관심 없다', fx: { stress: -1 }, r: '별다른 관심 없이 하루를 보냈다.' },
      ],
    },
  });
})();
