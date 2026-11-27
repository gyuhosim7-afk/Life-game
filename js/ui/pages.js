/* Full screens: start, birth record, death record, archive. One game is one life. */
(function () {
  'use strict';
  const LU = window.LU, UI = LU.UI;
  const esc = LU.escape, $ = UI.$;
  const Pages = UI.Pages = {};
  const page = (html) => { $('#page-content').innerHTML = html; UI.show('screen-page'); };
  const quintile = (cls) => Math.min(5, cls + 1);

  Pages.title = () => {
    UI.show('screen-start');
    $('#btn-continue').hidden = !LU.hasSave();
    const sel = $('#opt-country');
    if (sel.options.length <= 1) LU.COUNTRY_DEFS.slice().sort((a, b) => a.name.localeCompare(b.name, 'ko')).forEach(d => { const o = document.createElement('option'); o.value = d.id; o.textContent = d.name; sel.appendChild(o); });
  };

  Pages.birth = () => {
    const G = LU.G, P = G.P, W = G.world, C = W.countries[P.country];
    const y = LU.yOf(P.birthT);
    const parents = P.rels.filter(r => r.type === 'parent' && r.status !== 'absent');
    const sibs = P.rels.filter(r => r.type === 'sibling' && !r.pendingBirth);
    const mom = parents.find(r => r.gender === 'F'), dad = parents.find(r => r.gender === 'M');
    const pa = (r) => (r ? Math.floor((G.T - r.birthT) / 12) : null);
    const lt = G.birthStats || LU.lifeTable(C, W, y);
    const sibTxt = sibs.length ? sibs.map(s => `${s.role.replace(/\(.*\)/, '')} ${Math.max(0, Math.floor((G.T - s.birthT) / 12))}세`).join(', ') : '없음';
    page(`<article class="record">
      <div class="record__head"><h1 style="font-size:var(--text-xl)">출생 기록</h1><span class="record__no">No. ${UI.recordNo(P)}</span></div>
      <h2 class="record__name">${esc(P.name)}</h2>
      <p class="record__lead">${y}년 ${LU.mOf(P.birthT)}월, ${esc(C.name)} ${esc(P.city)}의 ${quintile(P.household.cls)}분위 가정에서 ${P.gender === 'M' ? '남자아이' : '여자아이'}로 태어났다. ${sibs.length ? `형제자매는 ${sibs.length}명이다.` : '첫째다.'} ${esc(P.household.envName)}이다.</p>
      <dl class="record__grid">
        <div><dt>성별</dt><dd>${P.gender === 'M' ? '남성' : '여성'}</dd></div>
        <div><dt>출생 국가</dt><dd>${esc(C.name)}</dd></div>
        <div><dt>출생지</dt><dd>${esc(P.city)}${P.rural ? '' : ', 도시'}</dd></div>
        <div><dt>가정 형편</dt><dd>${quintile(P.household.cls)}분위, ${esc(P.household.clsName)}</dd></div>
        <div><dt>부모 나이</dt><dd>${mom ? `어머니 ${pa(mom)}세` : ''}${mom && dad ? ', ' : ''}${dad ? `아버지 ${pa(dad)}세` : ''}</dd></div>
        <div><dt>부모님 일</dt><dd>${parents.map(r => `${r.role} ${r.job ? LU.jobName(r.job) : '무직'}`).join(', ')}</dd></div>
        <div><dt>형제자매</dt><dd>${esc(sibTxt)}</dd></div>
        <div><dt>나라의 체제</dt><dd>${LU.REGIMES[C.regime]}</dd></div>
        <div><dt>1인당 GDP</dt><dd class="num">${LU.fmtMoney(C.gdpc)}</dd></div>
        <div><dt>기대수명</dt><dd class="num">${lt.e0.toFixed(1)}세</dd></div>
        <div><dt>5세 전 사망 확률</dt><dd class="num">${(lt.u5 * 100).toFixed(1)}%</dd></div>
        <div><dt>타고난 재능</dt><dd>${P.gifts.map(LU.statName).join(', ')}</dd></div>
      </dl>
      <p class="record__note">기대수명과 사망 확률은 이 게임의 사망 모델로 계산한 값이다. 돈은 원화로 환산해 보여준다 (1달러 ${LU.KRW.toLocaleString('ko-KR')}원). 1배속에서 1년은 약 ${Math.round(UI.YEAR_MS / 1000)}초가 걸리고, 중간에 닫아도 이 브라우저에 저장되어 이어서 살 수 있다. 한 판은 한 번의 인생이다.</p>
      <div class="record__actions"><button type="button" class="btn btn--primary btn--lg" data-action="start-life">인생 시작</button></div>
    </article>`);
    const b = $('[data-action="start-life"]'); if (b) b.focus();
  };

  Pages.death = () => {
    const rec = LU.G && LU.G.lastRecord;
    if (!rec) { Pages.title(); return; }
    Pages.record(rec, true);
  };

  Pages.record = (rec, fresh) => {
    const kids = rec.family.kids.map(k => `<div class="list-item">${esc(k.name)}, <span class="mono">${k.age}</span>세${k.alive ? '' : ', 별세'}, ${esc(k.edu)}${k.job ? `, ${esc(k.job)}` : ''}${k.inherit ? `, 상속 <span class="mono">${LU.fmtMoney(k.inherit)}</span>` : ''}</div>`).join('') || '<p class="empty">자녀 없음</p>';
    const tl = rec.timeline.map(t => `<div class="entry entry--${t.kind}"><span class="entry__age">${t.age}세</span><div><div class="entry__text">${esc(t.text)}</div>${t.note ? `<p class="entry__note"><b>자료</b> ${esc(t.note)}</p>` : ''}</div></div>`).join('');
    page(`<article>
      <div class="record__head"><span class="small muted">${fresh ? '사망 기록' : '지난 인생'}</span><span class="record__no">No. ${esc(rec.lifeNo ? String(rec.lifeNo) : '')}</span></div>
      <div class="verdict"><div>
        <h1 class="record__name">${esc(rec.name)}</h1>
        <p class="record__lead">${LU.fmtDate(rec.birth.T)} ${esc(rec.birth.country)} ${esc(rec.birth.city)}에서 태어나 ${LU.fmtDate(rec.death.T)} ${esc(rec.death.country)}에서 ${esc(rec.death.cause)}(으)로 세상을 떠났다. 향년 ${rec.death.age}세.</p>
        <p style="margin-top:var(--space-md);font:600 var(--text-xl)/1.2 var(--font-display);color:var(--color-ink)">${esc(rec.type)}</p>
        <p class="muted">${rec.subs.length ? esc(rec.subs.join(', ')) : ''}</p>
        <p style="margin-top:var(--space-sm)">${esc(rec.verdict)}</p>
      </div><div><div class="grade">${rec.grade}</div><p class="small muted" style="text-align:right">인생 점수 <span class="mono">${rec.score.toLocaleString('ko-KR')}</span></p></div></div>
      <div class="record__actions">${fresh ? '<button type="button" class="btn btn--primary btn--lg" data-action="new-life">새 인생 시작</button>' : ''}<button type="button" class="btn btn--lg" data-action="title-archive">지난 인생 모두 보기</button></div>
      <div class="grid2" style="margin-top:var(--space-xl)">
        <section class="sheet"><h2>결산</h2><dl class="facts">
          <div><dt>최종 재산</dt><dd class="mono">${LU.fmtMoney(rec.netWorth)}</dd></div><div><dt>최고 재산</dt><dd class="mono">${LU.fmtMoney(rec.peak)}</dd></div>
          <div><dt>마지막 직업</dt><dd>${esc(rec.finalJob)}</dd></div><div><dt>학력</dt><dd>${esc(rec.edu.level)}${rec.edu.degrees.length ? `, ${rec.edu.degrees.map(esc).join(', ')}` : ''}</dd></div>
          <div><dt>출신 가정</dt><dd>${esc(rec.birth.cls)}, ${esc(rec.birth.env)}</dd></div><div><dt>평균 행복</dt><dd class="mono">${rec.happyAvg}</dd></div>
          <div><dt>명성</dt><dd class="mono">${rec.fame}</dd></div><div><dt>세계 영향력</dt><dd class="mono">${rec.impact}</dd></div>
          <div><dt>구한 사람</dt><dd class="mono">${rec.rescues}명</dd></div><div><dt>가본 나라</dt><dd class="mono">${rec.visited}개국</dd></div>
          <div><dt>업적</dt><dd>${rec.ach.length}개, <span class="mono">${rec.achPts}</span>점</dd></div></dl></section>
        <section class="sheet"><h2>가족과 사람</h2><dl class="facts">
          <div><dt>배우자</dt><dd>${esc(rec.family.spouse || '없음')}</dd></div><div><dt>결혼, 이혼</dt><dd>${rec.family.marriages}번, ${rec.family.divorces}번</dd></div>
          <div><dt>손주</dt><dd>${rec.family.grandkids}명</dd></div><div><dt>알던 사람</dt><dd>${rec.rels.total}명</dd></div>
          ${rec.rels.famous.length ? `<div><dt>유명 인물</dt><dd>${rec.rels.famous.map(esc).join(', ')}</dd></div>` : ''}</dl><h4>자녀</h4>${kids}</section>
        <section class="sheet"><h2>일</h2>${rec.jobs.map(j => `<div class="list-item">${esc(j.n)}, ${esc(j.lv)}, <span class="mono">${j.y}</span>년</div>`).join('') || '<p class="empty">일한 적 없음</p>'}</section>
        <section class="sheet"><h2>겪은 큰 사건 <span class="muted">${rec.majorCount}종</span></h2><p>${rec.major.map(esc).join(', ') || '없음'}</p>
          <h4>희귀한 일</h4>${rec.rare.map(r => `<div class="list-item">${esc(r.title)}, ${r.age}세 <span class="muted">(${esc(r.rarity)}${r.p ? `, ${LU.fmtOdds(r.p)}` : ''})</span></div>`).join('') || '<p class="empty">없음</p>'}</section>
        <section class="sheet"><h2>남긴 것</h2><p>${[['발견', rec.discoveries], ['발명', rec.inventions], ['수상', rec.prizes], ['작품', rec.works], ['기록', rec.records]].filter(([, a]) => a.length).map(([n, a]) => `${n}: ${a.map(esc).join(', ')}`).join('<br>') || '특별히 남긴 기록은 없다.'}</p>
          <h4>세계사에 남은 이름</h4>${rec.history.map(h => `<div class="list-item"><span class="mono muted">${LU.yOf(h.T)}</span> ${esc(h.text)}</div>`).join('') || '<p class="empty">세계사에 기록되지 않았다.</p>'}</section>
        <section class="sheet"><h2>세상을 떠날 때의 세계</h2><dl class="facts"><div><dt>연도</dt><dd class="mono">${rec.world.year}</dd></div><div><dt>나라 수</dt><dd class="mono">${rec.world.countries}</dd></div><div><dt>전쟁</dt><dd class="mono">${rec.world.wars}건</dd></div><div><dt>강대국</dt><dd>${rec.world.top.map(esc).join(', ')}</dd></div></dl></section>
      </div>
      <section class="sheet" style="margin-top:var(--space-lg)"><h2>인생 기록</h2><div class="feed">${tl}</div></section>
    </article>`);
  };

  Pages.archive = () => {
    const arch = LU.getArchive(); const meta = LU.getMeta();
    page(`<div class="record__head"><h1 style="font-size:var(--text-2xl)">지난 인생</h1><span class="small muted">${meta.lives}번의 인생, 합계 ${meta.totalYears}년</span></div>
      <div class="row" style="margin:var(--space-md) 0"><button type="button" class="btn" data-action="archive-back">돌아가기</button></div>
      ${arch.length ? `<div class="sheet"><table class="tbl"><thead><tr><th>이름</th><th>생애</th><th>인생 유형</th><th>재산</th><th>등급</th><th></th></tr></thead><tbody>${arch.map((r, i) => `<tr><td>${esc(r.name)}<br><span class="muted">${esc(r.birth.country)}</span></td><td class="mono">${LU.yOf(r.birth.T)}~${LU.yOf(r.death.T)} (${r.death.age}세)</td><td>${esc(r.type)}</td><td class="mono">${LU.fmtMoney(r.netWorth)}</td><td class="mono">${r.grade}</td><td><button type="button" class="btn sm" data-action="view-rec" data-i="${i}">보기</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">아직 끝난 인생이 없다.</p>'}`);
  };

  UI.applyTheme = () => { document.documentElement.dataset.theme = 'light'; };
  UI.startGame = () => { UI.group = 'life'; UI.tab = 'life'; UI.decision = null; UI.show('screen-life'); UI.render(); UI.startClock(); if (LU.G.pending) UI.onDecision(); };

  UI.on('title-new', () => {
    const name = $('#opt-name').value.trim(); const gender = $('#opt-gender').value; const year = Number($('#opt-year').value) || null; const country = $('#opt-country').value || null;
    if (LU.hasSave() && !confirm('살고 있는 인생이 있습니다. 새로 태어나면 지금 인생은 기록 없이 사라집니다. 계속할까요?')) return;
    LU.G = null;
    LU.Game.newLife({ name: name || null, gender: gender || null, year: year && year >= 1940 && year <= 2040 ? year : null, country });
    LU.save();
    Pages.birth();
  });
  UI.on('new-life', () => { LU.store.del(LU.SAVE_KEY); LU.G = null; LU.Game.newLife({}); LU.save(); Pages.birth(); });
  UI.on('start-life', () => { LU.save(); UI.clock.playing = true; UI.clock.speed = 1; UI.startGame(); });
  UI.on('title-continue', () => { const G = LU.load(); if (!G) { UI.toast('저장된 인생이 없습니다.', 'bad'); return; } if (G.status !== 'alive') { Pages.death(); return; } UI.clock.playing = false; UI.startGame(); UI.toast('멈춘 상태로 이어서 시작한다. 계속을 누르면 시간이 흐른다.'); });
  UI.on('title-archive', () => { UI.clock.playing = false; Pages.archive(); });
  UI.on('archive-back', () => { if (LU.G && LU.G.status === 'alive' && LU.G.P) UI.startGame(); else if (LU.G && LU.G.lastRecord) Pages.death(); else Pages.title(); });
  UI.on('view-rec', (d) => { const r = LU.getArchive()[Number(d.i)]; if (r) Pages.record(r, false); });
})();
