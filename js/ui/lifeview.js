/* The life screen (identity, status, family, decision, this year's focus, life line, life record) and the job tab */
(function () {
  'use strict';
  const LU = window.LU, UI = LU.UI;
  const esc = LU.escape;
  const G = () => LU.G, P = () => LU.G.P, W = () => LU.G.world;
  const C = () => LU.G.world.countries[LU.G.P.country];
  const age = () => LU.Player.ageY(P());
  const pct = (v) => Math.round(v * 100) + '%';
  const quintile = (cls) => Math.min(5, cls + 1);

  UI.recordNo = (P) => `${P.birthCountry}-${LU.yOf(P.birthT)}-${String(Math.abs([...P.name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 9000000 + 1000000)}`;
  UI.knowledge = (P) => Math.min(100, LU.avg(LU.STATS.filter(s => s.cat === 'mental').map(s => P.s[s.key])) * 0.75 + P.edu.level * 4);
  UI.bonds = (P) => { const top = P.rels.filter(r => r.alive && r.status === 'active' && !r.pendingBirth).sort((a, b) => b.closeness - a.closeness).slice(0, 5); return top.length ? LU.avg(top.map(r => r.closeness)) : 10; };
  const tone = (v) => (v > 60 ? 'good' : v > 30 ? 'warn' : 'bad');

  const stageText = (p) => {
    const a = LU.Player.ageY(p);
    if (a < 1) return '아직 아기다. 부모님이 키우고 있다. 어릴 적 일들이 쌓여 다섯 살 무렵 기질이 자리 잡고, 여섯 살부터 한 해의 초점을 직접 고를 수 있다. 이 시기는 빠른 배속으로 넘겨도 좋다.';
    if (a < 6) return '유아기다. 노는 것이 곧 배우는 것이다. 무엇에 끌리는지가 나중의 재능이 된다.';
    if (a < 12) return '초등학생이다. 공부와 놀이, 친구 사이에서 하루가 간다. 성적은 아직 모든 것을 정하지 않는다.';
    if (a < 18) return '청소년기다. 성적과 재능, 그리고 어떤 친구를 만나느냐가 진로를 가르기 시작한다.';
    if (a < 30) return '청년기다. 공부를 더 할지, 일을 시작할지, 누구와 함께할지 정해야 한다.';
    if (a < 60) return '한창때다. 일과 가족, 건강이 서로 시간을 다툰다.';
    return '노년이다. 일을 계속할지, 남은 시간을 무엇에 쓸지, 무엇을 남길지 생각할 때다.';
  };
  const situation = (p) => {
    const out = [];
    const en = p.edu.enrolled;
    if (en) out.push(`${LU.EDU_PROGRAMS[en.type].name}${en.field ? ` ${LU.MAJORS[en.field].name}` : ''} ${Math.floor(en.progress / 12) + 1}년 차, 평점 ${en.gpa.toFixed(2)}${en.paused ? ', 휴학 중' : ''}.`);
    if (p.job) { const j = LU.JOB[p.job.id]; out.push(`${j.name} ${LU.JOB_LEVELS[p.job.level]} 단계, 업무 성과 ${pct(p.job.perf)}.`); }
    if (!p.job && !en && LU.Player.ageY(p) >= 18 && !p.retired) out.push('지금은 일이 없다. 아래의 일자리 제안을 살펴보자.');
    if (p.hp.stress > 70) out.push('스트레스가 위험할 만큼 높다.');
    if (p.hp.diseases.some(d => d.known && LU.DISEASES[d.id].serious && !d.treated)) out.push('치료받지 않은 중대한 병이 있다.');
    if (p.fin.missed) out.push('빚 상환이 밀려 있다.');
    return out.join(' ');
  };

  // ---------- life line (one series: happiness by age; dashed: health) ----------
  const lifeLine = (p, g) => {
    const h = p.hist || [];
    const e0 = (g.birthStats && g.birthStats.e0) || 75;
    const now = (g.T - p.birthT) / 12;
    const maxA = Math.max(Math.ceil((Math.max(e0, now) + 5) / 10) * 10, 40);
    const Wd = 640, Hd = 190, L = 30, Rr = 12, Tp = 12, B = 26;
    const x = (a) => L + (a / maxA) * (Wd - L - Rr), y = (v) => Tp + (1 - v / 100) * (Hd - Tp - B);
    const path = (k) => h.length > 1 ? 'M' + h.map(r => `${x(r.a).toFixed(1)},${y(r[k]).toFixed(1)}`).join(' L') : '';
    const ticks = []; for (let a = 0; a <= maxA; a += 10) ticks.push(a);
    return `<svg class="chart" viewBox="0 0 ${Wd} ${Hd}" role="img" aria-label="나이에 따른 행복과 건강">
      ${[0, 50, 100].map(v => `<line class="grid" x1="${L}" x2="${Wd - Rr}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
      <line class="axis" x1="${L}" x2="${Wd - Rr}" y1="${Hd - B}" y2="${Hd - B}"/>
      ${ticks.map(a => `<text x="${x(a)}" y="${Hd - 8}" text-anchor="middle">${a}</text>`).join('')}
      <line class="mark" x1="${x(e0)}" x2="${x(e0)}" y1="${Tp}" y2="${Hd - B}"/><text class="lbl" x="${x(e0) - 4}" y="${Tp + 10}" text-anchor="end">기대수명 ${e0.toFixed(0)}</text>
      ${h.length > 1 ? `<path class="series-2" d="${path('b')}"/><path class="series" d="${path('h')}"/>` : ''}
      ${h.length ? `<text class="lbl" x="${Math.min(x(now) + 4, Wd - 60)}" y="${y(h[h.length - 1].h) - 6}">행복 ${Math.round(h[h.length - 1].h)}</text>` : ''}
    </svg>`;
  };

  const decisionPanel = () => {
    const g = G();
    if (UI.decision) {
      const r = UI.decision.res;
      const chg = (r.changes || []).map(s => `<span class="chg">${esc(s)}</span>`).join('');
      return `<section class="decision" aria-live="polite"><div class="decision__meta"><span>결정의 결과</span></div><h2>${esc(UI.decision.title)}</h2>
        <p class="decision__text">${r.success === true ? '성공. ' : r.success === false ? '실패. ' : ''}${esc(r.result)}</p>
        ${chg ? `<div class="changes">${chg}</div>` : ''}${r.nextInfo ? `<p class="decision__cond">${esc(r.nextInfo)}</p>` : ''}
        <div class="row" style="margin-top:var(--space-md)"><button type="button" class="btn btn--primary" id="ev-continue" data-action="ev-continue">계속 살기</button></div></section>`;
    }
    if (!g.pending) return '';
    const v = LU.Events.view(); if (!v) return '';
    const odds = (o) => (o === null || o === undefined ? '' : `<span>성공 가능성 ${Math.round(o * 100)}%</span>`);
    return `<section class="decision" aria-live="polite">
      <div class="decision__meta"><span>결정, ${v.age}세</span>${v.rank >= 1 ? UI.rar(v.rarity) : ''}${v.major ? `<span>대형 사건 ${v.majorNo}번, ${esc(v.major)}</span>` : ''}${v.chainTitle ? `<span>이어지는 사건 ${v.chainStep}단계</span>` : ''}</div>
      <h2>${esc(v.title)}</h2>
      <p class="decision__text">${esc(v.text)}</p>
      ${v.condText || v.condFromTrigger ? `<p class="decision__cond">발생 조건: ${esc(v.condText || v.condFromTrigger)}</p>` : ''}
      ${v.rank >= 2 && v.prob ? `<div class="decision__odds">실제 설정 확률 <b>${LU.fmtOdds(v.prob)}</b>, 매달 판정. 평생 기준 약 ${LU.fmtOdds(v.lifetime)}. 모든 인생 통틀어 ${v.seenAll}번 기록됨.</div>` : ''}
      <div class="choices">${v.choices.map((c, n) => `<button type="button" class="choice ${c.special ? 'special' : ''}" data-choice="${c.i}" ${c.ok ? '' : 'disabled'}><span><span class="num-key">${n + 1}</span>${c.trait ? `${esc(c.trait)}이(가) 남다른 당신만의 선택: ` : ''}${esc(c.text)}</span><span class="meta">${c.hint ? `<span>${esc(c.hint)}</span>` : ''}${odds(c.odds)}${c.recommended ? '<span>지금까지의 당신에게 어울리는 선택</span>' : ''}${!c.ok ? `<span>잠김: ${esc(c.why)}</span>` : ''}</span></button>`).join('')}</div>
    </section>`;
  };

  const focusSheet = () => {
    const p = P(), a = age(), c = C();
    const rec = a >= 6 ? LU.focusOptions(p).slice(0, 2) : [];
    const opts = a >= 6 ? Object.keys(LU.FOCUS).filter(k => a >= LU.FOCUS[k].minAge && (!LU.FOCUS[k].maxAge || a <= LU.FOCUS[k].maxAge)) : [];
    const offers = (!p.job || p.job.perf < 0.35) && a >= 16 && !(p.edu.enrolled && !p.edu.enrolled.paused && LU.EDU_PROGRAMS[p.edu.enrolled.type].school) && !p.retired ? LU.Career.currentOffers(p).slice(0, 3) : [];
    return `<section class="sheet"><h2>올해의 초점</h2>
      <p class="small muted">${a < 1 ? '아기' : a < 6 ? '유아' : a < 12 ? '어린이' : a < 18 ? '청소년' : a < 30 ? '청년' : a < 60 ? '성인' : '노년'}, ${esc(p.city)}, ${esc(c.name)}</p>
      <p style="margin-top:var(--space-xs)">${stageText(p)} ${situation(p)}</p>
      ${opts.length ? `<div class="focus-options" role="group" aria-label="생활 방침">${opts.map(k => `<button type="button" class="focus-opt" data-action="focus-pick" data-k="${k}" aria-pressed="${p.focus === k}"><b>${LU.FOCUS[k].name}${rec.includes(k) ? ' <span class="tag acc">추천</span>' : ''}</b>${esc(LU.FOCUS[k].desc)}</button>`).join('')}</div>` : ''}
      ${p.focus === 'selfdev' ? `<label class="small" style="margin-top:var(--space-sm)">훈련할 능력 <select data-change="trainstat">${LU.STATS.filter(s => s.key !== 'luck').map(s => `<option value="${s.key}" ${p.trainStat === s.key ? 'selected' : ''}>${s.name}</option>`).join('')}</select></label>` : ''}
      ${offers.length ? `<div class="offers"><h4>당신에게 맞는 일자리</h4>${offers.map(id => offerRow(id)).join('')}<div class="row" style="margin-top:var(--space-xs)">${UI.btn('다른 일자리 알아보기', 'more-offers')}${UI.btn('일 화면에서 자세히', 'goto-g', { g: 'work' }, 'btn--quiet')}</div></div>` : ''}
    </section>`;
  };
  const offerRow = (id) => {
    const p = P(), j = LU.JOB[id];
    const sal = j.salary ? j.salary * 1000 * Math.pow(C().gdpc / 60000, 0.85) : 0;
    const fit = Math.round(LU.statAvg(p, j.stats));
    return `<div class="offer"><div><b>${j.name}</b><p>${LU.JOB_CATS[j.cat]}, 초봉 연 ${j.salary ? LU.fmtMoney(sal) : '성과에 따라'}, 적성 ${fit}점, 합격 가능성 ${pct(LU.Career.applyChance(p, j))}</p></div>${UI.btn('지원', 'apply', { id })}</div>`;
  };

  UI.TABS.push({
    id: 'life', name: '인생', render: () => {
      const p = P(), g = G(), c = C(), a = age();
      const fam = p.rels.filter(r => (r.fam || r.type === 'spouse') && !r.pendingBirth).sort((x, y) => (y.alive - x.alive) || (x.birthT - y.birthT));
      const friends = p.rels.filter(r => r.alive && r.status === 'active' && !r.fam && r.type !== 'spouse').length;
      const income = p.fin.incomeM * 12;
      const feed = g.timeline.slice(-40).reverse().map(t => `<div class="entry entry--${t.kind}"><span class="entry__age">${t.age}세</span><div><div class="entry__text">${esc(t.text)}</div>${t.note ? `<p class="entry__note"><b>자료</b> ${esc(t.note)}</p>` : ''}</div></div>`).join('');
      const alive = Object.values(W().countries).filter(x => x.alive);
      const npcs = W().npcs.filter(n => n.alive).length;
      return `<div class="life__grid">
        <div class="life__col">
          <section class="sheet id-sheet" aria-label="신원 기록">
            <div class="id-sheet__top"><span class="small muted">신원 기록</span><span class="mono small muted">${UI.recordNo(p)}</span></div>
            <h2 class="id-sheet__name">${esc(p.name)}</h2>
            <dl class="facts">
              <div><dt>성별</dt><dd>${p.gender === 'M' ? '남성' : '여성'}</dd></div>
              <div><dt>출생</dt><dd>${esc(W().countries[p.birthCountry] ? W().countries[p.birthCountry].name : p.birthCountry)}, <span class="mono">${LU.yOf(p.birthT)}년 ${LU.mOf(p.birthT)}월</span></dd></div>
              <div><dt>거주</dt><dd>${esc(p.city)}, ${esc(c.name)}</dd></div>
              <div><dt>출신 가정</dt><dd>${quintile(p.household.cls)}분위, ${esc(p.household.clsName)}</dd></div>
              <div><dt>학력</dt><dd>${p.edu.enrolled && LU.EDU_PROGRAMS[p.edu.enrolled.type].school ? LU.EDU_PROGRAMS[p.edu.enrolled.type].name + ' 재학' : a < 6 ? '취학 전' : LU.EDU_NAMES[p.edu.level]}${p.edu.major ? `, ${LU.MAJORS[p.edu.major].name}` : ''}</dd></div>
              <div><dt>직업</dt><dd>${p.job ? `${LU.JOB[p.job.id].name}, ${LU.JOB_LEVELS[p.job.level]}` : p.retired ? '은퇴' : '없음'}</dd></div>
              ${p.gifts.length ? `<div><dt>타고난 재능</dt><dd>${p.gifts.slice(0, 4).map(LU.statName).join(', ')}${p.gifts.length > 4 ? ` 외 ${p.gifts.length - 4}` : ''}</dd></div>` : ''}
            </dl>
          </section>
          <section class="sheet"><h2>상태</h2>
            ${[['건강', p.hp.body], ['행복', p.happy], ['지식', UI.knowledge(p)], ['관계', UI.bonds(p)]].map(([n, v]) => `<div class="stat-row"><span>${n}</span>${UI.bar(v, 100, tone(v))}<span>${Math.round(v)}</span></div>`).join('')}
            <div class="stat-row"><span>스트레스</span>${UI.bar(p.hp.stress, 100, p.hp.stress > 65 ? 'bad' : '')}<span>${Math.round(p.hp.stress)}</span></div>
            <dl class="figures">
              <div><dt>순자산</dt><dd>${p.independent ? LU.fmtMoney(LU.Fin.netWorth(p)) : '없음'}<small>${p.independent ? '원화 환산' : '아직 부모님 집에서 지낸다'}</small></dd></div>
              <div><dt>연 소득</dt><dd>${income > 0 ? LU.fmtMoney(income) : '없음'}<small>${p.independent ? (p.job ? LU.JOB[p.job.id].name : '고정 수입 없음') : `가정 형편 ${quintile(p.household.cls)}분위`}</small></dd></div>
            </dl>
          </section>
          <section class="sheet"><h2>가족과 삶</h2>
            <dl class="facts">${fam.map(r => `<div><dt>${esc(LU.Rel.label(r))}</dt><dd>${esc(r.name)}, <span class="mono">${Math.floor(((r.deathT || g.T) - r.birthT) / 12)}</span>세${r.alive ? '' : ', 별세'}${r.job ? `<span class="muted">, ${LU.jobName(r.job)}</span>` : ''}</dd></div>`).join('') || '<div><dt>가족</dt><dd>없음</dd></div>'}
              <div><dt>가까운 사람</dt><dd>${friends}명</dd></div></dl>
          </section>
        </div>
        <div class="life__col">
          ${decisionPanel()}
          ${focusSheet()}
          <section class="sheet"><h2>인생의 선 <span class="muted">나이별 행복(실선)과 건강(점선)</span></h2>${lifeLine(p, g)}</section>
          <section class="sheet"><h2>인생 기록 <span class="muted">최근 순</span></h2>
            <p class="small muted">이 세계에서 ${alive.length}개 나라와 주요 인물 ${npcs}명이 당신과 함께 살고 있다.</p>
            <div class="feed">${feed}</div></section>
        </div>
      </div>`;
    },
  });
  UI.on('focus-pick', (d) => UI.notify(LU.Act.setFocus(P(), d.k)));
  UI.on('more-offers', (d) => UI.notify(LU.Act.moreOffers(P())));
  UI.on('goto-g', (d) => UI.goto(d.g));

  // ---------- work: current job, curated offers, special paths ----------
  UI.TABS.push({
    id: 'jobs', name: '직업', render: () => {
      const p = P(), g = G(), a = age();
      let cur = '<p class="muted">지금은 일이 없다.</p>';
      if (p.job) {
        const j = LU.JOB[p.job.id], js = p.job;
        const need = js.level < 5 ? LU.LEVEL_MONTHS[js.level] : null;
        cur = `<dl class="facts"><div><dt>직업</dt><dd>${j.name}, ${LU.JOB_CATS[j.cat]}</dd></div><div><dt>단계</dt><dd>${LU.JOB_LEVELS[js.level]} (${js.level + 1}/6)</dd></div>
          <div><dt>근무</dt><dd><span class="mono">${Math.floor((g.T - js.start) / 12)}</span>년, 지금 단계에서 <span class="mono">${g.T - js.levelStart}</span>개월${need ? `, 승진 심사는 ${need}개월부터` : ''}</dd></div>
          <div><dt>업무 성과</dt><dd>${UI.bar(js.perf * 100, 100, tone(js.perf * 100))}${pct(js.perf)}</dd></div>
          <div><dt>월급</dt><dd class="mono">${LU.fmtMoney(LU.Fin.salary(p))}</dd></div>${js.employer ? `<div><dt>소속</dt><dd>${esc(js.employer)}</dd></div>` : ''}
          ${j.special === 'elected' ? `<div><dt>지지율</dt><dd>${Math.round(p.politics.approval || 0)}%, 임기 만료 ${LU.fmtDate(p.politics.termEnd)}</dd></div>` : ''}
          <div><dt>핵심 능력</dt><dd>${j.stats.map(k => `${LU.statName(k)} ${Math.round(LU.getStat(p, k))}`).join(', ')}</dd></div></dl>
          <div class="row" style="margin-top:var(--space-md)">${UI.btn('그만두기', 'quit', {}, 'danger')}${a >= 50 ? UI.btn('은퇴하기', 'retire') : ''}</div>`;
      } else if (p.retired) cur = `<dl class="facts"><div><dt>상태</dt><dd>은퇴</dd></div><div><dt>월 연금</dt><dd class="mono">${LU.fmtMoney(p.pension)}</dd></div></dl>`;
      const offers = a >= 15 ? LU.Career.currentOffers(p) : [];
      const special = [];
      const sp = LU.Space.canApply(p);
      if (sp.ok) special.push(`<div class="offer"><div><b>우주비행사 선발</b><p>지금 조건이 된다. 선발 시험, 훈련, 임무로 이어진다.</p></div>${UI.btn('지원', 'space-apply')}</div>`);
      if (!p.job || p.job.id !== 'investor') { const need = C().gdpc * 5; if (LU.Fin.liquid(p) + LU.Fin.fundValue(p) >= need) special.push(`<div class="offer"><div><b>전업 투자자</b><p>모은 돈으로 투자만 하며 산다.</p></div>${UI.btn('시작', 'investor')}</div>`); }
      if (a >= 16 && (p.s.mgmt > 35 || p.flags.wantsStartup || p.s.cre > 60)) special.push(`<div class="offer"><div><b>창업</b><p>회사를 세우면 기업가가 된다.</p></div>${UI.btn('기업 화면', 'tab-company')}</div>`);
      if (a >= 25 && p.s.politics > 30) special.push(`<div class="offer"><div><b>선거 출마</b><p>정당에 들어가 공직에 도전한다.</p></div>${UI.btn('국가 화면', 'goto-country')}</div>`);
      const hist = p.jobHist.slice().reverse().map(h => `<div class="list-item">${LU.jobName(h.id)}, ${LU.JOB_LEVELS[h.topLevel]}, <span class="mono">${Math.round((h.end - h.start) / 12)}</span>년 <span class="muted">(${esc(h.reason)}, ${LU.fmtDate(h.end)})</span></div>`).join('') || '<p class="empty">아직 경력이 없다.</p>';
      return `<div class="grid2">
        <section class="sheet"><h2>지금 하는 일</h2>${cur}</section>
        <section class="sheet"><h2>당신에게 맞는 일자리</h2><p class="sheet-sub">능력, 학력, 전공, 경력, 성격으로 고른 제안</p>
          ${a < 15 ? '<p class="empty">열다섯 살부터 일자리를 구할 수 있다.</p>' : offers.length ? offers.map(offerRow).join('') : '<p class="empty">지금 조건으로 갈 수 있는 일자리가 없다. 공부를 더 하거나 능력을 키우자.</p>'}
          ${a >= 15 ? `<div class="row" style="margin-top:var(--space-sm)">${UI.btn('다른 일자리 알아보기', 'more-offers')}<span class="small muted">행동력 1, 제안은 해마다 바뀐다</span></div>` : ''}
          ${special.length ? `<h4>다른 길</h4>${special.join('')}` : ''}
        </section></div>
        ${allJobs(p)}
        <section class="sheet" style="margin-top:var(--space-lg)"><h2>경력</h2>${hist}</section>`;
    },
  });
  const allJobs = (p) => {
    const cat = UI.sub.jobCat || 'all', only = UI.sub.jobOnly || '1';
    const rows = LU.JOBS.filter(j => cat === 'all' || j.cat === cat).map(j => {
      const el = LU.Career.eligible(p, j);
      if (only === '1' && !el.ok) return '';
      const sal = j.salary ? j.salary * 1000 * Math.pow(C().gdpc / 60000, 0.85) : 0;
      return `<tr><td>${j.name}${j.newJob ? ' <span class="tag good">신직업</span>' : ''}<br><span class="muted">${LU.JOB_CATS[j.cat]}</span></td><td class="mono">${j.salary ? LU.fmtMoney(sal) : '성과에 따라'}</td><td>${el.ok ? `합격 가능성 ${pct(LU.Career.applyChance(p, j))}` : `<span class="muted">${esc(el.why.slice(0, 3).join(', '))}</span>`}</td><td>${el.ok ? UI.btn('지원', 'apply', { id: j.id }) : ''}</td></tr>`;
    }).join('');
    const pill = (k, v, n, cur) => `<button type="button" class="${cur === v ? 'on' : ''}" data-action="sub" data-k="${k}" data-v="${v}">${n}</button>`;
    return `<section class="sheet" style="margin-top:var(--space-lg)"><h2>모든 직업 <span class="muted">${LU.JOBS.length}개</span></h2>
      <div class="pill-tabs">${pill('jobCat', 'all', '전체', cat)}${Object.entries(LU.JOB_CATS).map(([k, n]) => pill('jobCat', k, n, cat)).join('')}</div>
      <div class="pill-tabs">${pill('jobOnly', '1', '지원 가능한 직업만', only)}${pill('jobOnly', '0', '조건이 안 되는 직업도 보기', only)}</div>
      <div class="scroll"><table class="tbl"><thead><tr><th>직업</th><th>초봉(연)</th><th>자격</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="empty">조건에 맞는 직업이 없다.</td></tr>'}</tbody></table></div></section>`;
  };
  UI.on('tab-company', () => { UI.tab = 'company'; UI.render(); });
  UI.on('goto-country', () => UI.goto('world', 'country'));
})();
