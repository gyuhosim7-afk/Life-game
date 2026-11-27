/* Achievements (200+). Each: id, name, desc, grade, cond(P,G) or unlocked via fx {ach}, reward */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const A = [];
  // grade: bronze, silver, gold, platinum, legend
  const a = (id, name, desc, grade, cond, reward) => A.push({ id, name, desc, grade, cond, reward: reward || null });
  const nw = (P) => LU.Fin.netWorth(P);
  const age = (P) => LU.Player.ageY(P);
  const jobsCount = (P) => P.jobsHad.length;
  const catHad = (P, cat) => P.jobsHad.some(id => LU.JOB[id] && LU.JOB[id].cat === cat);
  const topLevel = (P, cat) => P.jobHist.some(h => LU.JOB[h.id] && LU.JOB[h.id].cat === cat && h.topLevel >= 5) || (P.job && LU.JOB[P.job.id].cat === cat && P.job.level >= 5);
  const majors = (P) => Object.keys(P.major).length;
  const rareRank = (P, r) => P.rare.some(x => LU.RARITY[x.rarity].rank >= r);
  const friends = (P) => P.rels.filter(r => r.alive && r.status === 'active' && ['friend', 'researchPartner', 'partner', 'polAlly', 'mentor', 'mentee', 'famous'].includes(r.type)).length;
  const kids = (P) => P.rels.filter(r => r.type === 'child').length;
  const statsAll = (P, min, cat) => LU.STATS.filter(s => !cat || s.cat === cat).every(s => P.s[s.key] >= min);

  // --- 첫 경험 / 기본 ---
  a('born', '세상에 온 것을 환영합니다', '인생을 시작했다.', 'bronze', () => true);
  a('first_job', '첫 취업', '처음으로 직업을 가졌다.', 'bronze', (P) => jobsCount(P) >= 1, { s: { dil: 1 } });
  a('first_love', '첫사랑', '처음으로 연인이 생겼다.', 'bronze', null, { happy: 5 });
  a('married', '평생의 약속', '결혼했다.', 'silver', (P) => P.marriages >= 1);
  a('remarry', '다시 찾은 사랑', '재혼했다.', 'silver', (P) => P.marriages >= 2);
  a('first_child', '부모가 되다', '첫 자녀가 태어났다.', 'silver', (P) => kids(P) >= 1);
  a('kids3', '다복한 가정', '자녀 3명 이상', 'gold', (P) => kids(P) >= 3);
  a('kids5', '대가족', '자녀 5명 이상', 'platinum', (P) => kids(P) >= 5);
  a('grandchild', '할머니·할아버지', '손주가 태어났다.', 'gold', (P) => P.rels.some(r => r.type === 'grandchild'));
  a('grandchildren5', '손주 부자', '손주 5명 이상', 'platinum', (P) => P.rels.filter(r => r.type === 'grandchild').length >= 5);
  a('independent', '홀로서기', '부모님으로부터 독립했다.', 'bronze', (P) => P.independent);
  a('first_home', '내 집 마련', '주택을 소유했다.', 'silver', (P) => P.fin.props.some(p => p.home));
  a('props5', '부동산 부자', '부동산 5채 이상 보유', 'gold', (P) => P.fin.props.length >= 5);
  a('first_trip', '첫 해외여행', '다른 나라를 방문했다.', 'bronze', (P) => P.visited.length >= 2);
  a('driver', '운전면허', '운전 능력 15 이상', 'bronze', (P) => P.s.drive >= 15);
  a('retired', '은퇴', '은퇴했다.', 'silver', (P) => P.retired);
  a('lifelong_learner', '평생 학습자', '60세 이후 다시 배움을 시작했다.', 'gold', null);
  // --- 재산 ---
  [[1e4, '첫 1만 달러', 'bronze'], [1e5, '10만 달러 자산가', 'bronze'], [1e6, '백만장자', 'silver'], [1e7, '천만장자', 'gold'], [1e8, '억만장자의 문턱', 'gold'], [1e9, '빌리어네어', 'platinum'], [1e10, '100억 달러의 사나이', 'platinum'], [1e11, '1,000억 달러 클럽', 'legend']].forEach(([v, n, g], i) => a('money' + i, n, `순자산 ${LU.fmtMoney(v)} 달성`, g, (P) => nw(P) >= v));
  a('richest', '세계 최고 부자', '세계 그 누구보다 많은 재산을 보유했다.', 'legend', (P) => nw(P) > 1e9 && nw(P) > LU.World.richest());
  a('debt_free', '빚 없는 인생', '대출을 모두 갚았다 (과거 대출 이력 필요).', 'silver', (P) => P.flags.hadLoan && P.fin.loans.length === 0);
  a('bankrupt', '바닥을 치다', '개인 파산을 경험했다.', 'bronze', (P) => (P.counts.bankrupt || 0) >= 1);
  a('comeback', '불사조', '파산 후 백만장자가 되었다.', 'platinum', (P) => (P.counts.bankrupt || 0) >= 1 && nw(P) >= 1e6);
  a('rags_riches', '자수성가', '빈곤층에서 태어나 천만장자가 되었다.', 'platinum', (P) => P.household.cls === 0 && nw(P) >= 1e7);
  a('riches_rags', '몰락한 귀족', '부유층에서 태어나 파산했다.', 'silver', (P) => P.household.cls >= 4 && (P.counts.bankrupt || 0) >= 1);
  a('lottery', '행운의 번호', '복권 1등에 당첨되었다.', 'legend', null);
  a('lottery_small', '소소한 행운', '복권 하위 등수에 당첨되었다.', 'bronze', (P) => (P.counts.lotteryWins || 0) >= 1);
  a('inheritance', '거대한 유산', '거액의 유산을 상속받았다.', 'platinum', null);
  a('heir', '선택받은 후계자', '억만장자의 후계자로 지명되었다.', 'legend', null);
  a('donor', '기부왕', '누적 $1M 이상 기부', 'gold', (P) => (P.counts.donated || 0) >= 1e6);
  a('philanthropist', '위대한 자선가', '누적 $1B 이상 기부', 'legend', (P) => (P.counts.donated || 0) >= 1e9);
  a('investor_win', '투자의 귀재', '주식·펀드 평가액 $1M 이상', 'gold', (P) => LU.Fin.fundValue(P) + LU.Fin.stocksValue(P) >= 1e6);
  // --- 나이 ---
  [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120].forEach(y => a('age' + y, `${y}세`, `${y}세까지 살았다.`, y >= 110 ? 'legend' : y >= 100 ? 'platinum' : y >= 90 ? 'gold' : y >= 70 ? 'silver' : 'bronze', (P) => age(P) >= y));
  a('healthy90', '건강한 노년', '90세에 신체 건강 60 이상', 'platinum', (P) => age(P) >= 90 && P.hp.body >= 60);
  a('cancer_survivor', '암 생존자', '암을 이겨냈다.', 'gold', (P) => !!P.flags.cancerSurvivor);
  a('cured3', '불굴의 환자', '중대한 질병 3회 이상 극복', 'gold', (P) => (P.counts.cured || 0) >= 3);
  a('zen', '평정심', '스트레스 5 이하 달성', 'silver', (P) => P.hp.stress <= 5 && age(P) >= 20);
  a('happy100', '행복의 정점', '행복도 95 이상', 'gold', (P) => P.happy >= 95);
  // --- 직업 ---
  [[3, '여러 갈래의 길', 'bronze'], [5, '경험 부자', 'silver'], [10, '10개 직업 경험', 'gold'], [20, '만능 일꾼', 'platinum'], [30, '천의 얼굴', 'platinum'], [50, '50개 직업 경험', 'legend']].forEach(([n, nm, g]) => a('jobs' + n, nm, `서로 다른 직업 ${n}개 경험`, g, (P) => jobsCount(P) >= n));
  Object.entries(LU.JOB_CATS).forEach(([cat, nm]) => {
    a('cat_' + cat, `${nm} 입문`, `${nm} 분야 직업을 가졌다.`, 'bronze', (P) => catHad(P, cat));
    a('top_' + cat, `${nm}의 정점`, `${nm} 분야에서 최고 수준에 도달했다.`, 'gold', (P) => topLevel(P, cat));
  });
  a('all_cats', '모든 분야를 섭렵', '모든 직업군을 경험했다.', 'legend', (P) => Object.keys(LU.JOB_CATS).every(c => catHad(P, c)));
  a('expert', '전문가', '어떤 직업이든 전문가 단계 도달', 'silver', (P) => (P.job && P.job.level >= 4) || P.jobHist.some(h => h.topLevel >= 4));
  a('master', '최고 수준', '어떤 직업이든 최고 수준 도달', 'gold', (P) => (P.job && P.job.level >= 5) || P.jobHist.some(h => h.topLevel >= 5));
  [['president', '대통령', 'legend'], ['astronaut', '우주비행사', 'platinum'], ['minister', '장관', 'gold'], ['lawmaker', '국회의원', 'gold'], ['mayor', '시장', 'gold'], ['governor', '도지사', 'gold'], ['judge', '판사', 'gold'], ['ceo', 'CEO', 'gold'], ['surgeon', '외과의사', 'gold'], ['professor', '교수', 'gold'], ['aiResearcher', 'AI 연구자', 'silver'], ['doctor', '의사', 'silver'], ['lawyer', '변호사', 'silver'], ['diplomat', '외교관', 'silver'], ['pilot', '조종사', 'silver'], ['firefighter', '소방관', 'silver'], ['marsColonist', '화성 정착민', 'legend'], ['quantumProgrammer', '양자 프로그래머', 'gold'], ['vc', '벤처 투자자', 'gold'], ['proGamer', '프로게이머', 'silver'], ['singer', '가수', 'silver'], ['actor', '배우', 'silver'], ['farmer', '농부', 'bronze'], ['volunteerWorker', '자원봉사자', 'bronze'], ['religiousLeader', '종교 지도자', 'silver']].forEach(([id, nm, g]) => a('job_' + id, nm, `${nm}(으)로 일했다.`, g, (P) => P.jobsHad.includes(id)));
  a('new_job_pioneer', '신직업 개척자', '기술 발전으로 등장한 신직업을 가졌다.', 'gold', (P) => P.jobsHad.some(id => LU.JOB[id] && LU.JOB[id].newJob));
  a('work50', '50년 근속', '총 근무 기간 50년 이상', 'platinum', (P) => LU.sum(P.jobHist.map(h => h.end - h.start)) + (P.job ? LU.G.T - P.job.start : 0) >= 600);
  // --- 교육 ---
  a('edu_high', '고등학교 졸업', '고등 교육 과정 이수', 'bronze', (P) => P.edu.level >= 3);
  a('edu_bachelor', '학사', '학사 학위 취득', 'bronze', (P) => P.edu.level >= 4);
  a('edu_master', '석사', '석사 학위 취득', 'silver', (P) => P.edu.level >= 5);
  a('edu_phd', '박사', '박사 학위 취득', 'gold', (P) => P.edu.level >= 6);
  a('edu_md', '의학 박사', '의과대학 졸업', 'gold', (P) => P.edu.degrees.some(d => d.deg === 'md'));
  a('edu_jd', '법조인의 길', '법학전문대학원 졸업', 'gold', (P) => P.edu.degrees.some(d => d.deg === 'jd'));
  a('edu_mil', '사관생도', '사관학교 졸업', 'silver', (P) => P.edu.degrees.some(d => d.deg === 'mil'));
  a('edu_3deg', '학위 수집가', '학위·과정 3개 이상 이수', 'gold', (P) => P.edu.degrees.length >= 3);
  a('edu_abroad', '유학파', '해외 유학 경험', 'silver', (P) => P.edu.abroad >= 1);
  a('gpa45', '수석 졸업', 'GPA 4.3 이상으로 졸업', 'gold', (P) => P.edu.degrees.some(d => d.gpa >= 4.3));
  a('dropout_success', '중퇴의 신화', '학교를 중퇴했지만 천만장자가 되었다.', 'platinum', (P) => P.edu.dropout && nw(P) >= 1e7);
  a('self_made_genius', '독학의 천재', '대학 학위 없이 전문 능력 하나가 90 이상', 'gold', (P) => P.edu.level < 4 && LU.STATS.some(s => s.cat === 'pro' && P.s[s.key] >= 90));
  // --- 능력치 ---
  a('stat100', '한계 돌파', '어떤 능력치든 100 도달', 'gold', (P) => LU.STAT_KEYS.some(k => P.s[k] >= 100));
  a('stat120', '초인', '어떤 능력치든 120 도달', 'platinum', (P) => LU.STAT_KEYS.some(k => P.s[k] >= 120));
  a('stat150', '인간의 극한', '어떤 능력치든 150 도달', 'legend', (P) => LU.STAT_KEYS.some(k => P.s[k] >= 149.5));
  Object.entries(LU.STAT_CATS).forEach(([cat, nm]) => a('avg80_' + cat, `${nm} 달인`, `${nm} 평균 80 이상`, 'platinum', (P) => LU.avg(LU.STATS.filter(s => s.cat === cat).map(s => P.s[s.key])) >= 80));
  a('basic70', '균형 잡힌 사람', '모든 기본 능력치 70 이상', 'gold', (P) => statsAll(P, 70, 'basic'));
  a('all90', '완벽한 인간', '모든 능력치 90 이상', 'legend', (P) => statsAll(P, 90));
  a('pro10_70', '다재다능', '전문 능력 10개 이상이 70 이상', 'platinum', (P) => LU.STATS.filter(s => s.cat === 'pro' && P.s[s.key] >= 70).length >= 10);
  a('gifted3', '천부적 재능', '재능(한계 150) 능력치 3개 이상', 'silver', (P) => P.gifts.length >= 3);
  a('luck90', '행운아', '운 90 이상', 'gold', (P) => P.s.luck >= 90);
  a('genius_int', '천재', '지능 95 이상', 'gold', (P) => P.s.int >= 95);
  a('athlete_body', '강철 체력', '근력·지구력·민첩성 모두 85 이상', 'gold', (P) => P.s.str >= 85 && P.s.endur >= 85 && P.s.agi >= 85);
  // --- 관계 ---
  a('friends10', '인싸', '친구·동료 관계 10명 이상', 'silver', (P) => friends(P) >= 10);
  a('friends25', '마당발', '관계 25명 이상', 'gold', (P) => friends(P) >= 25);
  a('bestfriend', '평생의 친구', '친밀도 90 이상의 친구', 'silver', (P) => P.rels.some(r => r.type === 'friend' && r.alive && r.closeness >= 90));
  a('golden_marriage', '금혼식', '한 배우자와 50년', 'platinum', (P) => { const sp = P.rels.find(r => r.id === P.spouseId); return sp && sp.marriedT && LU.G.T - sp.marriedT >= 600; });
  a('famous_friend', '유명인 친구', '세계적 유명 인물과 관계를 맺었다.', 'gold', (P) => P.rels.some(r => r.npcId));
  a('mentor_of_many', '스승', '제자 3명 이상', 'gold', (P) => P.rels.filter(r => r.type === 'mentee').length >= 3);
  a('divorce', '이별의 아픔', '이혼을 경험했다.', 'bronze', (P) => P.divorces >= 1);
  a('family_first', '가족이 전부', '가족 구성원 모두와 친밀도 70 이상 (4명 이상)', 'gold', (P) => { const f = P.rels.filter(r => r.fam && r.alive); return f.length >= 4 && f.every(r => r.closeness >= 70); });
  // --- 국가·여행 ---
  [[5, '세계 여행자', 'silver'], [10, '10개국 방문', 'gold'], [15, '글로벌 시민', 'platinum'], [20, '지구인', 'legend']].forEach(([n, nm, g]) => a('visit' + n, nm, `${n}개국 방문`, g, (P) => P.visited.length >= n));
  a('emigrant', '이민자', '태어난 나라가 아닌 곳에 정착했다.', 'silver', (P) => P.country !== P.birthCountry);
  a('new_nation_citizen', '신생국의 국민', '새로 탄생한 국가의 국민이 되었다.', 'gold', (P) => LU.G.world.countries[P.country] && !!LU.G.world.countries[P.country].founded);
  // --- 기업 ---
  [[1, '첫 창업', 'silver'], [3, '연쇄 창업가', 'gold'], [5, '창업 머신', 'platinum'], [10, '10개 기업 창업', 'legend']].forEach(([n, nm, g]) => a('found' + n, nm, `기업 ${n}개 창업`, g, (P) => (P.counts.founded || 0) >= n));
  [[1e6, '스타트업', 'silver'], [1e8, '중견 기업', 'gold'], [1e9, '유니콘', 'platinum'], [1e11, '세계 최고 기업', 'legend']].forEach(([v, nm, g], i) => a('coval' + i, nm, `운영 기업 가치 ${LU.fmtMoney(v)}`, g, (P) => LU.Biz.list(P).some(c => c.status === 'active' && c.valuation >= v)));
  a('ipo', '상장 기업 오너', '기업 공개(IPO) 성공', 'gold', null);
  a('acquirer', '인수합병의 귀재', '다른 기업 인수', 'gold', (P) => (P.counts.acquired || 0) >= 1);
  a('exit', '성공적인 엑시트', '기업 매각', 'gold', (P) => (P.counts.exits || 0) >= 1);
  a('biz_fail_comeback', '사업 실패 후 재기', '사업에 실패한 후 다시 창업해 기업가치 $10M 달성', 'platinum', (P) => (P.counts.bizFails || 0) >= 1 && LU.Biz.list(P).some(c => c.status === 'active' && c.valuation >= 1e7));
  a('hit_product', '히트 상품', '품질 90 이상 제품 출시', 'gold', (P) => (P.counts.hitProducts || 0) >= 1);
  a('employer1000', '천 명의 고용주', '직원 1,000명 이상', 'gold', (P) => LU.Biz.list(P).some(c => c.status === 'active' && c.employees >= 1000));
  a('econ_legend', '경제사의 전설', '역사상 기록될 경제적 성공', 'legend', null);
  // --- 정치 ---
  a('politics_join', '정당인', '정당에 가입했다.', 'bronze', (P) => !!P.politics.party);
  a('election_win', '첫 당선', '선거에서 당선되었다.', 'gold', (P) => P.politics.wins >= 1);
  a('election_lose3', '칠전팔기', '선거에서 3번 낙선했다.', 'silver', (P) => P.politics.losses >= 3);
  a('president_2', '연임 대통령', '대통령 재선', 'legend', (P) => (P.politics.terms && P.politics.terms.president || 0) >= 2);
  a('world_leader', '세계의 지도자', '세계적인 정치 지도자로 인정받았다.', 'legend', null);
  a('policy10', '정책 입안자', '정책 10건 이상 시행', 'gold', (P) => (P.counts.policies || 0) + (P.counts.bills || 0) >= 10);
  a('reformer', '개혁가', '국가 개혁 완수', 'platinum', (P) => (P.counts.reforms || 0) >= 1);
  a('voter', '성실한 유권자', '선거에 5번 이상 참여', 'bronze', (P) => (P.counts.votes || 0) >= 5);
  // --- 과학·발명 ---
  a('discovery1', '첫 발견', '과학적 발견을 했다.', 'silver', (P) => P.discoveries.length >= 1);
  a('discovery5', '발견의 대가', '발견 5회 이상', 'platinum', (P) => P.discoveries.length >= 5);
  a('invention1', '발명가', '발명품 또는 특허', 'silver', (P) => P.inventions.length >= 1);
  a('world_invention', '세계를 바꾼 발명', '세계를 바꾸는 발명을 했다.', 'legend', null);
  a('science_prize', '국제 과학상', '국제 최고 과학상 수상', 'legend', null);
  a('youngest_prize', '최연소 수상자', '40세 이전 국제 과학상 수상', 'legend', null);
  a('named_discovery', '이름이 붙은 발견', '당신의 이름을 딴 발견', 'platinum', null);
  a('papers5', '다작 연구자', '주요 학술지 논문 5편 이상', 'gold', (P) => (P.counts.papers || 0) >= 5);
  a('prizes3', '수상 경력', '상 3개 이상 수상', 'gold', (P) => P.prizes.length >= 3);
  a('collab5', '공동 연구의 달인', '공동 연구 5회', 'silver', (P) => (P.counts.collab || 0) >= 5);
  // --- 우주 ---
  a('astronaut', '우주로', '첫 우주 비행', 'platinum', null);
  a('moon', '달의 발자국', '달 탐사', 'legend', null);
  a('mars', '붉은 행성', '화성 탐사', 'legend', null);
  a('alien_signal', '우리는 혼자가 아니다', '외계 지적 신호 확인', 'legend', null);
  a('alien_life', '외계 생명 발견', '외계 생명체 발견', 'legend', null);
  a('alien_contact', '제1차 접촉', '외계 문명과 접촉', 'legend', null);
  a('humanity_first', '인류 최초', '인류 역사상 최초의 업적 달성', 'legend', null);
  a('space_missions3', '베테랑 우주비행사', '우주 임무 3회 이상', 'platinum', (P) => P.space.missions.length >= 3);
  // --- 명성·영향 ---
  [[30, '지역 유명인', 'silver'], [60, '전국구 스타', 'gold'], [90, '세계적 유명인', 'platinum'], [130, '살아있는 전설', 'legend']].forEach(([v, nm, g]) => a('fame' + v, nm, `명성 ${v} 이상`, g, (P) => P.fame >= v));
  [[10, '세상에 흔적을 남기다', 'silver'], [50, '세상을 바꾼 사람', 'gold'], [150, '역사의 주인공', 'platinum'], [400, '문명의 설계자', 'legend']].forEach(([v, nm, g]) => a('impact' + v, nm, `세계 영향력 ${v} 이상`, g, (P) => P.impact >= v));
  a('history_name', '역사에 이름을 남기다', '세계 역사에 10번 이상 기록되었다.', 'platinum', (P, G) => G.world.history.filter(h => h.player).length >= 10);
  a('world_famous', '세계가 아는 이름', '여러 나라에서 동시에 유명해졌다.', 'legend', null);
  a('social_impact', '시대의 목소리', '세계적 규모의 사회적 영향', 'legend', null);
  a('national_hero', '국가적 영웅', '국가적 영웅으로 인정받았다.', 'platinum', null);
  a('rescuer', '구조대', '10명 이상을 구조했다.', 'silver', (P) => P.rescues >= 10);
  a('rescuer100', '수호천사', '100명 이상을 구조했다.', 'platinum', (P) => P.rescues >= 100);
  a('saved100', '생명의 은인', '의료 활동으로 100명 이상 치료', 'gold', (P) => (P.counts.saved || 0) >= 100);
  a('karma50', '선한 사람', '선행 점수 50 이상', 'gold', (P) => P.karma >= 50);
  a('karma_neg', '어둠의 길', '선행 점수 -30 이하', 'silver', (P) => P.karma <= -30);
  a('volunteer5', '봉사의 삶', '봉사 활동 5회 이상', 'silver', (P) => (P.counts.volunteer || 0) >= 5);
  // --- 예술·스포츠 ---
  a('masterpiece', '걸작', '세계적인 예술 작품 제작', 'platinum', null);
  a('art_legend', '세기의 예술가', '역사에 남을 예술 작품', 'legend', null);
  a('works5', '다작 작가', '작품 5개 이상', 'gold', (P) => P.works.length >= 5);
  a('world_champion', '세계 챔피언', '세계 대회 우승', 'platinum', null);
  a('titles3', '왕조', '세계 대회 3회 우승', 'legend', (P) => (P.counts.titles || 0) >= 3);
  a('world_record', '세계 신기록', '세계 기록 달성', 'platinum', null);
  a('sports_legend', '스포츠의 전설', '스포츠 역사를 새로 썼다.', 'legend', null);
  a('records3', '기록 제조기', '기록 3개 이상', 'gold', (P) => P.records.length >= 3);
  // --- 대형 사건 ---
  a('major1', '역사의 목격자', '대형 사건 1회 경험', 'bronze', (P) => majors(P) >= 1);
  a('major5', '격동의 인생', '대형 사건 5종류 경험', 'silver', (P) => majors(P) >= 5);
  a('major10', '시대의 증인', '대형 사건 10종류 경험', 'gold', (P) => majors(P) >= 10);
  a('major20', '역사 그 자체', '대형 사건 20종류 경험', 'platinum', (P) => majors(P) >= 20);
  a('major30', '파란만장', '대형 사건 30종류 경험', 'legend', (P) => majors(P) >= 30);
  // one achievement per major event type (added after major events load; see LU.Ach.init)
  // --- 희귀 ---
  a('rare1', '희귀한 경험', '희귀 이벤트 경험', 'silver', (P) => rareRank(P, 2));
  a('rare_very', '매우 희귀한 경험', '매우 희귀 이벤트 경험', 'gold', (P) => rareRank(P, 3));
  a('rare_extreme', '극히 희귀한 경험', '극히 희귀 이벤트 경험', 'platinum', (P) => rareRank(P, 4));
  a('rare_legend', '전설의 주인공', '전설 등급 이벤트 경험', 'legend', (P) => rareRank(P, 5));
  a('rare_astro', '천문학적 확률', '천문학적 희귀 이벤트 경험', 'legend', (P) => rareRank(P, 6));
  a('rare5', '희귀 수집가', '희귀 이상 이벤트 5회', 'gold', (P) => P.rare.length >= 5);
  a('rare_chain', '확률의 기적', '초희귀 사건의 연쇄', 'legend', null);
  a('one_in_8b', '80억분의 1', '80억분의 1의 인생', 'legend', null);
  a('multi_genius', '르네상스인', '여러 분야의 천재성 동시 보유', 'legend', null);
  a('century_talent', '세기의 재능', '한 세기에 한 번 나올 재능', 'legend', null);
  a('quantum_luck', '행운의 여신의 총애', '운이 비현실적으로 상승', 'legend', null);
  a('new_civ', '잃어버린 문명', '새로운 문명 발견', 'legend', null);
  a('life_flip', '인생 역전극', '인생을 뒤집는 연속 사건', 'platinum', null);
  // --- 인생 유형 (사망 시 판정) ---
  a('ordinary_life', '평범한 인생 완성', '큰 명성 없이 행복하게 일생을 마쳤다.', 'gold', null);
  a('long_happy', '행복한 일생', '평균 행복도 70 이상으로 생을 마쳤다.', 'platinum', null);
  a('legendary_life', '전설적인 인물', '인생 점수 상위 등급으로 생을 마쳤다.', 'legend', null);
  a('dynasty3', '3대의 가문', '3세대째 인생을 이어갔다.', 'platinum', (P, G) => G.generation >= 3);
  a('changed_world', '세상을 변화시킨 인물', '명성 80 이상 & 영향력 100 이상', 'legend', (P) => P.fame >= 80 && P.impact >= 100);
  a('survivor', '생존자', '전쟁·재난·전염병 중 3가지 이상의 대형 사건 경험', 'gold', (P) => [1, 10, 11, 12, 13].filter(k => P.major[k]).length >= 3);
  a('coup_witness', '격변의 시대', '쿠데타 또는 혁명을 겪었다.', 'silver', (P) => P.major[3] || P.major[5]);

  LU.ACH = A;
  LU.ACH_MAP = {}; A.forEach(x => (LU.ACH_MAP[x.id] = x));
  LU.ACH_GRADES = { bronze: { name: '브론즈', pts: 5 }, silver: { name: '실버', pts: 10 }, gold: { name: '골드', pts: 25 }, platinum: { name: '플래티넘', pts: 50 }, legend: { name: '레전드', pts: 100 } };

  const Ach = LU.Ach = {};
  Ach.init = () => {
    // per-major-type achievements
    Object.entries(LU.MAJOR_TYPES).forEach(([no, name]) => {
      const id = 'mj_' + no;
      if (LU.ACH_MAP[id]) return;
      const x = { id, name: `대형 사건: ${name}`, desc: `대형 사건 #${no} "${name}"을(를) 경험했다.`, grade: Number(no) >= 15 && Number(no) <= 39 ? 'gold' : 'silver', cond: (P) => !!P.major[no], reward: null };
      A.push(x); LU.ACH_MAP[id] = x;
    });
  };
  let soon = false;
  Ach.checkSoon = () => { soon = true; };
  Ach.unlock = (id) => {
    const G = LU.G; if (!G || G.ach[id]) return false;
    const x = LU.ACH_MAP[id]; if (!x) return false;
    G.ach[id] = G.T;
    const P = G.P;
    if (x.reward && P) { const c = LU.ctx(); LU.applyFx(c, x.reward); }
    const meta = LU.getMeta(); if (!meta.achAll[id]) { meta.achAll[id] = Date.now(); LU.setMeta(meta); }
    if (P) LU.tl(`🏆 업적 달성: ${x.name}`, 'ach');
    if (LU.UI && LU.UI.achToast) LU.UI.achToast(x);
    return true;
  };
  Ach.check = () => {
    const G = LU.G; if (!G || !G.P) return;
    soon = false;
    for (const x of A) {
      if (G.ach[x.id] || !x.cond) continue;
      try { if (x.cond(G.P, G)) Ach.unlock(x.id); } catch (e) { /* ignore */ }
    }
  };
  Ach.tick = () => { if (soon || LU.mOf(LU.G.T) === 1) Ach.check(); };
  Ach.points = (G) => LU.sum(Object.keys(G.ach).map(id => (LU.ACH_MAP[id] ? LU.ACH_GRADES[LU.ACH_MAP[id].grade].pts : 0)));
})();
