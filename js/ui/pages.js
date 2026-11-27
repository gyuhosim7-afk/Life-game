/* Full-page screens: title, birth reveal, death summary, archive */
(function () {
  'use strict';
  const LU = window.LU, UI = LU.UI;
  const esc = LU.escape, $ = UI.$;
  const Pages = UI.Pages = {};
  const page = (html) => { $('#page-content').innerHTML = html; UI.show('page-screen'); };

  Pages.title = () => {
    UI.show('title-screen');
    $('#btn-continue').classList.toggle('hidden', !LU.hasSave());
    const sel = $('#opt-country');
    if (sel.options.length <= 1) LU.COUNTRY_DEFS.forEach(d => { const o = document.createElement('option'); o.value = d.id; o.textContent = d.name; sel.appendChild(o); });
  };

  Pages.birth = () => {
    const G = LU.G, P = G.P, W = G.world, C = W.countries[P.country];
    const y = LU.yOf(P.birthT);
    const parents = P.rels.filter(r => r.type === 'parent');
    const sibs = P.rels.filter(r => r.type === 'sibling');
    const topTr = LU.TRAITS.slice().sort((a, b) => P.tr[b.key] - P.tr[a.key]).slice(0, 4);
    const topPot = LU.STATS.slice().sort((a, b) => P.pot[b.key] - P.pot[a.key]).slice(0, 6);
    page(`<div class="hero-card"><div class="small muted">${G.generation > 1 ? `${G.generation}대째 인생` : `${G.lifeNo}번째 인생`}</div>
      <h1>${esc(P.name)}</h1><div>${y}년 ${LU.mOf(P.birthT)}월, ${esc(C.name)} ${esc(P.city)}에서 ${P.gender === 'M' ? '남자' : '여자'} 아이로 태어났다.</div>
      <div class="muted small" style="margin-top:4px">시대: ${esc(LU.eraOf(y))} · ${esc(LU.REGIMES[C.regime])} · 1인당 GDP ${LU.fmtMoney(C.gdpc)} · 사회 안정성 ${Math.round(C.stability)}</div></div>
      <div class="grid2" style="margin-top:14px">
        <div class="card"><h3>가정 환경</h3><div class="kv"><span>사회적 지위</span><b>${esc(P.household.clsName)}</b><span>가정 분위기</span><span>${esc(P.household.envName)}</span><span>가계 자산</span><span>${LU.fmtMoney(P.household.wealth)}</span><span>형제자매</span><span>${sibs.length ? sibs.map(s => `${esc(s.role)} ${esc(s.name)}`).join(', ') : '외동'}</span></div>
          <h4>부모</h4>${parents.map(r => `<div class="list-item small"><b>${esc(r.role)} ${esc(r.name)}</b> (${Math.floor((G.T - r.birthT) / 12)}세)${r.status === 'absent' ? ' <span class="dim">(함께 살지 않음)</span>' : ''}<br><span class="muted">${r.job ? LU.jobName(r.job) : '-'} · ${LU.EDU_NAMES[r.edu || 3]} · 지적 능력 ${r.int}</span></div>`).join('')}</div>
        <div class="card"><h3>타고난 것</h3><div class="kv"><span>초기 건강</span><span>${Math.round(P.hp.body)}${P.flags.weakBorn ? ' <span class="bad">(허약 체질)</span>' : ''}</span><span>운</span><span>${Math.round(P.s.luck)}</span><span>재능</span><span>${P.gifts.map(k => `<span class="tag warn">★ ${LU.statName(k)}</span>`).join(' ')}</span></div>
          <h4>유전적 잠재력 상위</h4>${topPot.map(s => `<div class="stat-row"><span>${s.name}</span>${UI.bar(P.pot[s.key], P.cap[s.key])}<span>${Math.round(P.pot[s.key])}</span></div>`).join('')}
          <h4>타고난 성격</h4>${topTr.map(t => `<span class="tag">${t.name} ${Math.round(P.tr[t.key])}</span>`).join(' ')}</div>
      </div>
      <div class="card" style="margin-top:14px"><h3>세계</h3><div class="small">${Object.keys(W.countries).length}개국이 공존하는 ${y}년의 세계. 주요 기술 — ${LU.TECH_KEYS.slice(0, 6).map(k => `${LU.TECHS[k].name} ${Math.round(W.tech[k])}`).join(' · ')}<br>경기: ${({ boom: '호황', normal: '보통', recession: '침체', crisis: '위기' })[W.eco.phase]} · 세계 최대 기업: ${esc((W.companies.filter(c => c.status === 'active').sort((a, b) => b.valuation - a.valuation)[0] || {}).name || '-')}</div>
        <p class="muted small">출생 환경은 인생에 영향을 주지만, 인생을 결정하지는 않는다.</p></div>
      <div class="row" style="margin-top:18px;justify-content:center"><button class="btn primary lg" data-action="start-life">인생 시작</button><button class="btn" data-action="reroll">다른 인생으로 다시 태어나기</button></div>`);
  };

  Pages.death = () => {
    const G = LU.G, P = G.P, rec = G.lastRecord;
    if (!rec) { Pages.title(); return; }
    Pages.record(rec, true);
  };

  Pages.record = (rec, fresh) => {
    const G = LU.G;
    const heirs = fresh && G && G.P ? G.P.rels.filter(r => r.type === 'child' && r.alive && LU.Player.ageY(r) >= 16) : [];
    const kids = rec.family.kids.map(k => `<div class="list-item small"><b>${esc(k.name)}</b> (${k.age}세${k.alive ? '' : ', 고인'}) · ${esc(k.edu)}${k.job ? ' · ' + esc(k.job) : ''}${k.inherit ? ` · 상속 ${LU.fmtMoney(k.inherit)}` : ''}</div>`).join('') || '<div class="empty small">자녀 없음</div>';
    const tl = rec.timeline.map(t => `<div class="tl-item k-${t.kind}"><span class="tl-age">${t.age}세</span> ${esc(t.text)}</div>`).join('');
    page(`<div class="hero-card"><div class="row"><div class="grow"><div class="small muted">${fresh ? '한 인생이 끝났다' : '이전 인생 기록'} · ${rec.generation > 1 ? rec.generation + '대째' : rec.lifeNo + '번째 인생'}</div>
        <h1>${esc(rec.name)}</h1>
        <div>${LU.fmtDate(rec.birth.T)} ${esc(rec.birth.country)} ${esc(rec.birth.city)} 출생 — ${LU.fmtDate(rec.death.T)} ${esc(rec.death.country)}에서 ${esc(rec.death.cause)}(으)로 사망 · <b>향년 ${rec.death.age}세</b></div>
        <div style="margin-top:10px;font-size:18px"><b>${esc(rec.type)}</b>${rec.subs.length ? ` <span class="muted small">· ${rec.subs.map(esc).join(' · ')}</span>` : ''}</div>
        <p style="margin:8px 0 0">${esc(rec.verdict)}</p></div>
        <div style="text-align:center"><div class="grade">${rec.grade}</div><div class="small muted">인생 점수 ${rec.score.toLocaleString()}</div></div></div></div>
      ${fresh ? `<div class="card" style="margin-top:14px"><h3>다음 인생</h3><div class="row">${heirs.map(h => `<button class="btn primary" data-action="heir" data-id="${h.id}">${esc(h.name)}(${LU.Player.ageY(h)}세)의 인생으로 이어가기</button>`).join('')}
        <button class="btn" data-action="reborn-same">같은 세계에서 새로 태어나기</button><button class="btn" data-action="reborn-new">새로운 세계에서 시작</button><button class="btn" data-action="to-title2">타이틀로</button></div>
        <p class="tiny dim">자녀로 이어가면 세계와 역사, 상속 재산, 기업이 그대로 이어진다.</p></div>` : `<div class="row" style="margin-top:12px"><button class="btn" data-action="archive">← 기록 목록</button></div>`}
      <div class="grid2" style="margin-top:14px">
        <div class="card"><h3>최종 결과</h3><div class="kv">
          <span>최종 재산</span><b>${LU.fmtMoney(rec.netWorth)}</b><span>최고 재산</span><span>${LU.fmtMoney(rec.peak)}</span><span>최종 직업</span><span>${esc(rec.finalJob)}</span>
          <span>학력</span><span>${esc(rec.edu.level)}${rec.edu.degrees.length ? ' — ' + rec.edu.degrees.map(esc).join(', ') : ''}</span>
          <span>출생 환경</span><span>${esc(rec.birth.cls)} · ${esc(rec.birth.env)}</span><span>평균 행복도</span><span>${rec.happyAvg}</span>
          <span>명성 / 영향력</span><span>${rec.fame} / ${rec.impact}</span><span>선행 / 구조</span><span>${rec.karma} / ${rec.rescues}명</span><span>방문 국가</span><span>${rec.visited}개국</span>
          <span>업적</span><span>${rec.ach.length}개 (${rec.achPts}점)</span></div></div>
        <div class="card"><h3>가족과 관계</h3><div class="kv small"><span>배우자</span><span>${esc(rec.family.spouse || '-')}</span><span>결혼/이혼</span><span>${rec.family.marriages} / ${rec.family.divorces}</span><span>손주</span><span>${rec.family.grandkids}명</span><span>인맥</span><span>${rec.rels.total}명 (친구·동료 ${rec.rels.friends})</span>${rec.rels.famous.length ? `<span>유명 인물</span><span>${rec.rels.famous.map(esc).join(', ')}</span>` : ''}</div><h4>자녀</h4>${kids}</div>
        <div class="card"><h3>경험한 직업 (${rec.jobs.length})</h3>${rec.jobs.map(j => `<div class="list-item small">${esc(j.n)} · ${esc(j.lv)} · ${j.y}년</div>`).join('') || '<div class="empty small">-</div>'}</div>
        <div class="card"><h3>경험한 대형 사건 (${rec.majorCount})</h3><div class="row" style="gap:4px">${rec.major.map(m => `<span class="tag">${esc(m)}</span>`).join('') || '<span class="dim">-</span>'}</div>
          <h4>희귀·초희귀 사건</h4>${rec.rare.map(r => `<div class="list-item small"><span class="rar rar-${Object.keys(LU.RARITY).find(k => LU.RARITY[k].rank === r.rank)}">${esc(r.rarity)}</span> ${esc(r.title)} · ${r.age}세 · ${r.p ? LU.fmtOdds(r.p) : ''}</div>`).join('') || '<div class="empty small">없음</div>'}</div>
        <div class="card"><h3>업적·발견·작품</h3><div class="small">${[['발견', rec.discoveries], ['발명', rec.inventions], ['수상', rec.prizes], ['작품', rec.works], ['기록', rec.records]].filter(([, a]) => a.length).map(([n, a]) => `<b>${n}</b>: ${a.map(esc).join(', ')}`).join('<br>') || '<span class="dim">특별한 기록 없음</span>'}</div>
          <h4>세계에 미친 영향 (역사 기록)</h4><div class="scroll" style="max-height:200px">${rec.history.map(h => `<div class="list-item small"><span class="muted">${LU.fmtDate(h.T)}</span> ${esc(h.text)}</div>`).join('') || '<div class="empty small">세계사에 기록되지 않았다.</div>'}</div></div>
        <div class="card"><h3>최종 능력치</h3>${rec.catAvg.map(x => `<div class="stat-row"><span>${esc(x.n)}</span>${UI.bar(x.v)}<span>${x.v}</span></div>`).join('')}<h4>최고 능력치</h4><div class="row" style="gap:4px">${rec.topStats.slice(0, 12).map(s => `<span class="tag">${esc(s.n)} ${s.v}</span>`).join('')}</div></div>
      </div>
      <div class="card" style="margin-top:14px"><h3>사망 시점의 세계 (${rec.world.year}년)</h3><div class="small">경기: ${({ boom: '호황', normal: '보통', recession: '침체', crisis: '위기' })[rec.world.eco]} · 국가 수 ${rec.world.countries} · 전쟁 ${rec.world.wars}건${rec.world.pandemic ? ' · 대유행 중' : ''}<br>주요국: ${rec.world.top.map(esc).join(', ')}<br>기술: ${Object.entries(rec.world.tech).map(([k, v]) => `${esc(k)} ${v}`).join(' · ')}<br>외계: 신호 ${rec.world.aliens.signal ? '확인' : '-'} · 생명 ${rec.world.aliens.life ? '확인' : '-'} · 접촉 ${rec.world.aliens.contact ? '성공' : '-'}</div></div>
      <div class="card" style="margin-top:14px"><h3>인생 연표</h3><div class="tl scroll" style="max-height:600px">${tl}</div></div>`);
  };

  Pages.archive = () => {
    const arch = LU.getArchive(); const meta = LU.getMeta();
    page(`<h2 class="section-title">이전 인생 기록 <span class="muted small">총 ${meta.lives}번의 인생 · 누적 ${meta.totalYears}년 · 최고 점수 ${meta.bestScore.toLocaleString()} · 통산 업적 ${Object.keys(meta.achAll).length}개</span></h2>
      <div class="row" style="margin-bottom:12px"><button class="btn" data-action="archive-back">← 돌아가기</button></div>
      ${arch.length ? `<table class="tbl card"><thead><tr><th>이름</th><th>생애</th><th>유형</th><th>재산</th><th>등급</th><th></th></tr></thead><tbody>${arch.map((r, i) => `<tr><td><b>${esc(r.name)}</b><div class="tiny dim">${esc(r.birth.country)} · ${r.generation > 1 ? r.generation + '대째' : ''}</div></td><td class="small">${LU.yOf(r.birth.T)}~${LU.yOf(r.death.T)} (${r.death.age}세)<br><span class="muted">${esc(r.death.cause)}</span></td><td class="small">${esc(r.type)}</td><td class="small">${LU.fmtMoney(r.netWorth)}</td><td><b>${r.grade}</b> <span class="tiny muted">${r.score}</span></td><td><button class="btn sm" data-action="view-rec" data-i="${i}">보기</button></td></tr>`).join('')}</tbody></table>` : '<div class="card empty">아직 끝난 인생이 없다.</div>'}`);
  };

  UI.applyTheme = () => { document.documentElement.dataset.theme = LU.settings.theme === 'light' ? 'light' : 'dark'; };
  UI.startGame = () => { UI.tab = 'life'; UI.show('game-screen'); UI.render(); if (LU.G.pending) UI.showEvent(); };

  UI.on('title-new', () => {
    const name = $('#opt-name').value.trim(); const gender = $('#opt-gender').value; const year = Number($('#opt-year').value) || null; const country = $('#opt-country').value || null;
    if (LU.hasSave() && !confirm('진행 중인 인생이 있습니다. 새 인생을 시작하면 현재 저장이 덮어써집니다. 계속할까요?')) return;
    LU.G = null;
    LU.Game.newLife({ name: name || null, gender: gender || null, year: year && year >= 1940 && year <= 2040 ? year : null, country });
    Pages.birth();
  });
  UI.on('reroll', () => { LU.G = null; LU.Game.newLife({}); Pages.birth(); });
  UI.on('start-life', () => { LU.save(); UI.startGame(); UI.toast('인생이 시작되었다. 아래의 시간 진행 버튼으로 시간을 흘려보내자.'); });
  UI.on('title-continue', () => { const G = LU.load(); if (!G) { UI.toast('저장된 인생이 없습니다.', 'bad'); return; } if (G.status !== 'alive') { Pages.death(); return; } UI.startGame(); });
  UI.on('title-archive', () => Pages.archive());
  UI.on('title-settings', () => { if (LU.load()) { UI.startGame(); UI.tab = 'settings'; UI.render(); } else UI.toast('설정은 게임 화면에서 변경할 수 있습니다. 먼저 인생을 시작하세요.'); });
  UI.on('archive-back', () => { if (LU.G && LU.G.status === 'alive') UI.startGame(); else if (LU.G && LU.G.lastRecord && LU.G.status === 'dead') Pages.death(); else Pages.title(); });
  UI.on('view-rec', (d) => { const r = LU.getArchive()[Number(d.i)]; if (r) Pages.record(r, false); });
  UI.on('heir', (d) => { const G = LU.Game.continueAsHeir(d.id); if (!G) { UI.toast('이어갈 수 없습니다.', 'bad'); return; } Pages.birthHeir(); });
  UI.on('reborn-same', () => { LU.Game.newLife({ keepWorld: true }); Pages.birth(); });
  UI.on('reborn-new', () => { LU.G = null; LU.Game.newLife({}); Pages.birth(); });
  UI.on('to-title2', () => Pages.title());
  Pages.birthHeir = () => {
    const G = LU.G, P = G.P;
    page(`<div class="hero-card"><div class="small muted">${G.generation}대째 인생 · 가문: ${esc(G.dynasty.join(' → '))}</div><h1>${esc(P.name)}</h1>
      <div>${LU.Player.ageY(P)}세. 선대 ${esc(G.dynasty[G.dynasty.length - 1])}의 뒤를 이어 인생을 이어간다.</div>
      <div class="kv" style="margin-top:10px"><span>상속 재산</span><b>${LU.fmtMoney(P.fin.cash)}</b><span>학력</span><span>${LU.EDU_NAMES[P.edu.level]}</span><span>직업</span><span>${P.job ? LU.JOB[P.job.id].name : '없음'}</span><span>물려받은 기업</span><span>${LU.Biz.list(P).filter(c => c.status === 'active').map(c => esc(c.name)).join(', ') || '없음'}</span></div></div>
      <div class="row" style="margin-top:18px;justify-content:center"><button class="btn primary lg" data-action="start-life">인생 이어가기</button></div>`);
  };
})();
