/* Game tabs (menus) */
(function () {
  'use strict';
  const LU = window.LU, UI = LU.UI;
  const esc = LU.escape, $ = UI.$, R = LU.R;
  const G = () => LU.G, P = () => LU.G.P, W = () => LU.G.world;
  const C = () => LU.G.world.countries[LU.G.P.country];
  const age = () => LU.Player.ageY(P());
  const pct = (v) => Math.round(v * 100) + '%';
  const tab = (id, name, ico, render, after) => UI.TABS.push({ id, name, ico, render, after });
  const sub = (k, def) => (UI.sub[k] === undefined ? def : UI.sub[k]);
  const pills = (key, opts, cur) => `<div class="pill-tabs">${opts.map(([v, n]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-action="sub" data-k="${key}" data-v="${esc(v)}">${esc(n)}</button>`).join('')}</div>`;
  UI.on('sub', (d) => { UI.sub[d.k] = d.v; UI.refresh(); });
  const num = (id) => Math.max(0, Number(($('#' + id) || {}).value) || 0);
  // Money inputs are typed in 만원 (10,000 KRW); the engine keeps 2020 USD internally.
  const MAN = 1e4 / LU.KRW;
  const toMan = (usd) => Math.round(Math.max(0, usd) / MAN);
  const money = (id) => num(id) * MAN;
  const manBox = (id, usd, w = 130) => `<span class="row" style="gap:4px;flex-wrap:nowrap"><input id="${id}" type="number" min="0" step="1" value="${toMan(usd)}" style="width:${w}px" aria-label="금액(만원)"><span class="small muted">만원</span></span>`;
  const amountBox = (id, def, presets) => `<span class="row" style="gap:4px">${manBox(id, def)}${(presets || []).map(([lbl, v]) => `<button class="btn sm" data-action="setamt" data-id="${id}" data-v="${toMan(v)}">${lbl}</button>`).join('')}</span>`;
  UI.on('setamt', (d) => { $('#' + d.id).value = d.v; });
  const act = (fn) => (d) => UI.notify(fn(d));

  // ========================= 인생 =========================
  tab('life', '인생', '', () => {
    const p = P(), g = G(), c = C(), a = age();
    const F = LU.FOCUS;
    const focusOpts = Object.entries(F).filter(([k, f]) => a >= f.minAge && (!f.maxAge || a <= f.maxAge)).map(([k, f]) => `<option value="${k}" ${p.focus === k ? 'selected' : ''}>${f.name}</option>`).join('');
    const statOpts = LU.STATS.filter(s => s.key !== 'luck').map(s => `<option value="${s.key}" ${p.trainStat === s.key ? 'selected' : ''}>${s.name}</option>`).join('');
    const chains = g.chains.map(ch => `<div class="list-item small"><b>${esc(ch.title)}</b> ${LU.CHAINS[ch.id].major ? '<span class="badge acc">대형</span>' : ''} <span class="muted">— ${ch.log.length}단계 진행, 다음 전개 ${Math.max(0, ch.dueT - g.T)}개월 내</span></div>`).join('') || '<div class="empty small">진행 중인 연쇄 사건이 없다.</div>';
    const tl = g.timeline.slice(-12).reverse().map(t => `<div class="tl-item k-${t.kind}"><span class="tl-age">${t.age}세</span> ${esc(t.text)}</div>`).join('');
    const alerts = [];
    if (p.hp.diseases.some(d => d.known && LU.DISEASES[d.id].serious && !d.treated)) alerts.push('<span class="bad">치료받지 않은 중대한 질병이 있다 (건강 메뉴)</span>');
    if (p.fin.missed) alerts.push('<span class="bad">빚 상환이 밀려 있다 (재산 메뉴)</span>');
    if (p.hp.stress > 75) alerts.push('<span class="warn">스트레스가 위험 수준이다</span>');
    if (p.edu.enrolled && p.edu.enrolled.paused) alerts.push('<span class="warn">휴학 중 (교육 메뉴에서 복학)</span>');
    if (!p.job && a >= 19 && !p.edu.enrolled && !p.retired) alerts.push('<span class="warn">직업이 없다 (직업 메뉴)</span>');
    const hh = p.household;
    return `<h2 class="section-title">인생 <span class="muted small">${esc(LU.eraOf(LU.yOf(g.T)))}</span></h2>
    ${alerts.length ? `<div class="card" style="margin-bottom:12px">${alerts.join('<br>')}</div>` : ''}
    <div class="grid2">
      <div class="card"><h3>프로필</h3><div class="kv">
        <span>이름</span><b>${esc(p.name)} (${p.gender === 'M' ? '남' : '여'})</b>
        <span>나이</span><span>${a}세 (${LU.fmtDate(p.birthT)} 출생)</span>
        <span>출생지</span><span>${esc(W().countries[p.birthCountry] ? W().countries[p.birthCountry].name : p.birthCountry)} ${esc(p.birthCity)}</span>
        <span>거주</span><span>${esc(c.name)} ${esc(p.city)} <span class="tag">${esc(LU.REGIMES[c.regime])}</span></span>
        <span>가정</span><span>${esc(hh.clsName)} · ${esc(hh.envName)}</span>
        <span>학력</span><span>${LU.EDU_NAMES[p.edu.level]}${p.edu.major ? ` (${LU.MAJORS[p.edu.major].name})` : ''}</span>
        <span>직업</span><span>${p.job ? `${LU.JOB[p.job.id].name} · ${LU.JOB_LEVELS[p.job.level]}` : p.retired ? '은퇴' : '없음'}</span>
        <span>재능</span><span>${p.gifts.map(k => `<span class="tag warn">${LU.statName(k)}</span>`).join(' ') || '-'}</span>
        <span>세대</span><span>${g.generation}대째 ${g.dynasty.length ? `(선대: ${esc(g.dynasty.slice(-2).join(', '))})` : ''}</span>
        <span>업적</span><span>${Object.keys(g.ach).length}개 · ${LU.Ach.points(g)}점</span>
      </div></div>
      <div class="card"><h3>상태</h3>
        ${[['신체 건강', p.hp.body], ['정신 건강', p.hp.mental], ['스트레스', p.hp.stress, 'bad'], ['행복', p.happy], ['명성', Math.min(100, p.fame)], ['평판', p.s.reputation]].map(([n, v, cls]) => `<div class="stat-row"><span>${n}</span>${UI.bar(v, 100, cls || (v > 60 ? 'good' : v > 30 ? 'warn' : 'bad'))}<span>${Math.round(v)}</span></div>`).join('')}
        <div class="kv" style="margin-top:8px"><span>순자산</span><b>${UI.money(LU.Fin.netWorth(p))}</b><span>월 수입/지출</span><span>${LU.fmtMoney(p.fin.incomeM)} / ${LU.fmtMoney(p.fin.expenseM)}</span><span>세계 영향력</span><span>${Math.round(p.impact)}</span><span>선행</span><span>${Math.round(p.karma)}</span></div>
      </div>
      <div class="card"><h3>생활 방침</h3>
        <p class="small muted">매달 어떤 일에 시간을 쓰는지가 능력치 성장, 성적, 업무 성과, 스트레스에 영향을 준다.</p>
        <div class="col">
          <label class="small">이번 시기의 중점<select data-change="focus">${focusOpts}</select></label>
          <span class="small muted">${esc((F[p.focus] || {}).desc || '')}</span>
          ${p.focus === 'selfdev' ? `<label class="small">집중 훈련 능력치<select data-change="trainstat">${statOpts}</select></label>` : ''}
          <label class="small">생활 수준<select data-change="lifestyle" ${p.independent ? '' : 'disabled'}>${Object.entries(LU.LIFESTYLES).map(([k, l]) => `<option value="${k}" ${p.lifestyle === k ? 'selected' : ''}>${l.name} (생활비 ×${l.cost})</option>`).join('')}</select></label>
          ${p.independent ? '' : '<span class="tiny dim">독립 전에는 부모님 집에서 생활한다.</span>'}
        </div></div>
      <div class="card"><h3>행동 <span class="muted small">(행동력 소모)</span></h3><div class="row">
        ${UI.btn('사람 만나기 (2)', 'socialize', {}, '', a < 6)}
        ${UI.btn('휴가 (2)', 'vacation', {}, '', a < 16)}
        ${UI.btn('건강 검진', 'checkup')}
        ${UI.btn('심리 상담 (1)', 'therapy', {}, '', a < 10)}
        ${UI.btn('복권 1장', 'lottery', { n: 1 }, '', a < 19)}
        ${UI.btn('여행·이주 (국가 메뉴)', 'goto', { t: 'country' })}
      </div><p class="tiny dim">행동력은 매달 2씩 회복되며 최대 12까지 쌓인다.</p></div>
    </div>
    <div class="grid2" style="margin-top:12px">
      <div class="card"><h3>진행 중인 사건 연쇄</h3>${chains}</div>
      <div class="card"><h3>최근 인생 연표</h3><div class="tl">${tl}</div></div>
    </div>`;
  });
  UI.on('focus', (d, el) => UI.notify(LU.Act.setFocus(P(), el.value)));
  UI.on('trainstat', (d, el) => UI.notify(LU.Act.setFocus(P(), 'selfdev', el.value)));
  UI.on('lifestyle', (d, el) => UI.notify(LU.Act.setLifestyle(P(), el.value)));
  UI.on('socialize', act(() => LU.Rel.socialize(P())));
  UI.on('vacation', act(() => LU.Act.vacation(P())));
  UI.on('checkup', act(() => { const r = LU.Act.checkup(P()); if (LU.G.chains.some(c => c.id === 'disease' && c.dueT <= LU.G.T)) setTimeout(() => { LU.Events.process(); if (LU.G.pending) UI.showEvent(); }, 50); return r; }));
  UI.on('therapy', act(() => LU.Act.therapy(P())));
  UI.on('lottery', act((d) => { const r = LU.Act.lottery(P(), Number(d.n)); setTimeout(() => { LU.Events.process(); if (LU.G.pending) UI.showEvent(); }, 50); return r; }));
  UI.on('goto', (d) => { UI.tab = d.t; UI.render(); });

  // ========================= 능력치 =========================
  tab('stats', '능력치', '', () => {
    const p = P(); const cat = sub('statCat', 'basic'); const sort = sub('statSort', 'default');
    let list = LU.STATS.filter(s => cat === 'all' || s.cat === cat);
    if (sort === 'high') list = list.slice().sort((a, b) => p.s[b.key] - p.s[a.key]);
    const rows = list.map(s => `<div class="stat-row"><span class="${p.gifts.includes(s.key) ? 'gift' : ''}" title="${p.gifts.includes(s.key) ? '재능: 한계 150' : ''}">${p.gifts.includes(s.key) ? '' : ''}${s.name}</span>${UI.bar(p.s[s.key], p.cap[s.key] || 100, '', p.pot[s.key])}<span>${p.s[s.key].toFixed(1)}</span></div>`).join('');
    const avgs = Object.entries(LU.STAT_CATS).map(([k, n]) => `<div><div class="small muted">${n}</div><b>${LU.avg(LU.STATS.filter(s => s.cat === k).map(s => p.s[s.key])).toFixed(1)}</b></div>`).join('');
    return `<h2 class="section-title">능력치 <span class="muted small">${LU.STATS.length}개 · 노란 선 = 잠재력 · = 재능(한계 150)</span></h2>
      <div class="card" style="margin-bottom:12px"><div class="grid4">${avgs}</div></div>
      ${pills('statCat', [['basic', '기본'], ['mental', '정신·학습'], ['social', '사회'], ['physical', '신체'], ['pro', '전문'], ['all', '전체']], cat)}
      ${pills('statSort', [['default', '기본 순서'], ['high', '높은 순']], sort)}
      <div class="grid2"><div class="card">${rows}</div>
      <div class="card"><h3>성격 특성</h3>${LU.TRAITS.map(t => `<div class="stat-row"><span>${t.name}</span>${UI.bar(p.tr[t.key], 100)}<span>${Math.round(p.tr[t.key])}</span></div>`).join('')}
      <p class="tiny dim">성격은 선택과 경험에 따라 변하며, 특정 성격이 높으면 일부 이벤트에서 특별한 선택지가 열린다.</p></div></div>`;
  });

  // ========================= 직업 =========================
  const salaryEst = (j, lvl = 0) => j.salary ? j.salary * 1000 * LU.LEVEL_PAY[lvl] * Math.pow(C().gdpc / 60000, 0.85) : 0;
  tab('jobs', '직업', '', () => {
    const p = P(), g = G();
    const cat = sub('jobCat', 'all'), only = sub('jobOnly', '0'), q = sub('jobQ', '');
    let cur = '<div class="empty">현재 직업이 없다.</div>';
    if (p.job) {
      const j = LU.JOB[p.job.id]; const js = p.job;
      const need = js.level < 5 ? LU.LEVEL_MONTHS[js.level] : null;
      cur = `<div class="kv"><span>직업</span><b>${j.name} <span class="tag">${LU.JOB_CATS[j.cat]}</span></b><span>단계</span><span>${LU.JOB_LEVELS[js.level]} (${js.level + 1}/6)</span>
        <span>근무 기간</span><span>${Math.floor((g.T - js.start) / 12)}년 ${(g.T - js.start) % 12}개월 · 현 단계 ${g.T - js.levelStart}개월${need ? ` (승진 심사 최소 ${need}개월)` : ''}</span>
        <span>업무 성과</span><span>${UI.bar(js.perf * 100, 100, js.perf > 0.6 ? 'good' : js.perf > 0.35 ? 'warn' : 'bad')}${pct(js.perf)}${js.warn > 3 ? ' <span class="bad">경고 누적</span>' : ''}</span>
        <span>월급</span><span>${LU.fmtMoney(LU.Fin.salary(p))}</span>${js.employer ? `<span>소속</span><span>${esc(js.employer)}</span>` : ''}
        ${j.special === 'elected' ? `<span>지지율</span><span>${Math.round(p.politics.approval || 0)}% · 임기 만료 ${LU.fmtDate(p.politics.termEnd)}</span>` : ''}
        <span>핵심 능력</span><span>${j.stats.map(k => `${LU.statName(k)} ${Math.round(LU.getStat(p, k))}`).join(' · ')}</span></div>
        <div class="row" style="margin-top:10px">${UI.btn('그만두기', 'quit', {}, 'danger')}${UI.btn('은퇴 (50세+)', 'retire', {}, '', age() < 50)}</div>`;
    } else if (p.retired) cur = `<div class="kv"><span>상태</span><b>은퇴</b><span>월 연금</span><span>${LU.fmtMoney(p.pension)}</span></div>`;
    let jobs = LU.JOBS.filter(j => (cat === 'all' || j.cat === cat) && (!q || j.name.includes(q)));
    const rows = jobs.map(j => {
      const el = LU.Career.eligible(p, j);
      if (only === '1' && !el.ok) return '';
      const ch = el.ok ? LU.Career.applyChance(p, j) : null;
      return `<tr><td><b>${j.name}</b>${j.newJob ? ' <span class="badge good">신직업</span>' : ''}<div class="tiny dim">${LU.JOB_CATS[j.cat]}${j.auto > 0.4 ? ' · 자동화 위험' : ''}${j.danger ? ' · 위험 직종' : ''}</div></td>
        <td class="small">${j.salary ? LU.fmtMoney(salaryEst(j)) + '/년~' : '성과에 따라'}</td>
        <td class="small">${el.ok ? `<span class="good">지원 가능</span> · 합격 ${pct(ch)}` : `<span class="muted">${esc(el.why.slice(0, 3).join(', '))}</span>`}</td>
        <td>${el.ok ? UI.btn('지원 (1)', 'apply', { id: j.id }) : ''}</td></tr>`;
    }).join('');
    const sp = LU.Space.canApply(p);
    const hist = p.jobHist.slice().reverse().map(h => `<div class="list-item small">${LU.jobName(h.id)} · ${LU.JOB_LEVELS[h.topLevel]} · ${Math.round((h.end - h.start) / 12)}년 <span class="muted">(${esc(h.reason)}, ${LU.fmtDate(h.end)})</span></div>`).join('') || '<div class="empty small">-</div>';
    return `<h2 class="section-title">직업 <span class="muted small">${LU.JOBS.length}개 직업 · 경험 ${p.jobsHad.length}개</span></h2>
      <div class="grid2"><div class="card"><h3>현재 직업</h3>${cur}</div>
      <div class="card"><h3>특별 경로</h3><div class="col small">
        <div><b>우주비행사 선발 프로그램</b><br>${sp.ok ? '<span class="good">지원 가능</span>' : `<span class="muted">${esc(sp.why.join(', '))}</span>`}<div style="margin-top:4px">${UI.btn('선발 지원 (2)', 'space-apply', {}, '', !sp.ok)}</div></div>
        <div><b>전업 투자자</b> — 투자 가능 자산 ${LU.fmtMoney(C().gdpc * 5)} 이상 ${UI.btn('전업 투자자 되기', 'investor')}</div>
        <div><b>창업</b> — 기업 메뉴에서 창업하면 기업가/스타트업 창업자가 된다. ${UI.btn('기업 메뉴', 'goto', { t: 'company' })}</div>
        <div><b>선출직</b> — 국가 메뉴에서 정당 가입 후 선거 출마. ${UI.btn('국가 메뉴', 'goto', { t: 'country' })}</div>
      </div></div></div>
      <div class="card" style="margin-top:12px"><h3>추천 일자리 <span class="muted small">능력, 학력, 전공, 경력, 성격에 맞춘 제안</span></h3>
        ${age() < 15 ? '<div class="empty small">15세부터 일자리를 구할 수 있다.</div>' : (LU.Career.currentOffers(p).map(id => { const j = LU.JOB[id]; return `<div class="list-item row"><div class="grow"><b>${j.name}</b> <span class="tag">${LU.JOB_CATS[j.cat]}</span><div class="small muted">초봉 ${j.salary ? LU.fmtMoney(salaryEst(j)) + '/년' : '성과에 따라'}, 적성 ${Math.round(LU.statAvg(p, j.stats))}점, 합격 가능성 ${pct(LU.Career.applyChance(p, j))}</div></div>${UI.btn('지원 (1)', 'apply', { id })}</div>`; }).join('') || '<div class="empty small">지금 조건으로 갈 수 있는 일자리가 없다.</div>')}
        ${age() >= 15 ? `<div class="row" style="margin-top:8px">${UI.btn('다른 일자리 알아보기 (1)', 'more-offers')}<span class="tiny dim">제안은 해마다 바뀐다</span></div>` : ''}</div>
      <div class="card" style="margin-top:12px"><h3>모든 직업</h3>
        ${pills('jobCat', [['all', '전체']].concat(Object.entries(LU.JOB_CATS)), cat)}
        <div class="row" style="margin-bottom:8px">${pills('jobOnly', [['0', '모든 직업'], ['1', '지원 가능만']], only)}<input placeholder="직업 검색" value="${esc(q)}" data-change="jobq" style="width:160px"></div>
        <div class="scroll" style="max-height:520px"><table class="tbl"><thead><tr><th>직업</th><th>초봉(추정)</th><th>자격</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan=4 class="empty">조건에 맞는 직업이 없다.</td></tr>'}</tbody></table></div></div>
      <div class="card" style="margin-top:12px"><h3>경력</h3>${hist}</div>`;
  });
  UI.on('more-offers', act(() => LU.Act.moreOffers(P())));
  UI.on('jobq', (d, el) => { UI.sub.jobQ = el.value.trim(); UI.refresh(); });
  UI.on('apply', act((d) => LU.Act.apply(P(), d.id)));
  UI.on('quit', act(() => LU.Act.quit(P())));
  UI.on('retire', act(() => LU.Act.retire(P())));
  UI.on('investor', act(() => LU.Act.becomeInvestor(P())));
  UI.on('space-apply', act(() => LU.Space.apply(P())));

  // ========================= 교육 =========================
  tab('edu', '교육', '', () => {
    const p = P(), g = G();
    const en = p.edu.enrolled;
    let cur = '<div class="empty">재학 중이 아니다.</div>';
    if (en) {
      const prog = LU.EDU_PROGRAMS[en.type];
      cur = `<div class="kv"><span>과정</span><b>${prog.name}${en.abroad ? ` <span class="tag">${esc(W().countries[en.abroad].name)} 유학</span>` : ''}</b>${en.field ? `<span>전공</span><span>${LU.MAJORS[en.field].name}</span>` : ''}
        <span>진행</span><span>${UI.bar(en.progress, en.dur)}${en.progress}/${en.dur}개월 ${en.paused ? '<span class="warn">(휴학 중)</span>' : ''}</span>
        <span>GPA</span><span>${en.gpa.toFixed(2)} / 4.5 ${en.scholar ? '<span class="badge good">장학생</span>' : ''}</span></div>
        <div class="row" style="margin-top:10px">${en.paused ? UI.btn('복학', 'resume') : prog.school ? '' : UI.btn('휴학', 'leave')}${prog.school ? '' : UI.btn('자퇴', 'dropout', {}, 'danger')}
        ${prog.major ? `<select id="chg-major">${LU.MAJOR_KEYS.map(m => `<option value="${m}" ${m === en.field ? 'selected' : ''}>${LU.MAJORS[m].name}</option>`).join('')}</select>${UI.btn('전공 변경', 'chgmajor')}` : ''}</div>
        <p class="tiny dim">생활 방침을 "공부"로 하면 성적이 크게 오른다.</p>`;
    }
    const major = sub('eduMajor', p.edu.major || 'physics'); const abroad = sub('eduAbroad', '');
    const progs = Object.entries(LU.EDU_PROGRAMS).filter(([k, pr]) => !pr.auto).map(([k, pr]) => {
      const can = LU.Edu.canEnroll(p, k);
      const ch = LU.Edu.examChance(p, k);
      return `<tr><td><b>${pr.name}</b><div class="tiny dim">${Math.round(pr.dur / 12 * 10) / 10}년 · 학비 연 ${LU.fmtMoney(C().gdpc * (pr.tuition || 0))}${pr.fixedMajor ? ` · ${LU.MAJORS[pr.fixedMajor].name}` : ''}</div></td>
        <td class="small">${can.ok ? `합격 ${pct(ch * (abroad ? 0.85 : 1))}` : `<span class="muted">${esc(can.why)}</span>`}</td>
        <td>${can.ok ? UI.btn('지원 (2)', 'enroll', { t: k }) : ''}</td></tr>`;
    }).join('');
    const degs = p.edu.degrees.map(d => `<div class="list-item small"><b>${esc(d.type)}</b> ${d.field ? LU.MAJORS[d.field].name : ''} · GPA ${d.gpa} · ${LU.fmtDate(d.T)}${d.abroad ? ` · ${esc(W().countries[d.abroad] ? W().countries[d.abroad].name : '')}` : ''}</div>`).join('') || '<div class="empty small">-</div>';
    const countries = Object.values(W().countries).filter(c => c.alive && c.id !== p.country);
    return `<h2 class="section-title">교육 <span class="muted small">최종 학력: ${LU.EDU_NAMES[p.edu.level]}</span></h2>
      <div class="grid2"><div class="card"><h3>현재 과정</h3>${cur}</div>
      <div class="card"><h3>학위·이수 과정</h3>${degs}${p.edu.level < 3 ? `<div style="margin-top:8px">${UI.btn('검정고시 응시 (2)', 'ged', {}, '', age() < 16)}</div>` : ''}</div></div>
      <div class="card" style="margin-top:12px"><h3>진학·지원</h3>
        <div class="row" style="margin-bottom:8px"><label class="small">희망 전공 <select data-change="edumajor">${LU.MAJOR_KEYS.map(m => `<option value="${m}" ${m === major ? 'selected' : ''}>${LU.MAJORS[m].name}</option>`).join('')}</select></label>
        <label class="small">유학 <select data-change="eduabroad"><option value="">국내</option>${countries.map(c => `<option value="${c.id}" ${abroad === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>
        <table class="tbl"><thead><tr><th>과정</th><th>자격/합격률</th><th></th></tr></thead><tbody>${progs}</tbody></table>
        <p class="tiny dim">입학 시험은 지능·학습·기억·집중력과 이전 GPA로 결정된다. 의무 교육(초·중·고)은 나이에 따라 자동 진학한다.</p></div>`;
  });
  UI.on('edumajor', (d, el) => { UI.sub.eduMajor = el.value; UI.refresh(); });
  UI.on('eduabroad', (d, el) => { UI.sub.eduAbroad = el.value; UI.refresh(); });
  UI.on('enroll', act((d) => LU.Act.enroll(P(), d.t, sub('eduMajor', P().edu.major || 'physics'), sub('eduAbroad', '') || null)));
  UI.on('resume', act(() => LU.Act.resume(P())));
  UI.on('leave', act(() => LU.Act.leave(P())));
  UI.on('dropout', () => UI.ask('정말 자퇴하시겠습니까?', () => UI.notify(LU.Act.dropout(P()))));
  UI.on('chgmajor', act(() => LU.Act.changeMajor(P(), $('#chg-major').value)));
  UI.on('ged', act(() => LU.Act.ged(P())));

  // ========================= 재산 =========================
  tab('money', '재산', '', () => {
    const p = P(), f = p.fin, w = W(), Fn = LU.Fin;
    const liq = Fn.liquid(p);
    const inc = LU.monthlyRefIncome();
    const pubs = w.companies.filter(c => c.status === 'active' && c.public).sort((a, b) => b.valuation - a.valuation).slice(0, 25);
    const hold = Object.entries(f.holdings).map(([cid, sh]) => { const co = w.companies.find(c => c.id === cid); return co ? `<tr><td>${esc(co.name)}</td><td>${LU.fmtMoney(sh * Fn.sharePrice(co))}</td><td>${UI.btn('전량 매도', 'sellstock', { id: cid })}</td></tr>` : ''; }).join('');
    const props = f.props.map(x => `<tr><td>${esc(x.name)} ${x.home ? '<span class="tag">거주</span>' : '<span class="tag">임대</span>'}</td><td>${LU.fmtMoney(Fn.propValue(x))}</td><td class="small muted">매입 ${LU.fmtMoney(x.base)}</td><td>${UI.btn('매각', 'sellprop', { id: x.id })}</td></tr>`).join('');
    const loans = f.loans.map(l => `<tr><td>${esc(l.name)}</td><td>${LU.fmtMoney(l.principal)}</td><td class="small">연 ${l.rate.toFixed(1)}% · 월 ${LU.fmtMoney(l.payment)}</td><td>${UI.btn('상환', 'repay', { id: l.id })}</td></tr>`).join('');
    const adult = age() >= 19;
    return `<h2 class="section-title">재산 <span class="muted small">순자산 ${LU.fmtMoney(Fn.netWorth(p))} · 최고 ${LU.fmtMoney(f.peak)}</span></h2>
      <div class="grid2">
        <div class="card"><h3>자산 구성</h3><div class="kv">
          <span>현금</span><b>${UI.money(f.cash)}</b><span>은행 예금</span><span>${LU.fmtMoney(f.bank)} <span class="muted small">(연 ${Math.max(0, w.eco.rate - 1).toFixed(1)}%)</span></span>
          <span>지수 펀드</span><span>${LU.fmtMoney(Fn.fundValue(p))}</span><span>개별 주식</span><span>${LU.fmtMoney(Fn.stocksValue(p))}</span>
          <span>부동산</span><span>${LU.fmtMoney(Fn.propsValue(p))}</span><span>기업 지분</span><span>${LU.fmtMoney(Fn.companyEquity(p))}</span>
          <span>부채</span><span class="bad">-${LU.fmtMoney(Fn.debt(p))}</span><span>월 수입</span><span>${LU.fmtMoney(f.incomeM)}</span><span>월 지출</span><span>${LU.fmtMoney(f.expenseM)} <span class="muted small">(생활비 ${LU.fmtMoney(Fn.livingCost(p))})</span></span>
          ${!p.independent ? `<span>가정 형편</span><span>${esc(p.household.clsName)} (가계 자산 ${LU.fmtMoney(p.household.wealth)})</span>` : ''}
        </div><label class="small row" style="margin-top:8px"><input type="checkbox" data-change="autosave-money" ${f.autoSave !== false ? 'checked' : ''}> 여유 현금 자동 예금 (생활비 6개월분 초과분)</label></div>
        <div class="card"><h3>현금·예금</h3>${amountBox('amt-bank', Math.min(f.cash, inc * 3), [['현금 전부', f.cash], ['예금 전부', f.bank]])}
          <div class="row" style="margin-top:8px">${UI.btn('예금', 'deposit')}${UI.btn('인출', 'withdraw')}</div>
          <h4>지수 펀드 (세계 주가지수 ${w.eco.stock.toFixed(0)})</h4>${amountBox('amt-fund', Math.min(liq, inc * 3), [['10%', liq * 0.1], ['50%', liq * 0.5]])}
          <div class="row" style="margin-top:8px">${UI.btn('매수', 'buyfund')}${UI.btn('절반 매도', 'sellfund', { f: 0.5 })}${UI.btn('전량 매도', 'sellfund', { f: 1 })}</div></div>
      </div>
      <div class="grid2" style="margin-top:12px">
        <div class="card"><h3>주식 시장 <span class="muted small">상장 기업 상위 25</span></h3>${amountBox('amt-stock', Math.min(liq, inc * 2), [['10%', liq * 0.1]])}
          <div class="scroll" style="max-height:300px;margin-top:8px"><table class="tbl"><thead><tr><th>기업</th><th>업종</th><th>가치</th><th></th></tr></thead><tbody>${pubs.map(c => `<tr><td>${esc(c.name)}${c.player ? ' <span class="badge acc">내 기업</span>' : ''}</td><td class="small">${LU.INDUSTRIES[c.industry].name}</td><td class="small">${LU.fmtMoney(c.valuation)} <span class="${c.growth >= 0 ? 'good' : 'bad'}">${(c.growth * 100).toFixed(1)}%</span></td><td>${UI.btn('매수', 'buystock', { id: c.id }, '', !adult)}</td></tr>`).join('')}</tbody></table></div>
          <h4>보유 주식</h4>${hold ? `<table class="tbl">${hold}</table>` : '<div class="empty small">없음</div>'}</div>
        <div class="card"><h3>부동산 <span class="muted small">부동산 지수 ${w.eco.re.toFixed(0)}</span></h3>
          <div class="row"><select id="prop-type">${LU.PROP_TYPES.map(t => `<option value="${t.id}">${t.name} (~${LU.fmtMoney(C().gdpc * t.price * w.eco.re / 100)})</option>`).join('')}</select><label class="small row"><input type="checkbox" id="prop-loan" checked> 대출(계약금 30%)</label>${UI.btn('구입', 'buyprop', {}, '', !adult)}</div>
          ${props ? `<table class="tbl" style="margin-top:8px">${props}</table>` : '<div class="empty small">보유 부동산 없음</div>'}
          <h4>대출</h4>${amountBox('amt-loan', inc * 6, [])}<div class="row" style="margin-top:6px">${UI.btn('대출 받기', 'loan', {}, '', !adult)}</div>
          ${loans ? `<table class="tbl" style="margin-top:8px">${loans}</table>` : ''}
          <h4>기부 · 복권</h4>${amountBox('amt-donate', inc, [])}<div class="row" style="margin-top:6px">${UI.btn('기부', 'donate')}${UI.btn('복권 1장', 'lottery', { n: 1 }, '', !adult)}${UI.btn('복권 10장', 'lottery', { n: 10 }, '', !adult)}</div>
          <p class="tiny dim">복권은 실제 6/45 로또 확률을 사용한다. 1등 ${LU.fmtOdds(LU.LOTTO[0].p)}, 5등 ${LU.fmtOdds(LU.LOTTO[4].p)}.</p></div>
      </div>`;
  });
  UI.on('autosave-money', (d, el) => { P().fin.autoSave = el.checked; });
  UI.on('deposit', act(() => LU.Act.deposit(P(), money('amt-bank'))));
  UI.on('withdraw', act(() => LU.Act.withdraw(P(), money('amt-bank'))));
  UI.on('buyfund', act(() => LU.Act.buyFund(P(), money('amt-fund'))));
  UI.on('sellfund', act((d) => LU.Act.sellFund(P(), Number(d.f))));
  UI.on('buystock', act((d) => LU.Act.buyStock(P(), d.id, money('amt-stock'))));
  UI.on('sellstock', act((d) => LU.Act.sellStock(P(), d.id)));
  UI.on('buyprop', act(() => LU.Act.buyProp(P(), $('#prop-type').value, $('#prop-loan').checked)));
  UI.on('sellprop', act((d) => LU.Act.sellProp(P(), d.id)));
  UI.on('loan', act(() => LU.Act.loan(P(), money('amt-loan'))));
  UI.on('repay', act((d) => LU.Act.repay(P(), d.id)));
  UI.on('donate', act(() => LU.Act.donate(P(), money('amt-donate'))));

  // ========================= 기업 =========================
  tab('company', '기업', '', () => {
    const p = P(), w = W();
    const mine = LU.Biz.list(p).filter(c => c.status === 'active');
    const cards = mine.map(co => {
      const I = LU.INDUSTRIES[co.industry];
      const targets = w.companies.filter(x => x.status === 'active' && !x.player && LU.Biz.acqTerms(co, x).cost <= co.cash).sort((a, b) => b.valuation - a.valuation).slice(0, 15);
      const plan = LU.Biz.staffPlan(co);
      const wage = LU.World.wage(w.countries[co.country] || w.countries[p.country]);
      const need = LU.Biz.devNeed(co), prog = Math.min(100, Math.floor(co.research / need * 100));
      const dev = LU.Biz.devName(co), verb = (LU.Biz.DEV[co.industry] || [0, '개발'])[1];
      const relW = co.tech / Math.max(8, w.tech[I.tech] || 10);
      const liquid = LU.Fin.liquid(p);
      const lvl = (cur, opts, a) => `<div class="pill-tabs">${opts.map(([v, n]) => `<button class="${Math.abs((cur || 0) - v) < 1e-6 ? 'on' : ''}" data-action="co" data-id="${co.id}" data-a="${a}" data-v="${v}">${n}</button>`).join('')}</div>`;
      const situation = co.distress ? `<span class="bad">빚을 더 빌릴 수 없다. ${6 - co.distress}개월 안에 적자를 멈추지 못하면 파산한다. 직원을 줄이거나 내 돈을 넣자.</span>`
        : (co.capacity || 0) < 0.85 ? `<span class="warn">주문이 밀려 있다. 직원을 ${plan.add}명 더 뽑으면 매출이 는다.</span>`
        : plan.cut > 0 && (co.production || 0) > (co.demand || 0) * 1.4 ? `<span class="warn">일감보다 직원이 많다. ${plan.cut}명이 놀고 있어 월급이 샌다.</span>`
        : co.profit < 0 ? '<span class="bad">적자다. 손님을 늘리거나(광고, 신제품) 비용을 줄이자.</span>'
        : '<span class="good">잘 돌아가고 있다.</span>';
      return `<div class="card"><h3>${esc(co.name)} <span class="tag">${I.name}</span> ${co.public ? '<span class="badge acc">상장</span>' : ''}</h3>
        <p style="margin:6px 0 10px">${situation}</p>
        <div class="kv small"><span>회사 가치</span><b>${LU.fmtMoney(co.valuation)}</b><span>내 몫</span><span>${co.ownerPct.toFixed(1)}% (${LU.fmtMoney(co.valuation * co.ownerPct / 100)})</span>
        <span>한 달 매출</span><span>${LU.fmtMoney(co.revenue)}</span><span>한 달 이익</span><span>${UI.money(co.profit)}</span>
        <span>회사 통장</span><span>${UI.money(co.cash)}</span><span>회사 빚</span><span class="${co.debt > 0 ? 'bad' : ''}">${LU.fmtMoney(co.debt)}</span>
        <span>직원</span><span>${co.employees.toLocaleString()}명 <span class="muted">(1인 연봉 약 ${LU.fmtMoney(wage)})</span></span>
        <span>손님 반응</span><span>${co.fit == null ? '보통' : co.fit > 1.3 ? '<span class="good">좋다</span>' : co.fit > 0.85 ? '보통' : '<span class="bad">약하다</span>'}</span>
        <span>기술 수준</span><span>${relW > 1.1 ? '<span class="good">세계보다 앞선다</span>' : relW > 0.9 ? '세계와 비슷하다' : '<span class="bad">세계보다 뒤처진다</span>'}</span>
        <span>요즘 성장</span><span class="${co.growth >= 0 ? 'good' : 'bad'}">${co.growth >= 0.005 ? '커지는 중' : co.growth <= -0.005 ? '줄어드는 중' : '제자리'}</span></div>

        <h4>직원</h4><div class="row">${UI.btn(`직원 ${plan.add}명 뽑기 (${LU.fmtMoney(plan.add * wage * 0.08)})`, 'co', { id: co.id, a: 'hire', n: plan.add }, (co.capacity || 0) < 0.85 ? 'primary' : '')}${UI.btn('1명 뽑기', 'co', { id: co.id, a: 'hire', n: 1 })}${UI.btn(plan.cut > 0 ? `${plan.cut}명 내보내기` : '1명 내보내기', 'co', { id: co.id, a: 'fire', n: Math.max(1, plan.cut) }, '', co.employees <= 1)}</div>

        <h4>${dev} ${verb}</h4>
        <div class="row small">${UI.bar(prog, 100, prog >= 100 ? 'good' : '')}<span>완성도 ${prog}%</span>${LU.Biz.devWait(co) > 0 && prog >= 100 ? `<span class="muted">${LU.Biz.devWait(co)}개월 뒤 출시 가능</span>` : ''}${UI.btn(`${dev} 내놓기 (행동력 2)`, 'co', { id: co.id, a: 'product' }, prog >= 100 && !LU.Biz.devWait(co) ? 'primary' : '', prog < 100 || LU.Biz.devWait(co) > 0)}</div>
        <div class="row small" style="margin-top:6px"><span>개발에 돈 쓰기</span>${lvl(co.rdBudget ? -1 : co.rd, [[0, '안 함'], [0.05, '조금 (매출 5%)'], [0.15, '많이 (매출 15%)']], 'rdLevel')}</div>
        <p class="tiny dim">돈을 많이 쓸수록 빨리 완성되고 기술도 오른다. 완성도가 높고 사장의 능력이 좋을수록 잘 팔린다.</p>

        <h4>광고</h4><div class="row small">${lvl(co.mktBudget ? -1 : co.mkt, [[0, '안 함'], [0.03, '조금 (매출 3%)'], [0.08, '많이 (매출 8%)']], 'mktLevel')}</div>

        <h4>돈</h4><div class="row">${UI.btn('투자 유치 (행동력 2)', 'co', { id: co.id, a: 'raise' })}${UI.btn(`내 돈 넣기 ${LU.fmtMoney(liquid * 0.1)}`, 'co', { id: co.id, a: 'invest', v: liquid * 0.1 }, '', liquid <= 0)}${UI.btn(`내 돈 넣기 ${LU.fmtMoney(liquid * 0.3)}`, 'co', { id: co.id, a: 'invest', v: liquid * 0.3 }, '', liquid <= 0)}${UI.btn('회사 돈 가져오기', 'co', { id: co.id, a: 'withdraw', v: Math.max(0, co.cash) * 0.2 }, '', co.cash <= 0)}</div>
        <p class="tiny dim">투자 유치: 회사 가치의 4분의 1을 받는 대신 내 몫이 줄어든다. 회사 돈 가져오기: 회사 통장의 20% 가운데 내 몫만큼을 세금 떼고 받는다.</p>

        <details class="co-more"><summary>더 큰 결정 (해외 진출, 인수, 상장, 매각, 폐업)</summary>
        <div class="row" style="margin-top:8px"><select id="co-exp-${co.id}" aria-label="진출할 나라">${Object.values(w.countries).filter(c => c.alive && c.id !== co.country && !co.overseas.includes(c.id)).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>${UI.btn('해외 진출', 'co', { id: co.id, a: 'expand' })}<span class="small muted">진출한 나라: ${co.overseas.map(id => w.countries[id] ? w.countries[id].name : id).join(', ') || '없음'}</span></div>
        <div class="row" style="margin-top:6px"><select id="co-acq-${co.id}" aria-label="인수할 회사">${targets.map(t => `<option value="${t.id}">${esc(t.name)} (${LU.fmtMoney(LU.Biz.acqTerms(co, t).cost)})</option>`).join('') || '<option value="">살 수 있는 회사가 없다</option>'}</select>${UI.btn('회사 사들이기', 'co', { id: co.id, a: 'acquire' }, '', !targets.length)}</div>
        <div class="row" style="margin-top:6px">${UI.btn('주식시장 상장', 'co', { id: co.id, a: 'ipo' }, '', co.public)}<span class="small muted">조건: 회사 가치 2,700억 원 이상, 흑자</span></div>
        <div class="row" style="margin-top:6px">${UI.btn('회사 팔기', 'co', { id: co.id, a: 'sell' }, 'danger')}${UI.btn('문 닫기', 'co', { id: co.id, a: 'close' }, 'danger')}</div>
        <p class="tiny dim">만든 ${dev}: ${co.products.slice(-3).map(x => `${esc(x.name)}(${x.quality}점)`).join(', ') || '아직 없다'}</p></details></div>`;
    }).join('');
    const ind = sub('coInd', 'all');
    const ranking = w.companies.filter(c => c.status === 'active' && (ind === 'all' || c.industry === ind)).sort((a, b) => b.valuation - a.valuation).slice(0, 30)
      .map((c, i) => `<tr><td>${i + 1}</td><td>${esc(c.name)}${c.player ? ' <span class="badge acc">내 기업</span>' : ''}</td><td class="small">${LU.INDUSTRIES[c.industry].name}</td><td class="small">${esc(w.countries[c.country] ? w.countries[c.country].name : '')}</td><td>${LU.fmtMoney(c.valuation)}</td><td class="small">${(c.share * 100).toFixed(2)}%</td><td class="small">${c.employees.toLocaleString()}</td></tr>`).join('');
    const dead = LU.Biz.list(p).filter(c => c.status !== 'active');
    return `<h2 class="section-title">기업 <span class="muted small">창업 ${p.counts.founded || 0}회</span></h2>
      ${cards || '<div class="card empty">운영 중인 기업이 없다.</div>'}
      <div class="card" style="margin-top:12px"><h3>회사 차리기</h3><div class="row">
        <select id="f-ind">${LU.INDUSTRY_KEYS.map(k => `<option value="${k}">${LU.INDUSTRIES[k].name} (시장 ${LU.fmtMoney(LU.World.industrySize(k) * 12)}/년)</option>`).join('')}</select>
        <input id="f-name" placeholder="회사 이름 (무작위)" style="width:160px">
        ${amountBox('f-cap', Math.max(LU.Biz.minCapital(p), Math.min(LU.Fin.liquid(p), LU.Biz.minCapital(p) * 3)), [['최소', LU.Biz.minCapital(p)]])}
        ${UI.btn('회사 차리기 (행동력 3)', 'found', {}, 'primary', age() < 16)}</div>
        <p class="tiny dim">시작 자금은 최소 ${LU.fmtMoney(LU.Biz.minCapital(p))}. 시작 자금이 클수록 처음 손님이 많다. 그 업종에 맞는 능력이 높을수록 잘될 가능성이 크다. 회사를 차리면 지금 직장을 그만두고 사장이 된다. 사업은 망할 수도 있다.</p></div>
      <div class="card" style="margin-top:12px"><h3>세계 기업 순위</h3>${pills('coInd', [['all', '전체']].concat(LU.INDUSTRY_KEYS.map(k => [k, LU.INDUSTRIES[k].name])), ind)}
        <div class="scroll"><table class="tbl"><thead><tr><th>#</th><th>기업</th><th>업종</th><th>국가</th><th>가치</th><th>점유율</th><th>직원</th></tr></thead><tbody>${ranking}</tbody></table></div></div>
      ${dead.length ? `<div class="card" style="margin-top:12px"><h3>과거 기업</h3>${dead.map(c => `<div class="list-item small">${esc(c.name)} — ${({ bankrupt: '파산', acquired: '피인수', closed: '폐업' })[c.status] || c.status}</div>`).join('')}</div>` : ''}`;
  });
  UI.on('found', act(() => LU.Biz.found(P(), $('#f-ind').value, money('f-cap'), $('#f-name').value.trim() || null)));
  UI.on('co', (d) => {
    const co = W().companies.find(c => c.id === d.id); const a = d.a;
    let arg;
    if (a === 'hire' || a === 'fire') arg = Number(d.n) || 1;
    if (a === 'rdLevel' || a === 'mktLevel') arg = Number(d.v) || 0;
    if (a === 'invest' || a === 'withdraw') arg = Number(d.v) || 0;
    if (a === 'expand') arg = $('#co-exp-' + d.id).value;
    if (a === 'acquire') arg = $('#co-acq-' + d.id).value;
    const run = () => UI.notify(LU.Biz.act(P(), co, a, arg));
    if (a === 'sell' || a === 'close') UI.ask(a === 'sell' ? '회사를 매각하시겠습니까?' : '회사를 폐업하시겠습니까?', run); else run();
  });

  // ========================= 인간관계 =========================
  tab('rels', '인간관계', '', () => {
    const p = P(), g = G();
    const filter = sub('relF', 'all');
    const groups = { all: '전체', fam: '가족', friend: '친구', love: '연인·배우자', work: '직장', other: '기타', ended: '끝난 관계' };
    const inG = (r) => filter === 'all' ? r.alive && r.status === 'active' : filter === 'ended' ? (!r.alive || r.status !== 'active') : r.alive && r.status === 'active' && (
      filter === 'fam' ? r.fam : filter === 'friend' ? r.type === 'friend' : filter === 'love' ? ['lover', 'spouse'].includes(r.type) : filter === 'work' ? ['coworker', 'boss', 'rival', 'partner', 'researchPartner', 'polAlly', 'mentee'].includes(r.type) : ['mentor', 'famous', 'ex', 'inlaw'].includes(r.type));
    const list = p.rels.filter(r => !r.pendingBirth && inG(r)).sort((a, b) => b.closeness - a.closeness);
    const selId = sub('relId', list[0] ? list[0].id : null);
    const sel = p.rels.find(r => r.id === selId) || list[0];
    const rows = list.map(r => `<div class="rel-row ${sel && sel.id === r.id ? 'on' : ''}" data-action="sub" data-k="relId" data-v="${r.id}"><div><b>${esc(r.name)}</b> <span class="tag">${esc(LU.Rel.label(r))}</span>${r.npcId ? ' <span class="badge warn">유명인</span>' : ''}${!r.alive ? ' <span class="dim small">(고인)</span>' : ''}<div class="tiny muted">${Math.floor((g.T - r.birthT) / 12)}세${r.job ? ' · ' + LU.jobName(r.job) : ''}</div></div><div style="width:80px">${UI.bar(r.closeness, 100, r.closeness > 60 ? 'good' : r.closeness > 25 ? 'warn' : 'bad')}<span class="tiny muted">친밀 ${Math.round(r.closeness)}</span></div></div>`).join('');
    let detail = '<div class="empty">관계를 선택하세요.</div>';
    if (sel) {
      const live = sel.alive && sel.status === 'active';
      const a = age();
      const btns = live ? [
        ['대화 (1)', 'talk'], ['함께 시간 (2)', 'hangout'], ['선물 (1)', 'gift'], ['도움 요청 (1)', 'help'], ['사과 (1)', 'apologize'], ['다투기 (1)', 'argue'],
        ['mentor', 'famous'].includes(sel.type) ? ['가르침 받기 (2)', 'mentor'] : null,
        !sel.fam && ['friend', 'coworker', 'ex'].includes(sel.type) && a >= 15 && !p.spouseId ? ['고백 (1)', 'confess'] : null,
        sel.type === 'lover' && !p.spouseId ? ['청혼 (2)', 'propose'] : null,
        sel.type === 'lover' ? ['이별', 'breakup'] : null, sel.type === 'spouse' ? ['이혼', 'divorce'] : null,
        LU.Biz.mainCompany(p) && !sel.fam ? ['사업 제안 (2)', 'partner'] : null,
        p.job && ['science', 'medical'].includes(LU.JOB[p.job.id].cat) && !sel.fam ? ['공동 연구 (2)', 'research'] : null,
        !sel.fam && sel.type !== 'spouse' ? ['관계 정리', 'distance'] : null,
      ].filter(Boolean) : [];
      detail = `<h3>${esc(sel.name)} <span class="tag">${esc(LU.Rel.label(sel))}</span></h3>
        <div class="kv small"><span>나이</span><span>${Math.floor(((sel.deathT || g.T) - sel.birthT) / 12)}세 ${sel.alive ? '' : '(고인)'}</span><span>성별</span><span>${sel.gender === 'M' ? '남' : '여'}</span>${sel.job ? `<span>직업</span><span>${LU.jobName(sel.job)}</span>` : ''}<span>국적</span><span>${esc(W().countries[sel.country] ? W().countries[sel.country].name : '-')}</span></div>
        <div style="margin-top:8px">${Object.entries(LU.REL_ATTRS).map(([k, n]) => k === 'shared' ? `<div class="stat-row"><span>${n}</span><span class="small">${sel.shared || 0}회</span><span></span></div>` : `<div class="stat-row"><span>${n}</span>${UI.bar(sel[k] || 0, 100, k === 'conflict' ? 'bad' : '')}<span>${Math.round(sel[k] || 0)}</span></div>`).join('')}</div>
        <div class="row" style="margin-top:10px">${btns.map(([l, a2]) => UI.btn(l, 'rel', { id: sel.id, a: a2 }, ['argue', 'breakup', 'divorce', 'distance'].includes(a2) ? 'danger' : '')).join('')}</div>
        <h4>관계의 역사</h4><div class="scroll" style="max-height:200px">${sel.history.slice().reverse().map(h => `<div class="list-item small"><span class="muted">${LU.fmtDate(h.T)}</span> ${esc(h.text)}</div>`).join('')}</div>`;
    }
    return `<h2 class="section-title">인간관계 <span class="muted small">활성 ${LU.Rel.active(p).length}명</span> ${UI.btn('새로운 사람 만나기 (2)', 'socialize', {}, 'right', age() < 6)}</h2>
      ${pills('relF', Object.entries(groups), filter)}
      <div class="grid2"><div class="card" style="padding:0"><div class="scroll" style="max-height:600px">${rows || '<div class="empty">없음</div>'}</div></div><div class="card">${detail}</div></div>`;
  });
  UI.on('rel', (d) => {
    const r = P().rels.find(x => x.id === d.id);
    const run = () => UI.notify(LU.Rel.interact(P(), r, d.a));
    if (['divorce', 'distance', 'breakup'].includes(d.a)) UI.ask('정말 하시겠습니까?', run); else run();
  });

  // ========================= 가족 =========================
  tab('family', '가족', '‍‍', () => {
    const p = P(), g = G();
    const card = (r, extra = '') => `<div class="card"><b>${esc(r.name)}</b> <span class="tag">${esc(LU.Rel.label(r))}</span>${!r.alive ? ' <span class="dim">(고인)</span>' : ''}
      <div class="kv small" style="margin-top:6px"><span>나이</span><span>${Math.floor(((r.deathT || g.T) - r.birthT) / 12)}세</span>${r.job ? `<span>직업</span><span>${LU.jobName(r.job)}</span>` : ''}${r.edu !== undefined && r.type === 'child' ? `<span>학력</span><span>${LU.EDU_NAMES[r.edu || 0]}${r.major ? ` (${LU.MAJORS[r.major].name})` : ''}</span>` : ''}${r.type === 'child' ? `<span>지능(추정)</span><span>${r.int}</span><span>결혼</span><span>${r.married ? '기혼' : '미혼'}${r.kids ? ` · 자녀 ${r.kids}` : ''}</span>${r.gifts && r.gifts.length ? `<span>재능</span><span>${r.gifts.slice(0, 3).map(LU.statName).join(', ')}</span>` : ''}${r.famous ? '<span>명성</span><span class="warn">사회적 명사</span>' : ''}` : ''}<span>친밀도</span><span>${UI.bar(r.closeness, 100, 'good')}</span></div>${extra}</div>`;
    const sp = p.rels.find(r => r.id === p.spouseId);
    const parents = p.rels.filter(r => r.type === 'parent');
    const sibs = p.rels.filter(r => r.type === 'sibling' && !r.pendingBirth);
    const kids = p.rels.filter(r => r.type === 'child');
    const gk = p.rels.filter(r => r.type === 'grandchild');
    return `<h2 class="section-title">가족 <span class="muted small">결혼 ${p.marriages}회 · 이혼 ${p.divorces}회 · 자녀 ${kids.length} · 손주 ${gk.length}</span></h2>
      <div class="card" style="margin-bottom:12px"><div class="row"><label class="small row"><input type="checkbox" data-change="kidswanted" ${p.kidsWanted ? 'checked' : ''}> 자녀를 원함 (배우자가 있을 때 출산 가능)</label>${UI.btn('입양 신청', 'adopt', {}, '', age() < 25)}${UI.btn('가족과 시간 보내기 방침', 'focusfam')}</div></div>
      <h3>배우자</h3><div class="grid3">${sp ? card(sp, sp.marriedT ? `<div class="tiny muted">결혼 ${Math.floor((g.T - sp.marriedT) / 12)}년째</div>` : '') : '<div class="card empty">없음</div>'}</div>
      <h3>자녀</h3><div class="grid3">${kids.map(k => card(k, G().inheritance && G().inheritance[k.id] ? '' : '')).join('') || '<div class="card empty">없음</div>'}</div>
      ${gk.length ? `<h3>손주</h3><div class="grid3">${gk.map(k => card(k)).join('')}</div>` : ''}
      <h3>부모</h3><div class="grid3">${parents.map(r => card(r)).join('') || '<div class="card empty">-</div>'}</div>
      <h3>형제자매</h3><div class="grid3">${sibs.map(r => card(r)).join('') || '<div class="card empty">없음</div>'}</div>`;
  });
  UI.on('kidswanted', (d, el) => UI.notify(LU.Act.kidsWanted(P(), el.checked)));
  UI.on('adopt', act(() => LU.Act.adopt(P())));
  UI.on('focusfam', act(() => LU.Act.setFocus(P(), 'family')));

  // ========================= 건강 =========================
  tab('health', '건강', '', () => {
    const p = P(), h = p.hp;
    const risk = LU.Player.annualRisk(p);
    const ds = h.diseases.filter(d => d.known).map(d => { const D = LU.DISEASES[d.id]; return `<tr><td><b>${D.name}</b> ${D.serious ? '<span class="badge bad">중증</span>' : ''}${D.chronic ? ' <span class="tag">만성</span>' : ''}</td><td>${UI.bar(d.sev, 100, 'bad')}${Math.round(d.sev)}</td><td class="small">${d.treated ? '<span class="good">치료 중</span>' : '<span class="warn">미치료</span>'} · ${d.months}개월</td><td>${UI.btn('치료 (1)', 'treat', { id: d.id })}</td></tr>`; }).join('');
    return `<h2 class="section-title">건강</h2>
      <div class="grid2"><div class="card"><h3>신체·정신 상태</h3>
        ${[['신체 건강', h.body], ['정신 건강', h.mental], ['수면의 질', h.sleep], ['건강 관리', h.care], ['스트레스', h.stress, 'bad'], ['체력', p.s.con], ['건강 체질', p.s.health], ['회복력', p.s.recover]].map(([n, v, c]) => `<div class="stat-row"><span>${n}</span>${UI.bar(v, 100, c || (v > 60 ? 'good' : v > 30 ? 'warn' : 'bad'))}<span>${Math.round(v)}</span></div>`).join('')}
        <div class="kv small" style="margin-top:8px"><span>연간 사망 위험(추정)</span><span class="${risk > 0.1 ? 'bad' : risk > 0.03 ? 'warn' : 'good'}">${(risk * 100).toFixed(2)}%</span><span>국가 의료 수준</span><span>${Math.round(C().healthcare)}</span><span>세계 의료 기술</span><span>${Math.round(W().tech.medical)}</span><span>마지막 검진</span><span>${h.lastCheck ? LU.fmtDate(h.lastCheck) : '없음'}</span></div>
        <p class="tiny dim">특정 나이에 자동으로 사망하지 않는다. 사망은 나이·건강·질병·환경·직업 위험이 반영된 확률로 결정된다.</p></div>
      <div class="card"><h3>건강 관리</h3><div class="row">${UI.btn('건강 검진', 'checkup')}${UI.btn('심리 상담 (1)', 'therapy')}${UI.btn('휴가 (2)', 'vacation')}${UI.btn('운동 방침', 'focusex')}${UI.btn('휴식 방침', 'focusrest')}</div>
        <h4>진단된 질병</h4>${ds ? `<table class="tbl">${ds}</table>` : '<div class="empty small">진단된 질병 없음 (숨은 질병은 검진으로 발견)</div>'}</div></div>`;
  });
  UI.on('treat', act((d) => LU.Act.treat(P(), d.id)));
  UI.on('focusex', act(() => LU.Act.setFocus(P(), 'exercise')));
  UI.on('focusrest', act(() => LU.Act.setFocus(P(), 'rest')));

  // ========================= 세계 =========================
  tab('world', '세계', '', () => {
    const w = W(), e = w.eco, g = G();
    const techs = LU.TECH_KEYS.map(k => { const t = LU.TECHS[k]; const ms = Math.min(4, Math.floor(w.tech[k] / 20)); return `<div class="stat-row" style="grid-template-columns:90px 1fr 40px"><span>${t.name}</span>${UI.bar(w.tech[k])}<span>${w.tech[k].toFixed(0)}</span></div><div class="tiny muted" style="margin:-2px 0 6px 98px">${w.tech[k] >= 20 ? esc(t.ms[ms - 1 >= 0 ? ms - 1 : 0]) : '초기 단계'}${ms < 4 ? ` → 다음: ${esc(t.ms[ms])} (${(ms + 1) * 20})` : ''}</div>`; }).join('');
    const npcs = w.npcs.filter(n => n.alive).sort((a, b) => b.fame - a.fame).slice(0, 15).map(n => `<tr><td>${esc(n.name)}</td><td class="small">${esc(n.title)}</td><td class="small">${esc(w.countries[n.country] ? w.countries[n.country].name : '')}</td><td class="small">${Math.floor((g.T - n.birthT) / 12)}세</td><td class="small">${Math.round(n.fame)}</td><td class="tiny muted">${esc(n.achievements.slice(-2).join(', '))}</td></tr>`).join('');
    const hf = sub('histF', 'all');
    const hist = w.history.filter(h => hf === 'all' || (hf === 'me' ? h.player : h.cat === hf)).slice(-80).reverse().map(h => `<div class="list-item small ${h.player ? 'good' : ''}"><span class="muted">${LU.fmtDate(h.T)}</span> ${esc(h.text)}</div>`).join('');
    const sp = w.space;
    return `<h2 class="section-title">세계 <span class="muted small">${LU.yOf(g.T)}년 · ${esc(LU.eraOf(LU.yOf(g.T)))} · 시뮬레이션 시작 ${w.startYear}년</span></h2>
      <div class="grid2"><div class="card"><h3>세계 경제</h3><div class="kv"><span>경기</span><b>${({ boom: '호황', normal: '보통', recession: '침체', crisis: '금융 위기' })[e.phase]}</b><span>경제 성장률</span><span>${e.growth.toFixed(2)}%</span><span>인플레이션</span><span>${e.inflation.toFixed(2)}%</span><span>기준 금리</span><span>${e.rate.toFixed(2)}%</span><span>실업률</span><span>${e.unemp.toFixed(1)}%</span><span>세계 주가지수</span><span>${e.stock.toFixed(1)}</span><span>부동산 지수</span><span>${e.re.toFixed(1)}</span><span>국제 유가 지수</span><span>${e.oil.toFixed(0)}</span><span>세계 부 지수</span><span>${LU.World.wealthIdx().toFixed(2)} (2020=1)</span></div>
        <h4>세계 정세</h4><div class="small">${w.wars.map(x => `${esc(w.countries[x.a].name)} vs ${esc(w.countries[x.b].name)} (${LU.fmtDate(x.start)}~)`).join('<br>') || '진행 중인 전쟁 없음'}<br>${w.pandemic ? `${esc(w.pandemic.name)} 대유행 (심각도 ${w.pandemic.sev})` : '대유행 없음'}<br>
        유인 궤도 ${sp.orbit ? '' : ''} · 달 착륙 ${sp.moon ? '' : ''} · 화성 착륙 ${sp.mars ? '' : ''} · 심우주 ${sp.deep ? '' : ''}<br>
        외계 신호 ${w.aliens.signal ? '<b class="warn">확인</b>' : '미확인'} · 외계 생명 ${w.aliens.life ? '<b class="warn">확인</b>' : '미확인'} · 외계 문명 접촉 ${w.aliens.contact ? '<b class="warn">접촉</b>' : '없음'}</div></div>
      <div class="card"><h3>기술 발전</h3>${techs}</div></div>
      <div class="card" style="margin-top:12px"><h3>세계적 인물</h3><div class="scroll" style="max-height:300px"><table class="tbl"><thead><tr><th>이름</th><th>분야</th><th>국가</th><th>나이</th><th>명성</th><th>업적</th></tr></thead><tbody>${npcs}</tbody></table></div></div>
      <div class="card" style="margin-top:12px"><h3>세계 역사 기록</h3>${pills('histF', [['all', '전체'], ['me', '나의 기록'], ['politics', '정치'], ['war', '전쟁'], ['tech', '기술'], ['science', '과학'], ['space', '우주'], ['economy', '경제'], ['business', '기업'], ['disaster', '재난'], ['society', '사회']], hf)}<div class="scroll">${hist || '<div class="empty">기록 없음</div>'}</div></div>`;
  });

  // ========================= 국가 =========================
  tab('country', '국가', '', () => {
    const p = P(), w = W(), c = C(), g = G();
    const gov = c.gov;
    const relRows = Object.entries(c.rel).filter(([k]) => w.countries[k] && w.countries[k].alive).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="tag ${v > 30 ? 'good' : v < -30 ? 'bad' : ''}">${esc(w.countries[k].name)} ${Math.round(v)}</span>`).join(' ');
    const offices = Object.entries(LU.Politics.OFFICES).map(([k, O]) => { const ch = LU.Politics.canRun(p, k); return `<tr><td><b>${O.name}</b><div class="tiny dim">임기 ${O.term / 12}년 · 선거 자금 ~${LU.fmtMoney(c.gdpc * O.cost)}</div></td><td class="small">${ch.ok ? `<span class="good">출마 가능</span> · 당선 가능성 ${pct(LU.Politics.voteShare(p, k))}` : `<span class="muted">${esc(ch.why.join(', '))}</span>`}</td><td>${ch.ok ? UI.btn('출마 (3)', 'run', { o: k }) : ''}</td></tr>`; }).join('');
    const all = Object.values(w.countries).filter(x => x.alive).sort((a, b) => b.influence - a.influence).map(x => `<tr><td><b>${esc(x.name)}</b>${x.id === p.country ? ' <span class="badge acc">거주</span>' : ''}${p.visited.includes(x.id) ? ' <span class="tag">방문</span>' : ''}${x.founded ? ' <span class="badge good">신생국</span>' : ''}</td><td class="small">${LU.REGIMES[x.regime]}</td><td class="small">${LU.fmtMoney(x.gdpc)}</td><td class="small">${x.pop.toFixed(1)}M</td><td class="small">${Math.round(x.stability)}</td><td class="small">${Math.round(x.influence)}</td><td class="small">${x.id === p.country ? '-' : Math.round(c.rel[x.id] || 0)}</td><td>${x.id !== p.country ? UI.btn('여행 (2)', 'trip', { id: x.id }) + UI.btn('이주 (3)', 'emigrate', { id: x.id }) : ''}</td></tr>`).join('');
    return `<h2 class="section-title">국가 — ${esc(c.name)}</h2>
      <div class="grid2"><div class="card"><h3>국가 현황</h3><div class="kv small">
        <span>정치 체제</span><b>${LU.REGIMES[c.regime]}</b><span>지도자</span><span>${esc(gov.leader)} (${esc(gov.party || '-')}) · ${LU.fmtDate(gov.since)}~</span>
        <span>정부 지지율</span><span>${UI.bar(gov.approval)}${Math.round(gov.approval)}%</span><span>정부 정당성</span><span>${UI.bar(gov.legitimacy)}${Math.round(gov.legitimacy)}</span>
        <span>다음 선거</span><span>${gov.nextElection ? LU.fmtDate(gov.nextElection) : '자유 선거 없음'}</span>
        <span>1인당 GDP</span><span>${LU.fmtMoney(c.gdpc)} (성장 ${c.growthLast.toFixed(1)}%)</span><span>인구</span><span>${c.pop.toFixed(1)}백만</span><span>경제력</span><span>${Math.round(c.econ)}</span>
        <span>사회 안정성</span><span>${UI.bar(c.stability, 100, c.stability > 55 ? 'good' : c.stability > 30 ? 'warn' : 'bad')}${Math.round(c.stability)}</span><span>사회 불안</span><span>${Math.round(c.unrest)}</span>
        <span>군사력</span><span>${Math.round(c.military)}</span><span>교육 수준</span><span>${Math.round(c.edu)}</span><span>과학 발전</span><span>${Math.round(c.science)}</span><span>의료 수준</span><span>${Math.round(c.healthcare)}</span>
        <span>문화</span><span>${Math.round(c.culture)}</span><span>자원</span><span>${Math.round(c.resources)}</span><span>국제 영향력</span><span>${Math.round(c.influence)}</span><span>세율</span><span>${Math.round(c.tax * 100)}%</span>
        <span>주력 산업</span><span>${c.industries.map(i => LU.INDUSTRIES[i].name).join(', ')}</span><span>전쟁</span><span>${c.atWar.length ? c.atWar.map(id => w.countries[id] ? w.countries[id].name : id).join(', ') : '없음'}</span>
        <span>우주 프로그램</span><span>${c.spaceYear && c.spaceYear <= LU.yOf(g.T) ? '보유' : '없음'}</span></div>
        <h4>정당 지지율</h4>${c.parties.map(pt => `<div class="stat-row"><span>${esc(pt.name)}</span>${UI.bar(pt.support)}<span>${Math.round(pt.support)}%</span></div>`).join('')}
        <h4>외교 관계</h4><div>${relRows}</div></div>
      <div class="card"><h3>정치 참여</h3><div class="kv small"><span>소속 정당</span><b>${esc(p.politics.party || '없음')}</b><span>선거 전적</span><span>${p.politics.wins}승 ${p.politics.losses}패</span>${p.job && LU.JOB[p.job.id].special === 'elected' ? `<span>현 직책</span><span>${LU.JOB[p.job.id].name} · 지지율 ${Math.round(p.politics.approval)}%</span>` : ''}</div>
        <div class="row" style="margin-top:8px"><select id="party-sel">${c.parties.map(pt => `<option ${pt.name === p.politics.party ? 'selected' : ''}>${esc(pt.name)}</option>`).join('')}</select>${UI.btn('정당 가입', 'party', {}, '', age() < 18)}</div>
        <table class="tbl" style="margin-top:8px">${offices}</table>
        <p class="tiny dim">당선 가능성은 설득력·의사소통·정치·매력·평판·리더십, 명성, 정당 지지율, 여당 지지율로 결정된다.</p></div></div>
      <div class="card" style="margin-top:12px"><h3>세계 각국</h3><div class="scroll"><table class="tbl"><thead><tr><th>국가</th><th>체제</th><th>1인당 GDP</th><th>인구</th><th>안정</th><th>영향력</th><th>관계</th><th></th></tr></thead><tbody>${all}</tbody></table></div></div>`;
  });
  UI.on('party', act(() => LU.Politics.joinParty(P(), $('#party-sel').value)));
  UI.on('run', act((d) => LU.Politics.run(P(), d.o)));
  UI.on('trip', act((d) => { const r = LU.Travel.trip(P(), d.id); setTimeout(() => { LU.Events.process(); if (LU.G.pending) UI.showEvent(); }, 50); return r; }));
  UI.on('emigrate', (d) => UI.ask('이주하면 대부분의 직업과 정치 경력을 잃습니다. 이주하시겠습니까?', () => UI.notify(LU.Act.emigrate(P(), d.id))));

  // ========================= 뉴스 =========================
  tab('news', '뉴스', '', () => {
    const f = sub('newsF', 'all');
    const cats = [['all', '전체'], ['me', '나와 관련'], ['politics', '정치'], ['economy', '경제'], ['business', '기업'], ['tech', '기술'], ['science', '과학'], ['space', '우주'], ['war', '전쟁'], ['diplomacy', '외교'], ['disaster', '재난'], ['health', '보건'], ['society', '사회'], ['people', '인물'], ['sports', '스포츠'], ['culture', '문화']];
    const list = W().news.filter(n => f === 'all' || (f === 'me' ? n.player : n.cat === f)).slice(0, 150).map(n => `<div class="feed-item ${n.player ? 'player' : ''}"><div class="d">${LU.fmtDate(n.T)} · ${esc(n.cat)}${n.country && W().countries[n.country] ? ' · ' + esc(W().countries[n.country].name) : ''}</div>${esc(n.text)}</div>`).join('');
    return `<h2 class="section-title">세계 뉴스</h2>${pills('newsF', cats, f)}<div>${list || '<div class="empty">뉴스 없음</div>'}</div>`;
  });

  // ========================= 사건 기록 =========================
  tab('events', '사건 기록', '', () => {
    const g = G(); const f = sub('evF', 'main');
    const list = g.eventLog.filter(e => f === 'all' || (f === 'main' ? !e.minor : f === 'major' ? e.major : f === 'rare' ? e.rarity && LU.RARITY[e.rarity].rank >= 2 : f === 'minor' ? e.minor : true)).slice(-200).reverse();
    const rows = list.map(e => `<div class="list-item"><div class="small muted">${LU.fmtDate(e.T)} · ${UI.ageAt(e.T)}세 ${e.rarity ? UI.rar(e.rarity) : ''} ${e.major ? `<span class="badge acc">대형 #${e.major}</span>` : ''} ${e.chain ? `<span class="tag">${esc(LU.CHAINS[e.chain] ? LU.CHAINS[e.chain].title : e.chain)}</span>` : ''}</div><b>${esc(e.title || '')}</b>${e.choice ? `<div class="small">▶ ${esc(e.choice)}</div>` : ''}${e.result ? `<div class="small muted">${esc(e.result)}</div>` : e.text && !e.minor ? `<div class="small muted">${esc(String(e.text))}</div>` : ''}${e.changes && e.changes.length ? `<div class="changes">${e.changes.slice(0, 10).map(s => `<span class="chg">${esc(s)}</span>`).join('')}</div>` : ''}</div>`).join('');
    const active = g.chains.map(ch => `<div class="list-item small"><b>${esc(ch.title)}</b> — ${LU.fmtDate(ch.startT)} 시작 · ${ch.log.length}단계 · 다음 전개 ${LU.fmtDate(ch.dueT)}경<div class="tiny muted">${ch.log.slice(-2).map(l => esc(l.text)).join(' / ')}</div></div>`).join('') || '<div class="empty small">없음</div>';
    const done = (g.chainHistory || []).slice(-30).reverse().map(ch => `<div class="list-item small"><b>${esc(ch.title)}</b> ${ch.major ? '<span class="badge acc">대형</span>' : ''} — ${LU.fmtDate(ch.startT)} ~ ${LU.fmtDate(ch.endT)}<div class="tiny muted">${ch.log.map(l => esc(l.text)).join(' → ').slice(0, 300)}</div></div>`).join('') || '<div class="empty small">없음</div>';
    const p = P();
    const majors = Object.entries(LU.MAJOR_TYPES).map(([k, n]) => `<span class="tag ${p.major[k] ? 'good' : ''}" title="${p.major[k] ? '경험함' : '미경험'}">#${k} ${esc(n)}${p.major[k] ? ' ' : ''}</span>`).join(' ');
    const rare = p.rare.map(r => `<div class="list-item small">${UI.rar(r.rarity)} <b>${esc(r.title)}</b> · ${r.age}세 · 확률 ${r.p ? LU.fmtOdds(r.p) : '-'}</div>`).join('') || '<div class="empty small">아직 없음</div>';
    return `<h2 class="section-title">사건 기록</h2>
      <div class="grid2"><div class="card"><h3>진행 중인 사건 연쇄</h3>${active}</div><div class="card"><h3>희귀 사건 기록</h3>${rare}</div></div>
      <div class="card" style="margin-top:12px"><h3>대형 사건 경험 (${Object.keys(p.major).length}/${Object.keys(LU.MAJOR_TYPES).length})</h3><div class="row" style="gap:4px">${majors}</div></div>
      <div class="card" style="margin-top:12px"><h3>사건 일지</h3>${pills('evF', [['main', '주요 사건'], ['major', '대형'], ['rare', '희귀'], ['minor', '소소한 일'], ['all', '전체']], f)}<div class="scroll" style="max-height:600px">${rows || '<div class="empty">기록 없음</div>'}</div></div>
      <div class="card" style="margin-top:12px"><h3>종료된 사건 연쇄</h3><div class="scroll">${done}</div></div>`;
  });

  // ========================= 업적 =========================
  tab('ach', '업적', '', () => {
    const g = G(); const f = sub('achF', 'all'); const meta = LU.getMeta();
    const list = LU.ACH.filter(a => f === 'all' || (f === 'got' ? g.ach[a.id] : f === 'not' ? !g.ach[a.id] : a.grade === f));
    const cards = list.map(a => `<div class="ach-card ${g.ach[a.id] ? '' : 'locked'}"><div class="nm">${esc(a.name)}</div><div class="gr-${a.grade} tiny">${LU.ACH_GRADES[a.grade].name}${meta.achAll[a.id] && !g.ach[a.id] ? ' · 이전 인생에서 달성' : ''}</div><div class="muted">${esc(a.desc)}</div>${g.ach[a.id] ? `<div class="tiny good">${LU.fmtDate(g.ach[a.id])} 달성</div>` : ''}${a.reward ? '<div class="tiny warn">보상 있음</div>' : ''}</div>`).join('');
    const got = Object.keys(g.ach).length;
    return `<h2 class="section-title">업적 <span class="muted small">이번 인생 ${got}/${LU.ACH.length} · ${LU.Ach.points(g)}점 · 모든 인생 통산 ${Object.keys(meta.achAll).length}개</span></h2>
      ${pills('achF', [['all', '전체'], ['got', '달성'], ['not', '미달성'], ['bronze', '브론즈'], ['silver', '실버'], ['gold', '골드'], ['platinum', '플래티넘'], ['legend', '레전드']], f)}
      <div class="grid3">${cards}</div>`;
  });

  // ========================= 연표 =========================
  tab('timeline', '연표', '', () => {
    const g = G(); const f = sub('tlF', 'all');
    const items = g.timeline.filter(t => f === 'all' || t.kind === f || (f === 'major' && (t.kind === 'major' || t.kind === 'rare')));
    let lastY = null; const out = [];
    items.forEach(t => { const y = LU.yOf(t.T); if (y !== lastY) { out.push(`<div class="small muted" style="margin:10px 0 2px -14px"><b>${y}년</b> (${t.age}세)</div>`); lastY = y; } out.push(`<div class="tl-item k-${t.kind}"><span class="tl-age">${LU.mOf(t.T)}월</span> ${esc(t.text)}</div>`); });
    return `<h2 class="section-title">인생 연표</h2>${pills('tlF', [['all', '전체'], ['major', '대형·희귀'], ['career', '직업'], ['edu', '교육'], ['love', '사랑'], ['family', '가족'], ['money', '재산'], ['business', '기업'], ['politics', '정치'], ['space', '우주'], ['travel', '여행'], ['ach', '업적']], f)}
      <div class="card"><div class="tl">${out.join('')}</div></div>`;
  });

  // ========================= 설정 =========================
  tab('settings', '설정', '', () => {
    const s = LU.settings;
    return `<h2 class="section-title">설정</h2>
      <div class="grid2"><div class="card"><h3>게임</h3><div class="col">
        <label class="row small"><input type="checkbox" data-change="set-autosave" ${s.autosave ? 'checked' : ''}> 자동 저장 (매년 + 이벤트 후)</label>
        <label class="row small"><input type="checkbox" data-change="set-rarefx" ${s.rareFx ? 'checked' : ''}> 초희귀 이벤트 특별 연출</label>
        <label class="small">일반 이벤트 빈도 <select data-change="set-freq">${[[0.5, '낮음'], [1, '보통'], [1.6, '높음'], [2.5, '매우 높음']].map(([v, n]) => `<option value="${v}" ${s.eventFreq == v ? 'selected' : ''}>${n}</option>`).join('')}</select><span class="tiny dim">희귀 이상 등급 이벤트는 항상 실제 설정 확률로 판정된다.</span></label>
        <label class="small">진행 속도 <select data-change="set-speed">${[[1, '느림'], [2, '보통'], [3, '빠름'], [4, '최고속']].map(([v, n]) => `<option value="${v}" ${s.speed == v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="small">테마 <select data-change="set-theme"><option value="dark" ${s.theme !== 'light' ? 'selected' : ''}>다크</option><option value="light" ${s.theme === 'light' ? 'selected' : ''}>라이트</option></select></label>
        <span class="tiny dim">단축키: 스페이스 = 1년 진행/중단, 이벤트 중 1~9 = 선택지, Enter = 계속</span>
      </div></div>
      <div class="card"><h3>저장</h3><div class="row">${UI.btn('지금 저장', 'save-now')}${UI.btn('저장 파일 내보내기', 'export')}${UI.btn('저장 파일 불러오기', 'import')}<input type="file" id="import-file" accept=".json" class="hidden"></div>
        <div class="row" style="margin-top:10px">${UI.btn('이전 인생 기록', 'archive')}${UI.btn('타이틀로', 'to-title')}${UI.btn('이번 인생 포기하고 새로 시작', 'restart', {}, 'danger')}${UI.btn('모든 데이터 삭제', 'wipe', {}, 'danger')}</div></div></div>
      <div class="card" style="margin-top:12px"><h3>개발자 도구 (테스트용)</h3><label class="row small"><input type="checkbox" data-change="set-dev" ${s.devMode ? 'checked' : ''}> 개발자 모드 사용</label>
        ${s.devMode ? `<div class="row" style="margin-top:8px"><select id="dev-ev" style="max-width:360px">${Object.values(LU.EVENTS).filter(e => !e.chain || e.stage === LU.CHAINS[e.chain].start).map(e => `<option value="${e.id}">[${LU.RARITY[e.rarity].name}] ${esc(typeof e.title === 'function' ? e.id : e.title)} (${e.id})</option>`).join('')}</select>${UI.btn('이벤트 강제 발생', 'dev-force')}${UI.btn('+$1M', 'dev-money')}${UI.btn('행동력 충전', 'dev-ap')}${UI.btn('불사 토글', 'dev-god')}</div><p class="tiny warn">강제 발생시킨 이벤트는 기록에 표시된다.</p>` : ''}</div>`;
  });
  UI.on('set-autosave', (d, el) => { LU.settings.autosave = el.checked; LU.saveSettings(); });
  UI.on('set-rarefx', (d, el) => { LU.settings.rareFx = el.checked; LU.saveSettings(); });
  UI.on('set-freq', (d, el) => { LU.settings.eventFreq = Number(el.value); LU.saveSettings(); });
  UI.on('set-speed', (d, el) => { LU.settings.speed = Number(el.value); LU.saveSettings(); });
  UI.on('set-theme', (d, el) => { LU.settings.theme = el.value; LU.saveSettings(); UI.applyTheme(); });
  UI.on('set-dev', (d, el) => { LU.settings.devMode = el.checked; LU.saveSettings(); UI.refresh(); });
  UI.on('save-now', () => { const ok = LU.save(); UI.toast(ok ? '저장 완료' : '저장 실패', ok ? '' : 'bad'); });
  UI.on('export', () => {
    const blob = new Blob([JSON.stringify({ save: LU.G, archive: LU.getArchive(), meta: LU.getMeta() })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `life-universe-${LU.G.P.name}-${LU.yOf(LU.G.T)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  UI.on('import', () => { const f = $('#import-file'); f.onchange = () => { const file = f.files[0]; if (!file) return; const rd = new FileReader(); rd.onload = () => { try { const d = JSON.parse(rd.result); if (d.save && d.save.P) { LU.G = d.save; LU.save(); } if (d.archive) LU.store.set(LU.ARCHIVE_KEY, d.archive); if (d.meta) LU.setMeta(d.meta); UI.toast('불러오기 완료'); UI.startGame(); } catch (e) { UI.toast('잘못된 파일입니다.', 'bad'); } }; rd.readAsText(file); }; f.click(); });
  UI.on('to-title', () => { UI.stopRun(); LU.save(); UI.Pages.title(); });
  UI.on('restart', () => UI.ask('현재 인생을 포기하고 새로 시작할까요? 현재 인생은 기록되지 않습니다.', () => { UI.stopRun(); LU.store.del(LU.SAVE_KEY); UI.Pages.title(); }));
  UI.on('wipe', () => UI.ask('저장 데이터, 이전 인생 기록, 업적을 모두 삭제합니다. 계속할까요?', () => { [LU.SAVE_KEY, LU.ARCHIVE_KEY, LU.META_KEY].forEach(k => LU.store.del(k)); location.reload(); }));
  UI.on('archive', () => { UI.stopRun(); UI.Pages.archive(); });
  UI.on('dev-force', () => { if (LU.Events.force($('#dev-ev').value)) { if (LU.G.pending) UI.showEvent(); else UI.refresh(); } else UI.toast('발생시킬 수 없습니다 (이미 진행 중일 수 있음)', 'bad'); });
  UI.on('dev-money', () => { P().fin.cash += 1e6; P().flags.forcedEvent = G().T; UI.refresh(); });
  UI.on('dev-ap', () => { P().ap = 12; UI.refresh(); });
  UI.on('dev-god', () => { P().flags.godmode = !P().flags.godmode; UI.toast('불사 ' + (P().flags.godmode ? 'ON' : 'OFF')); });
})();
