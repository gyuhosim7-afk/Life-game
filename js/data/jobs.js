/* Jobs (130+) — data-driven. Add new jobs by appending j(...) lines. */
(function () {
  'use strict';
  const LU = globalThis.LU;

  LU.JOB_CATS = {
    science: '과학·기술', medical: '의료', politics: '정치·사회', military: '군사·국가기관', business: '사업·금융',
    arts: '예술·미디어', sports: '스포츠', other: '기타 전문직', labor: '일반 직종',
  };
  LU.JOB_LEVELS = ['입문', '초급', '중급', '고급', '전문가', '최고 수준'];
  LU.LEVEL_PAY = [1, 1.3, 1.75, 2.4, 3.4, 5.2];
  LU.LEVEL_MONTHS = [10, 18, 26, 36, 54]; // minimum months at level before promotion
  LU.EDU_NAMES = ['무학', '초등 졸업', '중등 졸업', '고등 졸업', '학사', '석사', '박사'];

  const JOBS = [];
  // j(id, name, cat, minEdu, fields|null, keyStats, salary(k$/yr), opts)
  const j = (id, name, cat, edu, fields, stats, salary, o = {}) => JOBS.push(Object.assign({
    id, name, cat, edu, fields, stats, salary, minAge: o.minAge || (edu >= 6 ? 26 : edu >= 5 ? 24 : edu >= 4 ? 22 : edu >= 3 ? 18 : 16),
    trains: o.trains || stats, auto: 0, danger: 0, fame: 0, difficulty: 50,
  }, o));

  // 과학 및 기술
  j('physicist', '물리학자', 'science', 6, ['physics', 'astro', 'math'], ['physics', 'math', 'research', 'logic'], 85, { difficulty: 65 });
  j('mathematician', '수학자', 'science', 6, ['math', 'physics'], ['math', 'mathThink', 'logic', 'research'], 80, { difficulty: 65 });
  j('chemist', '화학자', 'science', 5, ['chem', 'materials', 'pharm', 'bio'], ['chem', 'research', 'analysis', 'observe'], 75);
  j('biologist', '생물학자', 'science', 5, ['bio', 'env', 'med', 'agri'], ['bio', 'research', 'observe', 'analysis'], 72);
  j('astronomer', '천문학자', 'science', 6, ['astro', 'physics'], ['astro', 'physics', 'observe', 'research'], 82, { difficulty: 65 });
  j('spaceEngineer', '우주공학자', 'science', 5, ['aero', 'mech', 'physics', 'ee'], ['space', 'aero', 'eng', 'math'], 105, { tech: { space: 3 }, difficulty: 62 });
  j('roboticist', '로봇공학자', 'science', 5, ['mech', 'ee', 'cs'], ['robot', 'eng', 'prog', 'ai'], 100, { tech: { robot: 8 } });
  j('aiResearcher', '인공지능 연구자', 'science', 6, ['cs', 'math', 'physics'], ['ai', 'prog', 'math', 'research'], 150, { tech: { computer: 15, ai: 5 }, difficulty: 68 });
  j('semiResearcher', '반도체 연구원', 'science', 5, ['ee', 'materials', 'physics'], ['semi', 'ee', 'material', 'research'], 110, { tech: { semi: 10 } });
  j('eeEngineer', '전기공학자', 'science', 4, ['ee', 'energy'], ['ee', 'eng', 'math', 'probsolve'], 95);
  j('mechEngineer', '기계공학자', 'science', 4, ['mech', 'aero', 'materials'], ['eng', 'physics', 'dex', 'probsolve'], 90);
  j('aeroEngineer', '항공공학자', 'science', 4, ['aero', 'mech'], ['aero', 'eng', 'physics', 'math'], 100, { tech: { aviation: 10 } });
  j('biomedEngineer', '의공학자', 'science', 5, ['ee', 'mech', 'bio', 'med'], ['eng', 'med', 'bio', 'research'], 95, { tech: { medical: 25 } });
  j('computerScientist', '컴퓨터 과학자', 'science', 6, ['cs', 'math'], ['computer', 'prog', 'logic', 'research'], 120, { tech: { computer: 8 }, difficulty: 62 });
  j('archaeologist', '고고학자', 'science', 5, ['archaeo', 'hist'], ['history', 'explore', 'observe', 'research'], 60);
  j('oceanographer', '해양학자', 'science', 5, ['geo', 'bio', 'env'], ['ocean', 'research', 'observe', 'sail'], 70);
  j('meteorologist', '기상학자', 'science', 4, ['geo', 'physics', 'env'], ['meteo', 'stat', 'physics', 'analysis'], 75);
  j('envScientist', '환경 과학자', 'science', 5, ['env', 'bio', 'chem', 'geo'], ['bio', 'meteo', 'research', 'analysis'], 70);
  j('geneticist', '유전공학 연구자', 'science', 6, ['bio', 'med'], ['genetics', 'bio', 'research', 'chem'], 105, { tech: { biotech: 20 }, difficulty: 64 });
  j('materialsEngineer', '재료공학자', 'science', 4, ['materials', 'chem', 'mech'], ['material', 'chem', 'eng', 'research'], 90);
  j('energyResearcher', '에너지 연구자', 'science', 5, ['energy', 'physics', 'ee', 'chem'], ['energy', 'physics', 'research', 'eng'], 95);
  j('dataScientist', '데이터 과학자', 'science', 4, ['cs', 'math', 'econ', 'physics'], ['stat', 'prog', 'analysis', 'math'], 120, { tech: { computer: 45 } });
  j('softwareDev', '소프트웨어 개발자', 'science', 3, null, ['prog', 'computer', 'logic', 'probsolve'], 105, { tech: { computer: 15 }, req: { prog: 25 }, auto: 0.25 });
  j('gameDev', '게임 개발자', 'science', 3, null, ['gamedev', 'prog', 'cre', 'design'], 90, { tech: { computer: 25 }, req: { prog: 20 }, fame: 0.02 });
  j('securityResearcher', '보안 연구자', 'science', 4, ['cs', 'ee'], ['security', 'prog', 'computer', 'analysis'], 125, { tech: { computer: 35 } });
  j('aerospaceResearcher', '항공우주 연구원', 'science', 5, ['aero', 'physics', 'mech'], ['aero', 'space', 'research', 'eng'], 100, { tech: { space: 4 }, sector: 'space' });
  j('spaceAgencyStaff', '우주 연구기관 직원', 'science', 4, ['aero', 'physics', 'astro', 'ee', 'mech', 'cs'], ['space', 'eng', 'plan', 'research'], 90, { tech: { space: 4 }, sector: 'space' });
  j('spaceCorpStaff', '우주 기업 직원', 'science', 4, ['aero', 'mech', 'ee', 'cs', 'materials', 'biz'], ['space', 'eng', 'mgmt', 'prog'], 110, { tech: { space: 25 }, sector: 'space' });
  j('spaceExplorerResearcher', '우주 탐사 연구자', 'science', 6, ['astro', 'physics', 'geo', 'bio'], ['astro', 'explore', 'research', 'space'], 95, { tech: { space: 8 }, sector: 'space', difficulty: 66 });

  // 의료
  j('doctor', '의사', 'medical', 4, ['med'], ['med', 'bio', 'empathy', 'decide'], 210, { deg: 'md', minAge: 26, difficulty: 60 });
  j('surgeon', '외과의사', 'medical', 4, ['med'], ['med', 'dex', 'foc', 'decide'], 320, { deg: 'md', minAge: 29, req: { dex: 55 }, difficulty: 72 });
  j('nurse', '간호사', 'medical', 4, ['nursing', 'med'], ['nursing', 'empathy', 'endur', 'med'], 75, { minAge: 22 });
  j('pharmacist', '약사', 'medical', 4, ['pharm'], ['pharma', 'chem', 'analysis', 'comm'], 120, { minAge: 24 });
  j('researchDoctor', '연구 의사', 'medical', 6, ['med'], ['med', 'research', 'bio', 'analysis'], 180, { deg: 'md', minAge: 30, difficulty: 70 });
  j('vet', '수의사', 'medical', 4, ['vet'], ['vet', 'bio', 'empathy', 'dex'], 100, { minAge: 24 });
  j('paramedic', '응급구조사', 'medical', 3, null, ['nursing', 'react', 'cou', 'endur'], 45, { danger: 0.002, req: { endur: 35 } });
  j('medResearcher', '의료 연구원', 'medical', 5, ['med', 'bio', 'pharm', 'chem'], ['med', 'research', 'bio', 'stat'], 90);
  j('medTech', '의료 기술자', 'medical', 3, null, ['med', 'dex', 'ee', 'attention'], 55, { req: { med: 15 } });
  j('medAdmin', '의료 행정가', 'medical', 4, ['biz', 'med', 'nursing'], ['mgmt', 'med', 'orgMgmt', 'account'], 95);

  // 정치 및 사회
  j('politician', '정치인', 'politics', 3, null, ['politics', 'persuade', 'comm', 'lead'], 70, { minAge: 25, req: { politics: 25, persuade: 35 }, fame: 0.05, difficulty: 55 });
  j('lawmaker', '국회의원', 'politics', 3, null, ['politics', 'persuade', 'law', 'negot'], 175, { minAge: 25, special: 'elected', office: 'lawmaker', fame: 0.12 });
  j('mayor', '시장', 'politics', 3, null, ['politics', 'orgMgmt', 'lead', 'persuade'], 160, { minAge: 30, special: 'elected', office: 'mayor', fame: 0.12 });
  j('governor', '지방자치단체장', 'politics', 3, null, ['politics', 'orgMgmt', 'lead', 'mediate'], 170, { minAge: 30, special: 'elected', office: 'governor', fame: 0.14 });
  j('minister', '장관', 'politics', 4, null, ['politics', 'orgMgmt', 'decide', 'lead'], 200, { minAge: 35, special: 'appointed', fame: 0.2 });
  j('diplomat', '외교관', 'politics', 4, ['poli', 'lang', 'law', 'econ', 'hist'], ['diplomacy', 'diploAb', 'lang', 'negot'], 95, { difficulty: 62, travel: 1 });
  j('president', '대통령', 'politics', 3, null, ['politics', 'lead', 'decide', 'diplomacy'], 400, { minAge: 40, special: 'elected', office: 'president', fame: 0.5 });
  j('intlOrgStaff', '국제기구 직원', 'politics', 5, ['poli', 'econ', 'law', 'lang', 'env', 'med'], ['diplomacy', 'lang', 'comm', 'analysis'], 110, { difficulty: 63, travel: 1 });
  j('policyResearcher', '정책 연구원', 'politics', 5, ['poli', 'econ', 'law', 'psych', 'hist'], ['politics', 'econ', 'research', 'analysis'], 80);
  j('civilServant', '행정 공무원', 'politics', 3, null, ['law', 'plan', 'dil', 'orgMgmt'], 60, { difficulty: 55 });
  j('judge', '판사', 'politics', 4, ['law'], ['law', 'jud', 'critical', 'wis'], 200, { deg: 'jd', minAge: 30, special: 'promote', from: ['lawyer', 'prosecutor'], fromMonths: 48, difficulty: 72 });
  j('lawyer', '변호사', 'politics', 4, ['law'], ['law', 'persuade', 'logic', 'negot'], 150, { deg: 'jd', minAge: 25 });
  j('prosecutor', '검사', 'politics', 4, ['law'], ['law', 'critical', 'logic', 'intel'], 130, { deg: 'jd', minAge: 26, difficulty: 66 });
  j('polResearcher', '정치 연구자', 'politics', 6, ['poli', 'hist', 'philo'], ['politics', 'history', 'research', 'critical'], 85);

  // 군사 및 국가기관
  j('soldier', '군인', 'military', 2, null, ['military', 'str', 'endur', 'survival'], 38, { minAge: 18, danger: 0.002, req: { con: 30 } });
  j('officer', '장교', 'military', 4, null, ['military', 'lead', 'decide', 'endur'], 75, { minAge: 22, danger: 0.0015, req: { lead: 35, con: 35 } });
  j('milStrategist', '군사 전략 연구자', 'military', 5, ['mil', 'poli', 'hist'], ['military', 'analysis', 'history', 'plan'], 95);
  j('milResearcher', '군사 연구원', 'military', 5, ['mech', 'ee', 'aero', 'physics', 'cs', 'materials'], ['eng', 'research', 'military', 'physics'], 100);
  j('milDiplomat', '군사 외교관', 'military', 4, null, ['diplomacy', 'military', 'lang', 'negot'], 105, { special: 'promote', from: ['officer', 'diplomat'], fromMonths: 36, travel: 1 });
  j('intelAnalyst', '정보 분석관', 'military', 4, ['poli', 'cs', 'lang', 'hist', 'math'], ['intel', 'analysis', 'critical', 'lang'], 95, { difficulty: 63 });
  j('disasterExpert', '재난 대응 전문가', 'military', 4, ['geo', 'env', 'nursing', 'mil', 'arch'], ['survival', 'plan', 'lead', 'decide'], 80, { danger: 0.001 });
  j('natSecResearcher', '국가 안보 연구원', 'military', 5, ['poli', 'mil', 'cs', 'hist'], ['intel', 'military', 'research', 'politics'], 100);
  j('milAdmin', '군사 행정가', 'military', 4, null, ['orgMgmt', 'military', 'plan', 'account'], 80, { req: { orgMgmt: 30 } });

  // 사업 및 금융
  j('entrepreneur', '기업가', 'business', 0, null, ['mgmt', 'lead', 'negot', 'risk'], 0, { special: 'founder', minAge: 16, fame: 0.04 });
  j('startupFounder', '스타트업 창업자', 'business', 0, null, ['mgmt', 'cre', 'prog', 'persuade'], 0, { special: 'founder', minAge: 16, fame: 0.04 });
  j('ceo', 'CEO', 'business', 4, null, ['mgmt', 'lead', 'decide', 'negot'], 450, { special: 'promote', from: ['corpManager', 'consultant', 'finAnalyst'], fromMonths: 60, fame: 0.1, difficulty: 75 });
  j('investor', '투자자', 'business', 3, null, ['finance', 'econ', 'analysis', 'jud'], 0, { special: 'investor', minAge: 20 });
  j('banker', '은행원', 'business', 4, ['econ', 'biz', 'math'], ['finance', 'account', 'comm', 'dil'], 85, { auto: 0.5 });
  j('economist', '경제학자', 'business', 6, ['econ', 'math'], ['econ', 'stat', 'research', 'analysis'], 120, { difficulty: 64 });
  j('finAnalyst', '금융 분석가', 'business', 4, ['econ', 'biz', 'math', 'physics'], ['finance', 'analysis', 'stat', 'econ'], 115, { difficulty: 60 });
  j('accountant', '회계사', 'business', 4, ['biz', 'econ'], ['account', 'math', 'dil', 'attention'], 85, { auto: 0.4 });
  j('realEstateDev', '부동산 사업가', 'business', 3, null, ['negot', 'finance', 'arch', 'persuade'], 90, { req: { negot: 35 } });
  j('insuranceExpert', '보험 전문가', 'business', 4, ['econ', 'biz', 'math'], ['finance', 'stat', 'persuade', 'comm'], 75, { auto: 0.45 });
  j('trader', '무역업자', 'business', 3, null, ['negot', 'lang', 'econ', 'decide'], 80, { travel: 1 });
  j('vc', '벤처 투자자', 'business', 4, ['biz', 'econ', 'cs'], ['finance', 'jud', 'analysis', 'social'], 200, { special: 'promote', from: ['investor', 'finAnalyst', 'entrepreneur', 'startupFounder', 'ceo', 'banker'], fromMonths: 36, difficulty: 70 });
  j('consultant', '경영 컨설턴트', 'business', 4, ['biz', 'econ', 'math', 'physics', 'cs'], ['mgmt', 'analysis', 'comm', 'probsolve'], 130, { difficulty: 63, travel: 1 });
  j('corpManager', '기업 관리자', 'business', 4, null, ['mgmt', 'orgMgmt', 'lead', 'plan'], 110);

  // 예술 및 미디어
  j('writer', '작가', 'arts', 0, null, ['writing', 'cre', 'original', 'lang'], 40, { minAge: 15, req: { writing: 30 }, fame: 0.05, artist: true });
  j('filmDirector', '영화 감독', 'arts', 3, null, ['art', 'lead', 'cre', 'writing'], 90, { req: { art: 35, cre: 45 }, fame: 0.08, difficulty: 66, artist: true });
  j('actor', '배우', 'arts', 0, null, ['acting', 'cha', 'cre', 'comm'], 50, { minAge: 8, req: { acting: 25, cha: 45 }, fame: 0.1, difficulty: 62, artist: true });
  j('musician', '음악가', 'arts', 0, null, ['music', 'cre', 'per', 'dex'], 45, { minAge: 14, req: { music: 35 }, fame: 0.06, artist: true });
  j('singer', '가수', 'arts', 0, null, ['music', 'cha', 'acting', 'endur'], 55, { minAge: 13, req: { music: 30, cha: 45 }, fame: 0.12, difficulty: 64, artist: true });
  j('painter', '화가', 'arts', 0, null, ['art', 'cre', 'original', 'dex'], 35, { minAge: 15, req: { art: 35 }, fame: 0.04, artist: true });
  j('designer', '디자이너', 'arts', 3, null, ['design', 'art', 'cre', 'computer'], 75, { req: { design: 30 } });
  j('youtuber', '유튜버', 'arts', 0, null, ['comm', 'cha', 'cre', 'marketing'], 30, { minAge: 12, tech: { telecom: 50 }, fame: 0.1, artist: true });
  j('streamer', '스트리머', 'arts', 0, null, ['comm', 'cha', 'gamedev', 'react'], 30, { minAge: 15, tech: { telecom: 55 }, fame: 0.09, artist: true });
  j('journalist', '기자', 'arts', 4, ['journal', 'lang', 'poli', 'hist', 'econ'], ['journal', 'writing', 'intel', 'comm'], 65, { fame: 0.03 });
  j('broadcaster', '방송인', 'arts', 3, null, ['comm', 'cha', 'acting', 'journal'], 85, { req: { cha: 50, comm: 45 }, fame: 0.12, tech: { telecom: 8 }, difficulty: 63 });
  j('photographer', '사진작가', 'arts', 0, null, ['photo', 'art', 'observe', 'design'], 45, { req: { photo: 30 }, artist: true });
  j('composer', '작곡가', 'arts', 0, null, ['music', 'cre', 'original', 'math'], 50, { req: { music: 40 }, fame: 0.04, artist: true });
  j('cartoonist', '만화가', 'arts', 0, null, ['art', 'writing', 'cre', 'dex'], 45, { req: { art: 30 }, fame: 0.04, artist: true });

  // 스포츠
  j('footballer', '축구 선수', 'sports', 0, null, ['sports', 'athletic', 'endur', 'agi'], 120, { minAge: 17, req: { athletic: 55, sports: 40 }, fame: 0.12, athlete: true, difficulty: 68, danger: 0.0005 });
  j('baseballPlayer', '야구 선수', 'sports', 0, null, ['sports', 'athletic', 'react', 'str'], 120, { minAge: 18, req: { athletic: 52, sports: 40 }, fame: 0.1, athlete: true, difficulty: 66 });
  j('basketballPlayer', '농구 선수', 'sports', 0, null, ['sports', 'athletic', 'agi', 'endur'], 130, { minAge: 18, req: { athletic: 55, sports: 40 }, fame: 0.12, athlete: true, difficulty: 70 });
  j('tennisPlayer', '테니스 선수', 'sports', 0, null, ['sports', 'athletic', 'react', 'wil'], 100, { minAge: 16, req: { athletic: 52, sports: 40 }, fame: 0.1, athlete: true, difficulty: 68 });
  j('swimmer', '수영 선수', 'sports', 0, null, ['sports', 'endur', 'athletic', 'flex'], 70, { minAge: 15, req: { endur: 50, sports: 35 }, fame: 0.08, athlete: true, difficulty: 65 });
  j('trackAthlete', '육상 선수', 'sports', 0, null, ['sports', 'athletic', 'endur', 'agi'], 70, { minAge: 16, req: { athletic: 55, sports: 35 }, fame: 0.08, athlete: true, difficulty: 65 });
  j('proGamer', '프로게이머', 'sports', 0, null, ['react', 'gamedev', 'foc', 'decide'], 70, { minAge: 15, tech: { computer: 50 }, req: { react: 50 }, fame: 0.09, athlete: true, difficulty: 64 });
  j('sportsCoach', '스포츠 감독', 'sports', 3, null, ['sports', 'lead', 'plan', 'psych'], 90, { req: { sports: 50, lead: 40 }, minAge: 28, fame: 0.05 });
  j('sportsAnalyst', '스포츠 분석가', 'sports', 4, ['sport', 'math', 'econ', 'cs'], ['sports', 'stat', 'analysis', 'comm'], 75);
  j('sportsAgent', '스포츠 선수 매니저', 'sports', 3, null, ['negot', 'sports', 'social', 'law'], 85, { req: { negot: 35 } });

  // 기타
  j('farmer', '농부', 'other', 0, null, ['agri', 'endur', 'survival', 'per'], 35, { minAge: 16, auto: 0.2 });
  j('chef', '요리사', 'other', 0, null, ['cook', 'cre', 'dex', 'endur'], 50, { minAge: 17, req: { cook: 25 } });
  j('architect', '건축가', 'other', 4, ['arch'], ['arch', 'design', 'eng', 'art'], 95);
  j('police', '경찰', 'other', 3, null, ['law', 'cou', 'str', 'observe'], 60, { danger: 0.0008, req: { con: 35 } });
  j('firefighter', '소방관', 'other', 3, null, ['cou', 'str', 'endur', 'survival'], 58, { danger: 0.001, req: { con: 40, str: 35 } });
  j('explorer', '탐험가', 'other', 0, null, ['explore', 'survival', 'endur', 'cou'], 45, { minAge: 18, req: { survival: 35, explore: 30 }, danger: 0.002, fame: 0.04, travel: 1 });
  j('archaeoExplorer', '고고학 탐험가', 'other', 4, ['archaeo', 'hist', 'geo'], ['explore', 'history', 'survival', 'observe'], 55, { danger: 0.001, fame: 0.04, travel: 1 });
  j('astronaut', '우주비행사', 'other', 4, ['aero', 'physics', 'mech', 'ee', 'astro', 'med', 'bio', 'geo', 'cs', 'chem', 'materials'], ['space', 'endur', 'wil', 'pilot'], 140, { special: 'astronaut', tech: { space: 4 }, minAge: 26, danger: 0.002, fame: 0.15, sector: 'space' });
  j('inventor', '발명가', 'other', 0, null, ['cre', 'eng', 'original', 'probsolve'], 40, { minAge: 16, req: { cre: 50, eng: 30 } });
  j('teacher', '교사', 'other', 4, null, ['teach', 'comm', 'empathy', 'plan'], 60, { req: { teach: 15 } });
  j('professor', '교수', 'other', 6, null, ['research', 'teach', 'researchAb', 'comm'], 130, { minAge: 30, difficulty: 72 });
  j('pilot', '항공기 조종사', 'other', 3, null, ['pilot', 'react', 'decide', 'foc'], 150, { tech: { aviation: 15 }, req: { pilot: 40 }, danger: 0.0004 });
  j('shipCaptain', '선박 선장', 'other', 3, null, ['sail', 'lead', 'decide', 'meteo'], 110, { req: { sail: 40 }, minAge: 28, travel: 1 });
  j('miningEngineer', '광산 기술자', 'other', 3, null, ['geo', 'eng', 'endur', 'str'], 80, { danger: 0.0015 });
  j('religiousLeader', '종교 지도자', 'other', 4, ['theo', 'philo'], ['theology', 'empathy', 'comm', 'wis'], 50, { minAge: 28, fame: 0.03 });
  j('freelancer', '프리랜서', 'other', 0, null, ['sel', 'comm', 'ada', 'plan'], 45, { minAge: 18 });
  j('indieResearcher', '독립 연구자', 'other', 4, null, ['research', 'researchAb', 'original', 'per'], 30, { req: { research: 45 } });
  j('bizManager', '사업 관리자', 'other', 3, null, ['mgmt', 'plan', 'orgMgmt', 'account'], 75);
  j('envActivist', '환경 활동가', 'other', 0, null, ['persuade', 'comm', 'bio', 'altruism'], 30, { minAge: 16, fame: 0.03 });
  j('volunteerWorker', '자원봉사자', 'other', 0, null, ['empathy', 'comm', 'endur', 'altruism'], 12, { minAge: 14 });

  // 일반 직종 (진입 장벽 낮음)
  j('partTime', '아르바이트생', 'labor', 0, null, ['dil', 'comm', 'endur'], 18, { minAge: 15, auto: 0.5 });
  j('clerk', '사무직 회사원', 'labor', 3, null, ['dil', 'comm', 'computer', 'plan'], 48, { auto: 0.45 });
  j('factoryWorker', '공장 노동자', 'labor', 0, null, ['endur', 'dex', 'dil', 'str'], 38, { minAge: 16, auto: 0.7, danger: 0.0004 });
  j('retailWorker', '판매원', 'labor', 0, null, ['comm', 'cha', 'endur', 'persuade'], 30, { minAge: 16, auto: 0.6 });
  j('driver', '운전기사', 'labor', 0, null, ['drive', 'react', 'endur', 'attention'], 40, { minAge: 19, auto: 0.75, danger: 0.0005, req: { drive: 25 } });
  j('constructionWorker', '건설 노동자', 'labor', 0, null, ['str', 'endur', 'dex', 'arch'], 45, { minAge: 18, auto: 0.35, danger: 0.0012 });
  j('courier', '배달원', 'labor', 0, null, ['drive', 'endur', 'agi', 'react'], 32, { minAge: 17, auto: 0.7, danger: 0.0006 });
  j('cookAssistant', '주방 보조', 'labor', 0, null, ['cook', 'endur', 'dex'], 28, { minAge: 16, auto: 0.4 });
  j('securityGuard', '경비원', 'labor', 0, null, ['observe', 'endur', 'cou'], 32, { minAge: 18, auto: 0.5 });
  j('callCenter', '상담원', 'labor', 3, null, ['comm', 'empathy', 'per'], 32, { auto: 0.8, tech: { telecom: 15 } });

  // 기술 발전으로 등장하는 신직업
  j('aiEthicist', 'AI 윤리 감독관', 'science', 5, ['philo', 'cs', 'law', 'psych'], ['ai', 'philo', 'critical', 'law'], 130, { tech: { ai: 60 }, newJob: true });
  j('droneOperator', '드론 조종사', 'other', 3, null, ['pilot', 'react', 'computer', 'attention'], 60, { tech: { robot: 40, aviation: 60 }, newJob: true });
  j('spaceTourGuide', '우주 관광 가이드', 'other', 4, null, ['space', 'comm', 'cha', 'endur'], 120, { tech: { space: 55 }, newJob: true, sector: 'space', fame: 0.03 });
  j('marsColonist', '화성 정착민', 'other', 4, null, ['space', 'survival', 'eng', 'ada'], 160, { tech: { space: 72 }, newJob: true, sector: 'space', danger: 0.002, fame: 0.05 });
  j('genomeDesigner', '유전체 설계사', 'science', 6, ['bio', 'med', 'cs'], ['genetics', 'bio', 'ai', 'research'], 170, { tech: { biotech: 70 }, newJob: true });
  j('vrArchitect', '가상현실 설계자', 'arts', 4, ['cs', 'design', 'arch', 'art'], ['design', 'prog', 'arch', 'cre'], 120, { tech: { computer: 80 }, newJob: true });
  j('fusionEngineer', '핵융합 엔지니어', 'science', 5, ['energy', 'physics', 'ee'], ['energy', 'physics', 'eng', 'research'], 160, { tech: { energy: 70 }, newJob: true });
  j('quantumProgrammer', '양자 프로그래머', 'science', 5, ['cs', 'physics', 'math'], ['prog', 'physics', 'math', 'computer'], 190, { tech: { computer: 85 }, newJob: true });
  j('robotTechnician', '로봇 정비사', 'labor', 3, null, ['robot', 'dex', 'ee', 'probsolve'], 65, { tech: { robot: 45 }, newJob: true });
  j('climateEngineer', '기후 공학자', 'science', 5, ['env', 'geo', 'energy', 'chem'], ['meteo', 'energy', 'eng', 'research'], 140, { tech: { env: 55 }, newJob: true });

  LU.JOBS = JOBS;
  LU.JOB = {}; JOBS.forEach(x => (LU.JOB[x.id] = x));
  LU.jobName = (id) => (LU.JOB[id] ? LU.JOB[id].name : id);
})();
