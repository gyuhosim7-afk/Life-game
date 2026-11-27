/* World static data: countries, names, industries, technology fields, eras */
(function () {
  'use strict';
  const LU = globalThis.LU;

  // Name pools (Korean transliteration). [familyNames, maleGiven, femaleGiven, order('fg' family-first | 'gf')]
  LU.NAMES = {
    korean: [['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍'],
      ['민준', '지훈', '도윤', '서준', '예준', '시우', '주원', '현우', '건우', '우진', '태민', '성호', '동현', '재원', '승민', '영수', '상철', '준호', '기현', '정우'],
      ['서연', '하은', '지우', '수아', '지아', '하린', '유나', '채원', '지민', '서윤', '은지', '민지', '수빈', '혜진', '영희', '미경', '지현', '소연', '다은', '예린'], 'fg'],
    english: [['스미스', '존슨', '윌리엄스', '브라운', '존스', '밀러', '데이비스', '윌슨', '앤더슨', '테일러', '토머스', '무어', '마틴', '클라크', '루이스', '워커', '홀', '영', '킹', '라이트'],
      ['제임스', '존', '로버트', '마이클', '윌리엄', '데이비드', '리처드', '조지프', '토머스', '찰스', '대니얼', '매슈', '앤드루', '라이언', '이선', '노아', '올리버', '벤저민', '헨리', '잭'],
      ['메리', '퍼트리샤', '제니퍼', '린다', '엘리자베스', '바버라', '수전', '제시카', '세라', '캐런', '에밀리', '올리비아', '에마', '소피아', '샬럿', '애멀리아', '그레이스', '클로이', '해나', '루시'], 'gf'],
    japanese: [['사토', '스즈키', '다카하시', '다나카', '와타나베', '이토', '야마모토', '나카무라', '고바야시', '가토', '요시다', '야마다'],
      ['히로시', '다카시', '겐타', '유토', '하루토', '소타', '렌', '다이스케', '쇼타', '가즈키', '료', '마사토'],
      ['유이', '사쿠라', '하나', '아오이', '메이', '유키', '미오', '나나', '아야카', '마이', '리코', '에리'], 'fg'],
    chinese: [['왕', '리', '장', '류', '천', '양', '황', '자오', '우', '저우', '쉬', '쑨'],
      ['웨이', '하오', '준', '레이', '양', '밍', '타오', '펑', '지엔', '보', '천', '즈하오'],
      ['팡', '징', '리나', '메이', '샤오', '옌', '팅', '후이', '수', '란', '징이', '위'], 'fg'],
    german: [['뮐러', '슈미트', '슈나이더', '피셔', '베버', '마이어', '바그너', '베커', '슐츠', '호프만', '코흐', '리히터'],
      ['루카스', '레온', '펠릭스', '요나스', '막시밀리안', '파울', '클라우스', '위르겐', '슈테판', '토비아스', '한스', '프리드리히'],
      ['미아', '에마', '한나', '소피', '레나', '안나', '클라라', '율리아', '자비네', '카트린', '우르줄라', '모니카'], 'gf'],
    french: [['마르탱', '베르나르', '뒤부아', '토마', '로베르', '리샤르', '프티', '뒤랑', '르루아', '모로', '시몽', '로랑'],
      ['루이', '가브리엘', '쥘', '아르튀르', '라파엘', '레오', '앙투안', '피에르', '니콜라', '장', '마티외', '위고'],
      ['카미유', '레아', '마농', '클로에', '이네스', '쥘리', '샤를로트', '엘로디', '마틸드', '쥘리에트', '소피', '마리'], 'gf'],
    spanish: [['가르시아', '로드리게스', '마르티네스', '로페스', '곤살레스', '페레스', '산체스', '라미레스', '토레스', '플로레스', '디아스', '모레노'],
      ['산티아고', '마테오', '디에고', '알레한드로', '하비에르', '카를로스', '미겔', '파블로', '루이스', '호세', '안토니오', '다니엘'],
      ['소피아', '발렌티나', '이사벨라', '카밀라', '루시아', '마리아', '카르멘', '엘레나', '파울라', '다니엘라', '훌리아', '안드레아'], 'gf'],
    portuguese: [['시우바', '산투스', '올리베이라', '소자', '페레이라', '코스타', '로드리게스', '아우메이다', '알베스', '리마', '고메스', '히베이루'],
      ['주앙', '페드루', '루카스', '가브리에우', '마테우스', '하파에우', '구스타부', '펠리피', '브루누', '티아구', '안드레', '라파엘'],
      ['아나', '마리아', '줄리아', '베아트리스', '라리사', '가브리에라', '페르난다', '카롤리나', '브루나', '레치시아', '이자벨라', '마리아나'], 'gf'],
    russian: [['이바노프', '스미르노프', '쿠즈네초프', '포포프', '소콜로프', '레베데프', '코즐로프', '노비코프', '모로조프', '페트로프', '볼코프', '파블로프'],
      ['알렉산드르', '드미트리', '세르게이', '안드레이', '이반', '미하일', '니콜라이', '블라디미르', '알렉세이', '유리', '파벨', '보리스'],
      ['아나스타시아', '마리야', '안나', '옐레나', '올가', '타티야나', '나탈리야', '이리나', '스베틀라나', '예카테리나', '다리야', '소피야'], 'gf'],
    indian: [['샤르마', '파텔', '싱', '쿠마르', '굽타', '레디', '라오', '나이르', '메타', '아이어', '조시', '바트'],
      ['아라브', '비한', '아디티야', '라훌', '아르준', '라지', '산자이', '비크람', '아난드', '로한', '카란', '데브'],
      ['아디티', '프리야', '아난야', '디피카', '카비야', '푸자', '네하', '아이샤', '메가', '스네하', '리야', '디비야'], 'gf'],
    arabic: [['하산', '후세인', '알리', '이브라힘', '마흐무드', '살레', '아흐마드', '압둘라', '나세르', '카림', '유수프', '파루크'],
      ['무함마드', '아흐마드', '오마르', '칼리드', '유세프', '하미드', '타리크', '사이드', '아딜', '파이살', '자이드', '나빌'],
      ['파티마', '아이샤', '마리암', '누르', '라일라', '야스민', '살마', '하나', '라니아', '자이납', '아미라', '다나'], 'gf'],
    african: [['오코예', '아데예미', '음벡키', '오콘쿼', '반다', '은코시', '말롱고', '오비', '케냐타', '디알로', '음보코', '아산테'],
      ['추크우', '타이워', '세군', '음포', '시폰', '콰메', '타보', '은남디', '에메카', '오수', '쿤레', '이피'],
      ['아마라', '은고지', '치오마', '타보', '조', '은알레디', '아디치', '이페', '폴라', '케미', '나디아', '자니'], 'gf'],
    italian: [['로시', '루소', '페라리', '에스포지토', '비안키', '로마노', '콜롬보', '리치', '마리노', '그레코', '브루노', '갈로'],
      ['레오나르도', '프란체스코', '알레산드로', '로렌초', '마테오', '안드레아', '조반니', '마르코', '루카', '주세페', '파올로', '스테파노'],
      ['소피아', '줄리아', '아우로라', '조르자', '마르티나', '키아라', '프란체스카', '알레시아', '엘레나', '사라', '로베르타', '안나'], 'gf'],
    swedish: [['안데르손', '요한손', '칼손', '닐손', '에릭손', '라르손', '올손', '페르손', '스벤손', '구스타프손'],
      ['올리버', '루카스', '윌리엄', '엘리아스', '악셀', '에리크', '라르스', '닐스', '칼', '구스타프'],
      ['알리세', '마야', '엘사', '아스트리드', '엘린', '잉리드', '카린', '크리스티나', '마리', '린네아'], 'gf'],
    vietnamese: [['응우옌', '쩐', '레', '팜', '호앙', '판', '부', '당', '부이', '도'],
      ['민', '훙', '득', '안', '꽝', '뚜안', '탄', '롱', '남', '하이'],
      ['린', '흐엉', '마이', '란', '투', '하', '응옥', '짱', '탄', '프엉'], 'fg'],
    turkish: [['일마즈', '카야', '데미르', '샤힌', '첼리크', '아이든', '외즈튀르크', '아르슬란', '도안', '킬리치'],
      ['메흐메트', '무스타파', '아흐메트', '알리', '유수프', '에미르', '부락', '케렘', '오잔', '젱크'],
      ['제이네프', '엘리프', '아이셰', '파트마', '메르베', '에다', '데니즈', '세빌', '아일라', '쉴라'], 'gf'],
    indonesian: [['위자야', '상토소', '하르토노', '쿠수마', '프라타마', '세티아완', '누그로호', '하디', '사푸트라', '구나완'],
      ['부디', '아구스', '리즈키', '디마스', '안디', '파잘', '하리스', '유다', '아디', '바유'],
      ['시티', '데위', '푸트리', '아유', '인단', '라트나', '메가', '누르', '위디', '사리'], 'gf'],
    ethiopian: [['테스파예', '베켈레', '기르마', '하일레', '알레무', '타데세', '메코넨', '아베베', '월데', '케베데'],
      ['요나스', '다윗', '미키야스', '비니얌', '엘리아스', '하일루', '테워드로스', '솔로몬', '아마누엘', '나티'],
      ['헬렌', '베틀레헴', '메론', '세블레', '하나', '루트', '티지타', '마흘레트', '셀람', '에덴'], 'gf'],
    pakistani: [['칸', '말리크', '쿠레시', '차우드리', '부트', '셰이크', '라나', '자파르'],
      ['아흐마드', '빌랄', '우스만', '하산', '파하드', '이므란', '자인', '알리'],
      ['아이샤', '파티마', '히바', '사나', '마리암', '자이납', '누르', '아니사'], 'gf'],
    bengali: [['라흐만', '호세인', '이슬람', '아흐메드', '초두리', '사르카르', '다스', '미아'],
      ['라피크', '아리프', '타밈', '사킵', '라셰드', '파이살', '무니르', '조이'],
      ['나스린', '파르빈', '타스님', '루마나', '샤힌', '파르하나', '니샤', '리마'], 'gf'],
    filipino: [['산토스', '레예스', '크루스', '바우티스타', '오캄포', '가르시아', '멘도사', '토레스'],
      ['호세', '마크', '후안', '안젤로', '카를로', '라파엘', '제리코', '미겔'],
      ['마리아', '안젤리카', '크리스틴', '조이', '페이스', '니콜', '카밀', '젤리'], 'gf'],
    polish: [['노바크', '코발스키', '비시니에프스키', '보이치크', '카민스키', '레반도프스키', '지엘린스키', '슈마나'],
      ['야쿠프', '얀', '피오트르', '크시슈토프', '토마시', '미하우', '파벨', '마테우시'],
      ['안나', '카타지나', '마우고자타', '아그니에슈카', '조피아', '율리아', '마그다', '에바'], 'gf'],
    persian: [['호세이니', '레자이', '모하마디', '아흐마디', '카리미', '라히미', '자파리', '무사비'],
      ['알리', '레자', '모하마드', '아미르', '호세인', '메디', '다리우스', '카베'],
      ['파테메', '자흐라', '마리암', '사라', '네다', '시린', '레일라', '파리사'], 'gf'],
    thai: [['솜차이', '분미', '삭다', '퐁삭', '차이야', '통디', '스리사왓', '분차이'],
      ['솜삭', '아난', '차이', '키티', '나롱', '피티', '위차이', '탄'],
      ['솜잇', '말리', '나리', '수다', '피아', '아리야', '깐야', '와니'], 'gf'],
    dutch: [['더용', '얀선', '더프리스', '판덴베르흐', '바커르', '피서르', '스미트', '메이르'],
      ['얀', '디르크', '피터르', '세바스티안', '루카스', '다안', '바스', '팀'],
      ['엠마', '소피', '율리아', '안나', '사라', '리사', '파울리너', '에바'], 'gf'],
    greek: [['파파도풀로스', '니콜라우', '게오르기우', '디미트리우', '바실리우', '코스타스', '안토니우', '이오아누'],
      ['게오르기오스', '디미트리스', '니코스', '코스타스', '요아니스', '파노스', '스타브로스', '야니스'],
      ['마리아', '엘레니', '카테리나', '소피아', '디미트라', '안나', '조이', '이리니'], 'gf'],
  };

  // Country definitions. gdpc = GDP per capita in 2020 real USD.
  // regimeHist: [[year, regime], ...]; regimes: democracy, authoritarian, monarchy, military, transitional
  const C = (id, name, names, cities, pop1950, pop2020, gdp1950, gdp2020, growth, regimeHist, o = {}) => ({
    id, name, names, cities, pop1950, pop2020, gdp1950, gdp2020, growth, regimeHist,
    sci: o.sci ?? 50, edu: o.edu ?? 55, mil: o.mil ?? 40, culture: o.culture ?? 50, resources: o.res ?? 40,
    health: o.health ?? 55, tax: o.tax ?? 0.25, quake: o.quake ?? 0.01, space: o.space ?? 0,
    industries: o.ind || ['mfg', 'retail', 'agri'], conscript: o.conscript || 0, lang: o.lang || name, urban: o.urban ?? 0.7, regions: o.regions || ['북부', '남부', '동부', '서부', '중부'],
  });

  LU.mkCountry = C;
  LU.COUNTRY_DEFS = [
    C('KR', '대한민국', 'korean', ['서울', '부산', '인천', '대구', '대전', '광주'], 20, 51.8, 1100, 32000, 1.6, [[1948, 'authoritarian'], [1988, 'democracy']],
      { urban: 0.81, sci: 72, edu: 85, mil: 62, culture: 70, res: 15, health: 80, tax: 0.24, quake: 0.004, space: 1990, ind: ['semi', 'auto', 'it', 'ent', 'game', 'mfg', 'telecom'], conscript: 1, lang: '한국어' }),
    C('US', '미국', 'english', ['뉴욕', '로스앤젤레스', '시카고', '휴스턴', '샌프란시스코', '보스턴'], 158, 331, 15000, 63000, 1.6, [[1776, 'democracy']],
      { urban: 0.83, sci: 92, edu: 80, mil: 98, culture: 92, res: 75, health: 72, tax: 0.27, quake: 0.008, space: 1958, ind: ['it', 'ai', 'bio', 'space', 'fin', 'ent', 'energy', 'media'], lang: '영어' }),
    C('JP', '일본', 'japanese', ['도쿄', '오사카', '나고야', '삿포로', '후쿠오카'], 83, 126, 3000, 40000, 0.8, [[1947, 'democracy']],
      { urban: 0.92, sci: 82, edu: 85, mil: 55, culture: 80, res: 15, health: 88, tax: 0.28, quake: 0.03, space: 1969, ind: ['auto', 'robot', 'game', 'mfg', 'ent', 'semi'], lang: '일본어' }),
    C('CN', '중국', 'chinese', ['베이징', '상하이', '선전', '광저우', '청두'], 550, 1410, 500, 10500, 4.0, [[1949, 'authoritarian']],
      { urban: 0.61, sci: 75, edu: 70, mil: 88, culture: 70, res: 70, health: 62, tax: 0.22, quake: 0.012, space: 1970, ind: ['mfg', 'it', 'ai', 'energy', 'retail', 'semi', 'auto'], lang: '중국어' }),
    C('DE', '독일', 'german', ['베를린', '뮌헨', '함부르크', '프랑크푸르트'], 70, 83, 6000, 46000, 1.1, [[1949, 'democracy']],
      { urban: 0.77, sci: 85, edu: 82, mil: 55, culture: 78, res: 30, health: 85, tax: 0.33, quake: 0.001, space: 1975, ind: ['auto', 'mfg', 'energy', 'bio', 'fin'], lang: '독일어' }),
    C('GB', '영국', 'english', ['런던', '맨체스터', '에든버러', '버밍엄'], 50, 67, 10000, 41000, 1.2, [[1800, 'democracy']],
      { urban: 0.84, sci: 85, edu: 80, mil: 70, culture: 85, res: 35, health: 80, tax: 0.32, quake: 0.001, space: 1980, ind: ['fin', 'media', 'bio', 'ent', 'edu'], lang: '영어' }),
    C('FR', '프랑스', 'french', ['파리', '리옹', '마르세유', '툴루즈'], 42, 67, 7500, 40000, 1.1, [[1946, 'democracy']],
      { urban: 0.81, sci: 82, edu: 80, mil: 72, culture: 90, res: 35, health: 85, tax: 0.35, quake: 0.002, space: 1965, ind: ['fashion', 'food', 'energy', 'space', 'auto'], lang: '프랑스어' }),
    C('IN', '인도', 'indian', ['뉴델리', '뭄바이', '벵갈루루', '첸나이', '콜카타'], 376, 1380, 400, 1900, 5.0, [[1947, 'democracy']],
      { urban: 0.35, sci: 62, edu: 50, mil: 75, culture: 78, res: 55, health: 45, tax: 0.18, quake: 0.01, space: 1975, ind: ['it', 'agri', 'bio', 'ent', 'mfg'], lang: '힌디어' }),
    C('BR', '브라질', 'portuguese', ['상파울루', '리우데자네이루', '브라질리아', '살바도르'], 54, 212, 1800, 7000, 2.0, [[1945, 'democracy'], [1964, 'military'], [1985, 'democracy']],
      { urban: 0.87, sci: 50, edu: 52, mil: 50, culture: 75, res: 85, health: 55, tax: 0.3, quake: 0.001, ind: ['agri', 'energy', 'food', 'mfg'], lang: '포르투갈어' }),
    C('RU', '러시아', 'russian', ['모스크바', '상트페테르부르크', '노보시비르스크', '카잔'], 102, 146, 3500, 10000, 1.5, [[1922, 'authoritarian']],
      { urban: 0.75, sci: 72, edu: 75, mil: 90, culture: 72, res: 95, health: 58, tax: 0.2, quake: 0.003, space: 1955, ind: ['energy', 'space', 'mfg', 'agri'], conscript: 1, lang: '러시아어' }),
    C('CA', '캐나다', 'english', ['토론토', '밴쿠버', '몬트리올', '오타와'], 14, 38, 12000, 43000, 1.4, [[1867, 'democracy']],
      { urban: 0.82, sci: 78, edu: 82, mil: 45, culture: 70, res: 85, health: 82, tax: 0.3, quake: 0.003, space: 1990, ind: ['energy', 'fin', 'ai', 'agri'], lang: '영어' }),
    C('AU', '호주', 'english', ['시드니', '멜버른', '브리즈번', '퍼스'], 8, 25, 13000, 52000, 1.5, [[1901, 'democracy']],
      { urban: 0.86, sci: 75, edu: 80, mil: 45, culture: 68, res: 90, health: 85, tax: 0.29, quake: 0.001, ind: ['energy', 'agri', 'edu', 'fin'], lang: '영어' }),
    C('IT', '이탈리아', 'italian', ['로마', '밀라노', '나폴리', '토리노'], 47, 60, 5000, 32000, 0.6, [[1946, 'democracy']],
      { urban: 0.71, sci: 70, edu: 72, mil: 50, culture: 90, res: 25, health: 82, tax: 0.34, quake: 0.012, ind: ['fashion', 'food', 'auto', 'mfg'], lang: '이탈리아어' }),
    C('ES', '스페인', 'spanish', ['마드리드', '바르셀로나', '발렌시아', '세비야'], 28, 47, 3500, 27000, 1.0, [[1939, 'authoritarian'], [1978, 'democracy']],
      { urban: 0.81, sci: 65, edu: 72, mil: 45, culture: 82, res: 25, health: 85, tax: 0.3, quake: 0.003, ind: ['food', 'fashion', 'energy', 'retail'], lang: '스페인어' }),
    C('MX', '멕시코', 'spanish', ['멕시코시티', '과달라하라', '몬테레이', '칸쿤'], 28, 128, 2500, 8500, 1.8, [[1929, 'authoritarian'], [2000, 'democracy']],
      { urban: 0.81, sci: 50, edu: 55, mil: 40, culture: 75, res: 60, health: 58, tax: 0.22, quake: 0.015, ind: ['mfg', 'auto', 'agri', 'food'], lang: '스페인어' }),
    C('ID', '인도네시아', 'indonesian', ['자카르타', '수라바야', '반둥', '덴파사르'], 70, 273, 700, 3900, 4.0, [[1945, 'democracy'], [1966, 'authoritarian'], [1998, 'democracy']],
      { urban: 0.57, sci: 45, edu: 55, mil: 50, culture: 65, res: 70, health: 50, tax: 0.18, quake: 0.03, ind: ['agri', 'energy', 'retail', 'mfg'], lang: '인도네시아어' }),
    C('NG', '나이지리아', 'african', ['라고스', '아부자', '카노', '이바단'], 38, 206, 900, 2100, 3.0, [[1960, 'democracy'], [1966, 'military'], [1979, 'democracy'], [1983, 'military'], [1999, 'democracy']],
      { urban: 0.52, sci: 35, edu: 40, mil: 40, culture: 65, res: 70, health: 35, tax: 0.15, quake: 0.001, ind: ['energy', 'agri', 'ent', 'fin'], lang: '영어' }),
    C('EG', '이집트', 'arabic', ['카이로', '알렉산드리아', '기자', '룩소르'], 21, 102, 900, 3600, 3.0, [[1953, 'authoritarian']],
      { urban: 0.43, sci: 45, edu: 50, mil: 60, culture: 80, res: 45, health: 50, tax: 0.2, quake: 0.004, ind: ['agri', 'energy', 'retail'], conscript: 1, lang: '아랍어' }),
    C('SA', '사우디아라비아', 'arabic', ['리야드', '제다', '메카', '담맘'], 3, 35, 5000, 20000, 1.8, [[1932, 'monarchy']],
      { urban: 0.84, sci: 50, edu: 62, mil: 65, culture: 55, res: 100, health: 70, tax: 0.05, quake: 0.001, ind: ['energy', 'fin', 'realestate'], lang: '아랍어' }),
    C('ZA', '남아프리카공화국', 'african', ['요하네스버그', '케이프타운', '더반', '프리토리아'], 13, 59, 3000, 6000, 1.5, [[1948, 'authoritarian'], [1994, 'democracy']],
      { urban: 0.67, sci: 52, edu: 55, mil: 40, culture: 65, res: 85, health: 48, tax: 0.28, quake: 0.001, ind: ['energy', 'agri', 'fin', 'mfg'], lang: '영어' }),
    C('AR', '아르헨티나', 'spanish', ['부에노스아이레스', '코르도바', '로사리오', '멘도사'], 17, 45, 6000, 9000, 1.2, [[1946, 'democracy'], [1976, 'military'], [1983, 'democracy']],
      { urban: 0.92, sci: 55, edu: 68, mil: 40, culture: 75, res: 70, health: 65, tax: 0.3, quake: 0.004, ind: ['agri', 'food', 'energy'], lang: '스페인어' }),
    C('SE', '스웨덴', 'swedish', ['스톡홀름', '예테보리', '말뫼', '웁살라'], 7, 10, 9000, 52000, 1.4, [[1917, 'democracy']],
      { urban: 0.88, sci: 85, edu: 88, mil: 40, culture: 78, res: 50, health: 90, tax: 0.42, quake: 0.0005, ind: ['game', 'telecom', 'auto', 'energy', 'it'], lang: '스웨덴어' }),
    C('VN', '베트남', 'vietnamese', ['하노이', '호찌민', '다낭', '하이퐁'], 25, 97, 400, 2800, 5.0, [[1945, 'authoritarian']],
      { urban: 0.37, sci: 45, edu: 65, mil: 55, culture: 60, res: 45, health: 60, tax: 0.18, quake: 0.002, ind: ['mfg', 'agri', 'retail', 'it'], conscript: 1, lang: '베트남어' }),
    C('TR', '튀르키예', 'turkish', ['이스탄불', '앙카라', '이즈미르', '안탈리아'], 21, 84, 2000, 8500, 2.5, [[1950, 'democracy'], [1960, 'military'], [1965, 'democracy'], [1980, 'military'], [1983, 'democracy']],
      { urban: 0.76, sci: 55, edu: 60, mil: 65, culture: 72, res: 35, health: 65, tax: 0.24, quake: 0.03, ind: ['mfg', 'food', 'fashion', 'auto'], conscript: 1, lang: '튀르키예어' }),
    C('ET', '에티오피아', 'ethiopian', ['아디스아바바', '메켈레', '바히르다르', '아와사'], 18.4, 115, 300, 940, 5.0, [[1930, 'monarchy'], [1974, 'military'], [1991, 'transitional'], [1995, 'authoritarian']],
      { urban: 0.22, sci: 30, edu: 35, mil: 45, culture: 60, res: 45, health: 40, tax: 0.15, quake: 0.004, ind: ['agri', 'energy', 'mfg'], lang: '암하라어' }),
    C('PK', '파키스탄', 'pakistani', ['카라치', '라호르', '이슬라마바드', '페샤와르'], 37.5, 220, 400, 1200, 3.5, [[1947, 'democracy'], [1958, 'military'], [1971, 'democracy'], [1977, 'military'], [1988, 'democracy'], [1999, 'military'], [2008, 'democracy']],
      { urban: 0.37, sci: 40, edu: 40, mil: 70, culture: 65, res: 40, health: 40, tax: 0.15, quake: 0.012, ind: ['agri', 'fashion', 'mfg'], lang: '우르두어' }),
    C('BD', '방글라데시', 'bengali', ['다카', '치타공', '쿨나', '실헤트'], 37.9, 165, 350, 2000, 5.0, [[1971, 'democracy'], [1975, 'military'], [1991, 'democracy']],
      { urban: 0.38, sci: 35, edu: 45, mil: 35, culture: 60, res: 25, health: 45, tax: 0.15, quake: 0.004, ind: ['fashion', 'agri', 'mfg'], lang: '벵골어' }),
    C('PH', '필리핀', 'filipino', ['마닐라', '세부', '다바오', '일로일로'], 18.6, 110, 1000, 3300, 4.0, [[1946, 'democracy'], [1972, 'authoritarian'], [1986, 'democracy']],
      { urban: 0.47, sci: 42, edu: 58, mil: 35, culture: 65, res: 50, health: 50, tax: 0.2, quake: 0.03, ind: ['it', 'agri', 'retail', 'ent'], lang: '필리핀어' }),
    C('KE', '케냐', 'african', ['나이로비', '몸바사', '키수무', '나쿠루'], 6, 54, 600, 1800, 4.0, [[1963, 'democracy'], [1969, 'authoritarian'], [1992, 'democracy']],
      { urban: 0.28, sci: 38, edu: 50, mil: 30, culture: 60, res: 50, health: 42, tax: 0.18, quake: 0.003, ind: ['agri', 'telecom', 'energy'], lang: '스와힐리어' }),
    C('PL', '폴란드', 'polish', ['바르샤바', '크라쿠프', '그단스크', '브로츠와프'], 25, 38, 3000, 15700, 2.0, [[1947, 'authoritarian'], [1989, 'democracy']],
      { urban: 0.6, sci: 68, edu: 78, mil: 55, culture: 72, res: 40, health: 72, tax: 0.28, quake: 0.0005, ind: ['mfg', 'game', 'auto', 'it'], lang: '폴란드어' }),
  ];

  LU.REGIMES = {
    democracy: '민주 공화정', authoritarian: '권위주의 체제', monarchy: '군주제', military: '군사 정권', transitional: '과도 정부',
  };

  LU.PARTY_NAMES = ['국민통합당', '미래개혁당', '자유연합', '사회민주당', '녹색전선', '보수국민당', '진보연대', '중도신당', '노동자당', '시민혁신당', '공화연합', '민생당'];

  // Industries: [id, name, techField, base market size (billion USD/yr, 2020), margin, growthSensitivity]
  LU.INDUSTRIES = {
    it: { name: 'IT·소프트웨어', tech: 'computer', size: 5000, margin: 0.22, stats: ['prog', 'computer', 'mgmt'] },
    ai: { name: '인공지능', tech: 'ai', size: 600, margin: 0.25, stats: ['ai', 'prog', 'research'] },
    semi: { name: '반도체', tech: 'semi', size: 600, margin: 0.2, stats: ['semi', 'ee', 'material'] },
    bio: { name: '바이오·제약', tech: 'biotech', size: 1500, margin: 0.2, stats: ['bio', 'med', 'pharma', 'genetics'] },
    energy: { name: '에너지', tech: 'energy', size: 6000, margin: 0.12, stats: ['energy', 'eng', 'physics'] },
    space: { name: '우주항공', tech: 'space', size: 400, margin: 0.15, stats: ['space', 'aero', 'eng'] },
    robot: { name: '로봇·자동화', tech: 'robot', size: 250, margin: 0.18, stats: ['robot', 'eng', 'ai'] },
    mfg: { name: '제조', tech: 'materials', size: 10000, margin: 0.08, stats: ['eng', 'mgmt', 'material'] },
    auto: { name: '자동차·모빌리티', tech: 'transport', size: 3000, margin: 0.08, stats: ['eng', 'design', 'mgmt'] },
    fin: { name: '금융', tech: 'computer', size: 8000, margin: 0.25, stats: ['finance', 'econ', 'stat'] },
    retail: { name: '유통·소매', tech: 'telecom', size: 25000, margin: 0.04, stats: ['mgmt', 'marketing', 'negot'] },
    food: { name: '식품·외식', tech: 'biotech', size: 8000, margin: 0.06, stats: ['cook', 'marketing', 'mgmt'] },
    ent: { name: '엔터테인먼트', tech: 'telecom', size: 2000, margin: 0.15, stats: ['acting', 'music', 'marketing'] },
    game: { name: '게임', tech: 'computer', size: 200, margin: 0.25, stats: ['gamedev', 'prog', 'design'] },
    realestate: { name: '부동산·건설', tech: 'materials', size: 10000, margin: 0.1, stats: ['arch', 'finance', 'negot'] },
    telecom: { name: '통신', tech: 'telecom', size: 1700, margin: 0.15, stats: ['ee', 'computer', 'mgmt'] },
    media: { name: '미디어·출판', tech: 'telecom', size: 1000, margin: 0.12, stats: ['writing', 'journal', 'marketing'] },
    fashion: { name: '패션', tech: 'materials', size: 2000, margin: 0.12, stats: ['design', 'art', 'marketing'] },
    agri: { name: '농업·식량', tech: 'env', size: 5000, margin: 0.06, stats: ['agri', 'bio', 'mgmt'] },
    edu: { name: '교육', tech: 'computer', size: 6000, margin: 0.1, stats: ['teach', 'comm', 'mgmt'] },
  };
  LU.INDUSTRY_KEYS = Object.keys(LU.INDUSTRIES);

  // Technology fields: logistic curve params (mid year, scale) and milestones
  LU.TECHS = {
    ai: { name: '인공지능', mid: 2030, sc: 14, ms: ['규칙 기반 전문가 시스템 보급', '딥러닝 혁명', '범용 대화형 AI 등장', '인간 수준 연구 보조 AI', '초지능 연구 단계 진입'] },
    semi: { name: '반도체', mid: 2000, sc: 17, ms: ['집적회로 대량 생산', '마이크로프로세서 시대', '나노미터 공정 돌파', '원자 단위 트랜지스터', '양자 칩 상용화'] },
    robot: { name: '로봇', mid: 2030, sc: 17, ms: ['산업용 로봇 확산', '서비스 로봇 등장', '가정용 인간형 로봇', '자율 로봇 노동력', '범용 로봇 사회'] },
    space: { name: '우주공학', mid: 2040, sc: 28, ms: ['궤도 비행 정례화', '우주 정거장 상주', '달 기지 건설', '화성 유인 탐사', '심우주 항행 시대'] },
    energy: { name: '에너지', mid: 2035, sc: 24, ms: ['원자력 발전 확산', '재생에너지 경쟁력 확보', '초고효율 배터리', '핵융합 실증로 가동', '무한 청정에너지 시대'] },
    medical: { name: '의료', mid: 2010, sc: 28, ms: ['항생제·백신 보급', '영상 진단 혁신', '표적 치료제 등장', '재생 의학 실용화', '노화 억제 치료'] },
    biotech: { name: '생명공학', mid: 2030, sc: 20, ms: ['DNA 구조 연구 진전', '유전체 해독', '유전자 편집 기술', '합성 생물학 산업화', '설계 생명체 시대'] },
    aviation: { name: '항공', mid: 1975, sc: 20, ms: ['제트 여객기 시대', '대형 여객기 보급', '초음속 여객기 재등장', '전기 비행기 상용화', '극초음속 대륙 간 비행'] },
    telecom: { name: '통신', mid: 2000, sc: 15, ms: ['위성 통신 개시', '이동통신 보급', '초고속 인터넷', '전 지구 위성 인터넷', '뇌-네트워크 인터페이스'] },
    materials: { name: '재료공학', mid: 2025, sc: 25, ms: ['고분자 플라스틱 시대', '복합재료 상용화', '그래핀 응용', '상온 초전도 후보 물질', '메타물질 산업화'] },
    computer: { name: '컴퓨터', mid: 2005, sc: 17, ms: ['메인프레임 컴퓨터', '개인용 컴퓨터 보급', '스마트 기기 혁명', '양자 컴퓨터 실용화', '광자·양자 하이브리드 컴퓨팅'] },
    env: { name: '환경기술', mid: 2040, sc: 22, ms: ['오염 관리 기술', '탄소 포집 실증', '대규모 생태 복원', '기후 안정화 기술', '행성 규모 환경 공학'] },
    transport: { name: '교통', mid: 2020, sc: 25, ms: ['고속도로 네트워크', '고속철도 보급', '자율주행 차량', '하이퍼루프·도심 항공', '초고속 자동 교통망'] },
    automation: { name: '자동화', mid: 2032, sc: 16, ms: ['공장 자동화', '사무 자동화', '지능형 업무 자동화', '대부분 직무 자동화', '완전 자동화 경제'] },
  };
  LU.TECH_KEYS = Object.keys(LU.TECHS);
  LU.techAt = (field, year) => {
    const t = LU.TECHS[field];
    return 100 / (1 + Math.exp(-(year - t.mid) / t.sc));
  };

  LU.ERAS = [
    [1940, '전후 재건 시대'], [1955, '냉전과 우주 경쟁 시대'], [1975, '산업화·정보화 여명기'], [1990, '정보화 시대'],
    [2007, '스마트 시대'], [2022, 'AI 시대'], [2040, '근미래 융합 시대'], [2060, '우주 확장 시대'], [2090, '미래 문명 시대'],
  ];
  LU.eraOf = (year) => { let e = LU.ERAS[0][1]; for (const [y, n] of LU.ERAS) if (year >= y) e = n; return e; };

  LU.COMPANY_PREFIX = ['넥서스', '오로라', '퀀텀', '스텔라', '노바', '아이언', '블루', '그린', '헬리오스', '아틀라스', '오리온', '제니스', '버텍스', '루미나', '타이탄', '코스믹', '피닉스', '에코', '하모니', '크레스트', '실버', '골든', '네오', '프라임', '유니버설', '알파', '베가', '시그마', '테라', '인피니티', '한빛', '새벽', '미르', '누리', '다온'];
  LU.COMPANY_SUFFIX = { it: ['소프트', '테크', '시스템즈'], ai: ['AI', '인텔리전스', '마인드'], semi: ['반도체', '실리콘', '칩스'], bio: ['바이오', '제약', '라이프사이언스'], energy: ['에너지', '파워', '그리드'], space: ['스페이스', '에어로', '오비탈'], robot: ['로보틱스', '오토메이션', '다이내믹스'], mfg: ['인더스트리', '중공업', '매뉴팩처링'], auto: ['모터스', '모빌리티', '오토'], fin: ['캐피탈', '금융그룹', '인베스트먼트'], retail: ['마트', '리테일', '커머스'], food: ['푸드', '키친', '식품'], ent: ['엔터테인먼트', '스튜디오', '픽처스'], game: ['게임즈', '인터랙티브', '플레이'], realestate: ['건설', '디벨롭먼트', '부동산'], telecom: ['텔레콤', '네트웍스', '커뮤니케이션'], media: ['미디어', '퍼블리싱', '프레스'], fashion: ['패션', '어패럴', '하우스'], agri: ['애그리', '팜스', '그린푸드'], edu: ['에듀', '아카데미', '러닝'] };

  LU.WEALTH_CLASSES = [
    { id: 0, name: '빈곤층', mult: 0.25, w: 15 }, { id: 1, name: '서민층', mult: 0.6, w: 30 }, { id: 2, name: '중산층', mult: 1.2, w: 35 },
    { id: 3, name: '중상류층', mult: 3, w: 14 }, { id: 4, name: '부유층', mult: 12, w: 5 }, { id: 5, name: '최상류 재벌가', mult: 120, w: 1 },
  ];
  LU.FAMILY_ENV = [
    { id: 'warm', name: '화목한 가정', w: 35, happy: 8, stress: -5 }, { id: 'normal', name: '평범한 가정', w: 35, happy: 0, stress: 0 },
    { id: 'strict', name: '엄격한 가정', w: 12, happy: -3, stress: 5, dil: 5 }, { id: 'conflict', name: '불화가 잦은 가정', w: 8, happy: -8, stress: 10, wil: 4 },
    { id: 'single', name: '한부모 가정', w: 7, happy: -2, stress: 4, independ: 8 }, { id: 'grand', name: '조부모 양육 가정', w: 3, happy: 0, stress: 2, wis: 4 },
  ];
})();
