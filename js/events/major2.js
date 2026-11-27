/* Major events 25–50 and trigger events that start player-driven major chains */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;
  const { A, Kid, Jc, Jid, cn } = LU.EH;
  const coOf = (c) => LU.G.world.companies.find(x => x.id === c.d.cid) || LU.Biz.mainCompany(c.P);

  // ---------------- 25. 세계적인 기업 창업 (유니콘) ----------------
  LU.chain('unicorn', { title: '유니콘 기업', major: 25, majorName: '세계적인 기업 창업', cat: 'business', rarity: 'rare' }, {
    s: {
      cond: (c) => { const co = coOf(c); return co && co.player && co.status === 'active'; },
      text: (c) => { const co = coOf(c); return `${co.name}의 기업가치가 ${LU.fmtMoney(co.valuation)}를 돌파했다! 언론은 당신을 '올해의 창업가'로 선정했다. 이제 다음 단계를 결정할 때다.`; },
      choices: [
        { t: '공격적으로 글로벌 확장한다', check: { stats: ['mgmt', 'lead', 'decide', 'risk'], diff: 58 }, ok: { run: (c) => { const co = coOf(c); co.share *= 1.8; co.overseas.push(...LU.R.sample(Object.keys(c.W.countries).filter(k => k !== co.country && !co.overseas.includes(k)), 3)); c.fx({ fame: 15, impact: 5 }); return '세계 3개국에 동시 진출했다.'; }, next: ['rival', [8, 20]] }, fail: { run: (c) => { const co = coOf(c); co.cash -= co.valuation * 0.1; return '무리한 확장으로 막대한 손실이 났다.'; }, next: ['rival', [8, 20]] } },
        { t: '기업 공개(IPO)를 준비한다', run: (c) => { const co = coOf(c); const r = LU.Biz.act(c.P, co, 'ipo'); return r.msg; }, next: ['rival', [8, 20]] },
        { t: '거대 기업의 인수 제안을 받아들인다', run: (c) => { const co = coOf(c); co.valuation *= 1.4; const r = LU.Biz.act(c.P, co, 'sell'); c.fx({ fame: 10 }); return r.msg + ' 엑시트에 성공했다.'; } },
      ],
    },
    rival: {
      cond: (c) => { const co = coOf(c); return co && co.player && co.status === 'active'; },
      text: (c) => { const co = coOf(c); const rv = c.W.companies.filter(x => x.industry === co.industry && x.status === 'active' && !x.player).sort((a, b) => b.valuation - a.valuation)[0]; return `업계 1위 ${rv ? rv.name : '거대 기업'}이(가) ${co.name}을(를) 견제하기 시작했다. 가격 인하, 인재 빼가기, 특허 소송까지.`; },
      choices: [
        { t: '기술력으로 정면 승부한다', check: { stats: ['eng', 'prog', 'research', 'cre'], diff: 55 }, ok: { fx: { company: { tech: 10, shareMul: 1.4 } }, r: '혁신적인 기술로 시장을 압도했다.' }, fail: { fx: { company: { shareMul: 0.8 } }, r: '기술 격차를 좁히지 못했다.' } },
        { t: '특허 소송에 맞대응한다', check: { stats: ['law', 'negot', 'wil'], diff: 52 }, ok: { fx: { company: { cash: (c) => coOf(c).valuation * 0.05, rep: 5 } }, r: '소송에서 이겼다. 오히려 배상금을 받아냈다.' }, fail: { fx: { company: { cash: (c) => -coOf(c).valuation * 0.08 } }, r: '소송에서 졌다.' } },
        { t: '전략적 제휴를 맺는다', fx: { company: { shareMul: 1.15, rep: 3 }, s: { negot: 2 } }, r: '적과의 동침. 시장이 안정되었다.' },
      ],
    },
  });

  // ---------------- 26. 기업의 세계적 성장 ----------------
  LU.chain('global_company', { title: '세계 최고의 기업', major: 26, majorName: '기업의 세계적 성장', cat: 'business', rarity: 'veryRare' }, {
    s: {
      cond: (c) => { const co = coOf(c); return co && co.player && co.status === 'active'; },
      text: (c) => { const co = coOf(c); return `${co.name}의 기업가치가 ${LU.fmtMoney(co.valuation)}에 도달했다. 세계 산업의 지형이 당신의 회사를 중심으로 재편되고 있다. 막대한 영향력에는 막대한 책임이 따른다.`; },
      choices: [
        { t: '산업 전체를 재편하는 신사업에 투자한다', fx: { company: { tech: 15, shareMul: 1.2 }, impact: 15, fame: 15 }, run: (c) => { const co = coOf(c); c.W.tech[LU.INDUSTRIES[co.industry].tech] = clamp(c.W.tech[LU.INDUSTRIES[co.industry].tech] + 4, 0, 100); LU.hist(`${co.name}, ${LU.INDUSTRIES[co.industry].name} 산업 패러다임 전환 주도`, 'business', true); return '산업의 미래를 직접 설계했다.'; } },
        { t: '재단을 세워 사회에 환원한다', run: (c) => { const co = coOf(c); const m = co.valuation * co.ownerPct / 100 * 0.1; co.ownerPct *= 0.9; c.fx({ karma: 15, fame: 12, impact: 12, s: { reputation: 10 } }); LU.hist(`${c.P.name}, ${LU.fmtMoney(m)} 규모 공익 재단 설립`, 'society', true); c.P.counts.donated = (c.P.counts.donated || 0) + m; return `${LU.fmtMoney(m)} 규모의 재단을 설립했다.`; } },
        { t: '정치적 영향력을 키운다', fx: { s: { politics: 4 }, fame: 8, karma: -3 }, r: '각국 정부가 당신의 의견에 귀를 기울인다.' },
      ],
    },
  });

  // ---------------- 27. 대규모 범죄 사건 연루 ----------------
  LU.chain('crime_case', { title: '거대한 사건에 휘말리다', major: 27, majorName: '대규모 범죄 사건 연루', cat: 'crime' }, {
    s: {
      text: (c) => R.pick([`회사 내부에서 수천억 원대 회계 부정의 흔적을 발견했다. 윗선이 연루된 것 같다.`, `우연히 대규모 금융 사기 조직의 거래 현장을 목격했다.`, `누군가 당신 명의를 도용해 대형 사기 사건에 연루시켰다. 수사기관의 연락이 왔다.`]),
      choices: [
        { t: '수사기관에 적극 협조한다', check: { stats: ['cou', 'trust', 'comm'], diff: 45 }, ok: { run: (c) => { c.d.coop = true; c.fx({ s: { reputation: 3 }, t: { responsib: 4 } }); return '핵심 증언자가 되었다.'; }, next: ['trial', [6, 14]] }, fail: { run: (c) => { c.d.coop = true; c.fx({ stress: 15 }); return '협조했지만 오히려 의심을 받았다.'; }, next: ['trial', [6, 14]] } },
        { t: '내부 고발자가 된다', check: { stats: ['cou', 'wil', 'law'], diff: 52 }, ok: { run: (c) => { c.d.whistle = true; c.fx({ fame: 12, s: { reputation: 8 }, karma: 6 }); return '언론이 당신의 고발을 대서특필했다.'; }, next: ['trial', [6, 14]] }, fail: { run: (c) => { c.d.whistle = true; if (c.P.job) LU.Career.leaveJob(c.P, '내부 고발 후 보복성 해고'); c.fx({ stress: 25 }); return '보복성 해고를 당했다.'; }, next: ['trial', [6, 14]] } },
        { t: '변호사를 선임해 방어한다', cost: (c) => c.C.gdpc * 0.4, fx: { s: { law: 2 } }, run: (c) => { c.d.lawyer = true; return '유능한 변호인단을 꾸렸다.'; }, next: ['trial', [6, 14]] },
        { t: '모른 척 침묵한다', fx: { stress: 12, karma: -3 }, run: (c) => { c.d.silent = true; return '양심이 편치 않다.'; }, next: ['trial', [8, 20]] },
      ],
    },
    trial: {
      text: () => '사건이 법정에 섰다. 세간의 관심이 쏠린 재판이다.',
      choices: [{
        t: '판결을 기다린다', run: (c) => {
          if (c.d.whistle || c.d.coop) { c.fx({ fame: 8, s: { reputation: 5 }, impact: 3 }); if (R.chance(0.3)) LU.Events.startChain('national_hero', { why: '거대 비리 고발' }, 4); return '정의가 승리했다. 당신의 용기가 사회를 바꿨다.'; }
          if (c.d.lawyer) return R.chance(0.75) ? '무혐의 판결을 받았다.' : (c.fx({ moneyInc: -10, s: { reputation: -6 } }), '일부 책임이 인정되어 벌금을 냈다.');
          if (R.chance(0.3)) { c.fx({ s: { reputation: -10 }, stress: 20 }); return '침묵했던 사실이 드러나 비난을 받았다.'; }
          return '사건은 당신과 무관하게 종결되었다.';
        },
      }],
    },
  });

  // ---------------- 28. 세계적인 정치 지도자 ----------------
  LU.chain('world_leader', { title: '세계의 지도자', major: 28, majorName: '세계적인 정치 지도자로 성장', cat: 'politics', rarity: 'rare' }, {
    s: {
      cond: (c) => c.isJob('president', 'minister', 'lawmaker', 'intlOrgStaff', 'diplomat'),
      text: (c) => `${c.P.name}의 리더십이 국경을 넘어 주목받고 있다. 세계 정상 회의에서 기조 연설을 해 달라는 요청이 왔다.`,
      choices: [
        { t: '인류 공동 과제를 제안한다', check: { stats: ['diplomacy', 'persuade', 'lead', 'wis'], diff: 62 }, ok: { run: (c) => { c.fx({ fame: 25, impact: 20, ach: 'world_leader' }); Object.values(c.W.countries).forEach(x => Object.keys(x.rel).forEach(k => (x.rel[k] = clamp(x.rel[k] + 3, -100, 100)))); LU.hist(`${c.P.name}, 세계 정상 회의 주도 — 국제 협력의 새 시대`, 'politics', true); return '연설은 세계를 감동시켰다. 국제 협력의 새 장이 열렸다.'; } }, fail: { fx: { fame: 8 }, r: '좋은 연설이었지만 세계를 움직이진 못했다.' } },
        { t: '자국의 이익을 강하게 대변한다', fx: { world: { approval: 6 }, fame: 10 }, r: '국내 지지율이 치솟았다.' },
      ],
    },
  });

  // ---------------- 29. 국제적 협상 참여 ----------------
  LU.chain('intl_negotiation', { title: '국제 협상', major: 29, majorName: '국제적 협상 참여', cat: 'diplomacy' }, {
    s: {
      text: (c) => `${c.cname} 대표단의 일원으로 ${R.pick(['통상 협정', '군축 협상', '기후 협약', '난민 문제', '우주 자원 분할', '해양 경계'])} 협상 테이블에 앉았다. 상대국 대표단의 표정이 굳어 있다.`,
      choices: [
        { t: '상호 이익을 강조한다', check: { stats: ['negot', 'diploAb', 'empathy'], diff: 55 }, ok: { fx: { fame: 8, impact: 6, perf: 0.15, world: { econ: 0.5 } }, r: '윈윈 합의를 이끌어냈다.' }, fail: { fx: { stress: 10 }, r: '협상은 평행선을 달렸다.' } },
        { t: '강하게 압박한다', check: { stats: ['negot', 'cou', 'intel'], diff: 58 }, ok: { fx: { fame: 10, world: { econ: 1, approval: 3 } }, r: '유리한 조건을 따냈다.' }, fail: { fx: { s: { reputation: -4 } }, r: '상대가 협상장을 떠났다.' } },
        { t: '시간을 끌며 정보를 모은다', fx: { s: { intel: 2, jud: 2 } }, r: '다음 라운드를 기약했다.' },
      ],
    },
  });

  // ---------------- 30. 세계적 스포츠 대회 우승 / 39. 세계 기록 ----------------
  LU.chain('sports_championship', { title: '세계 선수권', major: 30, majorName: '세계적 스포츠 대회 우승', cat: 'sports', rarity: 'uncommon' }, {
    s: {
      cond: (c) => !!c.job && c.job.athlete,
      text: (c) => `${c.job.name}로서 세계 최고 무대인 ${R.pick(['올림픽', '세계 선수권 대회', '월드컵', '그랜드슬램', '세계 챔피언십'])} 출전권을 따냈다. 남은 시간은 몇 달.`,
      choices: [
        { t: '극한의 훈련을 소화한다', fx: { s: { athletic: 3, sports: 3, endur: 2 }, stress: 15, body: -3 }, run: (c) => { c.d.prep = 12; if (R.chance(0.15)) { LU.Health.contract(c.P, 'injury'); c.d.prep = -10; return '훈련 중 부상을 입었다!'; } return '몸이 최상의 상태다.'; }, next: ['final', [3, 6]] },
        { t: '멘탈 관리에 집중한다', fx: { s: { wil: 3, foc: 3 }, stress: -10 }, run: (c) => { c.d.prep = 8; return '흔들리지 않는 마음을 만들었다.'; }, next: ['final', [3, 6]] },
        { t: '전략 분석에 몰두한다', fx: { s: { analysis: 2, decide: 2 } }, run: (c) => { c.d.prep = 6; return '상대의 약점을 파악했다.'; }, next: ['final', [3, 6]] },
      ],
    },
    final: {
      text: () => '결승전. 관중의 함성이 경기장을 뒤흔든다. 지금까지의 모든 땀방울이 이 순간을 위한 것이었다.',
      choices: [{
        t: '모든 것을 쏟아붓는다', oddsF: (c) => clamp(LU.chanceOf(c.P, ['athletic', 'sports', 'wil', 'react'], 62, 0.25) + (c.d.prep || 0) / 100, 0.04, 0.9),
        ok: { run: (c) => { c.fx({ fame: 25, money: c.inc * 30, ach: 'world_champion', record: `${c.job.name} 세계 대회 우승` }); c.P.counts.titles = (c.P.counts.titles || 0) + 1; LU.hist(`${c.P.name}, ${c.job.name} 세계 대회 우승`, 'sports', true); LU.World.addNews(`${c.cname}의 ${c.P.name}, 세계 정상에 오르다`, 'sports', true); if (R.chance(0.3)) LU.Events.startChain('world_record', {}, R.int(1, 2)); return '우승! 시상대 꼭대기에서 국가가 울려 퍼진다.'; } },
        fail: { fx: { fame: 6, s: { wil: 2 } }, r: '아쉽게 준우승에 그쳤다. 다음을 기약한다.' },
      }],
    },
  });
  LU.chain('world_record', { title: '세계 기록 도전', major: 39, majorName: '세계적 기록 달성', cat: 'sports', rarity: 'rare' }, {
    s: {
      text: (c) => (c.job && c.job.athlete ? `현재 컨디션이라면 ${c.job.name} 세계 기록 경신도 가능해 보인다.` : `${R.pick(['최고령 단독 대양 횡단', '최장 시간 무호흡 잠수', '최단 시간 7대륙 최고봉 등정', '가장 많은 언어로 동시통역'])} 세계 기록에 도전해 볼 기회가 생겼다.`),
      choices: [
        { t: '기록에 도전한다', check: { stats: ['athletic', 'endur', 'wil', 'explore'], diff: 64, luck: 0.3 }, ok: { run: (c) => { c.fx({ fame: 20, ach: 'world_record', record: '세계 신기록 수립' }); LU.hist(`${c.P.name}, 세계 신기록 수립`, 'sports', true); return '세계 신기록! 기록판에 당신의 이름이 새겨졌다.'; } }, fail: { fx: { fame: 3, s: { per: 2 } }, r: '기록에 아깝게 미치지 못했다.' } },
        { t: '무리하지 않는다', r: '다음 기회를 노린다.' },
      ],
    },
  });

  // ---------------- 31. 세계적인 예술 작품 ----------------
  LU.chain('masterpiece', { title: '필생의 역작', major: 31, majorName: '세계적인 예술 작품 제작', cat: 'arts', rarity: 'uncommon' }, {
    s: {
      text: () => '오래도록 머릿속을 맴돌던 이미지가 마침내 형태를 갖추기 시작했다. 이것은 단순한 작품이 아니다. 내 인생 전체를 담을 작품이다.',
      choices: [
        { t: '모든 것을 걸고 작업에 몰두한다', fx: { s: { art: 3, music: 2, writing: 2, cre: 3 }, stress: 15 }, run: (c) => { c.d.q = 15; c.P.focus = 'create'; return '세상과 단절한 채 작업실에 틀어박혔다.'; }, next: ['release', [8, 24]] },
        { t: '일상과 병행하며 천천히 완성한다', fx: { s: { cre: 2 } }, run: (c) => { c.d.q = 5; return '조금씩, 그러나 꾸준히.'; }, next: ['release', [18, 36]] },
      ],
    },
    release: {
      text: () => '작품이 세상에 공개되었다. 비평가들과 대중의 반응이 쏟아진다.',
      choices: [{
        t: '반응을 기다린다', oddsF: (c) => clamp(LU.chanceOf(c.P, ['art', 'cre', 'original', 'music', 'writing'], 60, 0.3) + (c.d.q || 0) / 100, 0.05, 0.92),
        ok: { run: (c) => { const kind = R.pick(['소설', '교향곡', '회화', '영화', '조각', '시집', '앨범']); c.fx({ fame: 30, impact: 10, money: c.inc * R.float(20, 120), ach: 'masterpiece', work: `세계적 걸작 ${kind}` }); LU.hist(`${c.P.name}의 ${kind}, 시대의 걸작으로 평가받다`, 'culture', true); LU.World.addNews(`${c.P.name}의 신작 ${kind}, 전 세계적 신드롬`, 'culture', true); return `걸작이다! ${kind}은(는) 전 세계 수천만 명의 마음을 움직였다.`; } },
        fail: { fx: { fame: 4, work: '역작 (평단의 냉담한 반응)', s: { wil: 2 } }, r: '세상은 아직 이 작품을 이해하지 못했다. 언젠가 재평가될지도 모른다.' },
      }],
    },
  });

  // ---------------- 32. 대규모 구조 활동 / 37. 국가적 영웅 ----------------
  LU.chain('rescue', { title: '구조 현장', major: 32, majorName: '대규모 구조 활동 참여', cat: 'hero', multi: true }, {
    s: {
      text: (c) => `${c.d.why || '대형 사고'} 현장. 무너진 잔해 아래에서 구조를 기다리는 목소리가 들린다. 2차 붕괴 위험이 있다.`,
      choices: [
        { t: '위험을 무릅쓰고 뛰어든다', check: { stats: ['cou', 'str', 'survival', 'react'], diff: 50 }, ok: { run: (c) => { const n = R.int(3, 60); c.P.rescues += n; c.fx({ fame: 8 + n / 5, karma: 8, s: { cou: 3 } }); if (c.P.rescues >= 30 && R.chance(0.6)) LU.Events.startChain('national_hero', { why: '대규모 구조 활동' }, R.int(2, 6)); return `${n}명을 구해냈다.`; } }, fail: { fx: { body: -25, stress: 25 }, r: '구조 도중 부상을 입었다. 다행히 동료들이 당신을 구했다.' } },
        { t: '구조 인력을 조직하고 지휘한다', check: { stats: ['lead', 'orgMgmt', 'decide'], diff: 50 }, ok: { run: (c) => { const n = R.int(10, 120); c.P.rescues += n; c.fx({ fame: 10, karma: 6, s: { lead: 3 } }); if (n > 50) LU.Events.startChain('national_hero', { why: '구조 작전 지휘' }, R.int(2, 6)); return `체계적인 지휘로 ${n}명이 구조되었다.`; } }, fail: { fx: { stress: 15 }, r: '지휘 체계가 혼란스러웠다.' } },
        { t: '부상자 응급 처치를 돕는다', fx: { s: { med: 2, nursing: 2 }, karma: 4, cnt: { saved: 10 } }, run: (c) => { c.P.rescues += R.int(1, 8); return '응급 처치로 생명을 지켰다.'; } },
      ],
    },
  });
  LU.chain('national_hero', { title: '국가적 영웅', major: 37, majorName: '국가적 영웅으로 인정', cat: 'hero', rarity: 'rare' }, {
    s: {
      text: (c) => `${c.d.why || '헌신적인 행동'}의 공로로 국가가 당신에게 최고 훈장을 수여하기로 했다. 국민들이 당신을 '영웅'이라 부른다.`,
      choices: [
        { t: '훈장을 받고 감사를 전한다', fx: { fame: 25, impact: 8, s: { reputation: 10 }, ach: 'national_hero', flag: 'hero', prize: '국가 최고 훈장' }, hist: (c) => `${c.P.name}, 국가적 영웅으로 훈장 수훈 (${c.d.why || ''})`, r: '무대 위에서 떨리는 목소리로 소감을 말했다.' },
        { t: '"영웅은 따로 있다"며 겸손히 사양한다', fx: { fame: 18, s: { reputation: 14, trust: 5 }, karma: 4, ach: 'national_hero', flag: 'hero' }, r: '당신의 겸손함이 더 큰 감동을 주었다.' },
        A({ t: '정계 진출 제안을 받아들인다', fx: { fame: 20, ach: 'national_hero', flag: 'hero', s: { politics: 5 } }, run: (c) => { const C = c.C; if (!c.P.politics.party && C.parties.length) LU.Politics.joinParty(c.P, C.parties[0].name); return '영웅에서 정치인으로. 새로운 길이 열렸다. (정치 메뉴에서 출마 가능)'; } }),
      ],
    },
  });

  // ---------------- 33. 역사적인 인물과 만남 ----------------
  LU.chain('historic_figure', { title: '역사적 인물과의 만남', major: 33, majorName: '역사적인 인물과 만남', cat: 'social', rarity: 'uncommon' }, {
    s: {
      cond: (c) => c.W.npcs.some(n => n.alive && n.fame > 65 && !n.metPlayer),
      text: (c) => { if (!c.d.nid) { const n = R.pick(c.W.npcs.filter(n => n.alive && n.fame > 65 && !n.metPlayer)); c.d.nid = n.id; } const n = c.W.npcs.find(x => x.id === c.d.nid); return `우연한 자리에서 세계적인 ${n.title} ${n.name}을(를) 만났다. (${n.achievements.slice(-2).join(', ') || '세계적 명성'}) 그가 당신에게 관심을 보인다.`; },
      choices: [
        { t: '인생에 대한 조언을 구한다', run: (c) => { const n = c.W.npcs.find(x => x.id === c.d.nid); n.metPlayer = true; LU.Rel.meet(c.P, 'mentor', { name: n.name, gender: n.gender, birthT: n.birthT, npcId: n.id, closeness: 35, respect: 80, influence: 80, origin: '특별한 만남', country: n.country }); c.fx({ s: { wis: 4, jud: 2 }, t: { ambition: 3 } }); return `${n.name}의 한마디가 인생의 방향을 바꿨다.`; } },
        { t: '협업을 제안한다', check: { stats: ['persuade', 'cha', 'comm'], diff: 58 }, ok: { run: (c) => { const n = c.W.npcs.find(x => x.id === c.d.nid); n.metPlayer = true; LU.Rel.meet(c.P, 'famous', { name: n.name, gender: n.gender, birthT: n.birthT, npcId: n.id, closeness: 45, respect: 70, cooperation: 60, origin: '협업', country: n.country }); c.fx({ fame: 12, impact: 3 }); return `${n.name}와(과) 함께 프로젝트를 시작했다! 세상이 주목한다.`; } }, fail: { run: (c) => { const n = c.W.npcs.find(x => x.id === c.d.nid); n.metPlayer = true; return '정중히 거절당했다. 그래도 연락처는 받았다.'; } } },
        { t: '기념사진만 찍는다', run: (c) => { const n = c.W.npcs.find(x => x.id === c.d.nid); n.metPlayer = true; c.fx({ happy: 6 }); return '평생 간직할 사진이 생겼다.'; } },
      ],
    },
  });

  // ---------------- 34. 세계적인 유명인 ----------------
  LU.chain('celebrity', { title: '세계적 유명인', major: 34, majorName: '세계적인 유명인으로 성장', cat: 'fame', rarity: 'uncommon' }, {
    s: {
      text: (c) => `당신의 이름이 전 세계 검색어 1위에 올랐다. 명성 ${Math.round(c.P.fame)}. 거리에서 사람들이 알아보고, 광고 제안이 쏟아진다.`,
      choices: [
        { t: '명성을 활용해 브랜드를 만든다', fx: { money: (c) => c.inc * 40, fame: 8, s: { marketing: 3 } }, r: '당신의 이름이 하나의 브랜드가 되었다.', next: ['scandal', [12, 36]] },
        { t: '사회적 메시지를 전한다', fx: { impact: 8, karma: 4, s: { reputation: 5 } }, r: '수억 명이 당신의 메시지를 들었다.', next: ['scandal', [18, 48]] },
        { t: '사생활을 지키며 조용히 지낸다', fx: { stress: -10, fame: -5 }, r: '유명세와 거리를 두었다.' },
      ],
    },
    scandal: {
      text: () => '한 매체가 당신의 과거를 파헤친 기사를 냈다. 사실과 거짓이 뒤섞인 루머가 순식간에 퍼진다.',
      choices: [
        { t: '정면으로 해명한다', check: { stats: ['comm', 'trust', 'persuade'], diff: 52 }, ok: { fx: { s: { trust: 4 } }, r: '진솔한 해명에 여론이 돌아섰다.' }, fail: { fx: { fame: -10, s: { reputation: -8 }, stress: 20 }, r: '해명이 오히려 불씨를 키웠다.' } },
        { t: '법적 대응한다', cost: (c) => c.inc * 5, fx: { s: { law: 1 } }, r: '언론사가 정정 보도를 냈다.' },
        { t: '침묵하며 시간이 해결하길 기다린다', fx: { stress: 15, fame: -4 }, r: '폭풍은 지나갔다.' },
      ],
    },
  });

  // ---------------- 35. 초대형 복권 당첨 (real odds) / 36. 거대한 유산 ----------------
  LU.chain('lottery', { title: '복권 1등 당첨', major: 35, majorName: '초대형 복권 당첨', cat: 'money', rarity: 'legendary' }, {
    s: {
      text: (c) => `번호를 몇 번이고 다시 확인했다. 틀림없다. 1등이다. 당첨금 ${LU.fmtMoney(c.d.prize)}. (1등 확률: ${LU.fmtOdds(c.d.odds || 1 / 8145060)})`,
      choices: [
        { t: '아무에게도 알리지 않고 익명으로 수령한다', run: (c) => { c.fx({ money: c.d.prize * 0.67, ach: 'lottery' }); c.d.anon = true; return `세후 ${LU.fmtMoney(c.d.prize * 0.67)}를 수령했다. 아무도 모른다.`; }, next: ['after', [18, 40]] },
        { t: '가족과 기쁨을 나눈다', run: (c) => { c.fx({ money: c.d.prize * 0.55, family: { closeness: 15 }, happy: 20, ach: 'lottery' }); c.P.rels.filter(r => r.fam && r.alive).forEach(r => (r.wealth += c.d.prize * 0.12 / 4)); return '가족에게 큰 선물을 했다.'; }, next: ['after', [18, 40]] },
        { t: '절반을 기부한다', run: (c) => { c.fx({ money: c.d.prize * 0.33, karma: 15, fame: 15, s: { reputation: 10 }, ach: 'lottery' }); c.P.counts.donated = (c.P.counts.donated || 0) + c.d.prize * 0.33; LU.hist(`${c.P.name}, 복권 당첨금 절반 기부`, 'society', true); return '세상이 당신의 선행에 감동했다.'; }, next: ['after', [18, 40]] },
      ],
    },
    after: {
      text: () => '당첨 이후 수년이 흘렀다. 갑작스러운 부는 인생을 어떻게 바꾸었을까.',
      choices: [{ t: '돌아본다', run: (c) => { const nw = LU.Fin.netWorth(c.P); if (nw < c.d.prize * 0.1) { c.fx({ happy: -10, s: { wis: 3 } }); return '당첨금 대부분이 사라졌다. 돈이 행복을 보장하지 않는다는 걸 배웠다.'; } c.fx({ happy: 5 }); return '부를 지혜롭게 지켜냈다.'; } }],
    },
  });
  LU.chain('inheritance', { title: '거대한 유산', major: 36, majorName: '거대한 유산 상속', cat: 'money', rarity: 'extreme' }, {
    s: {
      text: (c) => `변호사로부터 연락이 왔다. 얼굴도 모르는 먼 친척이 세상을 떠나며 전 재산 ${LU.fmtMoney(c.d.amount)}을(를) 당신에게 남겼다고 한다.`,
      choices: [
        { t: '유산을 상속받는다', run: (c) => { c.fx({ money: c.d.amount * 0.6, ach: 'inheritance' }); LU.tl(`먼 친척으로부터 ${LU.fmtMoney(c.d.amount)} 상속`, 'money'); return `상속세를 내고 ${LU.fmtMoney(c.d.amount * 0.6)}를 받았다.`; }, next: ['dispute', [4, 12]] },
        { t: '상속을 포기한다', fx: { t: { independ: 5 }, s: { wis: 2 } }, r: '내 힘으로 살겠다고 결심했다.' },
        { t: '전액을 공익 재단에 기부한다', fx: { karma: 20, fame: 20, impact: 10, ach: 'inheritance' }, run: (c) => { c.P.counts.donated = (c.P.counts.donated || 0) + c.d.amount; LU.hist(`${c.P.name}, 상속 재산 ${LU.fmtMoney(c.d.amount)} 전액 기부`, 'society', true); return '세상은 당신을 잊지 않을 것이다.'; } },
      ],
    },
    dispute: {
      text: () => '다른 친척들이 유언장의 효력을 문제 삼아 소송을 제기했다.',
      choices: [
        { t: '법정에서 싸운다', check: { stats: ['law', 'negot', 'wil'], diff: 50 }, ok: { r: '유산을 지켜냈다.' }, fail: { fx: { moneyPct: -15 }, r: '재산 일부를 나눠야 했다.' } },
        { t: '합의로 나눈다', fx: { moneyPct: -8, stress: -10 }, r: '평화를 돈으로 샀다.' },
      ],
    },
  });

  // ---------------- 38. 국제적인 과학상 ----------------
  LU.chain('science_prize', { title: '국제 과학상', major: 38, majorName: '국제적인 과학상 수상', cat: 'science', rarity: 'rare' }, {
    s: {
      text: () => '새벽 5시, 스웨덴에서 걸려온 전화. "축하드립니다. 올해 국제 최고 과학상 수상자로 선정되셨습니다."',
      choices: [
        { t: '감격의 눈물을 흘린다', run: (c) => { const young = c.age < 40; c.fx({ fame: 35, impact: 15, money: c.inc * 50, ach: young ? ['science_prize', 'youngest_prize'] : 'science_prize', prize: '국제 최고 과학상' }); LU.hist(`${c.P.name}, 국제 최고 과학상 수상${young ? ' (최연소급)' : ''}`, 'science', true); LU.World.addNews(`${c.cname}의 ${c.P.name}, 국제 최고 과학상 수상`, 'science', true); return `수상 연설에서 동료들과 가족에게 감사를 전했다.${young ? ' 역대 최연소급 수상자다!' : ''}`; } },
        { t: '상금 전액을 후학 양성에 기부한다', run: (c) => { c.fx({ fame: 38, impact: 18, karma: 8, ach: 'science_prize', prize: '국제 최고 과학상' }); LU.hist(`${c.P.name}, 국제 과학상 수상·상금 전액 기부`, 'science', true); return '상금으로 장학 재단을 만들었다.'; } },
      ],
    },
  });

  // ---------------- 40. 대규모 산업 변화 / 41. 세계적 기술 혁명 ----------------
  LU.chain('industry_shift', { title: '산업 대전환', major: 40, majorName: '대규모 산업 변화', cat: 'economy' }, {
    s: {
      cond: (c) => c.age >= 16,
      text: (c) => `자동화 수준이 ${Math.round(c.W.tech.automation)}에 도달하면서 산업 구조가 송두리째 바뀌고 있다. 수많은 일자리가 사라지고 새로운 일자리가 생긴다.${c.job && c.job.auto > 0.4 ? ` 당신의 직업(${c.job.name})도 위험군에 속한다.` : ''}`,
      choices: [
        { t: '새로운 기술을 배운다 (재교육)', fx: { s: { computer: 3, ai: 2, ada: 3, robot: 2 } }, run: (c) => { c.P.focus = 'study'; return '평생 교육 과정에 등록했다.'; } },
        { t: '신산업으로 이직을 준비한다', fx: { s: { ada: 2 }, t: { risk: 3 } }, r: '새로운 산업의 문을 두드린다.' },
        { t: '자동화 관련 주식에 투자한다', run: (c) => { const amt = c.P.fin.bank * 0.3; c.P.fin.bank -= amt; c.P.fin.fund += amt * R.float(0.9, 1.6) / c.W.eco.stock; return `${LU.fmtMoney(amt)}를 투자했다.`; } },
        Jc('politics', { t: '전환기 노동자 보호 정책을 추진한다', check: { stats: ['politics', 'econ', 'persuade'], diff: 55 }, ok: { fx: { impact: 8, world: { stab: 3 }, fame: 6 }, r: '정책이 통과되어 수많은 사람이 재교육 기회를 얻었다.' }, fail: { r: '법안이 부결되었다.' } }),
      ],
    },
  });
  LU.chain('tech_revolution', { title: '기술 혁명', major: 41, majorName: '세계적 기술 혁명', cat: 'tech' }, {
    s: {
      cond: (c) => c.age >= 14,
      text: (c) => `${LU.TECHS[c.d.field].name} 분야에서 '${LU.TECHS[c.d.field].ms[c.d.ms]}' 단계가 현실이 되었다. 세상이 빠르게 변하고 있다.`,
      choices: [
        { t: '신기술을 적극적으로 배운다', run: (c) => { const st = { ai: 'ai', semi: 'semi', robot: 'robot', space: 'space', energy: 'energy', medical: 'med', biotech: 'genetics', aviation: 'aero', telecom: 'computer', materials: 'material', computer: 'computer', env: 'energy', transport: 'eng', automation: 'robot' }[c.d.field]; c.fx({ s: { [st]: 4, ada: 2 } }); return '시대의 흐름에 올라탔다.'; } },
        { t: '관련 분야로 창업을 구상한다', fx: { flag: 'wantsStartup', s: { cre: 2, mgmt: 1 } }, r: '새로운 기회가 보인다.' },
        Jc('science', { t: '후속 연구에 뛰어든다', fx: { s: { research: 3 }, perf: 0.1 }, run: (c) => { if (R.chance(0.15)) LU.Events.startChain('breakthrough', {}, R.int(6, 18)); return '연구의 최전선에 섰다.'; } }),
        { t: '변화가 두렵다', fx: { stress: 6, t: { caution: 3 } }, r: '모든 게 너무 빠르다.' },
      ],
    },
  });

  // ---------------- 42. 국제 우주 경쟁 ----------------
  LU.chain('space_race', { title: '우주 경쟁', major: 42, majorName: '국제적인 우주 경쟁', cat: 'space' }, {
    s: {
      cond: (c) => c.age >= 10,
      text: (c) => `${cn(c.d.country)}의 대형 우주 계획 발표로 국제 우주 경쟁이 가열되고 있다. 각국이 앞다퉈 우주 예산을 늘린다.`,
      choices: [
        { t: '우주에 대한 꿈을 키운다', fx: { t: { curiosity: 4, adventure: 3 }, s: { astro: 2 } }, r: '언젠가 저 하늘 너머로.' },
        Jc('science', { t: '우주 프로젝트에 지원한다', fx: { s: { space: 3 } }, start: () => ({ chain: 'space_project', data: {}, delay: [3, 12] }), r: '프로젝트 공모에 지원서를 냈다.' }),
        A({ t: '우주 기업 주식에 투자한다', run: (c) => { const sp = c.W.companies.filter(x => x.industry === 'space' && x.status === 'active' && x.public); if (!sp.length) return '투자할 상장 우주 기업이 없다.'; const co = R.pick(sp); const amt = Math.min(c.P.fin.bank * 0.15, c.inc * 10); if (amt <= 0) return '여유 자금이 없다.'; c.P.fin.bank -= amt; c.P.fin.holdings[co.id] = (c.P.fin.holdings[co.id] || 0) + amt / LU.Fin.sharePrice(co); return `${co.name} 주식에 ${LU.fmtMoney(amt)} 투자했다.`; } }),
      ],
    },
  });

  // ---------------- 43. 국제 협약 / 44. 이민 / 45. 개혁 / 46. 환경 / 49. 사회 변화 ----------------
  LU.chain('treaty', { title: '국제 협약', major: 43, majorName: '국제 협약 체결', cat: 'diplomacy' }, {
    s: {
      cond: (c) => c.age >= 14,
      text: (c) => `세계 주요국들이 '${c.d.topic}' 국제 협약에 서명했다. 각국의 이행 의무가 생겼다.`,
      choices: [
        Jc('politics', { t: '협약 이행 법안을 주도한다', check: { stats: ['law', 'politics', 'diplomacy'], diff: 52 }, ok: { fx: { impact: 6, fame: 5, world: { stab: 1 } }, r: '국내 이행 법안이 통과되었다.' }, fail: { r: '이해관계 충돌로 법안이 표류했다.' } }),
        Jc('business', { t: '협약에 맞춰 사업 모델을 바꾼다', fx: { company: { rep: 5 }, s: { ada: 2 } }, r: '규제를 기회로 바꿨다.' }),
        { t: '뉴스로 접한다', fx: { s: { diplomacy: 0.5 } }, r: '세계가 조금 더 가까워졌다.' },
      ],
    },
  });
  LU.chain('migration', { title: '대규모 인구 이동', major: 44, majorName: '대규모 이민 및 인구 변화', cat: 'society' }, {
    s: {
      cond: (c) => c.age >= 12,
      text: (c) => `${cn(c.d.from)}에서 ${cn(c.d.to)}(으)로 수백만 명이 이주하고 있다. 사회 곳곳에서 갈등과 기회가 동시에 생겨난다.`,
      choices: [
        { t: '이주민 정착을 돕는다', fx: { karma: 4, s: { empathy: 2, lang: 2 }, t: { altruism: 3 } }, run: (c) => { LU.Rel.meet(c.P, 'friend', { origin: '이주민 지원 센터', culture: LU.G.world.countries[c.d.from] ? LU.G.world.countries[c.d.from].names : 'english', closeness: 40 }); return '새 친구가 생겼다.'; } },
        Jc('business', { t: '새로운 노동력과 시장을 활용한다', fx: { company: { emp: 20, shareMul: 1.05 } }, r: '사업이 성장했다.' }),
        A({ t: '나도 새로운 나라로 떠나볼까 고민한다', fx: { t: { adventure: 4 } }, r: '세계 메뉴에서 이주할 수 있다.' }),
        { t: '변화를 지켜본다', r: '사회가 변하고 있다.' },
      ],
    },
  });
  LU.chain('reform', { title: '국가 개혁', major: 45, majorName: '국가적 개혁', cat: 'politics' }, {
    s: {
      cond: (c) => c.age >= 14,
      text: (c) => `${c.cname} 정부가 ${R.pick(['교육', '세제', '연금', '사법', '행정', '노동'])} 분야의 대대적 개혁안을 발표했다. 찬반 논쟁이 뜨겁다.`,
      choices: [
        A({ t: '개혁을 지지한다', fx: { world: { approval: 1, stab: 1 }, t: { optimism: 2 } }, r: '변화를 응원했다.' }),
        A({ t: '개혁에 반대한다', fx: { world: { approval: -1 }, t: { caution: 2 } }, r: '신중론을 폈다.' }),
        Jid(['policyResearcher', 'polResearcher', 'economist', 'politician', 'lawmaker', 'minister', 'civilServant'], { t: '개혁안 설계에 참여한다', check: { stats: ['politics', 'analysis', 'law', 'econ'], diff: 55 }, ok: { fx: { impact: 8, fame: 6, world: { stab: 4, econ: 1 } }, hist: (c) => `${c.P.name}, ${c.cname} 국가 개혁안 설계`, r: '당신의 설계가 개혁의 뼈대가 되었다.' }, fail: { r: '의견이 받아들여지지 않았다.' } }),
        Jid('president', { t: '대통령으로서 개혁을 진두지휘한다', check: { stats: ['lead', 'politics', 'persuade'], diff: 58 }, ok: { fx: { impact: 12, fame: 10, world: { stab: 6, econ: 1.5, approval: 5 }, cnt: { reforms: 1 } }, hist: (c) => `${c.P.name} 대통령, 국가 개혁 완수`, r: '역사에 남을 개혁을 완수했다.' }, fail: { fx: { world: { approval: -8 } }, r: '개혁은 반발에 부딪혀 좌초했다.' } }),
      ],
    },
  });
  LU.chain('env_change', { title: '지구 환경 변화', major: 46, majorName: '세계적 환경 변화', cat: 'env' }, {
    s: {
      cond: (c) => c.age >= 12,
      text: (c) => `세계 환경 보고서: ${c.d.ev}. 과학자들은 지금이 행동할 마지막 기회라고 말한다.`,
      choices: [
        { t: '생활 방식을 바꾼다', fx: { t: { responsib: 3 }, s: { sel: 1 }, karma: 2 }, r: '일회용품을 끊고 대중교통을 탔다.' },
        A({ t: '환경 운동에 나선다', fx: { fame: 3, s: { persuade: 2 }, impact: 2, t: { altruism: 3 } }, r: '거리에서 목소리를 냈다.' }),
        Jc('science', { t: '기후 기술 연구에 참여한다', fx: { tech: { env: 1 }, s: { research: 2 }, impact: 3 }, r: '해결책을 찾기 위해 연구한다.' }),
        A({ t: '녹색 산업에 투자한다', run: (c) => { const amt = c.P.fin.bank * 0.1; c.P.fin.bank -= amt; c.P.fin.fund += amt * R.float(0.9, 1.4) / c.W.eco.stock; return '친환경 펀드에 투자했다.'; } }),
      ],
    },
  });
  LU.chain('social_change', { title: '사회의 변화', major: 49, majorName: '대규모 사회 변화', cat: 'society' }, {
    s: {
      cond: (c) => c.age >= 12,
      text: (c) => `사회가 빠르게 바뀌고 있다: ${c.d.ev}. 사람들의 일하는 방식, 사는 방식이 달라진다.`,
      choices: [
        { t: '변화를 선도한다', fx: { s: { ada: 3, lead: 1 }, t: { creativeT: 2 } }, r: '새로운 흐름의 앞에 섰다.' },
        { t: '천천히 적응한다', fx: { s: { ada: 1 } }, r: '변화에 맞춰 살아간다.' },
        { t: '전통을 지키려 한다', fx: { t: { caution: 3, realism: 2 } }, r: '변하지 않는 가치를 지킨다.' },
      ],
    },
  });

  // ---------------- 47. 인류 역사상 최초의 업적 ----------------
  LU.chain('humanity_first', { title: '인류 최초', major: 47, majorName: '인류 역사상 최초의 업적', cat: 'legend', rarity: 'legendary', multi: true }, {
    s: {
      text: (c) => `"${c.d.what}" — 인류 역사상 최초의 순간을 당신이 만들었다. 전 세계 수십억 명이 이 장면을 지켜봤다.`,
      choices: [
        { t: '"이것은 인류 모두의 업적입니다"', fx: { s: { reputation: 10 }, karma: 5, ach: 'humanity_first' }, r: '당신의 말은 교과서에 실렸다.' },
        { t: '가족에게 이 순간을 바친다', fx: { family: { closeness: 15 }, ach: 'humanity_first', happy: 15 }, r: '가족들이 화면 앞에서 울고 웃었다.' },
        { t: '다음 도전을 이야기한다', fx: { t: { ambition: 5 }, ach: 'humanity_first', fame: 5 }, r: '멈추지 않는 인간의 꿈을 상징하게 되었다.' },
      ],
    },
  });

  // ---------------- 48. 새로운 문명 발견 ----------------
  LU.chain('new_civilization', { title: '잊힌 문명', major: 48, majorName: '새로운 문명 발견', cat: 'explore', rarity: 'veryRare' }, {
    s: {
      text: () => '정글 깊은 곳, 위성 사진에 기하학적인 패턴이 보인다. 현지 전설 속 "사라진 도시"일지도 모른다.',
      choices: [
        { t: '탐사대를 꾸려 직접 간다', check: { stats: ['explore', 'survival', 'history'], diff: 55 }, ok: { r: '거대한 석조 구조물에 도달했다!', next: ['dig', [3, 8]] }, fail: { fx: { body: -15, stress: 15 }, r: '험난한 지형에 막혀 철수했다. 다음 시즌을 기약한다.', next: ['dig', [12, 24]] } },
        { t: '원격 탐사로 먼저 분석한다', fx: { s: { analysis: 2, observe: 2 } }, r: '유적의 규모가 예상보다 거대하다.', next: ['dig', [6, 12]] },
      ],
    },
    dig: {
      text: () => '발굴이 진행될수록 놀라움이 커진다. 어떤 문헌에도 기록되지 않은 고대 문명의 흔적. 독자적인 문자와 천문 관측 시설까지 있다.',
      choices: [
        { t: '문자 해독에 도전한다', check: { stats: ['lang', 'history', 'reason', 'research'], diff: 60 }, ok: { run: (c) => { c.fx({ fame: 30, impact: 15, discovery: '미지의 고대 문명 발견 및 문자 해독', ach: 'new_civ' }); LU.hist(`${c.P.name}, 미지의 고대 문명 발견 — 인류사 재작성`, 'culture', true); LU.World.addNews(`인류사 다시 쓴다: ${c.P.name} 탐사대, 미지의 고대 문명 발견`, 'culture', true); return '문자를 해독했다! 인류 역사가 다시 쓰이게 되었다.'; } }, fail: { run: (c) => { c.fx({ fame: 18, impact: 8, discovery: '미지의 고대 문명 발견', ach: 'new_civ' }); LU.hist(`${c.P.name}, 미지의 고대 문명 유적 발견`, 'culture', true); return '해독은 후대의 몫으로 남았지만, 발견만으로도 역사적이다.'; } } },
      ],
    },
  });

  // ---------------- 50. 인생을 뒤집는 연속 사건 ----------------
  LU.chain('life_flip', { title: '인생을 뒤집는 연속 사건', major: 50, majorName: '인생을 뒤집는 연속 사건', cat: 'legend', rarity: 'rare' }, {
    one: {
      text: () => '평범한 하루였다. 출근길 지하철이 멈춰 섰고, 옆자리 사람이 쓰러졌다.',
      choices: [
        { t: '응급 처치를 한다', check: { stats: ['med', 'cou', 'react'], diff: 38 }, ok: { fx: { karma: 4 }, r: '그를 살려냈다. 그는 명함 한 장을 남기고 떠났다.', next: ['two', [1, 4]] }, fail: { r: '구급대가 올 때까지 곁을 지켰다. 다행히 그는 살았다.', next: ['two', [2, 6]] } },
        { t: '못 본 척 지나간다', fx: { karma: -2 }, r: '하루 종일 마음이 무거웠다.' },
      ],
    },
    two: {
      text: () => '그 사람에게서 연락이 왔다. 그는 거대 투자 회사의 회장이었다. "당신 같은 사람과 일하고 싶습니다."',
      choices: [
        { t: '제안을 받아들인다', run: (c) => { if (c.P.job) LU.Career.leaveJob(c.P, '특별 제안'); LU.Career.startJob(c.P, c.P.edu.level >= 4 ? 'corpManager' : 'bizManager', { level: 2 }); c.P.job.payMult = 1.8; c.fx({ happy: 15 }); return '인생의 궤도가 바뀌었다.'; }, next: ['three', [12, 30]] },
        { t: '정중히 거절하고 투자금만 받는다', fx: { money: (c) => c.inc * 30 }, r: '그는 감사의 표시로 거액을 보냈다.', next: ['three', [12, 30]] },
      ],
    },
    three: {
      text: () => '새로운 인연이 또 다른 인연을 불렀다. 당신 앞에 일생일대의 기회가 놓였다.',
      choices: [
        { t: '모든 것을 건다', oddsF: (c) => clamp(0.35 + (c.s('luck') - 50) / 150 + (c.s('decide') - 50) / 200, 0.1, 0.8), ok: { run: (c) => { c.fx({ moneyInc: R.float(100, 800), fame: 15, ach: 'life_flip' }); LU.hist(`${c.P.name}, 극적인 인생 역전`, 'people', true); return '거짓말 같은 인생 역전이 완성되었다.'; } }, fail: { fx: { moneyPct: -40, s: { wis: 4 }, ach: 'life_flip' }, r: '모든 것을 잃었다. 하지만 이야기는 끝나지 않았다.' } },
        { t: '지금에 만족한다', fx: { happy: 8, s: { wis: 2 } }, r: '행운은 여기까지로 충분하다.' },
      ],
    },
  });

  // ================= TRIGGERS (random events that start player-driven major chains) =================
  const T = (id, start, p, cond, o = {}) => LU.ev(Object.assign({ id, title: () => (LU.CHAINS[start] ? LU.CHAINS[start].title : start), start, p, cond, cat: 'trigger', choices: [{ t: '-' }], cd: 240 }, o));
  const sci = (c) => c.inCat('science', 'medical') || c.isJob('professor', 'indieResearcher', 'inventor');
  T('trg_breakthrough', 'breakthrough', 0.0022, (c) => sci(c) && c.s('research') > 35, { rarity: 'uncommon' });
  T('trg_invention', 'invention', 0.0015, (c) => c.age >= 15 && (c.isJob('inventor', 'mechEngineer', 'eeEngineer', 'roboticist', 'softwareDev', 'materialsEngineer') || c.s('cre') > 70) && c.s('eng') > 25, { rarity: 'uncommon' });
  T('trg_new_energy', 'new_energy', 0.0012, (c) => c.isJob('energyResearcher', 'physicist', 'fusionEngineer', 'chemist', 'materialsEngineer') && c.s('energy') > 35, { rarity: 'rare' });
  T('trg_signal', 'alien_signal', 0.0012, (c) => c.isJob('astronomer', 'spaceExplorerResearcher', 'physicist', 'aerospaceResearcher') && c.s('observe') > 45 && c.s('astro') > 30, { rarity: 'veryRare' });
  T('trg_planet', 'new_planet', 0.0025, (c) => c.isJob('astronomer', 'spaceExplorerResearcher') && c.s('astro') > 40, { rarity: 'rare' });
  T('trg_space_project', 'space_project', 0.004, (c) => !!c.job && c.job.sector === 'space');
  T('trg_mars', 'mars_mission', 0.004, (c) => c.isJob('astronaut') && c.W.tech.space >= 55 && c.P.space.missions.length > 0 && !c.P.space.missions.some(m => m.type === 'mars'));
  T('trg_moon', 'moon_project', 0.004, (c) => c.isJob('astronaut') && c.W.tech.space >= 8 && c.P.space.missions.some(m => m.type === 'orbit') && !c.P.space.missions.some(m => m.type === 'moon'));
  T('trg_crime', 'crime_case', 0.0004, (c) => c.age >= 20 && c.age < 75, { rarity: 'uncommon' });
  T('trg_world_leader', 'world_leader', 0.008, (c) => c.isJob('president', 'minister', 'intlOrgStaff') && c.P.fame > 55 && c.s('diplomacy') > 40, { rarity: 'rare', cd: 600 });
  T('trg_negotiation', 'intl_negotiation', 0.006, (c) => c.isJob('diplomat', 'milDiplomat', 'intlOrgStaff', 'minister', 'president', 'trader') || (c.inCat('business') && c.js && c.js.level >= 3));
  T('trg_championship', 'sports_championship', 0.012, (c) => !!c.job && c.job.athlete && c.js.level >= 2, { cd: 36 });
  T('trg_masterpiece', 'masterpiece', 0.004, (c) => ((c.job && c.job.artist) || c.P.focus === 'create') && LU.statAvg(c.P, ['art', 'music', 'writing', 'acting']) > 25 && c.s('cre') > 50, { rarity: 'uncommon', cd: 120 });
  T('trg_rescue', 'rescue', 0.006, (c) => c.isJob('firefighter', 'police', 'paramedic', 'disasterExpert', 'soldier', 'officer', 'nurse'), { cd: 60, startData: () => ({ why: R.pick(['대형 화재', '건물 붕괴', '다중 추돌 사고', '산사태', '선박 침몰']) }) });
  T('trg_historic', 'historic_figure', 0.0025, (c) => c.age >= 16 && (c.P.fame > 20 || c.s('social') > 55 || c.P.visited.length > 3), { rarity: 'uncommon', cd: 180 });
  T('trg_celebrity', 'celebrity', 0.02, (c) => c.P.fame > 70 && !c.has('celebrity'), { rarity: 'uncommon', once: true, fx: { flag: 'celebrity' } });
  T('trg_record', 'world_record', 0.0015, (c) => c.age >= 16 && c.age < 70 && (c.inCat('sports') || c.isJob('explorer')), { rarity: 'rare' });
  T('trg_civ', 'new_civilization', 0.0012, (c) => c.isJob('archaeologist', 'archaeoExplorer', 'explorer') && c.s('explore') > 35, { rarity: 'veryRare' });
  T('trg_lifeflip', 'life_flip', 0.00012, (c) => c.age >= 20 && c.age < 65, { rarity: 'rare' });
  T('trg_minister', 'appoint_minister', 0.01, (c) => c.isJob('politician', 'lawmaker', 'governor', 'policyResearcher', 'economist', 'diplomat') && c.P.politics.party === c.C.gov.party && c.s('reputation') > 55 && c.age >= 35, { cd: 120 });

  LU.chain('appoint_minister', { title: '장관 임명 제안', cat: 'politics' }, {
    s: {
      text: (c) => `대통령실에서 연락이 왔다. ${R.pick(['과학기술', '경제', '외교', '교육', '보건', '국방', '환경'])}부 장관으로 지명하고 싶다고 한다.`,
      choices: [
        { t: '인사청문회에 임한다', check: { stats: ['politics', 'trust', 'comm', 'reputation'], diff: 55 }, ok: { run: (c) => { LU.Career.startJob(c.P, 'minister', { noColleagues: true }); LU.hist(`${c.P.name}, ${c.cname} 장관 임명`, 'politics', true); c.fx({ fame: 12 }); return '청문회를 통과해 장관에 임명되었다.'; } }, fail: { fx: { s: { reputation: -5 }, stress: 15 }, r: '청문회에서 과거 문제가 불거져 낙마했다.' } },
        { t: '지금 자리에서 할 일이 많다며 고사한다', fx: { s: { reputation: 2 } }, r: '고사했다.' },
      ],
    },
  });
})();
