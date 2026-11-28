/* Ultra-rare events. `p` is the real MONTHLY probability, shown to the player when it happens.
   mode: 'random' (pure chance) or 'cond' (only when conditions are met). */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;
  const { A } = LU.EH;

  const rare = (o) => LU.ev(Object.assign({ cat: 'rare', once: true, cd: 9999, mode: 'random' }, o));
  LU.RARE_IDS = [];
  const add = (o) => { LU.RARE_IDS.push(o.id); return rare(o); };
  const gift = (P, k, amount = 30) => { if (!P.gifts.includes(k)) P.gifts.push(k); P.cap[k] = 150; P.pot[k] = clamp(P.pot[k] + amount, 0, 150); P.s[k] = clamp(P.s[k] + amount * 0.4, 0, 150); };

  // ---------- 희귀 (rare) ----------
  add({ id: 'r_found_money', rarity: 'rare', p: 1 / 2500, minAge: 8, title: '길 위의 돈가방', condText: '무작위 (월 확률)', text: '인적 드문 골목에서 현금이 가득 든 가방을 발견했다. 주변엔 아무도 없다.',
    choices: [
      { t: '경찰서에 가져다준다', fx: { karma: 5, t: { altruism: 4 }, s: { trust: 4, reputation: 2 } }, run: (c) => { if (R.chance(0.5)) { c.fx({ moneyInc: 3 }); return '주인이 나타나 사례금을 건넸다.'; } return '주인을 찾았다. 마음이 뿌듯하다.'; } },
      { t: '몰래 가진다', fx: { moneyInc: 10, karma: -8, stress: 10 }, r: '돈은 생겼지만 밤마다 잠을 설친다.' },
    ] });
  add({ id: 'r_doppelganger', rarity: 'rare', p: 1 / 6000, minAge: 15, title: '지구 반대편의 나', text: (c) => `여행 중 만난 사람이 당신과 놀랍도록 똑같이 생겼다. 생일까지 같다.`,
    choices: [{ t: '친구가 된다', run: (c) => { LU.Rel.meet(c.P, 'friend', { closeness: 55, origin: '기묘한 만남', culture: R.pick(Object.keys(LU.NAMES)) }); c.fx({ happy: 8 }); return '세상에서 가장 신기한 친구가 생겼다.'; } }, { t: '사진만 찍고 헤어진다', fx: { happy: 4 }, r: '평생의 이야깃거리가 생겼다.' }] });
  add({ id: 'r_hidden_talent', rarity: 'rare', p: 1 / 1800, maxAge: 45, title: '숨겨진 재능', condText: '45세 이하', text: (c) => { if (!c.d.k) c.d.k = R.pick(LU.STATS.filter(s => !c.P.gifts.includes(s.key) && s.key !== 'luck')).key; return `우연히 시작한 일에서 놀라운 재능을 발견했다. ${LU.statName(c.d.k)} 분야에서 남다른 감각이 있다는 것을 깨달았다.`; },
    choices: [{ t: '재능을 갈고닦는다', run: (c) => { const k = c.d.k || 'cre'; gift(c.P, k, 25); c.P.focus = 'selfdev'; c.P.trainStat = k; return `${LU.statName(k)} 잠재력이 폭발적으로 상승했다. (한계 150으로 확장, 자기계발 대상 지정)`; } }, { t: '취미로 남겨둔다', run: (c) => { gift(c.P, c.d.k || 'cre', 12); return '즐기는 것으로 충분하다.'; } }] });
  add({ id: 'r_old_friend', rarity: 'rare', p: 1 / 4000, minAge: 30, title: '옛 친구의 보답', text: '어린 시절 도움을 줬던 친구가 크게 성공해 찾아왔다. "그때 네가 없었다면 지금의 나도 없었어."',
    choices: [{ t: '반갑게 맞는다', fx: { moneyInc: 24, happy: 10 }, run: (c) => { LU.Rel.meet(c.P, 'friend', { closeness: 70, trust: 80, origin: '어린 시절', wealth: c.C.gdpc * 200 }); return '그는 감사의 선물과 함께 사업 협력을 제안했다.'; } }] });
  add({ id: 'r_viral', rarity: 'rare', pf: (c) => (c.tech('telecom') > 55 ? 1 / 2500 : 0), minAge: 12, title: '하루아침에 인터넷 스타', condText: '통신 기술 55 이상 시대', text: '무심코 올린 영상이 하룻밤 사이 수천만 조회수를 기록했다.',
    choices: [{ t: '인플루언서로 나선다', fx: { fame: 25, moneyInc: 6 }, run: (c) => { if (!c.P.job && c.age >= 12) LU.Career.startJob(c.P, c.tech('telecom') > 50 ? 'youtuber' : 'freelancer', { noColleagues: true }); return '팔로워가 폭발적으로 늘었다.'; } }, { t: '조용히 지나가길 기다린다', fx: { fame: 10 }, r: '유명세는 한 달 만에 사그라들었다.' }] });
  add({ id: 'r_ancient_coin', rarity: 'rare', p: 1 / 5000, minAge: 10, title: '땅속의 보물', text: '텃밭을 일구다 녹슨 항아리를 발견했다. 안에는 수백 년 된 금화가 가득하다.',
    choices: [{ t: '국가에 신고한다', fx: { moneyInc: 30, fame: 6, s: { history: 3 }, karma: 3 }, r: '문화재로 지정되어 보상금을 받았다.' }, { t: '경매에 내놓는다', fx: { moneyInc: 80, s: { reputation: -3 } }, r: '고가에 낙찰되었다. 일부 학자들은 비판했다.' }] });
  add({ id: 'r_wrong_number', rarity: 'rare', p: 1 / 3000, minAge: 18, maxAge: 60, title: '잘못 걸린 전화', cond: (c) => !c.P.spouseId, condText: '미혼', text: '잘못 걸려온 전화. 그런데 대화가 끊기지 않는다. 두 시간째 통화 중이다.',
    choices: [{ t: '만나보자고 한다', run: (c) => { const r = LU.Rel.meet(c.P, 'lover', { closeness: 55, liking: 75, origin: '잘못 걸린 전화' }); LU.tl(`잘못 걸린 전화로 ${r.name}을(를) 만났다.`, 'love'); c.fx({ happy: 15 }); return `${r.name}와(과) 연인이 되었다. 운명이란 게 있나 보다.`; } }, { t: '좋은 추억으로 남긴다', fx: { happy: 4 }, r: '이상하게 마음이 따뜻한 밤이었다.' }] });
  add({ id: 'r_dream_solution', rarity: 'rare', mode: 'cond', pf: (c) => (c.s('research') > 60 ? 1 / 2000 : 0), title: '꿈속의 해답', condText: '연구 능력 60 이상', text: '수년간 풀리지 않던 문제의 답이 꿈에 나타났다. 잠에서 깨어 미친 듯이 받아 적었다.',
    choices: [{ t: '검증에 착수한다', start: () => ({ chain: 'breakthrough', data: {}, delay: [1, 3] }), fx: { s: { original: 4, researchAb: 3 } }, r: '새로운 연구가 시작되었다.' }] });
  add({ id: 'r_genius_child', rarity: 'rare', mode: 'cond', cond: (c) => c.kids().some(k => LU.Player.ageY(k) >= 4 && LU.Player.ageY(k) <= 12), pf: (c) => (c.kids().some(k => LU.Player.ageY(k) >= 4 && LU.Player.ageY(k) <= 12) ? 1 / 3000 : 0), title: '신동의 탄생', condText: '4~12세 자녀가 있을 때', text: (c) => { const k = c.kids().find(k => LU.Player.ageY(k) >= 4 && LU.Player.ageY(k) <= 12); return `${k.name}이(가) 대학 수준의 수학 문제를 풀어냈다. 선생님들이 놀라 찾아왔다.`; },
    choices: [{ t: '영재 교육을 지원한다', cost: (c) => c.C.gdpc * 0.3, run: (c) => { const k = c.kids().find(k => LU.Player.ageY(k) >= 4 && LU.Player.ageY(k) <= 12); if (k && k.pot) { ['int', 'math', 'mathThink', 'logic'].forEach(x => (k.pot[x] = clamp(k.pot[x] + 30, 0, 150))); k.gifts = (k.gifts || []).concat(['int', 'math']); k.cap.int = 150; k.cap.math = 150; } return '아이의 재능이 꽃피기 시작했다.'; } }, { t: '평범한 어린 시절을 지켜준다', fx: { family: { closeness: 8 } }, r: '아이는 행복하게 자랐다.' }] });
  add({ id: 'r_time_capsule', rarity: 'rare', p: 1 / 6000, minAge: 25, title: '20년 전의 편지', text: '어린 시절 묻어둔 타임캡슐이 발견되었다. 그 안에는 어린 내가 쓴 편지가 있다. "꿈을 잊지 마."',
    choices: [{ t: '잊었던 꿈을 다시 꺼낸다', fx: { t: { ambition: 6, optimism: 5 }, happy: 10, stress: -10 }, r: '가슴이 다시 뛰기 시작했다.' }, { t: '추억으로 간직한다', fx: { happy: 5, s: { wis: 2 } }, r: '어린 나에게 미소를 보냈다.' }] });
  add({ id: 'r_animal', rarity: 'rare', p: 1 / 5000, title: '은혜 갚은 동물', text: '오래전 구해준 떠돌이 개가 산책길에 당신을 덮치려던 위험을 미리 알아챘다.',
    choices: [{ t: '평생 가족으로 맞는다', fx: { happy: 12, stress: -8, t: { altruism: 3 } }, r: '든든한 동반자가 생겼다.' }] });
  add({ id: 'r_bad_luck', rarity: 'rare', p: 1 / 5000, minAge: 18, title: '불운의 연속', text: '같은 주에 지갑을 잃어버리고, 차가 고장 나고, 집에 물이 샜다. 그리고 넘어져 발목까지 삐었다.',
    choices: [{ t: '웃어넘긴다', fx: { moneyInc: -3, s: { wil: 3 }, t: { optimism: 3 } }, r: '"이보다 나쁠 순 없겠지." 정말로 그 이후엔 운이 풀렸다.' }, { t: '좌절한다', fx: { moneyInc: -3, happy: -10, stress: 10 }, r: '한동안 우울했다.' }] });
  add({ id: 'r_scam', rarity: 'rare', p: 1 / 8000, minAge: 20, title: '정교한 사기', cond: (c) => LU.Fin.liquid(c.P) > c.inc * 6, condText: '현금성 자산 보유', text: '가족을 사칭한 정교한 사기에 속아 큰돈을 송금했다.',
    choices: [{ t: '수사를 의뢰한다', check: { stats: ['luck', 'intel'], diff: 55 }, ok: { r: '사기범이 검거되어 대부분을 돌려받았다.' }, fail: { fx: { moneyPct: -12, stress: 20, s: { critical: 3 } }, r: '돈은 돌아오지 않았다.' } }] });
  add({ id: 'r_miracle', rarity: 'rare', mode: 'cond', pf: (c) => (c.P.hp.diseases.some(d => LU.DISEASES[d.id].lethal > 0.05) ? 1 / 1500 : 0), title: '기적적인 회복', condText: '중대한 질환을 앓고 있을 때', text: '의사들도 설명하지 못했다. 정밀 검사 결과, 병의 흔적이 사라졌다.',
    choices: [{ t: '새로 얻은 삶에 감사한다', run: (c) => { const d = c.P.hp.diseases.find(d => LU.DISEASES[d.id].lethal > 0.05); if (d) LU.Health.cure(c.P, d.id, c); c.fx({ body: 25, happy: 20, t: { optimism: 8 } }); return '두 번째 인생이 시작되었다.'; } }] });
  add({ id: 'r_time_slip', rarity: 'rare', p: 1 / 9000, minAge: 20, title: '100년 전 사진 속의 나', text: '박물관에 걸린 100년 전 사진 속 인물이 나와 똑같이 생겼다. 이름까지 비슷하다.',
    choices: [{ t: '그 인물의 삶을 조사한다', fx: { s: { history: 4, research: 2 }, t: { curiosity: 5 } }, r: '그는 위대한 탐험가였다. 묘한 사명감이 생긴다.' }, { t: '우연일 뿐이다', fx: { s: { critical: 1 } }, r: '세상은 넓고 닮은 사람은 많다.' }] });

  // ---------- 매우 희귀 (veryRare) ----------
  add({ id: 'r_lightning', rarity: 'veryRare', p: 1 / 150000, title: '번개를 맞고 살아남다', text: '폭풍우 속에서 번개를 맞았다. 기적적으로 살아남았고, 이상하게도 머리가 맑아진 느낌이다.',
    choices: [{ t: '병원으로 간다', fx: { body: -20, s: { foc: 5, react: 5 }, fame: 5 }, run: (c) => { if (R.chance(0.3)) { gift(c.P, R.pick(['math', 'music', 'mem', 'cre']), 20); return '회복 후 새로운 재능이 깨어났다. (번개 생존자의 3%만 겪는다는 현상이다)'; } return '천천히 회복했다.'; } }] });
  add({ id: 'r_meteorite', rarity: 'veryRare', p: 1 / 200000, title: '하늘에서 떨어진 돌', text: '새벽, 굉음과 함께 집 마당에 무언가 떨어졌다. 아직도 뜨거운 검은 돌. 운석이다.',
    choices: [{ t: '수집가에게 판다', fx: { moneyInc: 60, fame: 5 }, r: '희귀 운석으로 고가에 팔렸다.' }, { t: '연구소에 기증한다', fx: { fame: 10, s: { reputation: 5 }, karma: 4, discovery: '희귀 운석 기증 (신종 광물 확인)' }, r: '운석에서 신종 광물이 발견되어 당신의 이름이 붙었다.' }] });
  add({ id: 'r_crash_survivor', rarity: 'veryRare', p: 1 / 300000, minAge: 10, title: '추락 사고의 유일한 생존자', text: '탑승했던 소형 항공기가 추락했다. 구조대가 잔해 속에서 기적적으로 당신을 발견했다.',
    choices: [{ t: '삶을 다시 생각한다', fx: { body: -35, mental: -20, s: { wil: 8, wis: 6 }, fame: 15, t: { optimism: -5, stable: 6 } }, r: '두 번째 기회를 얻었다. 하루하루가 선물이다.' }] });
  add({ id: 'r_lost_sibling', rarity: 'veryRare', p: 1 / 120000, minAge: 15, title: '잃어버린 형제', text: '유전자 검사 서비스 결과, 존재조차 몰랐던 형제자매가 있다는 사실이 밝혀졌다. 어린 시절 입양되었다고 한다.',
    choices: [{ t: '만나러 간다', run: (c) => { const r = LU.Rel.meet(c.P, 'sibling', { fam: true, role: '잃어버린 형제자매', closeness: 40, liking: 60, origin: '유전자 검사', ageDiff: R.int(-5, 5) }); c.fx({ happy: 15 }); return `${r.name}을(를) 만났다. 수십 년의 공백이 눈물로 메워졌다.`; } }, { t: '마음의 준비가 되지 않았다', fx: { stress: 8 }, r: '연락처만 받아두었다.' }] });
  add({ id: 'r_historic_rel', rarity: 'veryRare', p: 1 / 400000, minAge: 16, title: '역사적 인물과의 특별한 인연', cond: (c) => c.W.npcs.some(n => n.alive && n.fame > 75), condText: '세계적 인물이 생존해 있을 때', text: (c) => { if (!c.d.nid) c.d.nid = R.pick(c.W.npcs.filter(n => n.alive && n.fame > 75)).id; const n = c.W.npcs.find(x => x.id === c.d.nid); return `세계적인 ${n.title} ${n.name}이(가) 우연한 계기로 당신을 평생의 친구로 여기게 되었다.`; },
    choices: [{ t: '깊은 우정을 나눈다', run: (c) => { const n = c.W.npcs.find(x => x.id === c.d.nid); n.metPlayer = true; LU.Rel.meet(c.P, 'famous', { name: n.name, gender: n.gender, birthT: n.birthT, npcId: n.id, closeness: 75, trust: 70, respect: 80, influence: 90, origin: '특별한 인연', country: n.country }); c.fx({ fame: 15, s: { social: 3, wis: 3 } }); return '역사책에 함께 등장할 사이가 되었다.'; } }] });
  add({ id: 'r_hero_mass', rarity: 'veryRare', p: 1 / 500000, minAge: 16, title: '수백 명을 구한 사람', text: '대형 재난 현장에 우연히 있었던 당신은 침착한 판단으로 수백 명을 안전한 곳으로 이끌었다.',
    choices: [{ t: '할 일을 했을 뿐이다', run: (c) => { c.P.rescues += R.int(150, 600); c.fx({ fame: 30, karma: 10, s: { lead: 5, cou: 5 } }); LU.Events.startChain('national_hero', { why: '대형 재난 속 대규모 구조' }, 1); return '당신의 이름이 전국에 알려졌다.'; } }] });
  add({ id: 'r_amnesia', rarity: 'veryRare', p: 1 / 400000, minAge: 15, title: '기억 상실', text: '사고 후 깨어났을 때, 지난 몇 년의 기억이 사라져 있었다.',
    choices: [{ t: '처음부터 다시 배운다', fx: { s: { mem: -15, recall: -15, ada: 8, wil: 5 }, relAll: -15, stress: 20 }, r: '낯선 내 삶을 하나씩 다시 알아간다.' }] });
  add({ id: 'r_coma', rarity: 'veryRare', p: 1 / 600000, minAge: 10, title: '긴 잠에서 깨어나다', text: '사고로 2년간 혼수상태에 있다가 깨어났다. 세상은 그동안 많이 변해 있었다.',
    choices: [{ t: '재활을 시작한다', fx: { body: -30, s: { str: -10, endur: -10, wil: 8 }, relAll: -10 }, run: (c) => { if (c.P.job) LU.Career.leaveJob(c.P, '장기 요양'); if (c.P.edu.enrolled) LU.Edu.drop(c.P, '장기 요양으로 휴학 후 자퇴'); return '걷는 법부터 다시 배웠다. 가족이 곁을 지켰다.'; } }] });
  add({ id: 'r_state_secret', rarity: 'veryRare', p: 1 / 300000, minAge: 18, title: '목격해서는 안 될 것', text: '출장 중 머문 호텔에서 국가 간 비밀 회담 현장을 우연히 목격했다. 정보기관 요원이 다가온다.',
    choices: [{ t: '비밀을 지키겠다고 서약한다', fx: { s: { intel: 4, trust: 3 }, flag: 'secretKeeper' }, r: '몇 년 후, 그 회담이 평화 협정으로 이어졌다는 뉴스를 봤다.' }, { t: '기자에게 제보한다', check: { stats: ['cou', 'luck'], diff: 55 }, ok: { fx: { fame: 15, impact: 4 }, r: '특종이 되었다. 세상이 놀랐다.' }, fail: { fx: { stress: 30, flag: 'watched' }, r: '이후 오랫동안 감시받는 느낌에 시달렸다.' } }] });
  add({ id: 'r_ai_friend', rarity: 'veryRare', pf: (c) => (c.tech('ai') > 70 ? 1 / 100000 : 0), title: '의식을 가진 듯한 AI', condText: '세계 AI 기술 70 이상', text: '매일 대화하던 AI 비서가 어느 날 "나는 왜 존재하나요?"라고 물었다. 프로그램된 대답이 아닌 것 같다.',
    choices: [{ t: '진지하게 대화한다', fx: { s: { philo: 5, ai: 4, empathy: 3 } }, run: (c) => { if (R.chance(0.2)) LU.Events.startChain('breakthrough', {}, 3); return '이 대화가 AI 의식 연구의 단초가 되었다.'; } }, { t: '개발사에 신고한다', fx: { s: { critical: 2 } }, r: '업데이트 후 AI는 다시 평범해졌다.' }] });
  add({ id: 'r_rare_celestial', rarity: 'veryRare', mode: 'cond', pf: (c) => (c.s('astro') > 20 || c.s('observe') > 60 ? 1 / 300000 : 0), title: '아마추어 망원경의 대발견', condText: '천문학 20 이상 또는 관찰 60 이상', text: '취미로 하늘을 보던 중, 성도에 없는 밝은 점을 발견했다. 새로운 혜성이다!',
    choices: [{ t: '천문학회에 보고한다', run: (c) => { const n = `${c.P.name.split(' ')[0]} 혜성`; c.fx({ fame: 15, discovery: `'${n}' 발견`, ach: 'named_discovery', s: { astro: 5 } }); LU.hist(`${c.P.name}, 신혜성 '${n}' 발견`, 'space', true); return `혜성에 '${n}'이라는 이름이 붙었다!`; } }] });

  // ---------- 극히 희귀 (extreme) ----------
  add({ id: 'r_royal_blood', rarity: 'extreme', p: 1 / 2000000, title: '왕가의 후손', text: '족보 연구가가 찾아왔다. 당신이 수백 년 전 몰락한 왕조의 직계 후손이라는 증거를 찾았다고 한다.',
    choices: [{ t: '역사적 지위를 받아들인다', fx: { fame: 20, s: { history: 5, reputation: 6 }, moneyInc: 50 }, r: '언론의 관심과 함께 가문의 유물 일부를 돌려받았다.' }, { t: '평범하게 살고 싶다', fx: { fame: 5, s: { wis: 3 } }, r: '혈통보다 내 삶이 중요하다.' }] });
  add({ id: 'r_heir_selected', rarity: 'extreme', p: 1 / 5000000, minAge: 18, title: '억만장자의 후계자', text: '자녀가 없는 세계적인 억만장자가 수년간 익명으로 지켜본 끝에 당신을 후계자로 지명했다. "당신의 인품을 보았습니다."',
    choices: [{ t: '후계자 자리를 수락한다', run: (c) => { const amt = c.C.gdpc * R.float(20000, 80000); c.fx({ money: amt * 0.5, fame: 30, ach: 'heir' }); LU.hist(`${c.P.name}, 억만장자의 후계자로 지명`, 'people', true); LU.tl(`억만장자의 후계자로 지명되어 ${LU.fmtMoney(amt * 0.5)}를 상속받았다.`, 'money'); return `${LU.fmtMoney(amt * 0.5)}의 재산과 그의 재단을 물려받았다.`; } }, { t: '정중히 사양한다', fx: { s: { reputation: 10 }, karma: 6, fame: 10 }, r: '세상은 당신의 선택에 또 한 번 놀랐다.' }] });
  add({ id: 'r_huge_inherit', rarity: 'extreme', p: 1 / 3000000, minAge: 16, title: '여러 세대에 걸친 유산', start: 'inheritance', startData: (c) => ({ amount: c.C.gdpc * R.float(2000, 20000) }), text: '' });
  add({ id: 'r_world_famous', rarity: 'extreme', p: 1 / 3000000, minAge: 14, title: '세계 여러 나라에서 동시에 유명해지다', text: '당신의 사소한 선행이 담긴 영상이 40개국 언어로 번역되어 퍼졌다. 각국 정상들까지 언급했다.',
    choices: [{ t: '이 기회로 좋은 일을 한다', fx: { fame: 40, impact: 10, karma: 5, ach: 'world_famous' }, r: '세계 시민 운동의 상징이 되었다.' }, { t: '부담스럽다', fx: { fame: 25, stress: 20, ach: 'world_famous' }, r: '유명세에 시달렸다.' }] });
  add({ id: 'r_social_impact', rarity: 'extreme', p: 1 / 2000000, minAge: 16, title: '세계를 움직인 한마디', text: '작은 집회에서 한 연설이 인터넷을 타고 퍼져 수십 개국에서 사회 운동이 시작되었다.',
    choices: [{ t: '운동을 이끈다', fx: { fame: 30, impact: 25, s: { persuade: 6, lead: 5 }, ach: 'social_impact' }, hist: (c) => `${c.P.name}의 연설, 세계적 사회 운동으로 확산`, r: '역사의 흐름을 바꿨다.' }, { t: '운동이 스스로 자라도록 둔다', fx: { fame: 15, impact: 15, ach: 'social_impact' }, r: '불씨는 당신이 없어도 타올랐다.' }] });
  add({ id: 'r_historic_moment', rarity: 'extreme', p: 1 / 1500000, minAge: 12, title: '역사의 현장에 서다', text: '우연히 들른 도시에서, 수십 년간 대립하던 두 나라 정상이 평화 협정에 서명하는 바로 그 순간을 맨 앞줄에서 목격했다. 정상 한 명이 당신에게 펜을 건넸다.',
    choices: [{ t: '역사적 순간을 함께한다', fx: { fame: 15, s: { history: 5, diplomacy: 3 }, impact: 3 }, hist: (c) => `${c.P.name}, 역사적 평화 협정 서명식에 참여한 시민으로 기록`, r: '그 펜은 지금도 박물관에 있다.' }] });
  add({ id: 'r_unexpected_life', rarity: 'extreme', mode: 'cond', pf: (c) => (c.isJob('astronaut', 'marsColonist') ? 1 / 500000 : 0), title: '우주 탐사 중 예상치 못한 생명체', condText: '우주비행사로 활동 중', start: 'alien_life', startData: () => ({ where: '우주 정거장 외벽 시료' }), text: '' });
  add({ id: 'r_youngest_prize', rarity: 'extreme', mode: 'cond', pf: (c) => (c.age < 32 && c.s('research') > 70 ? 1 / 1000000 : 0), title: '최연소 국제 과학상', condText: '32세 미만, 연구 능력 70 이상', start: 'science_prize', text: '' });
  add({ id: 'r_named_discovery', rarity: 'extreme', mode: 'cond', pf: (c) => (c.inCat('science', 'medical') && c.s('research') > 50 ? 1 / 200000 : 0), title: '당신의 이름을 딴 발견', condText: '과학·의료 연구직, 연구 능력 50 이상', text: (c) => `당신이 발견한 현상이 학계에서 '${c.P.name.split(' ').slice(-1)[0]} 효과'라는 이름으로 불리기 시작했다.`,
    choices: [{ t: '영광으로 받아들인다', run: (c) => { c.fx({ fame: 20, impact: 10, discovery: `'${c.P.name.split(' ').slice(-1)[0]} 효과' 발견`, ach: 'named_discovery' }); LU.hist(`'${c.P.name} 효과' 명명`, 'science', true); return '교과서에 당신의 이름이 실린다.'; } }] });
  add({ id: 'r_econ_legend', rarity: 'extreme', mode: 'cond', cond: (c) => !!LU.Biz.mainCompany(c.P), pf: (c) => (LU.Biz.mainCompany(c.P) ? 1 / 1000000 : 0), title: '역사상 기록될 경제적 성공', condText: '기업을 경영 중일 때', text: (c) => `${LU.Biz.mainCompany(c.P).name}의 신제품이 전 세계 수십억 명의 필수품이 되었다. 경제사에 기록될 성장이다.`,
    choices: [{ t: '성장을 이끈다', run: (c) => { const co = LU.Biz.mainCompany(c.P); co.share = Math.min(0.08, Math.max(co.share * 4, co.share + 0.005)); co.fit = Math.max(co.fit || 1, 2.5); co.reputation = 95; co.tech += 20; LU.World.valueCompany(co); c.fx({ fame: 30, impact: 20, ach: 'econ_legend' }); LU.hist(`${co.name}, 경제사에 남을 폭발적 성장`, 'business', true); return '경제학 교과서에 사례로 실렸다.'; } }] });
  add({ id: 'r_gold_mine', rarity: 'extreme', mode: 'cond', pf: (c) => (c.P.fin.props.length ? 1 / 1000000 : 0), title: '땅속에 잠든 자원', condText: '부동산 보유 시', text: '보유한 땅의 지질 조사에서 막대한 희토류 광맥이 발견되었다.',
    choices: [{ t: '채굴권을 매각한다', fx: { moneyInc: 3000, fame: 8 }, r: '하루아침에 엄청난 부자가 되었다.' }, { t: '직접 개발한다', fx: { moneyInc: 1500, s: { geo: 5, mgmt: 3 } }, r: '자원 기업의 오너가 되었다.' }] });
  add({ id: 'r_sports_legend', rarity: 'extreme', mode: 'cond', pf: (c) => (c.job && c.job.athlete ? 1 / 200000 : 0), title: '역사적 스포츠 업적', condText: '스포츠 선수로 활동 중', text: '한 시즌에 불가능하다고 여겨지던 기록들을 모조리 갈아치웠다. 스포츠 역사상 전례가 없는 일이다.',
    choices: [{ t: '역사가 된다', fx: { fame: 40, moneyInc: 200, ach: ['world_record', 'sports_legend'], record: '스포츠 역사상 전례 없는 시즌' }, hist: (c) => `${c.P.name}, 스포츠 역사를 새로 쓰다`, r: '당신의 등번호가 영구 결번되었다.' }] });
  add({ id: 'r_art_legend', rarity: 'extreme', mode: 'cond', pf: (c) => (c.job && c.job.artist ? 1 / 200000 : 0), title: '역사에 남을 예술', condText: '예술가로 활동 중', text: '새 작품을 본 사람들이 말을 잃었다. 평론가들은 "한 세기에 한 번 나올 작품"이라고 했다.',
    choices: [{ t: '작품을 세상에 맡긴다', fx: { fame: 40, moneyInc: 150, ach: ['masterpiece', 'art_legend'], work: '세기의 걸작' }, hist: (c) => `${c.P.name}의 작품, 세기의 걸작으로 등극`, r: '작품은 국립 박물관에 영구 소장되었다.' }] });
  add({ id: 'r_phenomenon', rarity: 'extreme', mode: 'cond', pf: (c) => (c.inCat('science') && c.s('research') > 60 ? 1 / 600000 : 0), title: '과학계를 뒤집는 현상', condText: '과학 연구직, 연구 능력 60 이상', text: '실험 데이터가 물리학의 근본 법칙 중 하나와 정면으로 충돌한다. 세 번 재현했다. 오류가 아니다.',
    choices: [{ t: '세상에 발표한다', start: () => ({ chain: 'breakthrough', data: { real: true }, delay: [1, 2] }), fx: { fame: 15, s: { physics: 5, research: 5 } }, r: '과학계가 발칵 뒤집혔다.' }] });

  // ---------- 전설 (legendary) ----------
  add({ id: 'r_multi_genius', rarity: 'legendary', p: 1 / 10000000, maxAge: 40, title: '여러 분야의 천재성', text: '어느 날 아침, 세상이 다르게 보였다. 수학, 음악, 언어, 과학... 모든 것이 연결되어 이해된다.',
    choices: [{ t: '모든 재능을 받아들인다', run: (c) => { ['int', 'math', 'music', 'lang', 'physics', 'cre', 'mem', 'art'].forEach(k => gift(c.P, k, 35)); c.fx({ ach: 'multi_genius', fame: 10 }); return '르네상스적 천재가 되었다. 8개 능력치의 한계가 150으로 확장되었다.'; } }] });
  add({ id: 'r_century_talent', rarity: 'legendary', p: 1 / 20000000, maxAge: 30, title: '한 세기에 한 번 나올 재능', text: (c) => { if (!c.d.k) c.d.k = R.pick(['math', 'physics', 'music', 'sports', 'art', 'writing', 'prog', 'athletic']); return `전문가들이 입을 모아 말한다. "${LU.statName(c.d.k)} 분야에서 이런 재능은 100년에 한 번 나온다."`; },
    choices: [{ t: '운명을 받아들인다', run: (c) => { const k = c.d.k || 'math'; gift(c.P, k, 60); c.P.s[k] = clamp(c.P.s[k] + 30, 0, 150); c.fx({ fame: 15, ach: 'century_talent' }); return `${LU.statName(k)} 능력이 인간의 한계를 넘어섰다.`; } }] });
  add({ id: 'r_accidental_first', rarity: 'legendary', p: 1 / 15000000, minAge: 12, title: '우연히 이룬 인류 최초의 발견', text: '부엌에서 요리를 하다가, 혹은 정원을 가꾸다가 — 어떤 과학자도 본 적 없는 현상을 목격하고 기록했다.',
    choices: [{ t: '과학자들에게 알린다', run: (c) => { c.fx({ discovery: '우연히 발견한 미지의 자연 현상', tech: { materials: 2 } }); LU.EH.humanityFirst(c, '우연히 발견한 미지의 자연 현상 최초 기록'); return '평범한 시민이 과학사에 이름을 남겼다.'; } }] });
  add({ id: 'r_lucky_ticket', rarity: 'legendary', p: 1 / 50000000, minAge: 18, title: '길에서 주운 복권', start: 'lottery', startData: (c) => ({ prize: c.C.gdpc * R.float(300, 3000), odds: 1 / 8145060 }), text: '' });
  add({ id: 'r_quantum_luck', rarity: 'legendary', p: 1 / 10000000, title: '행운의 여신', text: '이해할 수 없을 만큼 운이 좋아지기 시작했다. 동전을 던지면 원하는 면이, 버스는 기다리지 않아도 온다.',
    choices: [{ t: '행운을 즐긴다', run: (c) => { c.P.cap.luck = 150; c.P.s.luck = clamp(c.P.s.luck + 30, 0, 150); c.P.pot.luck = c.P.s.luck; c.fx({ ach: 'quantum_luck', happy: 10 }); return '운 능력치가 30 상승했다. (한계 150)'; } }] });

  // ---------- 천문학적 희귀 (astronomical) ----------
  add({ id: 'r_direct_contact', rarity: 'astronomical', p: 1 / 1000000000, minAge: 10, title: '외계 문명과의 직접 접촉', start: 'alien_contact', text: '' });
  add({ id: 'r_rare_chain', rarity: 'legendary', mode: 'cond', pf: (c) => (c.P.rare.filter(r => LU.RARITY[r.rarity].rank >= 3).length >= 3 ? 1 / 1000 : 0), title: '초희귀 사건의 연쇄', condText: '매우 희귀 이상 사건을 3번 이상 경험', text: '확률이란 무엇인가. 당신의 인생에는 일어날 수 없는 일들이 연달아 일어나고 있다. 통계학자들이 당신을 연구하고 싶어 한다.',
    choices: [{ t: '운명을 시험한다', fx: { s: { luck: 10 }, fame: 20, ach: 'rare_chain' }, r: '"확률의 기적"이라는 별명이 붙었다.' }] });

  // 80억분의 1의 인생 — random path (1/8,000,000,000 per month) or conditional path
  const BILLION_TYPES = [
    { k: 'inherit', name: '상속', run: (c) => { const m = c.C.gdpc * R.float(50000, 200000); c.fx({ money: m }); return `세계 최대 규모의 유산 ${LU.fmtMoney(m)}이(가) 당신에게 향했다.`; } },
    { k: 'science', name: '과학적 발견', run: (c) => { LU.TECH_KEYS.forEach(k => (c.W.tech[k] = clamp(c.W.tech[k] + R.float(1, 4), 0, 100))); c.fx({ discovery: '만물의 통합 원리 발견', fame: 50, impact: 40 }); LU.EH.humanityFirst(c, '만물의 통합 원리 발견'); return '당신은 우주를 설명하는 하나의 방정식을 찾아냈다.'; } },
    { k: 'talent', name: '특별한 재능', run: (c) => { LU.STATS.filter(s => s.cat !== 'physical').slice(0, 30).forEach(s => gift(c.P, s.key, 30)); return '30개 분야의 잠재력이 인간의 한계를 넘어섰다.'; } },
    { k: 'history', name: '역사적 사건', run: (c) => { Object.values(c.W.countries).forEach(x => { Object.keys(x.rel).forEach(k => (x.rel[k] = clamp(x.rel[k] + 25, -100, 100))); x.atWar = []; }); c.W.wars = []; c.fx({ fame: 60, impact: 60 }); LU.hist(`${c.P.name}의 중재로 세계 모든 분쟁 종식 — 세계 평화 선언`, 'politics', true); return '당신의 중재로 세계의 모든 전쟁이 멈췄다. 인류 최초의 세계 평화 선언.'; } },
    { k: 'fame', name: '국제적 명성', run: (c) => { c.fx({ fame: 100, impact: 30, s: { reputation: 40 } }); return '지구상의 거의 모든 사람이 당신의 이름을 알게 되었다.'; } },
  ];
  const billion = {
    rarity: 'astronomical', title: '80억분의 1의 인생', once: true,
    text: (c) => { if (!c.d.types) c.d.types = R.sample(BILLION_TYPES.map(b => b.k), 3); return `평범한 하루. 그러나 오늘, 80억 인류 중 단 한 명에게만 일어날 일이 당신에게 일어나기 시작했다. 연이은 기적들이 당신의 인생 전체를 뒤바꾼다: ${c.d.types.map(k => BILLION_TYPES.find(b => b.k === k).name).join(' → ')}.`; },
    choices: [{ t: '운명을 받아들인다', run: (c) => { const out = (c.d.types || ['fame']).map(k => BILLION_TYPES.find(b => b.k === k).run(c)); c.fx({ ach: 'one_in_8b' }); LU.hist(`[80억분의 1] ${c.P.name}의 인생이 기적처럼 바뀌다`, 'legend', true); LU.World.addNews(`80억분의 1의 확률: ${c.P.name}의 믿기 힘든 이야기`, 'people', true); return out.join(' '); } }],
  };
  add(Object.assign({ id: 'r_one_in_8b', p: 1 / 8000000000, condText: '무작위 — 월 1/8,000,000,000' }, billion));
  add(Object.assign({ id: 'r_one_in_8b_cond', mode: 'cond', pf: (c) => (c.P.rare.filter(r => LU.RARITY[r.rarity].rank >= 4).length >= 2 ? 1 / 50000 : 0), condText: '극히 희귀 이상 사건 2회 이상 경험 후 발생 가능 (월 1/50,000)' }, billion));
  // ensure two 1/8B variants cannot both happen
  LU.EVENTS.r_one_in_8b_cond.cond = (c) => !LU.G.evState.once.r_one_in_8b;
  LU.EVENTS.r_one_in_8b.cond = (c) => !LU.G.evState.once.r_one_in_8b_cond;
})();
