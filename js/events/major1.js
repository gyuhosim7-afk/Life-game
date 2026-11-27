/* Major events 1–24: war, diplomacy, coup, collapse, revolution, split, crises, disasters, space, science */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;
  const { A, Kid, Jc, Jid, cn } = LU.EH;
  const W = () => LU.G.world;

  // ---------------- 1. 세계적인 전쟁 ----------------
  LU.chain('war', { title: '전쟁 발발', major: 1, majorName: '세계적인 전쟁', cat: 'war', condText: '거주 국가가 전쟁 당사국' }, {
    outbreak: {
      text: (c) => `${c.cname}과(와) ${cn(c.d.enemy)} 사이에 무력 충돌이 발발했다. 국경 지대에는 긴장이 감돌고, 뉴스 속보가 끊이지 않는다. 생필품 가격이 치솟고 거리에는 불안이 가득하다.`,
      choices: [
        Kid('가족과 함께 안전한 곳으로 피난한다', { stress: 20, s: { wil: 3, ada: 3 }, t: { caution: 4 } }, '어린 시절, 피난길의 기억은 평생 잊히지 않을 것이다.', { next: ['front', [6, 12]] }),
        A({ t: '자원 입대한다', req: (c) => c.age <= 45 && !c.inCat('military'), check: { stats: ['con', 'cou', 'endur'], diff: 40 }, ok: { run: (c) => { LU.Career.startJob(c.P, 'soldier', { noColleagues: false }); c.fx({ t: { responsib: 5 }, s: { cou: 3 } }); return '군복을 입었다. 조국을 지키겠다는 각오다.'; }, next: ['front', [4, 9]] }, fail: { r: '신체검사에서 불합격 판정을 받았다. 후방에서 할 일을 찾기로 했다.', next: ['front', [6, 12]] } }),
        Jc('military', { t: '부대를 이끌고 방어 임무에 나선다', check: { stats: ['military', 'lead', 'decide'], diff: 50 }, ok: { fx: { fame: 5, s: { military: 2, lead: 2 }, perf: 0.1, world: { stab: 2 } }, r: '침착한 지휘로 방어선을 지켜냈다.', next: ['front', [4, 9]] }, fail: { fx: { stress: 15, body: -8 }, r: '혼란 속에서 부대가 큰 피해를 입었다.', next: ['front', [4, 9]] } }),
        Jc('politics', { t: '평화 협상을 추진한다', check: { stats: ['diplomacy', 'negot', 'diploAb'], diff: 58 }, ok: { run: (c) => { c.d.peace = (c.d.peace || 0) + 30; c.fx({ fame: 6, s: { reputation: 3 }, impact: 3 }); return '물밑 협상 채널을 여는 데 성공했다.'; }, next: ['peace', [4, 10]] }, fail: { r: '상대국이 협상을 거부했다.', fx: { stress: 10 }, next: ['front', [5, 10]] } }),
        Jc('medical', { t: '야전 병원에서 부상자를 치료한다', fx: { s: { med: 2, nursing: 2, wil: 2 }, karma: 4, stress: 18, cnt: { saved: 30 } }, r: '쉴 틈 없이 생명을 구했다.', next: ['front', [4, 9]] }),
        Jid(['journalist', 'broadcaster', 'photographer'], { t: '전쟁의 실상을 세계에 알린다', check: { stats: ['journal', 'cou'], diff: 50 }, ok: { fx: { fame: 10, s: { journal: 3, reputation: 4 } }, r: '보도는 세계의 양심을 흔들었다.', next: ['front', [4, 9]] }, fail: { fx: { body: -15, stress: 20 }, r: '취재 중 위험에 처했다가 가까스로 탈출했다.', next: ['front', [4, 9]] } }),
        A({ t: '후방에서 구호 활동에 참여한다', fx: { t: { altruism: 4 }, s: { empathy: 2 }, karma: 3 }, r: '피난민을 돕는 손길을 보탰다.', next: ['front', [6, 12]] }),
        A({ t: '가족을 데리고 해외로 떠난다', cost: (c) => c.C.gdpc * 0.4, run: (c) => { const dest = R.pick(Object.values(W().countries).filter(x => x.alive && !x.atWar.length && x.id !== c.P.country && x.stability > 50)); if (dest) LU.Travel.moveTo(c.P, dest.id); return dest ? `${dest.name}(으)로 피난해 새 삶을 시작했다.` : '떠날 곳을 찾지 못했다.'; }, fx: { stress: 15, s: { ada: 4 } } }),
      ],
    },
    front: {
      text: (c) => `전쟁이 ${Math.max(1, Math.round((c.T - c.ch.startT) / 12))}년째 이어지고 있다. 경제는 위축되고 많은 사람이 고통받는다.`,
      choices: [
        { t: '묵묵히 버티며 일상을 지킨다', fx: { s: { per: 3, wil: 2 }, stress: 8 }, r: '전쟁 속에서도 삶은 계속된다.', next: ['peace', [3, 10]] },
        A({ t: '위험을 무릅쓰고 고립된 사람들을 구한다', check: { stats: ['cou', 'str', 'survival'], diff: 52 }, ok: { run: (c) => { c.P.rescues += R.int(5, 40); c.fx({ fame: 12, karma: 6, s: { cou: 4 } }); if (c.P.rescues > 20) LU.Events.startChain('national_hero', { why: '전쟁 중 민간인 구출' }, R.int(3, 8)); return '불길 속에서 수십 명을 구해냈다.'; }, next: ['peace', [3, 10]] }, fail: { fx: { body: -25, stress: 20 }, r: '구조 도중 크게 다쳤다.', next: ['peace', [3, 10]] } }),
        Jc('business', { t: '전시 수요에 맞춰 사업을 전환한다', check: { stats: ['mgmt', 'decide'], diff: 48 }, ok: { fx: { moneyInc: 8, company: { shareMul: 1.3 } }, r: '사업이 오히려 성장했다. 마음 한편이 불편하다.', next: ['peace', [3, 10]] }, fail: { fx: { moneyInc: -4 }, r: '물자난으로 손실을 봤다.', next: ['peace', [3, 10]] } }),
        A({ t: '반전 평화 운동에 나선다', check: { stats: ['persuade', 'comm', 'cou'], diff: 50 }, ok: { run: (c) => { c.d.peace = (c.d.peace || 0) + 15; c.fx({ fame: 5, s: { persuade: 2 }, impact: 2 }); return '평화의 목소리가 여론을 움직이기 시작했다.'; }, next: ['peace', [3, 10]] }, fail: { fx: { s: { reputation: -3 } }, r: '비난도 많이 받았다.', next: ['peace', [3, 10]] } }),
      ],
    },
    peace: {
      cond: (c) => true,
      text: (c) => { const C2 = W().countries[c.d.enemy]; const still = C2 && c.C.atWar.includes(c.d.enemy); return still ? '휴전 협상 소식이 들려온다. 길었던 전쟁의 끝이 보이는 듯하다.' : '마침내 총성이 멎었다. 평화 협정이 체결되었다.'; },
      choices: [
        { t: '재건에 힘을 보탠다', run: (c) => { const C2 = W().countries[c.d.enemy]; if (C2 && R.chance(0.4 + (c.d.peace || 0) / 100)) { c.C.atWar = c.C.atWar.filter(x => x !== C2.id); C2.atWar = C2.atWar.filter(x => x !== c.C.id); W().wars = W().wars.filter(w => !(w.a === C2.id || w.b === C2.id)); LU.hist(`${c.cname}–${C2.name} 휴전`, 'war'); } c.fx({ world: { stab: 3 }, t: { optimism: 3 }, s: { wis: 2 } }); return '폐허 위에서 다시 일어서는 사람들과 함께했다.'; } },
        { t: '전쟁의 기록을 남긴다', fx: { s: { writing: 2, history: 3 }, work: '전쟁 회고록' }, r: '다시는 이런 일이 없기를 바라며 기록을 남겼다.' },
        { t: '상처를 치유하는 데 집중한다', fx: { stress: -20, mental: 10 }, r: '천천히 일상을 되찾아 간다.' },
      ],
    },
  });
  LU.chain('war_end', { title: '전쟁 이후', cat: 'war' }, {
    s: {
      text: (c) => `${cn(c.d.a)}과(와) ${cn(c.d.b)}의 전쟁이 끝났다. 귀향하는 군인들과 재회하는 가족들로 거리가 붐빈다.`,
      choices: [
        { t: '재건 사업에 참여한다', fx: { s: { eng: 1, orgMgmt: 1 }, moneyInc: 3, world: { econ: 0.5 } }, r: '도시가 다시 살아나고 있다.' },
        { t: '희생자들을 추모한다', fx: { t: { altruism: 2 }, s: { wis: 2 } }, r: '잊지 않겠다고 다짐했다.' },
      ],
    },
  });
  LU.chain('war_world', { title: '먼 나라의 전쟁', major: 1, majorName: '세계적인 전쟁', cat: 'war' }, {
    s: {
      text: (c) => `${cn(c.d.a)}과(와) ${cn(c.d.b)} 사이의 전쟁 소식이 전 세계를 뒤흔든다. 유가가 급등하고 세계 증시가 출렁인다.`,
      choices: [
        A({ t: '국제 구호 단체에 기부한다', cost: (c) => c.inc * 2, fx: { karma: 3, t: { altruism: 3 }, s: { reputation: 1 } }, r: '작은 손길을 보탰다.' }),
        Jc(['politics', 'military'], { t: '국제 사회의 중재 노력에 참여한다', check: { stats: ['diplomacy', 'negot'], diff: 55 }, ok: { fx: { fame: 6, impact: 3, s: { diplomacy: 2 } }, r: '중재안 작성에 핵심 역할을 했다.' }, fail: { r: '중재는 공전했다.' } }),
        A({ t: '방산·에너지 주식에 투자한다', run: (c) => { const amt = Math.min(c.P.fin.bank * 0.2, c.inc * 12); c.P.fin.bank -= amt; const gain = amt * R.float(-0.3, 0.8); c.P.fin.bank += amt + gain; return `투자 결과 ${LU.fmtMoney(gain)}의 ${gain >= 0 ? '수익' : '손실'}이 발생했다.`; } }),
        { t: '뉴스를 지켜보며 일상을 지킨다', fx: { stress: 4 }, r: '세상이 불안하다.' },
      ],
    },
  });

  // ---------------- 2. 국가 간 외교 위기 ----------------
  LU.chain('diplo_crisis', { title: '외교 위기', major: 2, majorName: '국가 간 외교 위기', cat: 'diplomacy' }, {
    s: {
      text: (c) => `${c.cname}과(와) ${cn(c.d.other)}의 관계가 급격히 악화되었다. 대사가 소환되고 무역 제재 경고가 오간다.`,
      choices: [
        Jid(['diplomat', 'milDiplomat', 'intlOrgStaff'], { t: '비밀 협상 채널을 연다', check: { stats: ['diplomacy', 'diploAb', 'negot'], diff: 55 }, ok: { run: (c) => { const o = W().countries[c.d.other]; if (o) { o.rel[c.C.id] = c.C.rel[o.id] = clamp((c.C.rel[o.id] || 0) + 30, -100, 100); } c.d.solved = true; c.fx({ fame: 8, impact: 4, perf: 0.15, s: { diplomacy: 3 } }); return '극적인 물밑 협상으로 위기를 해소했다.'; }, next: ['outcome', [4, 8]] }, fail: { fx: { stress: 15 }, r: '협상이 결렬되었다.', next: ['outcome', [4, 8]] } }),
        Jc('politics', { t: '강경한 대응을 주문한다', fx: { world: { approval: 4 }, s: { reputation: 2 } }, run: (c) => { const o = W().countries[c.d.other]; if (o) o.rel[c.C.id] = c.C.rel[o.id] = clamp((c.C.rel[o.id] || 0) - 15, -100, 100); return '지지층은 환호했지만 갈등은 깊어졌다.'; }, next: ['outcome', [4, 8]] }),
        Jc('business', { t: '수출선을 다변화한다', check: { stats: ['mgmt', 'negot', 'lang'], diff: 48 }, ok: { fx: { company: { shareMul: 1.1 }, perf: 0.1 }, r: '위기를 비교적 잘 넘겼다.', next: ['outcome', [4, 8]] }, fail: { fx: { company: { shareMul: 0.85 } }, r: '주요 시장을 잃었다.', next: ['outcome', [4, 8]] } }),
        A({ t: '감정적 대응을 자제하자는 글을 쓴다', fx: { s: { comm: 1, critical: 1 } }, r: '차분한 목소리를 보탰다.', next: ['outcome', [4, 8]] }),
        { t: '뉴스를 지켜본다', fx: { stress: 3 }, r: '불안한 나날이다.', next: ['outcome', [4, 8]] },
      ],
    },
    outcome: {
      text: (c) => c.d.solved ? `${cn(c.d.other)}과(와)의 외교 위기는 대화로 진정되었다.` : `${cn(c.d.other)}과(와)의 관계는 결국 무역 제재로 이어졌다. 물가가 오르고 일부 산업이 타격을 입었다.`,
      choices: [
        { t: '상황에 적응한다', run: (c) => { if (!c.d.solved) { c.C.gdpc *= 0.985; c.C.sanctions += 20; } return c.d.solved ? '평온이 돌아왔다.' : '허리띠를 졸라매야 했다.'; }, fx: { s: { ada: 1 } } },
      ],
    },
  });

  // ---------------- 3. 군사 쿠데타 ----------------
  const coupPick = (c, delta, extra = {}) => { c.d.support = (c.d.support || 0) + delta; Object.assign(c.d, extra); };
  LU.chain('coup', { title: '쿠데타', major: 3, majorName: '군사 쿠데타', cat: 'politics', condText: '국가 안정성·정부 정당성·사회 갈등이 낮을 때 발생' }, {
    start: {
      text: (c) => `새벽, 군 일부 세력이 방송국과 정부 청사를 장악하고 '비상 통치'를 선언했다. ${c.cname} 정부는 성명을 내고 헌정 질서 수호를 호소한다. 국제 사회는 사태를 예의주시하고 있다. (국가 안정성 ${Math.round(c.C.stability)}, 정부 정당성 ${Math.round(c.C.gov.legitimacy)})`,
      choices: [
        Kid('부모님 곁에서 상황이 지나가길 기다린다', { stress: 15, s: { wil: 2 } }, '어른들의 굳은 얼굴이 기억에 남았다.', { next: ['outcome', [1, 3]] }),
        Jid('president', { t: '대국민 담화로 헌정 수호를 호소한다', check: { stats: ['persuade', 'lead', 'cou'], diff: 52 }, ok: { run: (c) => { coupPick(c, -35); c.fx({ fame: 10 }); return '대통령의 담화에 시민들이 거리로 나섰다.'; }, next: ['outcome', [1, 2]] }, fail: { run: (c) => { coupPick(c, -10); return '담화는 일부에게만 닿았다.'; }, next: ['outcome', [1, 2]] } }),
        Jc('politics', { t: '여야를 아우르는 협상안을 제시한다', check: { stats: ['negot', 'mediate', 'politics'], diff: 55 }, ok: { run: (c) => { coupPick(c, -10, { negotiate: true }); c.fx({ s: { mediate: 2 }, impact: 3 }); return '권력 이양과 조기 선거를 담은 타협안이 테이블에 올랐다.'; }, next: ['outcome', [1, 3]] }, fail: { run: (c) => { coupPick(c, 0); return '협상 제안은 묵살되었다.'; }, next: ['outcome', [1, 3]] } }),
        Jc('military', { t: '헌정 질서 수호를 선언하고 부대를 지휘한다', check: { stats: ['lead', 'cou', 'military'], diff: 50 }, ok: { run: (c) => { coupPick(c, -25, { resisted: true }); c.fx({ s: { cou: 3 }, t: { responsib: 4 } }); return '휘하 부대가 정부 편에 섰다.'; }, next: ['outcome', [1, 2]] }, fail: { run: (c) => { coupPick(c, -8, { resisted: true }); return '명령이 제대로 전달되지 않았다.'; }, next: ['outcome', [1, 2]] } }),
        Jc('military', { t: '어느 편에도 서지 않고 병력을 대기시킨다', run: (c) => { coupPick(c, 0); return '중립을 지켰다. 결과는 다른 이들의 손에 달렸다.'; }, next: ['outcome', [1, 3]] }),
        Jc('military', { t: '쿠데타 세력에 협조한다', fx: { t: { ambition: 5, altruism: -5 }, karma: -6 }, run: (c) => { coupPick(c, 25, { collab: true }); return '새로운 권력의 편에 섰다.'; }, next: ['outcome', [1, 2]] }),
        Jid(['journalist', 'broadcaster', 'youtuber'], { t: '현장을 생중계하며 진실을 알린다', check: { stats: ['journal', 'cou', 'comm'], diff: 50 }, ok: { run: (c) => { coupPick(c, -12); c.fx({ fame: 12, s: { reputation: 4 } }); return '당신의 보도가 국제 여론을 움직였다.'; }, next: ['outcome', [1, 3]] }, fail: { run: (c) => { coupPick(c, -4, { arrested: R.chance(0.4) }); return '방송 장비를 압수당했다.'; }, next: ['outcome', [1, 3]] } }),
        Jid(['diplomat', 'intlOrgStaff', 'milDiplomat'], { t: '국제 사회에 긴급 중재를 요청한다', check: { stats: ['diplomacy', 'diploAb'], diff: 50 }, ok: { run: (c) => { coupPick(c, -15); c.fx({ impact: 3, fame: 4 }); return '주요국들이 즉각적인 민정 복귀를 요구하고 나섰다.'; }, next: ['outcome', [1, 3]] }, fail: { run: (c) => { coupPick(c, -3); return '국제 사회의 반응은 미온적이었다.'; }, next: ['outcome', [1, 3]] } }),
        A({ t: '평화 시위에 참여한다', check: { stats: ['cou', 'wil'], diff: 40 }, ok: { run: (c) => { coupPick(c, -8); c.fx({ t: { responsib: 3 }, s: { cou: 2 } }); return '촛불을 든 시민들 사이에 섰다.'; }, next: ['outcome', [1, 3]] }, fail: { run: (c) => { coupPick(c, -5); c.fx({ body: -8, stress: 15 }); return '해산 과정에서 부상을 입었다.'; }, next: ['outcome', [1, 3]] } }),
        A({ t: '집에 머물며 가족의 안전을 지킨다', run: (c) => { coupPick(c, 2); return '문을 걸어 잠그고 뉴스를 지켜봤다.'; }, fx: { stress: 10 }, next: ['outcome', [1, 3]] }),
        A({ t: '해외로 피신한다', cost: (c) => c.C.gdpc * 0.3, run: (c) => { const dest = R.pick(Object.values(W().countries).filter(x => x.alive && x.id !== c.P.country && x.stability > 55)); if (dest) LU.Travel.moveTo(c.P, dest.id); c.d.left = true; return dest ? `${dest.name}(으)로 피신했다.` : '출국길이 막혔다.'; }, next: ['outcome', [1, 3]] }),
      ],
    },
    outcome: {
      text: (c) => {
        if (!c.d.result) {
          const s = (c.d.strength || 50) + (c.d.support || 0) - (c.C.gov.legitimacy - 50) * 0.3;
          c.d.result = c.d.negotiate && R.chance(0.6) ? 'negotiated' : s > 62 ? 'success' : s < 38 ? 'fail' : R.chance(0.5) ? 'chaos' : (R.chance(s / 100) ? 'success' : 'fail');
        }
        return { success: `쿠데타 세력이 권력을 장악했다. ${c.cname}에 군사 정권이 들어섰다. 국제 사회는 제재를 예고했다.`, fail: '쿠데타는 실패로 끝났다. 주동자들이 체포되고 헌정 질서가 회복되었다.', negotiated: '극적인 협상 끝에 군은 원대 복귀하고, 과도 정부 구성과 조기 선거가 합의되었다.', chaos: '어느 쪽도 완전히 승리하지 못했다. 나라는 장기적인 정치적 혼란에 빠졌다.' }[c.d.result];
      },
      choices: [
        { t: '새로운 현실을 받아들인다', run: (c) => LU.EH.coupApply(c, 'accept') },
        A({ t: '민주주의 회복을 위해 목소리를 낸다', run: (c) => LU.EH.coupApply(c, 'resist') }),
        Jc(['politics', 'military'], { t: '권력 구도 속에서 자신의 입지를 다진다', run: (c) => LU.EH.coupApply(c, 'climb') }),
      ],
    },
    aftermath: {
      cond: (c) => c.C.regime === 'military',
      text: (c) => `군사 정권 수립 ${Math.round((c.T - c.ch.startT) / 12)}년. 민주화를 요구하는 목소리가 점점 커지고 있다.`,
      choices: [
        A({ t: '민주화 운동에 동참한다', check: { stats: ['cou', 'persuade'], diff: 50 }, ok: { run: (c) => { c.C.unrest = clamp(c.C.unrest + 15, 0, 100); c.C.stability -= 8; c.fx({ fame: 5, impact: 3 }); if (R.chance(0.35)) LU.Events.startChain('revolution', { country: c.C.id }, R.int(3, 10)); return '민주화 운동의 한 축이 되었다.'; } }, fail: { fx: { stress: 20, flag: 'detained' }, r: '구금되었다가 풀려났다.' } }),
        { t: '조용히 생업에 집중한다', fx: { s: { per: 2 } }, r: '세상이 바뀌길 기다린다.' },
      ],
    },
  });
  LU.EH.coupApply = (c, stance) => {
    const C = c.C; const P = c.P;
    if (!c.d.applied) {
      c.d.applied = true;
      const res = c.d.result;
      if (res === 'success') LU.World.applyRegime(C, 'military', '쿠데타 성공');
      else if (res === 'fail') { C.stability = clamp(C.stability + 8, 0, 100); C.gov.legitimacy = clamp(C.gov.legitimacy + 10, 0, 100); LU.hist(`${C.name} 쿠데타 시도 실패, 헌정 수호`, 'politics', !!c.d.resisted); }
      else if (res === 'negotiated') LU.World.applyRegime(C, 'transitional', '협상을 통한 권력 이양');
      else { C.stability = clamp(C.stability - 18, 0, 100); C.unrest = clamp(C.unrest + 25, 0, 100); C.gdpc *= 0.94; LU.hist(`${C.name} 쿠데타 이후 장기 혼란`, 'politics'); }
      delete C.flags.coupPending;
    }
    const res = c.d.result;
    let msg = '';
    if (res === 'success') {
      if (P.job && P.job.id === 'president') { LU.Career.leaveJob(P, '쿠데타로 실각'); c.fx({ fame: 10, stress: 30 }); msg = '대통령직에서 강제로 물러났다. '; }
      if (c.d.collab) { c.fx({ s: { reputation: -8 }, moneyInc: 12, karma: -5 }); msg += '협조의 대가로 요직을 제안받았다. '; if (R.chance(0.5)) { LU.Career.startJob(P, 'minister', { noColleagues: true }); msg += '장관에 임명되었다. '; } }
      if (c.d.resisted || stance === 'resist') { if (R.chance(0.4)) { if (P.job) LU.Career.leaveJob(P, '정치적 숙청'); c.fx({ stress: 25, flag: 'detained', s: { reputation: 6 } }); msg += '저항의 대가로 직위에서 쫓겨나고 감시 대상이 되었다. '; } else msg += '위험을 무릅쓰고 저항의 목소리를 이어간다. '; c.fx({ t: { responsib: 3 } }); }
    } else if (res === 'fail') {
      if (c.d.collab) { if (P.job) LU.Career.leaveJob(P, '쿠데타 가담으로 파면'); c.fx({ stress: 30, s: { reputation: -20 }, flag: 'prison' }); msg = '쿠데타 가담 혐의로 재판에 넘겨졌다. '; }
      if (c.d.resisted) { c.fx({ fame: 10, s: { reputation: 8 } }); msg += '헌정 수호의 공로를 인정받았다. '; if (R.chance(0.3)) LU.Events.startChain('national_hero', { why: '쿠데타 저지' }, R.int(2, 6)); }
    } else if (res === 'negotiated') { if (c.inCat('politics')) c.fx({ impact: 4, fame: 5 }); msg = '새로운 정치 질서를 만드는 과정이 시작되었다. '; }
    else { c.fx({ stress: 15 }); msg = '불확실성 속에서 하루하루를 버틴다. '; }
    if (stance === 'climb') { if (R.chance(0.5)) { c.fx({ s: { politics: 3 }, fame: 5 }); msg += '혼란 속에서 정치적 영향력을 키웠다.'; } else { c.fx({ s: { reputation: -5 } }); msg += '권력 다툼에서 밀려났다.'; } }
    if (stance === 'resist') c.fx({ t: { altruism: 2 }, impact: 1 });
    return msg || '세상이 바뀌었다.';
  };
  // after outcome stage: go to aftermath if military regime
  LU.EVENTS['coup:outcome'].choices.forEach(ch => (ch.next = (c) => (LU.G.world.countries[c.P.country] && LU.G.world.countries[c.P.country].regime === 'military' ? ['aftermath', [24, 60]] : null)));

  // ---------------- 4. 정부 붕괴 ----------------
  LU.chain('gov_collapse', { title: '정부 붕괴', major: 4, majorName: '정부 붕괴', cat: 'politics' }, {
    s: {
      text: (c) => `${c.cname} 정부가 기능을 상실하고 붕괴했다. 과도 정부가 구성되었지만 치안과 행정이 마비되었다.`,
      choices: [
        Kid('가족과 함께 버틴다', { stress: 12, s: { wil: 2 } }, '불안한 나날이었다.', { next: ['election', [8, 18]] }),
        Jc('politics', { t: '과도 정부에 참여한다', check: { stats: ['politics', 'orgMgmt', 'trust'], diff: 55 }, ok: { run: (c) => { c.fx({ fame: 8, impact: 4, s: { orgMgmt: 2 } }); c.C.stability += 5; if (!c.isJob('minister')) LU.Career.startJob(c.P, 'minister', { noColleagues: true }); return '과도 정부의 장관으로 합류했다.'; }, next: ['election', [8, 18]] }, fail: { r: '과도 정부 구성에서 배제되었다.', next: ['election', [8, 18]] } }),
        A({ t: '지역 공동체 자치에 앞장선다', check: { stats: ['lead', 'orgMgmt', 'empathy'], diff: 45 }, ok: { fx: { s: { lead: 3, reputation: 4 }, karma: 3, world: { stab: 1 } }, r: '이웃들과 함께 마을의 질서를 지켰다.', next: ['election', [8, 18]] }, fail: { fx: { stress: 10 }, r: '갈등만 커졌다.', next: ['election', [8, 18]] } }),
        A({ t: '생필품을 비축하고 가족을 지킨다', cost: (c) => c.inc * 2, fx: { stress: 5, s: { survival: 2 } }, r: '혼란 속에서 가족을 지켰다.', next: ['election', [8, 18]] }),
      ],
    },
    election: {
      text: (c) => `과도 정부 체제 이후 첫 자유 선거가 실시된다. ${c.cname}의 미래가 걸린 선거다.`,
      choices: [
        A({ t: '투표하고 결과를 지켜본다', fx: { cnt: { votes: 1 } }, run: (c) => { if (c.C.regime === 'transitional' && R.chance(0.7)) LU.World.applyRegime(c.C, 'democracy', '첫 자유 선거'); return '새 정부가 출범했다.'; } }),
        Jc('politics', { t: '직접 출마한다', oddsF: (c) => LU.Politics.voteShare(c.P, 'lawmaker', 10), ok: { run: (c) => { if (c.C.regime === 'transitional') LU.World.applyRegime(c.C, 'democracy', '첫 자유 선거'); LU.Politics.takeOffice(c.P, 'lawmaker'); return '새 의회의 첫 의원으로 당선되었다!'; } }, fail: { run: (c) => { if (c.C.regime === 'transitional') LU.World.applyRegime(c.C, 'democracy', '첫 자유 선거'); return '낙선했지만 민주주의는 시작되었다.'; } } }),
        { t: '정치에서 거리를 둔다', r: '새 시대가 열렸다.' },
      ],
    },
  });

  // ---------------- 5. 혁명 ----------------
  LU.chain('revolution', { title: '시민 혁명', major: 5, majorName: '혁명', cat: 'politics' }, {
    s: {
      text: (c) => `${c.cname} 전역에서 수백만 시민이 거리로 나와 체제 변화를 요구한다. 광장은 깃발과 함성으로 가득하다.`,
      choices: [
        Kid('어른들 틈에서 역사의 현장을 본다', { s: { history: 2 }, t: { responsib: 2 } }, '그날의 함성을 평생 기억할 것이다.', { next: ['outcome', [2, 6]] }),
        A({ t: '혁명의 선두에 선다', check: { stats: ['lead', 'cou', 'persuade'], diff: 55 }, ok: { run: (c) => { c.d.push = 30; c.d.leader = true; c.fx({ fame: 15, impact: 5, s: { lead: 3 } }); return '당신의 연설이 군중을 하나로 묶었다.'; }, next: ['outcome', [2, 6]] }, fail: { run: (c) => { c.d.push = 10; c.fx({ body: -10, stress: 20 }); return '진압 과정에서 체포되었다가 풀려났다.'; }, next: ['outcome', [2, 6]] } }),
        A({ t: '시위대에 합류한다', run: (c) => { c.d.push = 12; c.fx({ t: { responsib: 3 }, s: { cou: 2 } }); return '수많은 시민 중 한 명으로 목소리를 냈다.'; }, next: ['outcome', [2, 6]] }),
        Jc('medical', { t: '광장에 의료 천막을 세운다', fx: { karma: 5, s: { med: 2 }, cnt: { saved: 15 } }, run: (c) => { c.d.push = 8; return '부상자를 치료하며 밤을 지새웠다.'; }, next: ['outcome', [2, 6]] }),
        Jc('military', { t: '시민을 향한 발포 명령을 거부한다', fx: { t: { altruism: 6 }, s: { reputation: 5 } }, run: (c) => { c.d.push = 25; return '군의 이탈이 시작되었다.'; }, next: ['outcome', [2, 6]] }),
        A({ t: '기존 정부를 지지한다', run: (c) => { c.d.push = -15; c.d.loyal = true; return '혼란보다 질서를 택했다.'; }, next: ['outcome', [2, 6]] }),
        A({ t: '거리를 두고 지켜본다', run: (c) => { c.d.push = 0; return '조용히 상황을 지켜봤다.'; }, next: ['outcome', [2, 6]] }),
      ],
    },
    outcome: {
      text: (c) => { if (!c.d.res) c.d.res = R.chance(clamp(0.55 + (c.d.push || 0) / 100, 0.1, 0.95)) ? 'win' : 'lose'; return c.d.res === 'win' ? '혁명이 승리했다! 구체제가 무너지고 새로운 시대가 열렸다.' : '혁명은 진압되었다. 많은 이들이 체포되고, 침묵의 시간이 찾아왔다.'; },
      choices: [
        { t: '새로운 시대를 맞이한다', run: (c) => { if (!c.d.done) { c.d.done = true; if (c.d.res === 'win') { LU.World.applyRegime(c.C, R.chance(0.7) ? 'democracy' : 'transitional', '시민 혁명'); if (c.d.leader) { c.fx({ fame: 20, impact: 8 }); LU.hist(`${c.P.name}, ${c.cname} 혁명의 지도자`, 'politics', true); if (R.chance(0.5)) LU.Events.startChain('national_hero', { why: '혁명의 지도자' }, 3); } if (c.d.loyal) c.fx({ s: { reputation: -6 } }); } else { c.C.stability -= 5; if (c.d.leader) c.fx({ flag: 'detained', stress: 25 }); } } return c.d.res === 'win' ? '역사의 한 페이지를 함께 넘겼다.' : '언젠가 다시 기회가 올 것이다.'; } },
      ],
    },
  });

  // ---------------- 6. 국가 분열 / 7. 새로운 국가 탄생 ----------------
  LU.chain('split', { title: '국가 분열', major: 6, majorName: '국가 분열', cat: 'politics' }, {
    s: {
      text: (c) => `${c.d.city} 일대가 '${c.d.newName}'으로 독립을 선언했다. ${c.cname}은(는) 둘로 갈라지고 있다.`,
      choices: [
        A({ t: '통합 유지를 호소한다', fx: { s: { persuade: 1 }, world: { stab: 1 } }, r: '하나의 나라를 지키자는 목소리를 냈다.' }),
        Jc(['politics', 'military'], { t: '평화적 분리 협상을 중재한다', check: { stats: ['mediate', 'diplomacy', 'negot'], diff: 56 }, ok: { fx: { fame: 10, impact: 5, world: { stab: 5 } }, r: '유혈 사태 없이 분리 절차를 마무리했다.' }, fail: { fx: { stress: 15 }, r: '양측의 불신이 너무 깊었다.' } }),
        A({ t: `신생국으로 이주해 건국에 참여한다`, start: (c) => ({ chain: 'new_nation', data: { newId: c.d.newId, newName: c.d.newName }, delay: [1, 2] }), run: (c) => { LU.Travel.moveTo(c.P, c.d.newId); return `${c.d.newName}의 국민이 되었다.`; } }),
        { t: '상황을 지켜본다', r: '지도가 다시 그려지고 있다.' },
      ],
    },
  });
  LU.chain('new_nation', { title: '신생국의 탄생', major: 7, majorName: '새로운 국가 탄생', cat: 'politics' }, {
    s: {
      text: (c) => `${c.d.newName || c.cname}이(가) 국제 사회의 승인을 받으며 공식 출범했다. 헌법도, 제도도, 화폐도 새로 만들어야 한다.`,
      choices: [
        A({ t: '헌법 제정 위원회에 참여한다', check: { stats: ['law', 'politics', 'philo'], diff: 50 }, ok: { fx: { fame: 12, impact: 6, s: { law: 3, politics: 3 } }, hist: (c) => `${c.P.name}, ${c.d.newName} 헌법 제정 참여`, r: '건국의 아버지(어머니) 중 한 명으로 기록되었다.', next: ['year1', [12, 14]] }, fail: { r: '위원회에 들어가지 못했다.', next: ['year1', [12, 14]] } }),
        A({ t: '신생국 첫 기업을 세운다', run: (c) => { c.P.flags.nationFounderBiz = c.T; c.fx({ t: { risk: 3 } }); return '기회의 땅에서 사업을 구상한다. (기업 메뉴에서 창업 시 신생국 혜택)'; }, next: ['year1', [12, 14]] }),
        { t: '평범한 시민으로 새 나라를 지켜본다', fx: { t: { optimism: 3 } }, r: '새 여권을 받았다.', next: ['year1', [12, 14]] },
      ],
    },
    year1: {
      text: (c) => `건국 1주년. ${c.cname}은(는) 안정성 ${Math.round(c.C.stability)}, 경제 규모 지수 ${Math.round(c.C.econ)}로 첫해를 버텨냈다.`,
      choices: [{ t: '기념식에 참석한다', fx: { happy: 6, s: { history: 1 } }, r: '새 나라의 국가가 울려 퍼졌다.' }],
    },
  });

  // ---------------- 8. 대규모 경제 위기 / 9. 세계 금융시장 붕괴 ----------------
  LU.chain('econ_crisis', { title: '경제 위기', major: 8, majorName: '대규모 경제 위기', cat: 'economy' }, {
    s: {
      text: (c) => `세계 경제가 위기에 빠졌다. 주가가 ${c.d.crash}% 폭락했고 실업률이 치솟는다. 기업들은 투자를 멈췄다.`,
      choices: [
        Kid('부모님의 걱정을 지켜본다', { t: { caution: 3, realism: 3 } }, '돈의 무게를 처음 느꼈다.', { next: ['recovery', [14, 30]] }),
        A({ t: '지출을 줄이고 현금을 확보한다', run: (c) => { c.P.lifestyle = 'frugal'; c.fx({ s: { finance: 1, sel: 2 }, stress: 5 }); return '생활 수준을 "검소함"으로 낮췄다.'; }, next: ['recovery', [14, 30]] }),
        A({ t: '폭락한 자산을 공격적으로 매수한다', req: (c) => LU.Fin.liquid(c.P) > c.inc * 3, reqText: '여유 자금 필요', run: (c) => { const amt = LU.Fin.liquid(c.P) * 0.5; const fromBank = Math.min(c.P.fin.bank, amt); c.P.fin.bank -= fromBank; c.P.fin.cash -= (amt - fromBank); c.P.fin.fund += amt / c.W.eco.stock; c.fx({ t: { risk: 4 } }); return `${LU.fmtMoney(amt)}를 지수 펀드에 투자했다. 회복을 기다린다.`; }, next: ['recovery', [14, 30]] }),
        Jid(['economist', 'finAnalyst', 'policyResearcher', 'banker'], { t: '정부 위기 대응 정책 설계에 참여한다', check: { stats: ['econ', 'finance', 'analysis'], diff: 58 }, ok: { fx: { fame: 8, impact: 5, eco: { cycle: 0.2 }, s: { econ: 3 } }, hist: (c) => `${c.P.name}, 경제 위기 대응 정책 설계`, r: '당신의 정책 제안이 위기 극복의 토대가 되었다.', next: ['recovery', [10, 24]] }, fail: { r: '정책 제안은 채택되지 않았다.', next: ['recovery', [14, 30]] } }),
        Jc('business', { t: '위기 속 기회를 찾아 사업을 재편한다', check: { stats: ['mgmt', 'decide', 'risk'], diff: 52 }, ok: { fx: { company: { shareMul: 1.4 }, perf: 0.1 }, r: '경쟁사들이 쓰러지는 사이 시장을 넓혔다.', next: ['recovery', [14, 30]] }, fail: { fx: { company: { cash: (c) => -c.C.gdpc * 2 } }, r: '무리한 재편이 손실로 이어졌다.', next: ['recovery', [14, 30]] } }),
        A({ t: '부업을 시작한다', fx: { moneyInc: 3, stress: 10, s: { ada: 2, dil: 1 } }, r: '퇴근 후 부업으로 생활비를 보탰다.', next: ['recovery', [14, 30]] }),
      ],
    },
    recovery: {
      text: () => '최악의 시기가 지나갔다. 경기 회복의 신호가 하나둘 나타나고 있다.',
      choices: [{ t: '새로운 출발을 준비한다', fx: { t: { optimism: 2 }, s: { wis: 1 } }, r: '위기는 지나갔고 교훈은 남았다.' }],
    },
  });
  LU.chain('market_crash', { title: '금융시장 붕괴', major: 9, majorName: '세계 금융시장 붕괴', cat: 'economy' }, {
    s: {
      text: (c) => `블랙 먼데이! 세계 증시가 하루 만에 ${c.d.crash}% 폭락했다. 거래소에 서킷브레이커가 발동되고 은행 앞에 사람들이 줄을 섰다.`,
      choices: [
        Kid('TV 속 혼란을 바라본다', {}, '어른들의 세계는 어렵다.', { next: ['rebound', [12, 30]] }),
        A({ t: '공포에 질려 모든 주식을 판다', run: (c) => { const v = LU.Fin.fundValue(c.P) + LU.Fin.stocksValue(c.P); c.P.fin.cash += v * 0.95; c.P.fin.fund = 0; c.P.fin.holdings = {}; c.fx({ stress: -5 }); return `보유 주식을 ${LU.fmtMoney(v)}에 모두 정리했다.`; }, next: ['rebound', [12, 30]] }),
        A({ t: '흔들리지 않고 버틴다', fx: { s: { wil: 2, per: 2 }, stress: 12 }, r: '계좌를 보지 않기로 했다.', next: ['rebound', [12, 30]] }),
        A({ t: '역발상으로 대거 매수한다', req: (c) => LU.Fin.liquid(c.P) > c.inc * 2, reqText: '여유 자금 필요', run: (c) => { const amt = LU.Fin.liquid(c.P) * 0.6; const fb = Math.min(c.P.fin.bank, amt); c.P.fin.bank -= fb; c.P.fin.cash -= (amt - fb); c.P.fin.fund += amt / c.W.eco.stock; c.fx({ t: { risk: 5 } }); return `${LU.fmtMoney(amt)}를 바닥에서 매수했다.`; }, next: ['rebound', [12, 30]] }),
        Jc('business', { t: '(금융 전문가) 고객 자산을 지키기 위해 밤을 새운다', fx: { perf: 0.15, s: { finance: 3 }, stress: 20 }, r: '고객들의 신뢰를 얻었다.', next: ['rebound', [12, 30]] }),
      ],
    },
    rebound: {
      text: (c) => c.W.eco.stock > c.W.eco.trend * 0.8 ? '시장이 극적으로 반등했다. 공포에 팔았던 사람들은 땅을 친다.' : '시장은 여전히 바닥을 헤매고 있다. 회복은 생각보다 더디다.',
      choices: [{ t: '교훈을 새긴다', fx: { s: { finance: 2, jud: 2 } }, r: '시장은 늘 사람들의 예상을 비웃는다.' }],
    },
  });

  // ---------------- 10. 초대형 자연재해 / 11. 대규모 지진 / 13. 기후재난 ----------------
  const disasterChain = (id, major, majorName, title, textFn) => LU.chain(id, { title, major, majorName, cat: 'disaster', multi: false }, {
    s: {
      text: textFn,
      choices: [
        Kid('부모님 손을 꼭 잡고 대피한다', { stress: 18, s: { wil: 2, survival: 2 } }, '무서웠지만 가족이 함께였다.', { next: ['rebuild', [6, 14]] }),
        A({ t: '침착하게 대피하고 이웃을 돕는다', check: { stats: ['jud', 'survival', 'cou'], diff: 40 }, ok: { fx: { s: { survival: 2, lead: 1 }, karma: 2 }, r: '이웃들과 함께 무사히 대피했다.', next: ['rebuild', [6, 14]] }, fail: { fx: { body: -15, stress: 18 }, r: '대피 중 부상을 입었다.', next: ['rebuild', [6, 14]] } }),
        A({ t: '구조 현장으로 달려간다', start: () => ({ chain: 'rescue', data: { why: title }, delay: [0, 0] }), fx: { t: { altruism: 3 }, s: { cou: 2 } }, r: '무너진 건물 사이로 뛰어들었다.', next: ['rebuild', [8, 16]] }),
        Jid(['disasterExpert', 'firefighter', 'police', 'paramedic', 'soldier', 'officer'], { t: '재난 대응 현장을 지휘한다', check: { stats: ['lead', 'decide', 'survival'], diff: 52 }, ok: { run: (c) => { c.P.rescues += R.int(10, 80); c.fx({ fame: 10, perf: 0.2, karma: 5 }); if (R.chance(0.4)) LU.Events.startChain('national_hero', { why: `${title} 구조 지휘` }, R.int(2, 5)); return '신속한 지휘로 수많은 생명을 구했다.'; }, next: ['rebuild', [6, 14]] }, fail: { fx: { stress: 25 }, r: '혼란 속에서 최선을 다했지만 피해가 컸다.', next: ['rebuild', [6, 14]] } }),
        A({ t: '재난 구호 성금을 낸다', cost: (c) => c.inc * 3, fx: { karma: 3, s: { reputation: 2 } }, r: '성금이 이재민에게 전달되었다.', next: ['rebuild', [6, 14]] }),
      ],
    },
    rebuild: {
      text: (c) => `${c.d.label || title} 이후, 도시는 재건 중이다. 상처는 깊지만 사람들은 다시 일어선다.`,
      choices: [
        A({ t: '재건 봉사에 참여한다', fx: { s: { str: 1, empathy: 2 }, karma: 2, world: { stab: 1 } }, r: '벽돌 한 장 한 장에 마음을 담았다.' }),
        Jc('business', { t: '재건 사업에 투자한다', fx: { moneyInc: 4, company: { rep: 3 } }, r: '도시 재건과 함께 사업도 성장했다.' }),
        { t: '일상으로 돌아간다', fx: { stress: -5 }, r: '삶은 계속된다.' },
      ],
    },
  });
  disasterChain('mega_disaster', 10, '초대형 자연재해', '초대형 재난', (c) => `${c.cname}에 ${c.d.label}이(가) 덮쳤다. 피해 규모가 상상을 초월한다. 통신이 끊기고 도로가 끊겼다.`);
  disasterChain('earthquake', 11, '대규모 지진', '대지진', (c) => `땅이 흔들린다! ${c.cname}에서 ${c.d.label}이(가) 발생했다. 건물이 흔들리고 사이렌이 울린다.`);
  disasterChain('climate', 13, '대규모 기후재난', '기후 재난', (c) => `${c.cname}에 ${c.d.label}이(가) 닥쳤다. 과학자들은 기후 변화가 재난을 키웠다고 경고한다.`);

  // ---------------- 12. 세계적인 전염병 ----------------
  LU.chain('pandemic', { title: '세계적 대유행', major: 12, majorName: '세계적인 전염병', cat: 'health' }, {
    s: {
      text: (c) => `'${c.d.name}' 세계적 대유행이 선언되었다. 국경이 닫히고 학교와 상점이 문을 닫는다. 사람들은 마스크 뒤로 숨었다.`,
      choices: [
        Kid('집에서 원격 수업을 듣는다', { s: { computer: 2, sel: 1 }, stress: 8 }, '친구들을 화면으로만 만났다.', { next: ['peak', [4, 10]] }),
        Jc('medical', { t: '최전선 의료진으로 자원한다', fx: { s: { med: 3, wil: 3 }, stress: 25, karma: 6, fame: 5, cnt: { saved: 50 } }, run: (c) => { if (R.chance(0.3)) LU.Health.contract(c.P, 'pandemicInf'); return '방호복을 입고 수많은 환자를 돌봤다.'; }, next: ['peak', [4, 10]] }),
        Jid(['biologist', 'geneticist', 'medResearcher', 'researchDoctor', 'chemist'], { t: '백신·치료제 연구에 뛰어든다', check: { stats: ['bio', 'research', 'med'], diff: 62 }, ok: { run: (c) => { c.fx({ fame: 15, impact: 8, tech: { medical: 2, biotech: 2 }, discovery: `${c.d.name} 백신 개발` }); LU.hist(`${c.P.name} 연구팀, ${c.d.name} 백신 개발 성공`, 'science', true); W().pandemic && (W().pandemic.until = Math.min(W().pandemic.until, c.T + 6)); if (R.chance(0.3)) LU.Events.startChain('science_prize', {}, R.int(12, 36)); return '당신의 연구팀이 백신 개발에 성공했다! 대유행 종식이 앞당겨졌다.'; }, next: ['peak', [3, 6]] }, fail: { fx: { s: { research: 2 } }, r: '임상 시험에서 기대한 효과를 얻지 못했다.', next: ['peak', [4, 10]] } }),
        Jc('business', { t: '비대면 서비스로 사업을 전환한다', check: { stats: ['mgmt', 'ada', 'computer'], diff: 48 }, ok: { fx: { company: { shareMul: 1.5 }, moneyInc: 4 }, r: '위기를 기회로 바꿨다.', next: ['peak', [4, 10]] }, fail: { fx: { company: { shareMul: 0.8 } }, r: '매출이 급감했다.', next: ['peak', [4, 10]] } }),
        A({ t: '철저히 방역 수칙을 지키며 버틴다', fx: { s: { sel: 2 }, stress: 10 }, r: '답답하지만 안전을 택했다.', next: ['peak', [4, 10]] }),
        A({ t: '취약 계층을 위한 봉사에 나선다', fx: { karma: 4, t: { altruism: 4 }, s: { empathy: 2 } }, run: (c) => { if (R.chance(0.15)) LU.Health.contract(c.P, 'pandemicInf'); return '도시락을 나르며 고립된 이웃을 도왔다.'; }, next: ['peak', [4, 10]] }),
      ],
    },
    peak: {
      text: (c) => `대유행이 정점에 달했다. 가까운 사람 중에도 감염자가 나오기 시작했다.`,
      choices: [
        { t: '가족의 건강을 챙긴다', run: (c) => { const fam = c.P.rels.filter(r => r.fam && r.alive); fam.forEach(r => LU.Rel.mod(r, { closeness: 4 })); if (R.chance(0.12)) LU.Health.contract(c.P, 'pandemicInf'); return '가족이 서로를 지켰다.'; }, next: ['end', [8, 20]] },
        { t: '일상을 최대한 유지한다', run: (c) => { if (R.chance(0.25)) LU.Health.contract(c.P, 'pandemicInf'); c.fx({ stress: -3 }); return '조심스럽게 일상을 이어갔다.'; }, next: ['end', [8, 20]] },
      ],
    },
    end: {
      text: (c) => `'${c.d.name}' 대유행이 끝나간다. 사람들은 마스크를 벗고 서로의 얼굴을 다시 마주한다. 세상은 예전과 같지 않을 것이다.`,
      choices: [{ t: '달라진 세상에 적응한다', fx: { s: { ada: 2, computer: 1 }, happy: 8 }, r: '원격 근무와 디지털 서비스가 일상이 되었다.' }],
    },
  });

  // ---------------- 14. 거대한 소행성 발견 ----------------
  LU.chain('asteroid', { title: '소행성 접근', major: 14, majorName: '거대한 소행성 발견', cat: 'space' }, {
    s: {
      text: (c) => `지름 ${c.d.size}m의 소행성이 발견되었다. ${c.d.risk ? '초기 궤도 계산 결과 지구 충돌 가능성이 무시할 수 없는 수준이라는 발표에 세계가 술렁인다.' : '충돌 위험은 낮지만, 과학계는 정밀 관측에 나섰다.'}`,
      choices: [
        Jid(['astronomer', 'spaceExplorerResearcher', 'physicist'], { t: '궤도 정밀 분석 팀에 합류한다', check: { stats: ['astro', 'math', 'analysis'], diff: 55 }, ok: { fx: { fame: 8, s: { astro: 3 }, discovery: (c) => `소행성 ${c.d.size}m급 궤도 정밀 분석` }, r: '당신의 계산이 궤도 예측 정확도를 크게 높였다.', next: ['approach', [6, 18]] }, fail: { r: '분석 팀의 일원으로 묵묵히 일했다.', next: ['approach', [6, 18]] } }),
        Jc('science', { t: '궤도 변경 미션 설계에 참여한다', req: (c) => c.tech('space') > 15, reqText: '우주 기술 15 이상', check: { stats: ['space', 'eng', 'physics'], diff: 58 }, ok: { run: (c) => { c.d.mission = true; c.fx({ s: { space: 3 }, fame: 5 }); return '충돌 회피 미션의 핵심 설계자가 되었다.'; }, next: ['approach', [6, 18]] }, fail: { r: '설계 경쟁에서 밀렸다.', next: ['approach', [6, 18]] } }),
        A({ t: '비상 물자를 준비한다', cost: (c) => c.inc, fx: { s: { survival: 1, caution: 2 } }, r: '혹시 모를 일에 대비했다.', next: ['approach', [6, 18]] }),
        { t: '하늘을 올려다본다', fx: { t: { curiosity: 3 } }, r: '밤하늘이 다르게 보인다.', next: ['approach', [6, 18]] },
      ],
    },
    approach: {
      text: (c) => c.d.risk ? (c.W.tech.space > 20 ? '인류의 소행성 궤도 변경 미션이 결행되었다. 전 세계가 숨죽여 결과를 기다린다.' : '소행성이 다가온다. 인류에게는 막을 수단이 부족하다.') : '소행성이 지구를 안전하게 스쳐 지나갔다. 밤하늘에 빛나는 점이 되어.',
      choices: [{
        t: '결과를 지켜본다', run: (c) => {
          if (!c.d.risk) return '역사적인 근접 통과를 지켜봤다.';
          const ok = R.chance(clamp(0.5 + c.W.tech.space / 100, 0.3, 0.97));
          if (ok) { LU.hist('인류, 소행성 충돌 회피 성공', 'space', !!c.d.mission); c.fx({ happy: 10, tech: { space: 2 } }); if (c.d.mission) { c.fx({ fame: 20, impact: 10 }); LU.Events.startChain('national_hero', { why: '소행성 충돌 회피' }, 2); } return '미션 성공! 소행성의 궤도가 바뀌었다. 인류는 스스로를 지켜냈다.'; }
          c.W.eco.cycle -= 0.6; Object.values(c.W.countries).forEach(x => (x.gdpc *= 0.97)); LU.hist('소행성 파편 일부 지구 충돌, 광범위한 피해', 'disaster');
          c.fx({ stress: 25, body: -5 }); return '소행성 파편 일부가 바다에 떨어졌다. 세계 경제가 큰 타격을 입었다.';
        },
      }],
    },
  });

  // ---------------- Space careers: astronaut program + 15/16/17 ----------------
  LU.chain('astronaut', { title: '우주비행사 선발', cat: 'space' }, {
    selection: {
      text: () => '우주비행사 선발 최종 단계. 체력 시험, 심리 평가, 과학 지식 면접이 이어진다. 경쟁률은 수천 대 1이다.',
      choices: [
        { t: '최선을 다해 시험에 임한다', check: { stats: ['endur', 'wil', 'space', 'physics', 'decide'], diff: 55 }, ok: { run: (c) => { c.P.space.astronaut = true; LU.Career.startJob(c.P, 'astronaut', { noColleagues: false }); LU.hist(`${c.P.name}, 우주비행사 선발`, 'space', true); c.fx({ fame: 10, happy: 20 }); return '선발되었다! 우주비행사 후보가 되었다.'; }, next: ['training', [8, 16]] }, fail: { fx: { happy: -10 }, r: '최종 심사에서 탈락했다. 2년 뒤 다시 도전할 수 있다.' } },
      ],
    },
    training: {
      cond: (c) => c.isJob('astronaut'),
      text: () => '혹독한 훈련이 이어진다. 무중력 비행, 수중 훈련, 생존 훈련, 시뮬레이터. 동료들과의 팀워크가 생명을 좌우한다.',
      choices: [
        { t: '체력 훈련에 집중한다', fx: { s: { endur: 4, str: 2, con: 2 } }, r: '몸이 우주에 맞게 단련되었다.', next: ['orbit', [6, 14]] },
        { t: '시스템과 비행 절차를 완벽히 익힌다', fx: { s: { space: 4, pilot: 3, eng: 2 } }, r: '모든 절차를 외웠다.', next: ['orbit', [6, 14]] },
        { t: '동료들과 팀워크를 다진다', fx: { s: { coop: 3, comm: 2, lead: 2 } }, run: (c) => { LU.Rel.meet(c.P, 'coworker', { origin: '우주비행사 훈련', closeness: 50 }); return '평생의 동료를 얻었다.'; }, next: ['orbit', [6, 14]] },
      ],
    },
    orbit: {
      cond: (c) => c.isJob('astronaut'),
      text: (c) => `첫 우주 임무 — ${c.W.space.orbit ? '지구 궤도 임무' : '인류 최초의 유인 궤도 비행'}에 배정되었다. 발사대 위, 카운트다운이 시작된다. 3, 2, 1...`,
      choices: [
        {
          t: '발사!', check: { stats: ['wil', 'space', 'pilot', 'react'], diff: 45, luck: 0.3 },
          ok: { run: (c) => { c.P.space.missions.push({ type: 'orbit', T: c.T }); c.fx({ fame: 12, happy: 25, s: { space: 3 }, ach: 'astronaut' }); if (!c.W.space.orbit) { c.W.space.orbit = true; LU.EH.humanityFirst(c, '인류 최초 유인 궤도 비행'); } LU.tl('우주에서 지구를 내려다보았다.', 'space'); if (R.chance(0.5)) LU.Events.startChain('space_project', {}, R.int(12, 30)); return '성공! 창밖으로 푸른 지구가 보인다. 인생이 바뀌는 순간이다.'; }, next: (c) => (c.W.tech.space >= 8 ? ['moon_call', [12, 36]] : null) },
          fail: { run: (c) => { if (R.chance(0.15)) { c.fx({ body: -40 }); return '발사 직후 이상이 발생해 비상 탈출했다. 크게 다쳤지만 살아남았다.'; } c.fx({ stress: 20 }); return '기술 결함으로 발사가 취소되었다. 다음 기회를 기다린다.'; }, next: ['orbit', [8, 20]] },
        },
      ],
    },
    moon_call: {
      cond: (c) => c.isJob('astronaut'),
      text: () => '달 탐사 프로젝트 승무원 후보 명단에 이름이 올랐다.',
      choices: [
        { t: '달 탐사에 지원한다', start: () => ({ chain: 'moon_project', data: {}, delay: [2, 6] }), r: '달을 향한 여정이 시작된다.' },
        { t: '지구 궤도 임무에 남는다', fx: { stress: -5 }, r: '가족 곁에 더 머물기로 했다.' },
      ],
    },
  });
  LU.EH.humanityFirst = (c, what) => {
    c.P.space.firsts.push(what);
    LU.hist(`[인류 최초] ${c.P.name} — ${what}`, 'space', true);
    LU.World.addNews(`역사적 순간: ${c.P.name}, ${what}`, 'space', true);
    c.fx({ fame: 25, impact: 15 });
    LU.Events.startChain('humanity_first', { what }, 1);
  };

  LU.chain('space_project', { title: '대형 우주 프로젝트', major: 15, majorName: '우주 탐사 프로젝트 참여', cat: 'space' }, {
    s: {
      cond: (c) => !!c.job && (c.job.sector === 'space' || ['astronomer', 'physicist', 'roboticist', 'aiResearcher', 'materialsEngineer'].includes(c.job.id)),
      text: (c) => `국제 공동 우주 프로젝트 '${R.pick(['오디세이', '헤르메스', '아르고', '프로메테우스', '아틀란티스', '셀레네'])}' 팀에 합류할 기회가 왔다. 차세대 ${c.W.tech.space > 50 ? '심우주 탐사선' : '우주 망원경'} 개발이 목표다.`,
      choices: [
        { t: '핵심 개발자로 합류한다', check: { stats: ['space', 'eng', 'research'], diff: 55 }, ok: { fx: { s: { space: 3, eng: 2 }, perf: 0.15, fame: 4 }, r: '프로젝트의 핵심 멤버가 되었다.', next: ['launch', [12, 30]] }, fail: { fx: { s: { space: 1 } }, r: '보조 연구원으로 참여하게 되었다.', next: ['launch', [12, 30]] } },
        { t: '지금 맡은 일에 집중한다', r: '기회를 다음으로 미뤘다.' },
      ],
    },
    launch: {
      text: () => '수년간 개발한 탐사 장비가 발사되었다. 첫 데이터가 지구로 전송되기 시작한다.',
      choices: [
        {
          t: '데이터를 분석한다', check: { stats: ['analysis', 'astro', 'observe'], diff: 50 },
          ok: { run: (c) => { c.fx({ s: { astro: 2 }, tech: { space: 1 }, fame: 5 }); const roll = R.r(); if (roll < 0.25) LU.Events.startChain('new_planet', {}, R.int(2, 6)); else if (roll < 0.29) LU.Events.startChain('alien_signal', {}, R.int(2, 8)); return '데이터 속에서 흥미로운 패턴을 발견했다.'; } },
          fail: { fx: { s: { analysis: 1 } }, r: '데이터는 예상 범위 안에 있었다. 프로젝트는 성공적으로 마무리되었다.' },
        },
      ],
    },
  });
  LU.chain('moon_project', { title: '달 탐사 프로젝트', major: 17, majorName: '달 탐사 프로젝트', cat: 'space' }, {
    s: {
      cond: (c) => c.isJob('astronaut'),
      text: (c) => `${c.W.space.moon ? '달 기지 건설 임무' : '인류 최초의 달 착륙 임무'} 승무원으로 선발되었다. 38만 km의 여정이 기다린다.`,
      choices: [
        { t: '임무를 수락한다', check: { stats: ['space', 'wil', 'pilot', 'decide'], diff: 55, luck: 0.3 }, ok: { run: (c) => { c.P.space.missions.push({ type: 'moon', T: c.T }); c.fx({ fame: 20, happy: 30, ach: 'moon' }); if (!c.W.space.moon) { c.W.space.moon = true; LU.EH.humanityFirst(c, '인류 최초 달 착륙'); } else LU.hist(`${c.P.name}, 달 표면 탐사`, 'space', true); return '달 표면에 발자국을 남겼다. 고요한 회색 대지 위로 지구가 떠 있다.'; }, next: (c) => (c.W.tech.space >= 50 ? ['mars_call', [24, 60]] : null) }, fail: { run: (c) => { if (R.chance(0.1)) { c.fx({ body: -35, stress: 30 }); return '착륙 직전 사고로 귀환했다. 가까스로 살아남았다.'; } c.fx({ stress: 15 }); return '임무가 기술 문제로 중단되었다.'; } } },
        { t: '가족을 위해 고사한다', fx: { family: { closeness: 10 } }, r: '지구에 남기로 했다.' },
      ],
    },
    mars_call: {
      cond: (c) => c.isJob('astronaut') && c.age < 60,
      text: () => '화성 유인 탐사 계획이 공식화되었다. 당신의 경험이 필요하다는 연락이 왔다.',
      choices: [{ t: '화성을 향해!', start: () => ({ chain: 'mars_mission', data: {}, delay: [6, 18] }), r: '붉은 행성으로의 여정을 준비한다.' }, { t: '은퇴를 고려한다', r: '후배들에게 길을 양보했다.' }],
    },
  });
  LU.chain('mars_mission', { title: '화성 탐사 임무', major: 16, majorName: '화성 탐사 임무', cat: 'space' }, {
    s: {
      cond: (c) => c.isJob('astronaut', 'marsColonist') && c.W.tech.space >= 45,
      text: (c) => `${c.W.space.mars ? '화성 탐사' : '인류 최초의 화성 유인 착륙'} 임무가 시작되었다. 7개월의 항행 끝에 붉은 행성이 창밖에 가득하다.`,
      choices: [
        { t: '착륙을 결행한다', check: { stats: ['pilot', 'space', 'wil', 'decide'], diff: 60, luck: 0.3 }, ok: { run: (c) => { c.P.space.missions.push({ type: 'mars', T: c.T }); c.fx({ fame: 30, happy: 30, ach: 'mars', s: { space: 4, survival: 3 } }); if (!c.W.space.mars) { c.W.space.mars = true; LU.EH.humanityFirst(c, '인류 최초 화성 착륙'); } else LU.hist(`${c.P.name}, 화성 탐사 성공`, 'space', true); return '화성 표면에 섰다. 붉은 먼지 너머로 작은 파란 점, 지구가 보인다.'; }, next: ['explore', [1, 3]] }, fail: { run: (c) => { c.fx({ body: -30, stress: 30 }); return '착륙에 실패하고 궤도에서 귀환했다.'; } } },
      ],
    },
    explore: {
      text: () => '화성 표면 탐사 중, 고대 강바닥으로 보이는 지형에서 특이한 퇴적층을 발견했다.',
      choices: [
        { t: '시료를 정밀 채취한다', check: { stats: ['bio', 'geo', 'observe', 'explore'], diff: 55 }, ok: { run: (c) => { if (R.chance(0.08)) { LU.Events.startChain('alien_life', { where: '화성' }, R.int(3, 9)); return '시료 속에서 설명할 수 없는 구조가 보인다... 지구로 가져가 분석해야 한다.'; } c.fx({ s: { geo: 3 }, discovery: '화성 고대 수계 증거' }); return '화성에 물이 흘렀다는 결정적 증거를 확보했다.'; } }, fail: { fx: { s: { explore: 1 } }, r: '시료 채취 장비가 고장 났다.' } },
        { t: '기지 건설 임무를 우선한다', fx: { s: { eng: 3 }, impact: 3 }, r: '인류 첫 화성 거주 모듈을 완성했다.' },
      ],
    },
  });

  // ---------------- 18. 외계 생명체 발견 / 20. 외계 신호 / 19. 외계 문명 접촉 / 21. 새로운 행성 ----------------
  LU.chain('alien_life', { title: '외계 생명체의 흔적', major: 18, majorName: '외계 생명체 발견', cat: 'space', rarity: 'legendary' }, {
    s: {
      text: (c) => `${c.d.where || '탐사선'} 시료에서 미생물로 추정되는 구조체가 발견되었다. 만약 사실이라면, 인류는 우주에서 혼자가 아니다.`,
      choices: [
        { t: '철저한 독립 검증을 요청한다', check: { stats: ['research', 'bio', 'critical'], diff: 55 }, ok: { run: (c) => { c.d.verified = R.chance(0.55); return c.d.verified ? '세 곳의 독립 연구소가 결과를 재현했다.' : '추가 분석 결과 지구 오염물일 가능성이 제기되었다.'; }, next: ['announce', [3, 8]] }, fail: { run: (c) => { c.d.verified = R.chance(0.35); return '검증이 지연되고 있다.'; }, next: ['announce', [6, 12]] } },
        { t: '즉시 발표한다', run: (c) => { c.d.verified = R.chance(0.35); c.d.rushed = true; return '세계 언론이 들썩였다.'; }, next: ['announce', [1, 3]] },
      ],
    },
    announce: {
      text: (c) => c.d.verified ? '인류 역사상 최초로, 지구 밖 생명체의 존재가 과학적으로 확인되었다!' : '외계 생명체 주장은 검증을 통과하지 못했다.',
      choices: [{ t: '결과를 받아들인다', run: (c) => { if (c.d.verified) { c.W.aliens.life = true; c.fx({ fame: 40, impact: 25, ach: 'alien_life', discovery: '외계 생명체 최초 확인', tech: { biotech: 3, space: 2 } }); LU.EH.humanityFirst(c, '외계 생명체 최초 발견'); LU.Events.startChain('science_prize', {}, R.int(12, 30)); return '당신의 이름은 과학사에 영원히 남을 것이다.'; } c.fx({ s: { reputation: c.d.rushed ? -8 : -2 } }); return c.d.rushed ? '성급한 발표로 신뢰도에 금이 갔다.' : '과학은 실패를 통해 전진한다.'; } }],
    },
  });
  LU.chain('alien_signal', { title: '미지의 신호', major: 20, majorName: '외계 신호 수신', cat: 'space', rarity: 'veryRare', condText: '천문학·우주 연구자, 높은 관측·과학 능력' }, {
    s: {
      text: () => '우주 관측 데이터에서 기존 이론으로 설명할 수 없는 신호가 발견되었다. 일정한 간격으로 반복되는 협대역 전파. 자연 현상일까, 아니면...',
      choices: [
        { t: '추가 관측을 진행한다', fx: { s: { observe: 2, astro: 1 } }, run: (c) => { c.d.q = (c.d.q || 0) + 20; return '수개월의 관측 시간을 확보했다.'; }, next: ['verify', [3, 8]] },
        { t: '다른 연구팀과 데이터를 공유한다', fx: { s: { coop: 2 } }, run: (c) => { c.d.q = (c.d.q || 0) + 25; c.d.shared = true; LU.Rel.meet(c.P, 'researchPartner', { origin: '국제 공동 관측', closeness: 40 }); return '국제 공동 관측팀이 꾸려졌다.'; }, next: ['verify', [3, 8]] },
        { t: '독립적인 검증을 요청한다', fx: { s: { critical: 2 } }, run: (c) => { c.d.q = (c.d.q || 0) + 30; return '다른 망원경으로 교차 검증을 요청했다.'; }, next: ['verify', [4, 10]] },
        { t: '즉시 연구 결과를 발표한다', run: (c) => { c.d.q = (c.d.q || 0) - 10; c.d.rushed = true; c.fx({ fame: 8 }); return '논문 사전 공개에 세계가 주목했다.'; }, next: ['verify', [1, 4]] },
      ],
    },
    verify: {
      text: (c) => { if (!c.d.truth) { const r = R.r(); c.d.truth = r < 0.12 ? 'alien' : r < 0.55 ? 'pulsar' : r < 0.8 ? 'new' : 'error'; } return { alien: '검증 결과는 충격적이었다. 신호는 수학적 구조를 담고 있었다. 소수의 배열. 이것은 지성의 흔적이다.', pulsar: '분석 결과 신호는 새로운 유형의 펄서에서 나온 것이었다. 외계 지성은 아니지만 중요한 천문학적 발견이다.', new: '신호의 정체는 알려지지 않은 천체 물리 현상이었다. 새로운 연구 분야가 열렸다.', error: '신호는 관측 장비의 간섭으로 판명되었다.' }[c.d.truth]; },
      choices: [{
        t: '결과를 정리한다', run: (c) => {
          const t = c.d.truth;
          if (t === 'alien') { c.W.aliens.signal = true; c.fx({ fame: 35, impact: 20, ach: 'alien_signal', discovery: '외계 지적 신호 최초 확인' }); LU.EH.humanityFirst(c, '외계 지적 신호 최초 확인'); return '해독을 시작한다. 인류의 운명이 바뀔지도 모른다.'; }
          if (t === 'pulsar' || t === 'new') { c.fx({ fame: 10, impact: 4, s: { astro: 3 }, discovery: t === 'pulsar' ? '신종 펄서 발견' : '미지의 천체 현상 발견' }); return '논문이 학계의 큰 주목을 받았다.'; }
          c.fx({ s: { reputation: c.d.rushed ? -8 : 0, critical: 2 } }); return c.d.rushed ? '성급한 발표에 대한 비판이 쏟아졌다.' : '실패도 과학의 일부다.';
        },
        next: (c) => (c.d.truth === 'alien' ? ['decode', [6, 18]] : null),
      }],
    },
    decode: {
      text: () => '수년간의 해독 끝에 신호에 담긴 메시지의 일부가 해석되었다. 응답을 기다리는 듯한 구조다. 인류는 답장을 보내야 할까?',
      choices: [
        { t: '인류를 대표해 평화의 응답을 보내자고 제안한다', fx: { s: { diploAb: 3 }, impact: 5 }, run: (c) => { if (R.chance(0.35)) LU.Events.startChain('alien_contact', {}, R.int(24, 120)); return '응답이 우주로 발사되었다.'; } },
        { t: '응답은 신중해야 한다고 주장한다', fx: { s: { jud: 3, wis: 2 } }, r: '국제 사회는 응답 보류를 결정했다.' },
      ],
    },
  });
  LU.chain('alien_world', { title: '인류는 혼자가 아니다', major: 20, majorName: '외계 신호 수신', cat: 'space' }, {
    s: {
      text: (c) => c.d.kind === 'signal' ? '전 세계 천문학계가 외계 지적 신호 수신을 공식 발표했다. 종교계, 정치계, 학계 모두가 술렁인다.' : '외계 생명체의 흔적이 공식 확인되었다. 인류의 우주관이 송두리째 바뀌고 있다.',
      choices: [
        { t: '우주에 대한 경외감을 느낀다', fx: { t: { curiosity: 6 }, s: { philo: 2, astro: 1 } }, r: '밤하늘을 보는 눈이 달라졌다.' },
        Jc('science', { t: '관련 연구에 뛰어든다', fx: { s: { research: 3, astro: 2 }, perf: 0.1 }, r: '인류 최대의 연구 주제가 생겼다.' }),
        A({ t: '두려움을 느낀다', fx: { stress: 10, t: { caution: 3 } }, r: '미지는 두려운 법이다.' }),
      ],
    },
  });
  LU.chain('alien_contact', { title: '외계 문명과의 접촉', major: 19, majorName: '외계 문명 접촉', cat: 'space', rarity: 'astronomical' }, {
    s: {
      text: () => '그것은 왔다. 태양계 외곽에서 정체불명의 인공 구조물이 감속하며 지구 궤도로 접근한다. 세계 각국 정부는 비상 회의를 소집했고, 당신은 인류 접촉 대표단의 일원으로 지명되었다.',
      choices: [
        { t: '평화적 인사를 건넨다', check: { stats: ['diploAb', 'empathy', 'lang', 'comm'], diff: 60 }, ok: { run: (c) => { c.d.rel = 40; return '수학과 빛의 언어로 첫인사를 나눴다. 응답이 돌아왔다.'; }, next: ['exchange', [3, 12]] }, fail: { run: (c) => { c.d.rel = 0; return '메시지가 제대로 전달되지 않은 것 같다. 그들은 침묵한다.'; }, next: ['exchange', [6, 18]] } },
        { t: '과학적 데이터 교환을 제안한다', check: { stats: ['physics', 'math', 'research'], diff: 62 }, ok: { run: (c) => { c.d.rel = 30; c.d.sci = true; return '물리 상수와 원소 주기율표를 주고받았다.'; }, next: ['exchange', [3, 12]] }, fail: { run: (c) => { c.d.rel = 10; return '교환 시도는 혼선으로 끝났다.'; }, next: ['exchange', [6, 18]] } },
        { t: '신중히 관찰하며 의도를 파악한다', fx: { s: { observe: 3, jud: 3 } }, run: (c) => { c.d.rel = 20; return '그들의 행동 패턴을 기록했다.'; }, next: ['exchange', [6, 18]] },
        { t: '방어 태세를 갖추자고 주장한다', run: (c) => { c.d.rel = -20; c.fx({ t: { caution: 5 } }); return '긴장이 고조되었다.'; }, next: ['exchange', [3, 12]] },
      ],
    },
    exchange: {
      text: (c) => (c.d.rel > 25 ? '교류가 본격화되었다. 그들은 놀라운 기술과 지식의 일부를 공유하기 시작했다.' : c.d.rel >= 0 ? '교류는 느리고 조심스럽게 이어지고 있다.' : '외계 구조물은 지구 궤도에 머문 채 침묵을 지키고 있다. 세계는 불안에 떨고 있다.'),
      choices: [
        { t: '문화와 언어 교류를 이끈다', fx: { s: { lang: 5, cre: 3, philo: 3 } }, run: (c) => { c.d.rel += 15; return '서로의 예술과 언어를 배우는 프로그램을 만들었다.'; }, next: ['future', [12, 36]] },
        { t: '기술 교류를 이끈다', fx: { s: { eng: 4, physics: 4 } }, run: (c) => { c.d.rel += 5; LU.TECH_KEYS.forEach(k => (c.W.tech[k] = clamp(c.W.tech[k] + R.float(2, 8), 0, 100))); return '인류의 기술이 수십 년을 도약했다.'; }, next: ['future', [12, 36]] },
      ],
    },
    future: {
      text: (c) => (c.d.rel > 30 ? '외계 문명과의 접촉은 인류 문명을 근본적으로 변화시켰다. 전쟁은 줄었고, 과학은 폭발적으로 발전했다. 인류는 우주 공동체의 일원이 되었다.' : '외계 문명은 메시지 하나를 남기고 떠났다. "다시 만날 때까지." 인류는 그 의미를 해석하느라 분주하다.'),
      choices: [{ t: '인류의 새로운 장을 연다', run: (c) => { c.W.aliens.contact = true; c.W.aliens.relation = c.d.rel; Object.values(c.W.countries).forEach(x => { x.stability = clamp(x.stability + 5, 0, 100); }); c.fx({ fame: 60, impact: 50, ach: 'alien_contact' }); LU.EH.humanityFirst(c, '외계 문명과의 최초 접촉'); return '당신은 인류와 외계 문명을 이은 다리로 역사에 기록되었다.'; } }],
    },
  });
  LU.chain('new_planet', { title: '새로운 행성', major: 21, majorName: '새로운 행성 발견', cat: 'space', rarity: 'rare' }, {
    s: {
      text: () => '먼 항성의 밝기가 미세하게, 그러나 주기적으로 어두워진다. 행성이 항성 앞을 지나가는 것일지도 모른다.',
      choices: [
        { t: '정밀 분석을 진행한다', check: { stats: ['astro', 'analysis', 'math'], diff: 52 }, ok: { run: (c) => { c.d.hab = R.chance(0.2); return c.d.hab ? '분석 결과, 생명체 거주 가능 영역에 있는 암석형 행성일 가능성이 높다!' : '새로운 가스 행성으로 확인되었다.'; }, next: ['name', [2, 5]] }, fail: { r: '데이터의 잡음이 너무 컸다.' } },
      ],
    },
    name: {
      text: (c) => `국제천문연맹이 새 행성의 명명권을 발견자에게 부여했다.${c.d.hab ? ' "제2의 지구" 후보라는 소식에 세계가 열광한다.' : ''}`,
      choices: [
        { t: '내 이름을 붙인다', run: (c) => { const n = `${c.P.name.split(' ')[0]}-${R.int(1, 999)}b`; c.fx({ fame: c.d.hab ? 25 : 10, impact: c.d.hab ? 10 : 3, discovery: `외계 행성 '${n}' 발견`, ach: 'named_discovery' }); LU.hist(`${c.P.name}, 외계 행성 ${n} 발견`, 'space', true); return `행성 '${n}'. 당신의 이름이 별들 사이에 새겨졌다.`; } },
        { t: '스승의 이름을 붙인다', run: (c) => { c.fx({ fame: c.d.hab ? 20 : 7, s: { reputation: 4 }, discovery: '외계 행성 발견' }); return '감사의 마음을 담아 이름을 지었다.'; } },
      ],
    },
  });

  // ---------------- 22. 획기적인 과학적 발견 (spec chain) ----------------
  LU.chain('breakthrough', { title: '획기적인 발견', major: 22, majorName: '획기적인 과학적 발견', cat: 'science', rarity: 'uncommon' }, {
    found: {
      text: (c) => `${c.job ? c.job.name + '로서 ' : ''}연구 중 기존 이론으로 설명되지 않는 현상을 발견했다. 실험을 반복해도 같은 결과가 나온다.`,
      choices: [
        { t: '철저히 검증한다', check: { stats: ['research', 'critical', 'analysis'], diff: 55 }, ok: { run: (c) => { c.d.real = R.chance(0.7); return c.d.real ? '검증 결과 현상은 실재한다!' : '실험 오류였다. 하지만 검증 과정에서 다른 단서를 얻었다.'; }, next: (c) => (c.d.real ? ['attention', [3, 8]] : null) }, fail: { run: (c) => { c.d.real = R.chance(0.4); return '검증이 쉽지 않다.'; }, next: (c) => (c.d.real ? ['attention', [6, 12]] : null) } },
        { t: '서둘러 논문을 낸다', run: (c) => { c.d.real = R.chance(0.45); c.fx({ fame: 3 }); return '논문이 게재되었다.'; }, next: (c) => (c.d.real ? ['attention', [2, 6]] : null) },
      ],
    },
    attention: {
      text: () => '학계가 주목하기 시작했다. 학회 기조 강연 요청이 쏟아지고, 연구 지원금이 증가했다.',
      choices: [
        { t: '연구팀을 구성한다', fx: { s: { lead: 3, orgMgmt: 2 }, fame: 6 }, run: (c) => { LU.Rel.meet(c.P, 'mentee', { origin: '연구팀', closeness: 40 }); LU.Rel.meet(c.P, 'researchPartner', { origin: '연구팀', closeness: 40 }); return '뛰어난 연구자들이 합류했다.'; }, next: ['offer', [6, 14]] },
        { t: '혼자 깊이 파고든다', fx: { s: { research: 4, original: 2 } }, r: '고독한 탐구를 이어간다.', next: ['offer', [8, 18]] },
      ],
    },
    offer: {
      text: () => '기업과 정부로부터 협력 제안이 왔다. 막대한 자금이 걸려 있지만 연구의 독립성이 흔들릴 수 있다.',
      choices: [
        { t: '기업과 협력해 상용화한다', fx: { moneyInc: 30, perf: 0.1 }, run: (c) => { c.d.path = 'biz'; return '연구 결과가 제품으로 이어질 준비를 한다.'; }, next: ['impact', [12, 30]] },
        { t: '정부 국책 과제로 확장한다', fx: { impact: 4, s: { politics: 1 } }, run: (c) => { c.d.path = 'gov'; return '국가 연구 과제로 선정되었다.'; }, next: ['impact', [12, 30]] },
        { t: '오픈 사이언스로 공개한다', fx: { karma: 5, s: { reputation: 5 } }, run: (c) => { c.d.path = 'open'; return '전 세계 연구자들이 당신의 결과를 바탕으로 연구를 시작했다.'; }, next: ['impact', [12, 30]] },
      ],
    },
    impact: {
      text: () => '당신의 발견이 세계적인 기술 발전으로 이어지고 있다. 새로운 산업이 태동한다.',
      choices: [{
        t: '세상의 변화를 지켜본다', run: (c) => {
          const field = R.pick(c.job && c.job.cat === 'medical' ? ['medical', 'biotech'] : ['ai', 'materials', 'energy', 'computer', 'biotech', 'semi', 'medical', 'space']);
          c.fx({ tech: { [field]: R.float(2, 5) }, fame: 15, impact: 12, discovery: `${LU.TECHS[field].name} 분야 획기적 발견` });
          LU.hist(`${c.P.name}의 발견으로 ${LU.TECHS[field].name} 산업 혁신`, 'science', true);
          if (R.chance(0.4)) LU.Events.startChain('science_prize', {}, R.int(24, 72));
          if (c.d.path === 'biz') c.fx({ moneyInc: 60 });
          return `${LU.TECHS[field].name} 분야가 한 단계 도약했다. 당신의 이름이 교과서에 실리기 시작했다.`;
        },
      }],
    },
  });

  // ---------------- 23. 세계를 바꾸는 발명 ----------------
  LU.chain('invention', { title: '세계를 바꾸는 발명', major: 23, majorName: '세계를 바꾸는 발명', cat: 'science', rarity: 'uncommon' }, {
    idea: {
      text: () => '샤워를 하다가, 혹은 산책을 하다가 번뜩이는 아이디어가 떠올랐다. 이것만 만들 수 있다면 세상이 달라질 것이다.',
      choices: [
        { t: '시제품 제작에 몰두한다', check: { stats: ['eng', 'dex', 'cre', 'probsolve'], diff: 52 }, ok: { fx: { s: { eng: 3, cre: 2 } }, r: '작동하는 시제품이 완성되었다!', next: ['patent', [4, 10]] }, fail: { fx: { moneyInc: -3, s: { per: 2 } }, r: '시제품이 계속 실패한다. 하지만 포기하지 않는다.', next: ['idea2', [6, 14]] } },
        { t: '아이디어를 묵혀둔다', r: '언젠가 다시 꺼내볼 것이다.' },
      ],
    },
    idea2: {
      text: () => '수십 번의 실패 끝에, 다시 작업대 앞에 앉았다.',
      choices: [{ t: '마지막으로 한 번 더', check: { stats: ['per', 'eng', 'cre'], diff: 48, luck: 0.3 }, ok: { r: '드디어 성공했다!', next: ['patent', [3, 8]] }, fail: { r: '이번에는 포기한다. 경험은 남았다.', fx: { s: { wis: 2 } } } }],
    },
    patent: {
      text: () => '특허를 출원했다. 대기업 몇 곳에서 기술 매입 의사를 타진해 왔다.',
      choices: [
        { t: '특허를 고가에 매각한다', run: (c) => { const m = c.inc * R.float(40, 300); c.fx({ money: m, invention: '특허 발명품' }); return `${LU.fmtMoney(m)}에 특허를 매각했다.`; } },
        { t: '직접 사업화한다', fx: { flag: 'wantsStartup', invention: '특허 발명품' }, r: '발명품으로 창업을 준비한다. (기업 메뉴)', next: ['world', [24, 60]] },
        { t: '인류를 위해 무료로 공개한다', fx: { karma: 8, fame: 12, impact: 8, invention: '공개 발명품' }, r: '전 세계가 당신의 발명을 자유롭게 쓰기 시작했다.', next: ['world', [12, 36]] },
      ],
    },
    world: {
      text: () => '당신의 발명품이 세계 곳곳에서 쓰이고 있다. 사람들의 일상이 바뀌었다.',
      choices: [{ t: '변화를 받아들인다', run: (c) => { const f = R.pick(['computer', 'transport', 'medical', 'energy', 'robot', 'telecom']); c.fx({ tech: { [f]: R.float(1.5, 4) }, fame: 20, impact: 15, ach: 'world_invention' }); LU.hist(`${c.P.name}의 발명이 세계를 바꾸다`, 'science', true); return '세계를 바꾼 발명가로 기록되었다.'; } }],
    },
  });

  // ---------------- 24. 새로운 에너지 기술 ----------------
  LU.chain('new_energy', { title: '새로운 에너지', major: 24, majorName: '새로운 에너지 기술 발견', cat: 'science', rarity: 'rare' }, {
    s: {
      text: () => '실험로에서 이론값을 훨씬 넘는 에너지 효율이 측정되었다. 장비 오류가 아니라면, 에너지 산업의 판도가 바뀔 것이다.',
      choices: [
        { t: '재현 실험을 반복한다', check: { stats: ['energy', 'physics', 'research'], diff: 58 }, ok: { r: '재현에 성공했다. 실증로 건설 계획이 세워진다.', next: ['demo', [12, 24]] }, fail: { r: '재현에 실패했다. 측정 오류였던 것 같다.', fx: { s: { critical: 2 } } } },
      ],
    },
    demo: {
      text: () => '실증로가 가동을 시작했다. 정부와 에너지 기업들이 촉각을 곤두세운다. 기존 에너지 업계의 반발도 거세다.',
      choices: [
        { t: '상용화를 밀어붙인다', check: { stats: ['persuade', 'mgmt', 'energy'], diff: 55 }, ok: { run: (c) => { c.fx({ tech: { energy: 6, env: 3 }, fame: 25, impact: 20, eco: { cycle: 0.3 }, discovery: '차세대 에너지 기술 실증' }); c.W.eco.oil *= 0.7; LU.hist(`${c.P.name}, 차세대 에너지 상용화 — 에너지 혁명 시작`, 'science', true); LU.Events.startChain('science_prize', {}, R.int(12, 48)); return '에너지 혁명이 시작되었다. 화석 연료 시대가 저물고 있다.'; } }, fail: { fx: { stress: 20 }, r: '기득권의 반발로 상용화가 늦춰졌다.' } },
        { t: '국제 공동 연구로 전환한다', fx: { tech: { energy: 3 }, impact: 8, fame: 10, s: { coop: 3 } }, r: '인류 공동의 프로젝트가 되었다.' },
      ],
    },
  });
})();
