/* Stats, personality traits, majors */
(function () {
  'use strict';
  const LU = globalThis.LU;

  LU.STAT_CATS = {
    basic: '기본 능력', mental: '정신·학습 능력', social: '사회 능력', physical: '신체 능력', pro: '전문 능력',
  };

  // [key, name, category]
  const S = [
    // 기본 (16)
    ['int', '지능', 'basic'], ['wis', '지혜', 'basic'], ['con', '체력', 'basic'], ['wil', '정신력', 'basic'],
    ['cha', '매력', 'basic'], ['luck', '운', 'basic'], ['cre', '창의력', 'basic'], ['foc', '집중력', 'basic'],
    ['mem', '기억력', 'basic'], ['lrn', '학습 능력', 'basic'], ['jud', '판단력', 'basic'], ['per', '인내력', 'basic'],
    ['cou', '용기', 'basic'], ['ada', '적응력', 'basic'], ['dil', '성실성', 'basic'], ['sel', '자기관리', 'basic'],
    // 정신 및 학습 (15)
    ['logic', '논리', 'mental'], ['analysis', '분석', 'mental'], ['probsolve', '문제 해결', 'mental'], ['mathThink', '수학적 사고', 'mental'],
    ['reason', '추론', 'mental'], ['observe', '관찰', 'mental'], ['recall', '기억', 'mental'], ['attention', '집중', 'mental'],
    ['original', '독창성', 'mental'], ['infoProc', '정보 처리', 'mental'], ['comprehend', '이해력', 'mental'], ['critical', '비판적 사고', 'mental'],
    ['researchAb', '연구 능력', 'mental'], ['plan', '계획 능력', 'mental'], ['decide', '의사 결정', 'mental'],
    // 사회 (12)
    ['social', '사회성', 'social'], ['negot', '협상력', 'social'], ['persuade', '설득력', 'social'], ['lead', '리더십', 'social'],
    ['empathy', '공감 능력', 'social'], ['comm', '의사소통', 'social'], ['diploAb', '외교 능력', 'social'], ['orgMgmt', '조직 관리', 'social'],
    ['interp', '대인 관계', 'social'], ['mediate', '갈등 조정', 'social'], ['trust', '신뢰도', 'social'], ['reputation', '평판', 'social'],
    // 신체 (10)
    ['str', '근력', 'physical'], ['endur', '지구력', 'physical'], ['agi', '민첩성', 'physical'], ['flex', '유연성', 'physical'],
    ['react', '반응 속도', 'physical'], ['balance', '균형', 'physical'], ['dex', '손재주', 'physical'], ['athletic', '운동 능력', 'physical'],
    ['health', '건강', 'physical'], ['recover', '회복력', 'physical'],
    // 전문 (60)
    ['math', '수학', 'pro'], ['physics', '물리학', 'pro'], ['chem', '화학', 'pro'], ['bio', '생물학', 'pro'],
    ['med', '의학', 'pro'], ['eng', '공학', 'pro'], ['ee', '전기공학', 'pro'], ['semi', '반도체', 'pro'],
    ['computer', '컴퓨터', 'pro'], ['prog', '프로그래밍', 'pro'], ['ai', '인공지능', 'pro'], ['robot', '로봇공학', 'pro'],
    ['aero', '항공공학', 'pro'], ['space', '우주공학', 'pro'], ['astro', '천문학', 'pro'], ['econ', '경제', 'pro'],
    ['finance', '금융', 'pro'], ['mgmt', '경영', 'pro'], ['politics', '정치', 'pro'], ['law', '법률', 'pro'],
    ['diplomacy', '외교', 'pro'], ['military', '군사 전략', 'pro'], ['intel', '정보 분석', 'pro'], ['history', '역사', 'pro'],
    ['philo', '철학', 'pro'], ['psych', '심리학', 'pro'], ['art', '예술', 'pro'], ['music', '음악', 'pro'],
    ['sports', '스포츠', 'pro'], ['cook', '요리', 'pro'], ['arch', '건축', 'pro'], ['design', '디자인', 'pro'],
    ['lang', '언어', 'pro'], ['survival', '생존', 'pro'], ['explore', '탐사', 'pro'], ['drive', '운전', 'pro'],
    ['pilot', '항공 조종', 'pro'], ['research', '연구', 'pro'], ['stat', '통계', 'pro'], ['marketing', '마케팅', 'pro'],
    ['account', '회계', 'pro'], ['geo', '지질학', 'pro'], ['ocean', '해양학', 'pro'], ['meteo', '기상학', 'pro'],
    ['genetics', '유전공학', 'pro'], ['material', '재료공학', 'pro'], ['energy', '에너지공학', 'pro'], ['security', '보안', 'pro'],
    ['gamedev', '게임 개발', 'pro'], ['writing', '글쓰기', 'pro'], ['acting', '연기', 'pro'], ['photo', '사진', 'pro'],
    ['journal', '저널리즘', 'pro'], ['theology', '신학', 'pro'], ['agri', '농업', 'pro'], ['sail', '항해', 'pro'],
    ['teach', '교육학', 'pro'], ['nursing', '간호', 'pro'], ['pharma', '약학', 'pro'], ['vet', '수의학', 'pro'],
  ];
  LU.STATS = S.map(([key, name, cat]) => ({ key, name, cat }));
  LU.STAT = {}; LU.STATS.forEach(s => (LU.STAT[s.key] = s));
  LU.STAT_KEYS = LU.STATS.map(s => s.key);
  LU.statName = (k) => (LU.STAT[k] ? LU.STAT[k].name : (LU.TRAIT[k] ? LU.TRAIT[k].name : k));

  // Personality traits (0-100)
  const T = [
    ['ambition', '야망'], ['curiosity', '호기심'], ['optimism', '낙관성'], ['caution', '신중함'], ['risk', '위험 감수'],
    ['altruism', '이타성'], ['compete', '경쟁심'], ['independ', '독립성'], ['sociable', '사교성'], ['impulsive', '충동성'],
    ['responsib', '책임감'], ['creativeT', '창의적 성향'], ['realism', '현실주의'], ['stable', '감정적 안정'],
    ['adventure', '모험심'], ['aspire', '야심'], ['leaderT', '리더 성향'], ['coop', '협력 성향'],
  ];
  LU.TRAITS = T.map(([key, name]) => ({ key, name }));
  LU.TRAIT = {}; LU.TRAITS.forEach(t => (LU.TRAIT[t.key] = t));
  LU.TRAIT_KEYS = LU.TRAITS.map(t => t.key);

  // Majors / fields of study: key -> {name, stats trained, group}
  LU.MAJORS = {
    physics: { name: '물리학', stats: ['physics', 'math', 'mathThink', 'logic', 'research', 'researchAb'], group: 'sci' },
    math: { name: '수학', stats: ['math', 'mathThink', 'logic', 'reason', 'stat', 'probsolve'], group: 'sci' },
    chem: { name: '화학', stats: ['chem', 'research', 'observe', 'analysis', 'material'], group: 'sci' },
    bio: { name: '생명과학', stats: ['bio', 'genetics', 'research', 'observe', 'chem'], group: 'sci' },
    astro: { name: '천문학', stats: ['astro', 'physics', 'math', 'observe', 'research', 'space'], group: 'sci' },
    geo: { name: '지구과학', stats: ['geo', 'ocean', 'meteo', 'observe', 'explore'], group: 'sci' },
    env: { name: '환경과학', stats: ['bio', 'meteo', 'energy', 'analysis', 'research'], group: 'sci' },
    archaeo: { name: '고고학', stats: ['history', 'explore', 'observe', 'research', 'survival'], group: 'hum' },
    cs: { name: '컴퓨터공학', stats: ['computer', 'prog', 'ai', 'logic', 'security', 'gamedev'], group: 'eng' },
    ee: { name: '전기전자공학', stats: ['ee', 'semi', 'eng', 'physics', 'math'], group: 'eng' },
    mech: { name: '기계공학', stats: ['eng', 'robot', 'physics', 'dex', 'material'], group: 'eng' },
    aero: { name: '항공우주공학', stats: ['aero', 'space', 'eng', 'physics', 'pilot'], group: 'eng' },
    materials: { name: '재료공학', stats: ['material', 'chem', 'semi', 'eng', 'research'], group: 'eng' },
    energy: { name: '에너지공학', stats: ['energy', 'physics', 'eng', 'ee', 'research'], group: 'eng' },
    med: { name: '의학', stats: ['med', 'bio', 'chem', 'empathy', 'dex', 'pharma'], group: 'med' },
    nursing: { name: '간호학', stats: ['nursing', 'med', 'empathy', 'endur', 'comm'], group: 'med' },
    pharm: { name: '약학', stats: ['pharma', 'chem', 'bio', 'med', 'analysis'], group: 'med' },
    vet: { name: '수의학', stats: ['vet', 'bio', 'med', 'empathy', 'dex'], group: 'med' },
    econ: { name: '경제학', stats: ['econ', 'finance', 'stat', 'analysis', 'math'], group: 'biz' },
    biz: { name: '경영학', stats: ['mgmt', 'marketing', 'account', 'finance', 'lead', 'negot'], group: 'biz' },
    law: { name: '법학', stats: ['law', 'logic', 'persuade', 'critical', 'writing'], group: 'soc' },
    poli: { name: '정치외교학', stats: ['politics', 'diplomacy', 'persuade', 'history', 'diploAb', 'lang'], group: 'soc' },
    hist: { name: '역사학', stats: ['history', 'writing', 'critical', 'research', 'philo'], group: 'hum' },
    philo: { name: '철학', stats: ['philo', 'logic', 'critical', 'wis', 'writing'], group: 'hum' },
    psych: { name: '심리학', stats: ['psych', 'empathy', 'stat', 'observe', 'research'], group: 'soc' },
    lang: { name: '어문학', stats: ['lang', 'writing', 'comm', 'comprehend', 'history'], group: 'hum' },
    journal: { name: '언론정보학', stats: ['journal', 'writing', 'comm', 'intel', 'photo'], group: 'soc' },
    art: { name: '미술', stats: ['art', 'design', 'cre', 'original', 'dex'], group: 'art' },
    music: { name: '음악', stats: ['music', 'cre', 'per', 'original', 'dex'], group: 'art' },
    film: { name: '연극영화', stats: ['acting', 'art', 'writing', 'cha', 'photo'], group: 'art' },
    design: { name: '디자인', stats: ['design', 'art', 'cre', 'marketing', 'computer'], group: 'art' },
    sport: { name: '체육', stats: ['sports', 'athletic', 'endur', 'str', 'agi'], group: 'sport' },
    edu: { name: '교육학', stats: ['teach', 'comm', 'empathy', 'psych', 'plan'], group: 'soc' },
    agri: { name: '농학', stats: ['agri', 'bio', 'survival', 'endur', 'meteo'], group: 'sci' },
    arch: { name: '건축학', stats: ['arch', 'design', 'eng', 'math', 'art'], group: 'eng' },
    mil: { name: '군사학', stats: ['military', 'lead', 'endur', 'survival', 'intel', 'str'], group: 'mil' },
    theo: { name: '신학', stats: ['theology', 'philo', 'empathy', 'comm', 'wis'], group: 'hum' },
    cook: { name: '조리학', stats: ['cook', 'dex', 'cre', 'design'], group: 'voc' },
  };
  LU.MAJOR_KEYS = Object.keys(LU.MAJORS);

  // Focus activities (monthly life policy) -> trained stats & effects
  LU.FOCUS = {
    play: { name: '놀이', minAge: 0, maxAge: 7, stats: ['cre', 'social', 'athletic', 'curiosity'], stress: -2, desc: '자유롭게 놀며 세상을 배운다.' },
    study: { name: '공부', minAge: 6, stats: ['int', 'lrn', 'mem', 'foc', 'logic', 'comprehend', 'math', 'lang'], stress: 1, desc: '학업과 지식을 쌓는다. 학교 성적에 큰 영향.' },
    work: { name: '일에 집중', minAge: 15, stats: ['dil', 'per', 'decide', 'plan'], stress: 3, desc: '직장 성과와 승진 가능성이 오른다. 스트레스 증가.' },
    exercise: { name: '운동', minAge: 4, stats: ['str', 'endur', 'agi', 'athletic', 'health', 'con', 'flex', 'balance', 'sports'], stress: -2, body: 1, desc: '신체 능력과 건강을 기른다.' },
    social: { name: '사교 활동', minAge: 6, stats: ['social', 'comm', 'cha', 'interp', 'empathy', 'persuade'], stress: -1, desc: '사람을 만나고 관계를 넓힌다.' },
    rest: { name: '휴식', minAge: 0, stats: ['sel'], stress: -6, body: 1.5, mental: 2, desc: '스트레스를 크게 줄이고 회복한다.' },
    research: { name: '연구', minAge: 14, stats: ['research', 'researchAb', 'analysis', 'observe', 'critical', 'original'], stress: 2, desc: '연구 능력과 발견 가능성을 높인다.' },
    create: { name: '창작', minAge: 8, stats: ['cre', 'original', 'art', 'music', 'writing', 'design'], stress: -1, desc: '창작 능력과 작품 성과를 높인다.' },
    selfdev: { name: '자기계발(지정 능력)', minAge: 8, stats: [], stress: 1, desc: '선택한 능력치 하나를 집중적으로 훈련한다.' },
    family: { name: '가족과 시간', minAge: 0, stats: ['empathy', 'interp', 'wis'], stress: -3, desc: '가족 관계가 깊어진다.' },
    hobby: { name: '취미 생활', minAge: 8, stats: ['cook', 'photo', 'music', 'sports', 'art'], stress: -4, desc: '삶의 만족도를 높이고 스트레스를 줄인다.' },
    volunteer: { name: '봉사 활동', minAge: 12, stats: ['empathy', 'altruism', 'trust', 'reputation'], stress: -1, desc: '평판과 이타성이 오르고 사회에 기여한다.' },
  };

  LU.LIFESTYLES = {
    frugal: { name: '검소함', cost: 0.65, happy: -3, health: -0.02 },
    normal: { name: '보통', cost: 1, happy: 0, health: 0 },
    comfy: { name: '여유로움', cost: 1.6, happy: 3, health: 0.02 },
    luxury: { name: '호화로움', cost: 3.2, happy: 5, health: 0.01 },
  };
})();
