/* Detailed life events by life stage: childhood, school, teen, adult, romance, family, health, money, old age */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;
  const { A } = LU.EH;
  const E = (o) => LU.ev(Object.assign({ cat: 'life', p: 0.007 }, o));
  const enrolled = (c, ...types) => !!c.P.edu.enrolled && types.includes(c.P.edu.enrolled.type);
  const school = (c) => enrolled(c, 'elementary', 'middle', 'high');
  const uni = (c) => enrolled(c, 'uni', 'md', 'master', 'phd', 'jd', 'milacademy');

  // ========== 영유아기 (auto log events) ==========
  E({ id: 'baby_word', title: '첫 마디', minAge: 0, maxAge: 2, p: 0.08, once: true, text: (c) => `처음으로 "${R.pick(['엄마', '아빠', '맘마', '멍멍'])}"라고 말했다. 가족 모두가 환호했다.`, fx: { s: { comm: 1, lang: 0.5 }, family: { closeness: 3 } } });
  E({ id: 'baby_walk', title: '첫걸음', minAge: 0, maxAge: 2, p: 0.08, once: true, text: '비틀거리며 첫걸음을 내디뎠다.', fx: { s: { balance: 1, agi: 0.5 } } });
  E({ id: 'kid_fever', title: '고열', minAge: 0, maxAge: 6, p: 0.01, cd: 24, text: '밤새 열이 펄펄 끓었다. 부모님이 한숨도 못 주무셨다.', fx: { body: -5, family: { closeness: 2 } } });
  E({ id: 'kid_drawing', title: '벽에 그린 그림', minAge: 2, maxAge: 6, p: 0.02, once: true, text: '거실 벽에 크레파스로 거대한 그림을 그렸다. 혼났지만 꽤 잘 그렸다.', fx: { s: { art: 1.5, cre: 1 } } });
  E({ id: 'kid_kindergarten', title: '유치원', minAge: 4, maxAge: 6, p: 0.05, once: true, text: '유치원에서 처음으로 친구를 사귀었다.', run: (c) => { LU.Rel.meet(c.P, 'friend', { closeness: 35, origin: '유치원', ageDiff: 0 }); return '유치원에서 처음으로 단짝 친구가 생겼다.'; } });
  E({ id: 'kid_lost', title: '미아 소동', minAge: 3, maxAge: 7, p: 0.004, once: true, text: '놀이공원에서 부모님 손을 놓쳤다. 30분 뒤 안내 방송 덕에 다시 만났다.', fx: { stress: 5, s: { cou: 1 } } });

  // ========== 아동기 (interactive) ==========
  E({ id: 'kid_curious', title: '왜요?', minAge: 4, maxAge: 9, p: 0.01, once: true, text: '하루 종일 "왜?"라는 질문을 달고 산다. 하늘은 왜 파랗지? 별은 왜 반짝이지?',
    choices: [
      { t: '도서관에서 과학책을 빌린다', fx: { s: { bio: 1, physics: 1, astro: 1, lrn: 1 }, t: { curiosity: 5 } }, r: '세상의 비밀을 하나씩 알아가는 게 즐겁다.' },
      { t: '직접 실험해 본다', fx: { s: { observe: 2, cre: 1 }, t: { curiosity: 4, risk: 2 } }, r: '부엌을 엉망으로 만들었지만 많이 배웠다.' },
      { t: '부모님께 계속 묻는다', fx: { s: { comm: 1 }, family: { closeness: 3 } }, r: '부모님의 인내심이 시험받았다.' },
    ] });
  E({ id: 'kid_instrument', title: '악기와의 만남', minAge: 5, maxAge: 12, p: 0.008, once: true, text: '친척 집에서 낡은 피아노를 처음 쳐봤다. 소리가 마음에 든다.',
    choices: [
      { t: '피아노 학원에 보내달라고 조른다', cost: (c) => c.C.gdpc * 0.02, fx: { s: { music: 4, dex: 1, per: 1 } }, r: '매일 연습하는 아이가 되었다.' },
      { t: '혼자 이것저것 눌러본다', fx: { s: { music: 1.5, cre: 1 } }, r: '나만의 노래를 만들었다.' },
      { t: '별로 흥미 없다', r: '다른 놀이가 더 재미있다.' },
    ] });
  E({ id: 'kid_sport', title: '운동회', minAge: 6, maxAge: 12, p: 0.012, cd: 24, text: '학교 운동회 날. 이어달리기 마지막 주자로 뽑혔다.',
    choices: [
      { t: '전력 질주!', check: { stats: ['agi', 'athletic', 'endur'], diff: 25 }, ok: { fx: { s: { athletic: 2, sports: 1 }, happy: 6 }, r: '역전승! 반 친구들의 영웅이 되었다.' }, fail: { fx: { s: { wil: 1 }, happy: -3 }, r: '넘어졌지만 끝까지 달렸다.' } },
      { t: '긴장돼서 다른 친구에게 양보한다', fx: { t: { caution: 2 } }, r: '응원석에서 목이 터져라 응원했다.' },
    ] });
  E({ id: 'kid_bully', title: '괴롭힘', minAge: 7, maxAge: 15, p: 0.006, cd: 36, cond: school, text: '반에서 몇몇 아이들이 한 친구를 괴롭히고 있다. 오늘은 그 화살이 당신에게도 향할지 모른다.',
    choices: [
      { t: '피해 친구 편에 선다', check: { stats: ['cou', 'social'], diff: 30 }, ok: { fx: { t: { altruism: 5 }, s: { cou: 2 } }, run: (c) => { LU.Rel.meet(c.P, 'friend', { closeness: 55, origin: '학교', ageDiff: 0 }); return '괴롭힘이 멈췄고, 평생의 친구를 얻었다.'; } }, fail: { fx: { stress: 15, mental: -8, s: { wil: 2 } }, r: '함께 괴롭힘을 당했다. 힘든 시간이었다.' } },
      { t: '선생님께 알린다', fx: { s: { jud: 1 }, t: { responsib: 3 } }, r: '선생님이 개입해 상황이 정리되었다.' },
      { t: '모른 척한다', fx: { karma: -2, t: { caution: 2 } }, r: '마음 한구석이 계속 불편했다.' },
    ] });
  E({ id: 'kid_science_fair', title: '과학 경진대회', minAge: 9, maxAge: 17, p: 0.008, cd: 36, cond: school, text: '학교 대표로 과학 경진대회에 나갈 기회가 생겼다.',
    choices: [
      { t: '밤새 실험을 준비한다', check: { stats: ['int', 'cre', 'observe'], diff: 35 }, ok: { fx: { s: { research: 3, physics: 1, chem: 1 }, happy: 8, flag: 'sciFairWin' }, r: '금상을 받았다! 과학자가 되고 싶다는 꿈이 생겼다.' }, fail: { fx: { s: { research: 1.5 } }, r: '입상하진 못했지만 실험이 너무 재미있었다.' } },
      { t: '친구와 팀을 이뤄 나간다', fx: { s: { coop: 2, research: 1.5, comm: 1 } }, r: '함께라서 즐거웠다.' },
      { t: '사양한다', r: '다음 기회에.' },
    ] });
  E({ id: 'kid_reading', title: '책벌레', minAge: 7, maxAge: 14, p: 0.008, once: true, text: '한 권의 책에 빠져 밤을 새웠다. 다른 세계로 떠나는 기분이다.',
    choices: [
      { t: '작가가 되는 꿈을 꾼다', fx: { s: { writing: 3, cre: 2, lang: 1 }, t: { creativeT: 4 } }, r: '공책에 첫 이야기를 쓰기 시작했다.' },
      { t: '닥치는 대로 읽는다', fx: { s: { comprehend: 3, lrn: 2, history: 1 } }, r: '도서관 사서 선생님과 친해졌다.' },
    ] });
  E({ id: 'kid_coding', title: '첫 프로그램', minAge: 9, maxAge: 16, p: 0.008, once: true, cond: (c) => c.tech('computer') > 30, condText: '컴퓨터 기술 30 이상 시대', text: '컴퓨터로 간단한 게임을 만들어 봤다. 내가 만든 캐릭터가 화면에서 움직인다!',
    choices: [
      { t: '프로그래밍에 빠져든다', fx: { s: { prog: 4, computer: 3, logic: 2, gamedev: 2 } }, r: '밤마다 코드를 짜는 아이가 되었다.' },
      { t: '게임하는 게 더 좋다', fx: { s: { react: 2 }, happy: 3 }, r: '만드는 것보다 노는 게 좋다.' },
    ] });
  E({ id: 'kid_pet', title: '반려동물', minAge: 5, maxAge: 14, p: 0.006, once: true, text: '비 오는 날 길에서 떨고 있는 새끼 고양이를 발견했다.',
    choices: [
      { t: '집에 데려가자고 부모님을 설득한다', check: { stats: ['persuade', 'cha'], diff: 25 }, ok: { fx: { t: { responsib: 5, altruism: 3 }, happy: 10, s: { empathy: 2 } }, r: '새 가족이 생겼다!' }, fail: { fx: { happy: -5 }, r: '부모님이 반대했다. 대신 보호소에 데려다주었다.' } },
      { t: '동물 보호소에 연락한다', fx: { t: { altruism: 3 } }, r: '고양이는 좋은 주인을 만났다.' },
    ] });
  E({ id: 'kid_talent_show', title: '장기자랑', minAge: 6, maxAge: 14, p: 0.007, cd: 36, cond: school, text: '학교 장기자랑 무대에 설 기회가 생겼다.',
    choices: [
      { t: '노래를 부른다', check: { stats: ['music', 'cha'], diff: 25 }, ok: { fx: { s: { music: 2, cha: 1 }, fame: 1, happy: 6 }, r: '박수갈채를 받았다!' }, fail: { fx: { stress: 5 }, r: '음이탈이 났지만 즐거웠다.' } },
      { t: '마술을 선보인다', fx: { s: { dex: 2, acting: 1, cre: 1 } }, r: '모두가 깜짝 놀랐다.' },
      { t: '관객으로 즐긴다', r: '친구들의 공연을 즐겼다.' },
    ] });
  E({ id: 'kid_parents_fight', title: '부모님의 다툼', minAge: 5, maxAge: 17, p: 0.006, cd: 48, cond: (c) => c.P.household.env === 'conflict' || R.chance(0.3), text: '밤마다 부모님의 언성이 방문 너머로 들려온다.',
    choices: [
      { t: '두 분 사이를 중재하려 한다', fx: { s: { mediate: 3, empathy: 2 }, stress: 8 }, r: '어린 나이에 어른스러워졌다.' },
      { t: '이어폰을 끼고 내 세계로 숨는다', fx: { s: { foc: 1 }, mental: -5, t: { independ: 3 } }, r: '혼자 있는 시간이 늘었다.' },
      { t: '친구 집에서 시간을 보낸다', fx: { s: { social: 2 } }, r: '친구 가족의 따뜻함을 느꼈다.' },
    ] });
  E({ id: 'kid_grades', title: '성적표', minAge: 7, maxAge: 18, p: 0.01, cd: 24, cond: school, text: (c) => `성적표가 나왔다. 평균 평점 ${c.P.edu.gpa.toFixed(2)}. ${c.P.edu.gpa > 3.6 ? '반에서 손꼽히는 성적이다.' : c.P.edu.gpa < 2.3 ? '부모님 얼굴을 보기가 두렵다.' : '그럭저럭이다.'}`,
    choices: [
      { t: '더 열심히 공부하기로 다짐한다', run: (c) => { c.P.focus = 'study'; c.fx({ s: { dil: 1 } }); return '생활 방침을 "공부"로 바꿨다.'; } },
      { t: '성적이 전부는 아니다', fx: { stress: -5, t: { independ: 2 } }, r: '내가 좋아하는 것을 찾기로 했다.' },
      { t: '과외를 받는다', cost: (c) => c.C.gdpc * 0.03, fx: { s: { math: 2, lang: 2, lrn: 1 } }, run: (c) => { if (c.P.edu.enrolled) c.P.edu.enrolled.gpa = clamp(c.P.edu.enrolled.gpa + 0.25, 0, 4.5); return '성적이 조금 올랐다.'; } },
    ] });
  E({ id: 'kid_teacher', title: '인생의 은사', minAge: 8, maxAge: 18, p: 0.005, once: true, cond: school, text: '한 선생님이 당신의 가능성을 알아봐 주셨다. "넌 분명 큰 사람이 될 거야."',
    choices: [{ t: '선생님을 따르며 배운다', run: (c) => { LU.Rel.meet(c.P, 'mentor', { closeness: 50, respect: 80, origin: '학교', job: 'teacher', ageDiff: 25 }); c.fx({ t: { ambition: 4, optimism: 3 }, s: { lrn: 2 } }); return '인생의 스승을 만났다.'; } }] });
  E({ id: 'kid_moved', title: '전학', minAge: 6, maxAge: 16, p: 0.002, once: true, cond: school, text: '부모님의 직장 때문에 다른 도시로 이사하게 되었다. 친구들과 헤어져야 한다.',
    choices: [
      { t: '새 학교에서 적극적으로 친구를 사귄다', fx: { s: { social: 3, ada: 3 } }, run: (c) => { c.P.city = R.pick(c.C.cities); LU.Rel.meet(c.P, 'friend', { closeness: 35, origin: '새 학교', ageDiff: 0 }); return `${c.P.city}(으)로 이사했다. 새 친구가 생겼다.`; } },
      { t: '옛 친구들과 연락을 이어간다', run: (c) => { c.P.city = R.pick(c.C.cities); c.P.rels.filter(r => r.type === 'friend').forEach(r => LU.Rel.mod(r, { closeness: 5 })); return '거리가 우정을 막지는 못했다.'; } },
    ] });

  // ========== 청소년기 ==========
  E({ id: 'teen_crush', title: '첫사랑', minAge: 13, maxAge: 19, p: 0.012, once: true, text: '같은 반 누군가를 보면 심장이 터질 것 같다. 수업 내용이 하나도 들어오지 않는다.',
    choices: [
      { t: '용기 내어 고백한다', check: { stats: ['cou', 'cha', 'comm'], diff: 35 }, ok: { run: (c) => { const r = LU.Rel.meet(c.P, 'lover', { closeness: 50, liking: 75, origin: '학교', ageDiff: 0 }); LU.tl(`${r.name}와(과) 첫 연애를 시작했다.`, 'love'); c.fx({ happy: 15, ach: 'first_love' }); return `${r.name}도 같은 마음이었다! 첫 연애가 시작되었다.`; } }, fail: { fx: { happy: -10, s: { wil: 2 } }, r: '거절당했다. 세상이 무너지는 것 같았지만, 시간이 해결해 주었다.' } },
      { t: '편지만 쓰고 보내지 않는다', fx: { s: { writing: 2 }, t: { caution: 2 } }, r: '서랍 속 편지는 오랫동안 간직되었다.' },
      { t: '공부에 집중한다', fx: { s: { foc: 1 } }, r: '마음을 접었다.' },
    ] });
  E({ id: 'teen_rebel', title: '반항기', minAge: 13, maxAge: 18, p: 0.007, once: true, text: '모든 게 답답하다. 부모님의 잔소리도, 학교의 규칙도.',
    choices: [
      { t: '가출을 감행한다', fx: { family: { closeness: -15, conflict: 20 }, t: { independ: 6, risk: 5 }, s: { survival: 2 } }, r: '사흘 만에 돌아왔다. 부모님은 울고 계셨다.' },
      { t: '음악과 그림으로 감정을 표현한다', fx: { s: { art: 2, music: 2, cre: 2 }, t: { creativeT: 4 } }, r: '예술이 위로가 되었다.' },
      { t: '부모님과 진지하게 대화한다', check: { stats: ['comm', 'empathy'], diff: 30 }, ok: { fx: { family: { closeness: 10 }, s: { wis: 2 } }, r: '서로를 조금 더 이해하게 되었다.' }, fail: { fx: { family: { conflict: 10 } }, r: '대화는 말다툼으로 끝났다.' } },
    ] });
  E({ id: 'teen_parttime', title: '첫 아르바이트', minAge: 15, maxAge: 19, p: 0.008, once: true, cond: (c) => !c.P.job, text: '용돈이 부족하다. 동네 편의점에서 아르바이트생을 구한다는 공고를 봤다.',
    choices: [
      { t: '아르바이트를 시작한다', run: (c) => { LU.Career.startJob(c.P, 'partTime', { noColleagues: false }); c.fx({ t: { independ: 3 } }); return '첫 월급을 받는 날이 기다려진다.'; } },
      { t: '공부가 우선이다', fx: { s: { dil: 1 } }, r: '학업에 집중했다.' },
    ] });
  E({ id: 'teen_club', title: '동아리', minAge: 13, maxAge: 18, p: 0.01, once: true, cond: school, text: '학교 동아리 가입 기간이다. 어떤 동아리에 들어갈까?',
    choices: [
      { t: '로봇·과학 동아리', fx: { s: { robot: 3, eng: 2, prog: 1 } }, r: '대회용 로봇을 만들었다.' },
      { t: '밴드부', fx: { s: { music: 4, cha: 1 }, t: { sociable: 3 } }, r: '축제 무대에서 연주했다.' },
      { t: '토론·모의국회', fx: { s: { persuade: 3, politics: 2, logic: 2 } }, r: '말솜씨가 늘었다.' },
      { t: '운동부', fx: { s: { sports: 3, athletic: 3, endur: 2 } }, r: '땀 흘리는 즐거움을 알았다.' },
      { t: '방송·신문부', fx: { s: { journal: 3, writing: 2, photo: 2 } }, r: '학교 소식을 전하는 사람이 되었다.' },
      { t: '봉사 동아리', fx: { s: { empathy: 3 }, t: { altruism: 4 } }, r: '나누는 기쁨을 배웠다.' },
    ] });
  E({ id: 'teen_exam_stress', title: '시험 스트레스', minAge: 15, maxAge: 19, p: 0.008, cd: 24, cond: (c) => enrolled(c, 'high'), text: '입시가 다가온다. 밤마다 잠을 이루지 못한다.',
    choices: [
      { t: '잠을 줄여 공부한다', run: (c) => { if (c.P.edu.enrolled) c.P.edu.enrolled.gpa = clamp(c.P.edu.enrolled.gpa + 0.2, 0, 4.5); c.fx({ stress: 15, body: -4, s: { mem: 1, foc: 1 } }); return '성적은 올랐지만 몸이 지쳤다.'; } },
      { t: '운동으로 스트레스를 푼다', fx: { stress: -10, s: { endur: 1 } }, r: '머리가 맑아졌다.' },
      { t: '친구들과 수다를 떤다', fx: { stress: -8, relAll: 2 }, r: '혼자가 아니라는 위안을 얻었다.' },
    ] });
  E({ id: 'teen_olympiad', title: '올림피아드', minAge: 12, maxAge: 18, p: 0.004, cd: 60, cond: (c) => school(c) && LU.statAvg(c.P, ['math', 'physics', 'chem', 'bio', 'prog']) > 22, text: '국제 과학 올림피아드 국가대표 선발전에 도전할 기회가 왔다.',
    choices: [{ t: '도전한다', check: { stats: ['math', 'mathThink', 'logic', 'int'], diff: 48 }, ok: { fx: { s: { math: 3, mathThink: 3 }, fame: 3, happy: 12, flag: 'olympiad' }, r: '국가대표로 선발되어 메달을 땄다! 명문대 입학에 유리해졌다.', run: (c) => { if (c.P.edu.enrolled) c.P.edu.enrolled.gpa = clamp(c.P.edu.enrolled.gpa + 0.3, 0, 4.5); } }, fail: { fx: { s: { math: 1.5 } }, r: '탈락했지만 실력이 늘었다.' } }, { t: '관심 없다', r: '-' }] });
  E({ id: 'teen_scout', title: '스카우트', minAge: 13, maxAge: 19, p: 0.006, cd: 60, cond: (c) => LU.statAvg(c.P, ['athletic', 'sports']) > 45, text: '경기를 지켜보던 프로팀 스카우트가 명함을 건넸다. "유소년 아카데미에 들어오지 않겠니?"',
    choices: [
      { t: '운동선수의 길을 택한다', run: (c) => { c.P.focus = 'exercise'; c.fx({ s: { sports: 5, athletic: 3 }, flag: 'academy' }); return '본격적인 선수 훈련이 시작되었다. (17세 이후 선수 직업 지원 가능)'; } },
      { t: '학업과 병행한다', fx: { s: { sports: 2 } }, r: '취미로 운동을 계속했다.' },
    ] });
  E({ id: 'teen_audition', title: '길거리 캐스팅', minAge: 12, maxAge: 22, p: 0.004, cd: 60, cond: (c) => c.s('cha') > 60, text: '번화가에서 연예 기획사 관계자가 다가왔다. "오디션 한번 보실래요?"',
    choices: [
      { t: '오디션을 본다', check: { stats: ['cha', 'music', 'acting'], diff: 45 }, ok: { run: (c) => { c.fx({ fame: 5, s: { acting: 3, music: 3 } }); if (c.age >= 13 && !c.P.job) LU.Career.startJob(c.P, c.s('music') > c.s('acting') ? 'singer' : 'actor', { noColleagues: true }); return '합격! 연습생 생활 끝에 데뷔했다.'; } }, fail: { fx: { s: { acting: 1 } }, r: '떨어졌다. 하지만 재미있는 경험이었다.' } },
      { t: '거절한다', r: '평범한 학생으로 남았다.' },
    ] });
  E({ id: 'teen_driver', title: '운전면허', minAge: 17, maxAge: 30, p: 0.02, once: true, text: '운전면허 시험을 볼 나이가 되었다.',
    choices: [{ t: '시험에 응시한다', cost: (c) => c.C.gdpc * 0.01, check: { stats: ['react', 'attention', 'jud'], diff: 28 }, ok: { fx: { s: { drive: 15 }, happy: 4 }, r: '한 번에 합격했다!' }, fail: { fx: { s: { drive: 6 } }, r: '떨어졌다. 다음에 다시 보면 된다.' } }, { t: '아직 필요 없다', r: '-' }] });

  // ========== 대학·청년기 ==========
  E({ id: 'uni_festival', title: '대학 축제', minAge: 18, maxAge: 30, p: 0.01, cd: 24, cond: uni, text: '대학 축제 시즌. 캠퍼스가 들썩인다.',
    choices: [
      { t: '밤새 즐긴다', fx: { happy: 8, s: { social: 2 }, stress: -8 }, run: (c) => { if (R.chance(0.4)) LU.Rel.meet(c.P, 'friend', { closeness: 30, origin: '대학 축제', ageDiff: 0 }); return '청춘의 한 페이지를 남겼다.'; } },
      { t: '주점을 운영한다', fx: { s: { mgmt: 2, cook: 1, coop: 1 }, moneyInc: 0.5 }, r: '작은 사업의 맛을 봤다.' },
      { t: '도서관에 남는다', fx: { s: { foc: 1 } }, r: '조용한 도서관이 좋다.' },
    ] });
  E({ id: 'uni_research_lab', title: '연구실 인턴', minAge: 19, maxAge: 30, p: 0.008, once: true, cond: (c) => enrolled(c, 'uni', 'master'), text: '교수님이 연구실 학부 인턴을 제안하셨다.',
    choices: [
      { t: '연구실에 들어간다', fx: { s: { research: 4, researchAb: 3 } }, run: (c) => { LU.Rel.meet(c.P, 'mentor', { closeness: 40, respect: 70, origin: '연구실', job: 'professor', ageDiff: 25 }); return '연구의 세계를 처음 경험했다.'; } },
      { t: '취업 준비가 우선이다', fx: { s: { plan: 1 } }, r: '-' },
    ] });
  E({ id: 'uni_exchange', title: '교환학생', minAge: 19, maxAge: 28, p: 0.006, once: true, cond: (c) => enrolled(c, 'uni'), text: '해외 교환학생 프로그램 모집 공고가 났다.',
    choices: [{ t: '지원한다', check: { stats: ['lang', 'int'], diff: 35 }, ok: { run: (c) => { const dest = R.pick(Object.keys(c.W.countries).filter(k => k !== c.P.country && c.W.countries[k].alive)); if (!c.P.visited.includes(dest)) c.P.visited.push(dest); c.fx({ s: { lang: 5, ada: 4 }, t: { adventure: 4 } }); LU.Rel.meet(c.P, 'friend', { closeness: 45, origin: '교환학생', culture: c.W.countries[dest].names, country: dest }); LU.tl(`${c.W.countries[dest].name}에서 교환학생 생활을 했다.`, 'travel'); return `${c.W.countries[dest].name}에서 한 학기를 보냈다. 세상이 넓어졌다.`; } }, fail: { r: '선발되지 못했다.' } }, { t: '관심 없다', r: '-' }] });
  E({ id: 'uni_scholarship', title: '장학금', minAge: 18, maxAge: 32, p: 0.008, cd: 24, cond: (c) => uni(c) && c.P.edu.gpa > 3.6 && !c.P.edu.enrolled.scholar, text: '우수한 성적으로 장학금 수혜자로 선정되었다.',
    choices: [{ t: '감사히 받는다', run: (c) => { c.P.edu.enrolled.scholar = true; c.fx({ happy: 8 }); return '등록금 부담이 크게 줄었다.'; } }] });
  E({ id: 'uni_tuition', title: '등록금 고민', minAge: 18, maxAge: 32, p: 0.006, cd: 36, cond: (c) => uni(c) && LU.Fin.liquid(c.P) < c.C.gdpc * 0.1 && c.P.household.cls <= 1, text: '등록금 고지서가 날아왔다. 통장 잔고로는 턱없이 부족하다.',
    choices: [
      { t: '학자금 대출을 받는다', run: (c) => { LU.Fin.addLoan(c.P, c.C.gdpc * 0.3, '학자금 대출', 3, 180); return '대출로 등록금을 냈다. 졸업 후 갚아야 한다.'; } },
      { t: '아르바이트를 늘린다', fx: { moneyInc: 2, stress: 12, s: { endur: 1 } }, run: (c) => { if (c.P.edu.enrolled) c.P.edu.enrolled.gpa -= 0.2; return '주경야독. 성적이 조금 떨어졌다.'; } },
      { t: '휴학하고 돈을 번다', run: (c) => { c.P.edu.enrolled.paused = true; c.P.flags.onLeave = c.T; c.fx({ moneyInc: 4 }); return '1년 휴학했다. (교육 메뉴에서 복학)'; } },
    ] });
  E({ id: 'young_startup_idea', title: '창업 아이디어', minAge: 18, maxAge: 40, p: 0.004, cd: 120, cond: (c) => c.s('cre') > 50 || c.has('bizIdea'), text: '친구와 술자리에서 나눈 이야기가 진짜 사업 아이템이 될 것 같다. 친구는 함께 창업하자고 한다.',
    choices: [
      { t: '진지하게 사업 계획을 세운다', fx: { s: { mgmt: 2, plan: 2 }, flag: 'wantsStartup' }, run: (c) => { LU.Rel.meet(c.P, 'partner', { closeness: 50, trust: 50, origin: '창업 동료', ageDiff: 0 }); return '공동 창업자가 생겼다. (기업 메뉴에서 창업)'; } },
      { t: '안정적인 길을 택한다', fx: { t: { caution: 3 } }, r: '아이디어는 메모장에 남았다.' },
    ] });
  E({ id: 'young_first_home', title: '첫 독립 공간', minAge: 20, maxAge: 35, p: 0.01, once: true, cond: (c) => c.P.independent, text: '드디어 나만의 작은 방을 구했다. 좁지만 온전히 내 공간이다.',
    choices: [
      { t: '정성껏 꾸민다', cost: (c) => c.C.gdpc * 0.02, fx: { happy: 8, s: { design: 2 } }, r: '아늑한 보금자리가 생겼다.' },
      { t: '최소한으로 산다', fx: { s: { sel: 2 }, t: { realism: 2 } }, r: '미니멀리스트가 되었다.' },
    ] });
  E({ id: 'young_military', title: '병역 의무', minAge: 19, maxAge: 28, p: 0.04, once: true, cond: (c) => c.C.conscript && c.P.gender === 'M' && !c.has('served') && !c.inCat('military'), condText: '징병제 국가의 남성', text: (c) => `${c.cname}의 남성으로서 병역 의무를 이행해야 한다. 입대 시기를 정해야 한다.`,
    choices: [
      { t: '지금 입대한다', run: (c) => { const en = c.P.edu.enrolled; if (en) { en.paused = true; c.P.flags.onLeave = c.T; } c.fx({ flag: 'served', s: { military: 8, endur: 5, str: 4, survival: 4, wil: 3, per: 3 }, t: { responsib: 4 } }); LU.tl('입대해 병역 의무를 마쳤다.', 'life'); for (let i = 0; i < 2; i++) LU.Rel.meet(c.P, 'friend', { closeness: 50, origin: '군대 동기', ageDiff: 0 }); if (c.P.job && !['partTime'].includes(c.P.job.id)) { c.P.job.paused = false; } return '18개월의 복무를 마쳤다. 평생의 전우들을 얻었다.' + (en ? ' (휴학 중 — 교육 메뉴에서 복학)' : ''); } },
      { t: '사회 복무 요원으로 근무한다', req: (c) => c.P.hp.body < 75 || c.s('con') < 40, reqText: '건강상 사유', fx: { flag: 'served', s: { orgMgmt: 2, dil: 2 } }, r: '공공기관에서 복무를 마쳤다.' },
    ] });
  E({ id: 'young_side_hustle', title: '부업 제안', minAge: 20, maxAge: 55, p: 0.004, cd: 72, text: '지인이 주말 부업을 제안했다. 짭짤한 수입이 될 것 같다.',
    choices: [
      { t: '해본다', fx: { moneyInc: 4, stress: 8, s: { ada: 1 } }, r: '주말이 사라졌지만 통장은 두둑해졌다.' },
      { t: '쉬는 날은 쉬어야 한다', fx: { stress: -2 }, r: '-' },
    ] });

  // ========== 연애·결혼 ==========
  E({ id: 'love_blind_date', title: '소개팅', minAge: 20, maxAge: 50, p: 0.008, cd: 30, cond: (c) => !c.P.spouseId && !c.P.rels.some(r => r.type === 'lover' && r.alive && r.status === 'active'), text: '친구가 소개팅을 주선했다. 상대방 사진을 보니 꽤 마음에 든다.',
    choices: [
      { t: '나간다', check: { stats: ['cha', 'comm', 'empathy'], diff: 40 }, ok: { run: (c) => { const r = LU.Rel.meet(c.P, 'lover', { closeness: 40, liking: 65, origin: '소개팅' }); LU.tl(`소개팅에서 ${r.name}을(를) 만나 연애를 시작했다.`, 'love'); c.fx({ happy: 12, ach: 'first_love' }); return `${r.name}와(과) 대화가 끊이지 않았다. 사귀기로 했다!`; } }, fail: { fx: { happy: -3 }, r: '어색한 침묵만 흘렀다.' } },
      { t: '아직 연애할 때가 아니다', r: '-' },
    ] });
  E({ id: 'love_propose_chance', title: '결혼을 생각하다', minAge: 23, maxAge: 55, p: 0.012, cd: 24, cond: (c) => !c.P.spouseId && c.P.rels.some(r => r.type === 'lover' && r.alive && r.status === 'active' && r.closeness > 55), text: (c) => { const r = c.P.rels.find(r => r.type === 'lover' && r.alive && r.status === 'active' && r.closeness > 55); return `${r.name}와(과) 함께한 시간이 쌓였다. 이 사람과 평생을 함께하고 싶다는 생각이 든다.`; },
    choices: [
      { t: '청혼한다', run: (c) => { const r = c.P.rels.find(r => r.type === 'lover' && r.alive && r.status === 'active' && r.closeness > 55); const p = clamp((r.closeness + r.trust) / 140, 0.2, 0.95); if (R.chance(p)) { LU.Family.marry(c.P, r); return `${r.name}이(가) 눈물을 글썽이며 "응"이라고 답했다. 결혼식을 올렸다!`; } LU.Rel.mod(r, { closeness: -8 }); return '아직은 이르다는 답이 돌아왔다.'; } },
      { t: '조금 더 지켜본다', fx: { t: { caution: 1 } }, r: '서두를 필요는 없다.' },
      { t: '결혼은 원하지 않는다', run: (c) => { c.P.flags.noMarriage = c.T; return '연애만으로 충분하다.'; } },
    ] });
  E({ id: 'love_jealousy', title: '질투', minAge: 18, maxAge: 70, p: 0.004, cd: 48, cond: (c) => !!c.spouse() || c.P.rels.some(r => r.type === 'lover' && r.alive && r.status === 'active'), text: (c) => { const r = c.spouse() || c.P.rels.find(r => r.type === 'lover' && r.alive && r.status === 'active'); c.d.rid = r.id; return `${r.name}이(가) 옛 연인과 연락하고 있다는 사실을 알게 되었다.`; },
    choices: [
      { t: '솔직하게 이야기한다', check: { stats: ['comm', 'empathy', 'stable'], diff: 40 }, ok: { run: (c) => { const r = c.P.rels.find(x => x.id === c.d.rid); LU.Rel.mod(r, { trust: 10, closeness: 5 }); return '오해였다. 오히려 더 단단해졌다.'; } }, fail: { run: (c) => { const r = c.P.rels.find(x => x.id === c.d.rid); LU.Rel.mod(r, { conflict: 25, trust: -10 }); return '대화는 싸움이 되었다.'; } } },
      { t: '모른 척한다', fx: { stress: 10 }, r: '마음속에 의심이 자라났다.' },
    ] });
  E({ id: 'love_anniversary', title: '결혼기념일', minAge: 22, p: 0.01, cd: 36, cond: (c) => !!c.spouse(), text: (c) => `${c.spouse().name}와(과)의 결혼기념일이다.`,
    choices: [
      { t: '특별한 여행을 계획한다', cost: (c) => c.C.gdpc * 0.05, fx: { spouse: { closeness: 12, liking: 8 }, happy: 8 }, r: '잊지 못할 추억을 만들었다.' },
      { t: '소박하게 저녁을 먹는다', fx: { spouse: { closeness: 5 } }, r: '함께라서 좋았다.' },
      { t: '깜빡했다', fx: { spouse: { closeness: -10, conflict: 15 } }, r: '냉랭한 일주일을 보냈다.' },
    ] });
  E({ id: 'love_kids_plan', title: '자녀 계획', minAge: 24, maxAge: 44, p: 0.012, cd: 60, cond: (c) => !!c.spouse() && c.kids().length === 0, text: (c) => `${c.spouse().name}이(가) 아이에 대해 이야기를 꺼냈다.`,
    choices: [
      { t: '아이를 갖고 싶다', run: (c) => { c.P.kidsWanted = true; LU.Rel.mod(c.spouse(), { closeness: 5 }); return '가족 계획을 세웠다.'; } },
      { t: '아직은 둘이 좋다', run: (c) => { c.P.kidsWanted = false; return '당분간 아이 없이 지내기로 했다. (가족 메뉴에서 변경 가능)'; } },
    ] });

  // ========== 가족 ==========
  E({ id: 'fam_parent_sick', title: '부모님의 병환', minAge: 25, p: 0.004, cd: 72, cond: (c) => c.P.rels.some(r => r.type === 'parent' && r.alive && LU.Player.ageY(r) > 60), text: (c) => { const r = c.P.rels.find(r => r.type === 'parent' && r.alive && LU.Player.ageY(r) > 60); c.d.rid = r.id; return `${r.role} ${r.name}께서 쓰러지셨다는 연락을 받았다.`; },
    choices: [
      { t: '모든 일을 제쳐두고 간병한다', fx: { perf: -0.15, stress: 15 }, run: (c) => { const r = c.P.rels.find(x => x.id === c.d.rid); LU.Rel.mod(r, { closeness: 15, trust: 10 }); r.birthT += 24; return '곁을 지켰다. 부모님이 기력을 회복하셨다.'; } },
      { t: '치료비를 부담한다', cost: (c) => c.C.gdpc * 0.15, run: (c) => { const r = c.P.rels.find(x => x.id === c.d.rid); LU.Rel.mod(r, { closeness: 6 }); r.birthT += 12; return '좋은 병원에서 치료받으실 수 있게 했다.'; } },
      { t: '형제들에게 맡긴다', req: (c) => c.P.rels.some(r => r.type === 'sibling' && r.alive), reqText: '형제자매 필요', fx: { family: { conflict: 10 } }, r: '마음이 무겁다.' },
    ] });
  E({ id: 'fam_sibling_help', title: '형제의 부탁', minAge: 20, p: 0.004, cd: 60, cond: (c) => c.P.rels.some(r => r.type === 'sibling' && r.alive), text: (c) => { const r = R.pick(c.P.rels.filter(r => r.type === 'sibling' && r.alive)); c.d.rid = r.id; return `${r.name}이(가) 사업 자금이 급하다며 돈을 빌려달라고 한다.`; },
    choices: [
      { t: '빌려준다', cost: (c) => c.C.gdpc * 0.2, run: (c) => { const r = c.P.rels.find(x => x.id === c.d.rid); LU.Rel.mod(r, { closeness: 10, dependence: 10 }); if (R.chance(0.5)) { c.fx({ money: c.C.gdpc * 0.25 }); return '사업이 잘 풀려 이자까지 쳐서 돌려받았다.'; } return '돈은 돌아오지 않았지만, 형제의 고마움은 남았다.'; } },
      { t: '거절한다', run: (c) => { const r = c.P.rels.find(x => x.id === c.d.rid); LU.Rel.mod(r, { closeness: -12, conflict: 10 }); return '서운해하는 기색이 역력했다.'; } },
    ] });
  E({ id: 'fam_child_school', title: '자녀의 학교생활', minAge: 25, p: 0.008, cd: 36, cond: (c) => c.kids().some(k => LU.Player.ageY(k) >= 7 && LU.Player.ageY(k) <= 17), text: (c) => { const k = R.pick(c.kids().filter(k => LU.Player.ageY(k) >= 7 && LU.Player.ageY(k) <= 17)); c.d.kid = k.id; return `${k.name}의 담임 선생님이 상담을 요청했다. ${R.pick(['성적이 떨어지고 있다', '친구들과 다툼이 잦다', '특정 과목에 뛰어난 재능을 보인다', '수업 시간에 자주 존다'])}고 한다.`; },
    choices: [
      { t: '아이와 깊이 대화한다', run: (c) => { const k = c.P.rels.find(x => x.id === c.d.kid); LU.Rel.mod(k, { closeness: 10, trust: 8 }); if (k.pot) k.pot.int = clamp(k.pot.int + 2, 0, k.cap.int || 100); return '아이의 마음을 조금 더 알게 되었다.'; } },
      { t: '학원을 보낸다', cost: (c) => c.C.gdpc * 0.04, run: (c) => { const k = c.P.rels.find(x => x.id === c.d.kid); if (k.pot) ['int', 'math', 'lang'].forEach(s => (k.pot[s] = clamp(k.pot[s] + 2, 0, k.cap[s] || 100))); LU.Rel.mod(k, { closeness: -3 }); return '성적은 올랐지만 아이는 지쳐 보인다.'; } },
      { t: '아이를 믿고 지켜본다', run: (c) => { const k = c.P.rels.find(x => x.id === c.d.kid); LU.Rel.mod(k, { trust: 5 }); return '아이는 스스로 길을 찾아갔다.'; } },
    ] });
  E({ id: 'fam_child_dream', title: '자녀의 꿈', minAge: 30, p: 0.006, cd: 60, cond: (c) => c.kids().some(k => LU.Player.ageY(k) >= 15 && LU.Player.ageY(k) <= 22), text: (c) => { const k = R.pick(c.kids().filter(k => LU.Player.ageY(k) >= 15 && LU.Player.ageY(k) <= 22)); c.d.kid = k.id; return `${k.name}이(가) ${R.pick(['음악가', '프로게이머', '배우', '탐험가', '작가', '운동선수'])}가 되고 싶다며 진로를 바꾸겠다고 한다.`; },
    choices: [
      { t: '꿈을 응원한다', run: (c) => { const k = c.P.rels.find(x => x.id === c.d.kid); LU.Rel.mod(k, { closeness: 12, trust: 10, respect: 5 }); return '아이의 눈이 반짝였다.'; } },
      { t: '현실적인 길을 권한다', run: (c) => { const k = c.P.rels.find(x => x.id === c.d.kid); LU.Rel.mod(k, { closeness: -8, conflict: 12 }); return '아이는 방문을 쾅 닫았다.'; } },
    ] });
  E({ id: 'fam_reunion', title: '가족 모임', minAge: 15, p: 0.007, cd: 36, cond: (c) => c.P.rels.filter(r => r.fam && r.alive).length >= 3, text: '오랜만에 온 가족이 한자리에 모였다.',
    choices: [
      { t: '즐거운 시간을 보낸다', fx: { family: { closeness: 6 }, happy: 6 }, r: '웃음이 끊이지 않았다.' },
      { t: '오래된 갈등이 터진다', fx: { family: { conflict: 10 }, stress: 8 }, r: '결국 언성이 높아졌다.' },
    ] });
  E({ id: 'fam_grandchild_visit', title: '손주들', minAge: 50, p: 0.01, cd: 24, cond: (c) => c.P.rels.some(r => r.type === 'grandchild' && r.alive), text: '손주들이 놀러 왔다. 집 안이 시끌벅적하다.',
    choices: [
      { t: '옛날이야기를 들려준다', fx: { happy: 10, s: { wis: 1 } }, run: (c) => { c.P.rels.filter(r => r.type === 'grandchild' && r.alive).forEach(r => LU.Rel.mod(r, { closeness: 6 })); return '손주들이 눈을 반짝이며 들었다.'; } },
      { t: '용돈을 듬뿍 준다', cost: (c) => c.C.gdpc * 0.01, fx: { happy: 6 }, run: (c) => { c.P.rels.filter(r => r.type === 'grandchild' && r.alive).forEach(r => LU.Rel.mod(r, { liking: 8 })); return '최고의 할머니·할아버지가 되었다.'; } },
    ] });

  // ========== 건강 ==========
  E({ id: 'h_checkup', title: '건강검진 안내', minAge: 30, p: 0.006, cd: 60, text: '정기 건강검진 안내문이 왔다.',
    choices: [
      { t: '검진을 받는다', cost: (c) => c.C.gdpc * 0.005, run: (c) => { const hid = c.P.hp.diseases.filter(d => !d.known); hid.forEach(d => { d.known = true; LU.Events.startChain('disease', { id: d.id, name: LU.DISEASES[d.id].name }, 0); }); c.P.hp.care = clamp(c.P.hp.care + 8, 0, 100); return hid.length ? '검진에서 이상 소견이 발견되었다. 조기 발견이 다행이다.' : '모든 수치가 정상이다.'; } },
      { t: '바빠서 미룬다', r: '다음에 받지 뭐.' },
    ] });
  E({ id: 'h_overwork', title: '몸이 보내는 신호', minAge: 20, p: 0.012, cd: 24, cond: (c) => c.P.hp.stress > 70, text: '두통이 가시지 않고, 밤에 잠을 못 잔다. 몸이 한계라고 말한다.',
    choices: [
      { t: '휴가를 낸다', fx: { stress: -25, perf: -0.05, happy: 5 }, r: '푹 쉬고 나니 세상이 다시 보인다.' },
      { t: '참고 버틴다', fx: { stress: 5, body: -5, s: { per: 1 } }, r: '언제까지 버틸 수 있을까.' },
      { t: '명상과 상담을 시작한다', cost: (c) => c.C.gdpc * 0.01, fx: { stress: -15, mental: 8, s: { sel: 2 } }, r: '마음의 근육을 키우기 시작했다.' },
    ] });
  E({ id: 'h_exercise_habit', title: '운동 습관', minAge: 18, p: 0.005, cd: 120, cond: (c) => c.P.hp.body < 70, text: '계단을 오르는데 숨이 찼다. 이대로는 안 되겠다.',
    choices: [
      { t: '매일 아침 달리기를 시작한다', run: (c) => { c.P.hp.care = clamp(c.P.hp.care + 10, 0, 100); c.fx({ s: { endur: 3, health: 2 } }); return '한 달 만에 몸이 가벼워졌다.'; } },
      { t: '헬스장에 등록한다', cost: (c) => c.C.gdpc * 0.01, fx: { s: { str: 3, health: 2 } }, run: (c) => { c.P.hp.care = clamp(c.P.hp.care + 8, 0, 100); return '근육이 붙기 시작했다.'; } },
      { t: '내일부터 하기로 한다', r: '내일은 오지 않았다.' },
    ] });
  E({ id: 'h_accident', title: '사고', minAge: 10, p: 0.0015, cd: 120, text: '길을 건너다 과속 차량에 부딪혔다.',
    choices: [{ t: '병원으로 이송된다', check: { stats: ['react', 'luck'], diff: 40 }, ok: { fx: { body: -10 }, r: '다행히 가벼운 부상이었다.' }, fail: { fx: { body: -30, stress: 20 }, run: (c) => { LU.Health.contract(c.P, 'injury'); return '큰 수술을 받았다. 긴 재활이 필요하다.'; } } }] });
  E({ id: 'h_smoking', title: '유혹', minAge: 15, maxAge: 40, p: 0.004, once: true, text: '친구들이 담배를 권한다. "한 대만 피워봐."',
    choices: [
      { t: '거절한다', fx: { s: { sel: 2, wil: 1 } }, r: '단호하게 거절했다.' },
      { t: '피워본다', fx: { s: { health: -3 }, t: { impulsive: 3 } }, run: (c) => { c.P.hp.care = clamp(c.P.hp.care - 15, 0, 100); c.P.flags.smoker = c.T; return '습관이 될까 두렵다.'; } },
    ] });
  E({ id: 'h_quit_smoking', title: '금연', minAge: 20, p: 0.01, cd: 36, cond: (c) => c.has('smoker'), text: '기침이 심해졌다. 이제는 끊어야 할 때다.',
    choices: [{ t: '금연에 도전한다', check: { stats: ['wil', 'sel'], diff: 45 }, ok: { run: (c) => { delete c.P.flags.smoker; c.P.hp.care = clamp(c.P.hp.care + 15, 0, 100); c.fx({ s: { wil: 2 } }); return '금연에 성공했다!'; } }, fail: { fx: { stress: 5 }, r: '사흘 만에 다시 피웠다.' } }] });
  E({ id: 'h_depression_help', title: '무기력', minAge: 14, p: 0.01, cd: 36, cond: (c) => c.P.hp.mental < 35, text: '아침에 눈을 뜨는 게 고통스럽다. 아무것도 하고 싶지 않다.',
    choices: [
      { t: '전문가의 도움을 받는다', cost: (c) => c.C.gdpc * 0.02, fx: { mental: 18, stress: -10 }, r: '혼자 짊어지지 않아도 된다는 걸 알았다.' },
      { t: '가까운 사람에게 털어놓는다', fx: { mental: 10, relAll: 3 }, r: '이야기를 들어주는 사람이 있었다.' },
      { t: '혼자 견딘다', fx: { mental: -5 }, r: '긴 터널이 계속된다.' },
    ] });

  // ========== 돈·재테크 ==========
  E({ id: 'm_stock_tip', title: '주식 정보', minAge: 20, p: 0.005, cd: 48, cond: (c) => LU.Fin.liquid(c.P) > c.inc * 3, text: '지인이 "곧 오를 주식"이라며 은밀히 종목을 알려준다.',
    choices: [
      { t: '크게 투자한다', run: (c) => { const amt = LU.Fin.spend(c.P, LU.Fin.liquid(c.P) * 0.3); const r = R.r() < 0.4 ? R.float(0.5, 2) : R.float(-0.7, -0.1); c.P.fin.cash += amt * (1 + r); c.fx({ t: { risk: 3 } }); return r > 0 ? `대박! ${LU.fmtMoney(amt * r)}의 수익을 냈다.` : `쪽박. ${LU.fmtMoney(-amt * r)}를 잃었다.`; } },
      { t: '소액만 넣어본다', run: (c) => { const amt = c.inc; const r = R.float(-0.5, 0.8); c.P.fin.cash += amt * r; return `${r >= 0 ? '수익' : '손실'} ${LU.fmtMoney(Math.abs(amt * r))}.`; } },
      { t: '소문은 믿지 않는다', fx: { s: { jud: 1, critical: 1 } }, r: '나중에 보니 그 회사는 상장 폐지되었다.' },
    ] });
  E({ id: 'm_real_estate', title: '부동산 기회', minAge: 25, p: 0.004, cd: 60, cond: (c) => LU.Fin.liquid(c.P) > c.C.gdpc * 1.5, text: '살고 있는 동네에 새 지하철역이 들어선다는 소식이다. 근처 아파트 매물이 나왔다.',
    choices: [
      { t: '구입한다', run: (c) => { const price = c.C.gdpc * R.float(3, 8); const down = LU.Fin.spend(c.P, Math.min(LU.Fin.liquid(c.P), price * 0.4)); if (price - down > 0) { LU.Fin.addLoan(c.P, price - down, '주택담보대출', c.W.eco.rate + 1.5, 300); c.P.fin.cash -= price - down; } const home = !c.P.fin.props.some(p => p.home); c.P.fin.props.push({ id: LU.uid('prop'), name: `${c.P.city} 아파트`, type: '아파트', base: price, reAt: c.W.eco.re, mult: R.float(1.05, 1.3), home, country: c.P.country, T: c.T }); LU.tl(`${c.P.city}에 아파트를 마련했다.`, 'money'); return `${LU.fmtMoney(price)}에 아파트를 샀다.${home ? ' 내 집 마련의 꿈을 이뤘다!' : ''}`; } },
      { t: '지켜본다', r: '-' },
    ] });
  E({ id: 'm_crypto', title: '디지털 자산 열풍', minAge: 18, p: 0.004, once: true, cond: (c) => c.tech('telecom') > 65 && c.tech('computer') > 60, condText: '디지털 금융 시대', text: '모두가 디지털 코인 이야기를 한다. 누구는 열 배를 벌었다고 한다.',
    choices: [
      { t: '여유 자금을 투자한다', run: (c) => { const amt = LU.Fin.spend(c.P, Math.min(LU.Fin.liquid(c.P) * 0.2, c.inc * 6)); const mult = R.r() < 0.15 ? R.float(5, 30) : R.r() < 0.5 ? R.float(0.8, 2) : R.float(0, 0.4); c.P.fin.cash += amt * mult; return mult > 4 ? `믿을 수 없다! ${mult.toFixed(1)}배가 되었다. (${LU.fmtMoney(amt * mult)})` : mult > 1 ? '조금 벌었다.' : '대부분 날렸다.'; } },
      { t: '거품이라고 생각한다', fx: { t: { caution: 2 } }, r: '-' },
    ] });
  E({ id: 'm_bonus', title: '성과급', minAge: 20, p: 0.006, cd: 24, cond: (c) => c.P.job && c.P.job.perf > 0.7 && c.job.salary > 0, text: '탁월한 성과로 특별 성과급을 받았다!',
    choices: [
      { t: '저축한다', run: (c) => { const m = LU.Fin.salary(c.P) * R.float(1, 4); c.P.fin.bank += m; return `${LU.fmtMoney(m)}를 저축했다.`; } },
      { t: '나에게 선물한다', run: (c) => { const m = LU.Fin.salary(c.P) * R.float(1, 4); c.P.fin.cash += m * 0.2; c.fx({ happy: 10 }); return '갖고 싶던 것을 샀다.'; } },
      { t: '부모님께 드린다', run: (c) => { c.fx({ family: { closeness: 10 }, happy: 6 }); return '부모님이 무척 기뻐하셨다.'; } },
    ] });
  E({ id: 'm_lottery_ad', title: '복권 판매점', minAge: 19, p: 0.006, cd: 36, text: '복권 판매점 앞에 "1등 배출점" 현수막이 걸려 있다. 이번 주 1등 당첨금이 역대급이라고 한다.',
    choices: [
      { t: '복권을 한 장 산다 (1등 확률 1/8,145,060)', cost: (c) => c.C.gdpc * 0.0001, run: (c) => LU.Fin.lotteryTicket(c.P, 1) },
      { t: '10장 산다', cost: (c) => c.C.gdpc * 0.001, run: (c) => LU.Fin.lotteryTicket(c.P, 10) },
      { t: '지나친다', r: '확률을 아는 사람은 사지 않는다.' },
    ] });
  E({ id: 'm_fraud_offer', title: '달콤한 제안', minAge: 22, p: 0.003, cd: 60, cond: (c) => LU.Fin.liquid(c.P) > c.inc * 5, text: '"원금 보장, 월 10% 수익!" 지인이 투자 상품을 권한다.',
    choices: [
      { t: '투자한다', run: (c) => { const amt = LU.Fin.spend(c.P, LU.Fin.liquid(c.P) * 0.4); c.fx({ stress: 20, s: { critical: 3 } }); return `폰지 사기였다. ${LU.fmtMoney(amt)}를 잃었다.`; } },
      { t: '의심스러워 거절한다', check: { stats: ['critical', 'finance'], diff: 30 }, ok: { fx: { s: { finance: 1 } }, r: '석 달 뒤, 그 상품은 대형 사기로 밝혀졌다.' }, fail: { r: '거절했다.' } },
    ] });
  E({ id: 'm_tax_audit', title: '세무 조사', minAge: 25, p: 0.002, cd: 120, cond: (c) => LU.Fin.netWorth(c.P) > c.C.gdpc * 20, text: '세무 당국으로부터 조사 통지가 날아왔다.',
    choices: [
      { t: '성실히 소명한다', check: { stats: ['account', 'law'], diff: 40 }, ok: { r: '문제없이 끝났다.' }, fail: { fx: { moneyPct: -5 }, r: '추징금을 냈다.' } },
      { t: '세무사를 선임한다', cost: (c) => c.C.gdpc * 0.05, r: '전문가 덕분에 무사히 넘어갔다.' },
    ] });

  // ========== 성인기 일반 ==========
  E({ id: 'a_reunion', title: '동창회', minAge: 28, p: 0.006, cd: 60, text: '20년 만의 동창회 초대장이 왔다.',
    choices: [
      { t: '참석한다', run: (c) => { const r = LU.Rel.meet(c.P, 'friend', { closeness: 35, origin: '동창회', ageDiff: 0 }); c.fx({ happy: 6, s: { social: 1 } }); if (R.chance(0.2) && !c.P.spouseId) { r.liking = 70; r.crush = true; return `첫사랑 ${r.name}을(를) 다시 만났다. 묘한 기분이다.`; } return `옛 친구 ${r.name}과(와) 다시 연락하게 되었다.`; } },
      { t: '불참한다', r: '-' },
    ] });
  E({ id: 'a_midlife', title: '중년의 위기', minAge: 40, maxAge: 55, p: 0.006, once: true, text: '거울 속 나를 보며 생각한다. 나는 원하는 삶을 살고 있나?',
    choices: [
      { t: '오래 꿈꾸던 일에 도전한다', fx: { t: { adventure: 6, risk: 4 }, happy: 8 }, run: (c) => { c.P.focus = 'selfdev'; return '새로운 도전을 시작했다. (자기계발 방침)'; } },
      { t: '스포츠카를 산다', cost: (c) => c.C.gdpc * 0.6, fx: { happy: 10, s: { drive: 3 } }, r: '바람을 가르는 기분은 좋았다. 잠깐은.' },
      { t: '지금의 삶에 감사한다', fx: { s: { wis: 4 }, t: { optimism: 4 }, stress: -10 }, r: '평범함 속의 행복을 깨달았다.' },
    ] });
  E({ id: 'a_neighbor', title: '이웃', minAge: 20, p: 0.005, cd: 60, text: '새로 이사 온 이웃이 떡을 들고 인사하러 왔다.',
    choices: [{ t: '집으로 초대한다', run: (c) => { LU.Rel.meet(c.P, 'friend', { closeness: 30, origin: '이웃' }); return '좋은 이웃이 생겼다.'; } }, { t: '가볍게 인사만 한다', r: '-' }] });
  E({ id: 'a_volunteer', title: '봉사 활동', minAge: 15, p: 0.004, cd: 60, text: '지역 복지관에서 봉사자를 모집한다.',
    choices: [{ t: '꾸준히 봉사한다', fx: { t: { altruism: 4 }, s: { empathy: 2, reputation: 2 }, karma: 3, cnt: { volunteer: 1 } }, r: '도움이 필요한 사람들에게 손을 내밀었다.' }, { t: '기부로 대신한다', cost: (c) => c.inc * 0.5, fx: { karma: 1 }, r: '-' }] });
  E({ id: 'a_hobby', title: '새로운 취미', minAge: 15, p: 0.006, cd: 48, text: '주말에 시간이 남는다. 새로운 취미를 가져볼까?',
    choices: [
      { t: '요리', fx: { s: { cook: 4, cre: 1 }, happy: 4 }, r: '주말 요리사가 되었다.' },
      { t: '사진', fx: { s: { photo: 4, observe: 1 }, happy: 4 }, r: '세상을 다른 눈으로 보게 되었다.' },
      { t: '등산', fx: { s: { endur: 3, survival: 1 }, happy: 4, stress: -5 }, r: '산 정상의 바람이 좋다.' },
      { t: '악기', fx: { s: { music: 4 }, happy: 4 }, r: '음악이 삶에 스며들었다.' },
      { t: '글쓰기', fx: { s: { writing: 4 }, happy: 3 }, r: '블로그를 시작했다.' },
      { t: '바둑·체스', fx: { s: { logic: 3, decide: 2 }, happy: 3 }, r: '수읽기가 늘었다.' },
    ] });
  E({ id: 'a_language', title: '외국어 공부', minAge: 14, p: 0.004, cd: 60, text: '외국 영화를 자막 없이 보고 싶다는 생각이 들었다.',
    choices: [{ t: '어학원에 등록한다', cost: (c) => c.C.gdpc * 0.01, fx: { s: { lang: 5, comm: 1 } }, r: '실력이 쑥쑥 늘었다.' }, { t: '앱으로 독학한다', fx: { s: { lang: 2.5, sel: 1 } }, r: '매일 조금씩.' }] });
  E({ id: 'a_robbery', title: '도둑', minAge: 18, p: 0.0015, cd: 120, text: '집에 돌아오니 현관문이 열려 있다. 누군가 집을 털어갔다.',
    choices: [{ t: '경찰에 신고한다', fx: { moneyInc: -2, stress: 10 }, r: '범인은 잡히지 않았다. 보안을 강화했다.' }] });
  E({ id: 'a_lawsuit', title: '억울한 소송', minAge: 22, p: 0.0015, cd: 120, text: '사소한 사고를 두고 상대방이 거액의 소송을 걸어왔다.',
    choices: [
      { t: '변호사를 선임해 다툰다', cost: (c) => c.C.gdpc * 0.05, check: { stats: ['law', 'persuade', 'luck'], diff: 40 }, ok: { r: '승소했다.' }, fail: { fx: { moneyInc: -6 }, r: '패소해 배상금을 물었다.' } },
      { t: '합의한다', fx: { moneyInc: -3, stress: -5 }, r: '빨리 끝내는 게 낫다.' },
    ] });
  E({ id: 'a_move_abroad', title: '해외 이주 제안', minAge: 22, maxAge: 60, p: 0.003, cd: 120, text: (c) => { const d = R.pick(Object.values(c.W.countries).filter(x => x.alive && x.id !== c.P.country && x.gdpc > c.C.gdpc)); c.d.dest = d ? d.id : null; return d ? `${d.name}에서 일할 기회가 생겼다. 더 나은 조건이다.` : '해외에서 일할 기회가 생겼다.'; }, cond: (c) => Object.values(c.W.countries).some(x => x.alive && x.gdpc > c.C.gdpc && x.id !== c.P.country),
    choices: [
      { t: '이주한다', run: (c) => { if (!c.d.dest) return '기회가 사라졌다.'; const oldJob = c.P.job ? c.P.job.id : null; const oldLv = c.P.job ? c.P.job.level : 0; LU.Travel.moveTo(c.P, c.d.dest); if (oldJob && !c.P.job && LU.JOB[oldJob] && !LU.JOB[oldJob].special) LU.Career.startJob(c.P, oldJob, { level: Math.max(0, oldLv - 1) }); c.fx({ s: { ada: 3, lang: 3 } }); return `${c.W.countries[c.d.dest].name}(으)로 이주해 새 삶을 시작했다.`; } },
      { t: '고국에 남는다', r: '-' },
    ] });

  // ========== 노년기 ==========
  E({ id: 'o_retire_q', title: '은퇴를 생각하다', minAge: 60, p: 0.015, cd: 48, cond: (c) => !!c.P.job && !c.P.retired && !['president', 'lawmaker', 'mayor', 'governor', 'entrepreneur', 'startupFounder'].includes(c.P.job.id), text: (c) => `${c.job.name}(으)로 일한 지 오래되었다. 은퇴할 때가 된 것 같기도 하다.`,
    choices: [
      { t: '은퇴한다', run: (c) => { LU.Career.retire(c.P); c.fx({ stress: -20, happy: 6, ach: 'retired' }); return '수고 많았다. 이제 나를 위한 시간이다.'; } },
      { t: '아직 일할 수 있다', fx: { t: { ambition: 1 } }, r: '나이는 숫자에 불과하다.' },
      { t: '자문역으로 남는다', run: (c) => { c.P.job.payMult = (c.P.job.payMult || 1) * 0.6; c.fx({ stress: -10 }); return '일은 줄이고 경험을 나눈다.'; } },
    ] });
  E({ id: 'o_memoir', title: '회고록', minAge: 60, p: 0.006, once: true, text: '살아온 이야기를 글로 남겨보라는 권유를 받았다.',
    choices: [{ t: '회고록을 쓴다', check: { stats: ['writing', 'mem', 'wis'], diff: 40 }, ok: { fx: { fame: (c) => 3 + c.P.fame * 0.1, s: { writing: 3 }, work: '회고록', happy: 8 }, r: '회고록이 출간되어 많은 사람에게 읽혔다.' }, fail: { fx: { s: { writing: 2 }, work: '자서전 (가족 소장본)' }, r: '가족들만 읽는 소중한 책이 되었다.' } }, { t: '기억은 마음에 둔다', r: '-' }] });
  E({ id: 'o_new_hobby', title: '인생 2막', minAge: 62, p: 0.008, cd: 60, cond: (c) => c.P.retired || !c.P.job, text: '시간이 많아졌다. 젊을 때 못 해본 걸 해보고 싶다.',
    choices: [
      { t: '세계 일주를 떠난다', cost: (c) => c.C.gdpc * 0.5, run: (c) => { const n = R.sample(Object.keys(c.W.countries).filter(k => c.W.countries[k].alive && !c.P.visited.includes(k)), 4); n.forEach(k => c.P.visited.push(k)); c.fx({ happy: 15, s: { history: 2, lang: 2 } }); LU.tl(`세계 일주로 ${n.length}개국을 여행했다.`, 'travel'); LU.Ach.checkSoon(); return `${n.map(k => c.W.countries[k].name).join(', ')}을(를) 여행했다.`; } },
      { t: '대학에 다시 입학한다', run: (c) => { const m = R.pick(['hist', 'philo', 'art', 'music', 'lang', 'astro']); LU.Edu.enroll(c.P, 'lifelong', m); c.fx({ ach: 'lifelong_learner' }); return `${LU.MAJORS[m].name} 평생 교육 과정에 등록했다.`; } },
      { t: '텃밭을 가꾼다', fx: { s: { agri: 4 }, stress: -10, happy: 6 }, r: '흙냄새가 좋다.' },
    ] });
  E({ id: 'o_will', title: '유언장', minAge: 65, p: 0.008, once: true, text: '변호사가 유언장 작성을 권했다. 재산과 유산을 어떻게 남길까?',
    choices: [
      { t: '자녀들에게 공평하게', run: (c) => { c.P.will = 'equal'; return '공평하게 나누기로 했다.'; } },
      { t: '가장 가까운 자녀에게 더 많이', run: (c) => { c.P.will = 'favor'; return '마음이 가는 대로 정했다.'; } },
      { t: '사회에 환원한다', run: (c) => { c.P.will = 'donate'; c.fx({ karma: 8, s: { reputation: 5 } }); return '재산의 대부분을 기부하기로 했다.'; } },
    ] });
  E({ id: 'o_mentor', title: '후배의 방문', minAge: 55, p: 0.006, cd: 48, cond: (c) => c.P.jobHist.length + (c.P.job ? 1 : 0) > 0, text: '오래전 함께 일했던 후배가 조언을 구하러 찾아왔다.',
    choices: [{ t: '경험을 아낌없이 나눈다', run: (c) => { LU.Rel.meet(c.P, 'mentee', { closeness: 45, respect: 75, origin: '옛 직장 후배' }); c.fx({ s: { wis: 2, teach: 2 }, happy: 5 }); return '후배의 눈빛이 달라졌다.'; } }] });
  E({ id: 'o_health_scare', title: '노년의 건강', minAge: 70, p: 0.01, cd: 36, text: '요즘 기력이 예전 같지 않다. 계단 오르기가 힘들다.',
    choices: [
      { t: '적극적으로 건강을 관리한다', run: (c) => { c.P.hp.care = clamp(c.P.hp.care + 15, 0, 100); c.P.lifestyle = c.P.lifestyle === 'frugal' ? 'normal' : c.P.lifestyle; c.fx({ s: { health: 2 } }); return '식단과 산책을 시작했다.'; } },
      { t: '순리대로 산다', fx: { s: { wis: 2 }, stress: -5 }, r: '나이 듦을 받아들인다.' },
    ] });
  E({ id: 'o_legacy', title: '역사적 평가', minAge: 70, p: 0.005, once: true, cond: (c) => c.P.fame > 40 || c.P.impact > 20, text: '한 방송국이 당신의 일생을 다룬 다큐멘터리를 만들고 싶다고 한다.',
    choices: [{ t: '출연한다', fx: { fame: 8, happy: 8 }, r: '당신의 삶이 젊은 세대에게 영감을 주었다.' }, { t: '조용히 살고 싶다', fx: { stress: -5 }, r: '-' }] });

  // ========== 무작위 일상 (auto) ==========
  E({ id: 'auto_good_day', title: '좋은 하루', p: 0.01, cd: 12, text: (c) => R.pick(['오랜 친구에게 반가운 연락이 왔다.', '길에서 우연히 무지개를 봤다.', '맛집을 발견했다.', '누군가에게 칭찬을 들었다.', '푹 자고 일어났다.']), fx: { happy: 2 } });
  E({ id: 'auto_bad_day', title: '나쁜 하루', p: 0.008, cd: 12, text: (c) => R.pick(['휴대폰 액정이 깨졌다.', '비를 쫄딱 맞았다.', '중요한 약속에 늦었다.', '사소한 일로 언쟁을 벌였다.']), fx: { happy: -2, stress: 2 } });
  E({ id: 'auto_world_news', title: '세계 소식', minAge: 10, p: 0.01, cd: 12, text: (c) => { const n = c.W.news[0]; return n ? `뉴스를 보며 생각에 잠겼다: "${n.text}"` : '세상 소식에 귀를 기울였다.'; }, fx: { s: { infoProc: 0.3 } } });
})();
