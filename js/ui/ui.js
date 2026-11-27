/* UI core: screens, header, navigation, time loop, event modal, rare overlay, toasts */
(function () {
  'use strict';
  const LU = window.LU;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = LU.escape;
  const UI = LU.UI = { tab: 'life', running: false, auto: false, remaining: 0, liveToasts: false, actions: {}, sub: {} };
  UI.$ = $;
  UI.on = (name, fn) => (UI.actions[name] = fn);

  // ---------- helpers ----------
  UI.bar = (v, max = 100, cls = '', pot) => `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></i>${pot !== undefined ? `<span class="pot" style="left:${Math.min(100, pot / max * 100)}%"></span>` : ''}</div>`;
  UI.money = (n) => `<span class="${n < 0 ? 'bad' : ''}">${LU.fmtMoney(n)}</span>`;
  UI.date = (T) => LU.fmtDate(T);
  UI.ageAt = (T) => Math.floor((T - LU.G.P.birthT) / 12);
  UI.rar = (r) => `<span class="rar rar-${r}">${LU.RARITY[r].name}</span>`;
  UI.btn = (label, action, data = {}, cls = '', disabled = false, title = '') => `<button class="btn sm ${cls}" data-action="${action}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} ${disabled ? 'disabled' : ''} ${title ? `title="${esc(title)}"` : ''}>${label}</button>`;
  UI.show = (id) => { ['title-screen', 'page-screen', 'game-screen'].forEach(s => $('#' + s).classList.toggle('hidden', s !== id)); window.scrollTo(0, 0); };
  UI.notify = (res) => { if (!res) return; UI.toast(res.msg, !res.ok ? 'bad' : ''); UI.render(); };

  UI.toast = (text, kind = '') => {
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.innerHTML = kind === 'bad' ? `<span class="bad">${esc(text)}</span>` : esc(text);
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), kind === 'ach' ? 4200 : 3200);
    while ($('#toasts').children.length > 5) $('#toasts').firstChild.remove();
  };
  UI._achQ = [];
  UI.achToast = (x) => {
    UI._achQ.push(x);
    if (UI._achT) return;
    UI._achT = setTimeout(() => {
      const q = UI._achQ; UI._achQ = []; UI._achT = null;
      const t = document.createElement('div');
      t.className = 'toast ach';
      if (q.length <= 2) {
        q.forEach(a => { const e = t.cloneNode(); e.innerHTML = `<b>업적 달성</b> · <span class="gr-${a.grade}">${LU.ACH_GRADES[a.grade].name}</span><br>${esc(a.name)} <span class="muted small">— ${esc(a.desc)}</span>`; $('#toasts').appendChild(e); setTimeout(() => e.remove(), 4500); });
      } else {
        t.innerHTML = `<b>업적 ${q.length}개 달성</b><br>${q.slice(0, 6).map(a => `<span class="gr-${a.grade}">${esc(a.name)}</span>`).join(', ')}${q.length > 6 ? ` 외 ${q.length - 6}개` : ''}`;
        $('#toasts').appendChild(t); setTimeout(() => t.remove(), 5000);
      }
      while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
    }, 120);
  };

  // ---------- header / nav / side ----------
  UI.TABS = [];
  UI.renderTop = () => {
    const G = LU.G, P = G.P; if (!P) return;
    const C = G.world.countries[P.country];
    const age = LU.Player.ageY(P);
    const job = P.job ? `${LU.JOB[P.job.id].name} · ${LU.JOB_LEVELS[P.job.level]}` : P.edu.enrolled ? LU.EDU_PROGRAMS[P.edu.enrolled.type].name + (P.edu.enrolled.paused ? '(휴학)' : '') : P.retired ? '은퇴' : age < 6 ? '영유아' : '무직';
    const hb = (v) => v > 65 ? 'good' : v > 35 ? 'warn' : 'bad';
    $('#topbar').innerHTML = `
      <div class="who">${esc(P.name)} <span class="muted small">${P.gender === 'M' ? '' : ''} ${age}세</span></div>
      <div class="stat"><b>${esc(C ? C.name : '?')}</b><span>${esc(P.city)}</span></div>
      <div class="stat"><b>${esc(job)}</b><span>직업</span></div>
      <div class="stat"><b>${LU.fmtMoney(LU.Fin.netWorth(P))}</b><span>순자산</span></div>
      <div class="stat" style="min-width:90px"><b class="${hb(P.hp.body)}">${Math.round(P.hp.body)}</b><span>건강 ${UI.bar(P.hp.body, 100, hb(P.hp.body))}</span></div>
      <div class="stat" style="min-width:90px"><b>${Math.round(P.happy)}</b><span>행복 ${UI.bar(P.happy, 100, hb(P.happy))}</span></div>
      <div class="stat"><b>${Math.round(P.fame)}</b><span>명성</span></div>
      <div class="stat"><b>${Math.round(P.impact)}</b><span>영향력</span></div>
      <div class="stat"><b><span class="apdots">${Array.from({ length: 12 }, (_, i) => `<i class="${i < P.ap ? 'on' : ''}"></i>`).join('')}</span></b><span>행동력 ${P.ap}/12</span></div>
      <button class="btn sm right" data-action="toggle-side" title="세계 뉴스 패널">뉴스</button>`;
    $('#tb-date').textContent = `${LU.fmtDate(G.T)}`;
  };
  UI.renderNav = () => {
    $('#nav').innerHTML = UI.TABS.map(t => `<button class="${UI.tab === t.id ? 'on' : ''}" data-tab="${t.id}"><span class="ico">${t.ico}</span>${t.name}</button>`).join('');
  };
  UI.renderSide = () => {
    const G = LU.G, W = G.world;
    const news = W.news.slice(0, 14).map(n => `<div class="feed-item ${n.player ? 'player' : ''}"><div class="d">${LU.fmtDate(n.T)} · ${esc(n.cat)}</div>${esc(n.text)}</div>`).join('');
    const log = G.eventLog.slice(-10).reverse().map(e => `<div class="feed-item"><div class="d">${LU.fmtDate(e.T)}${e.rarity && e.rarity !== 'common' ? ' · ' + LU.RARITY[e.rarity].name : ''}</div><b>${esc(e.title || '')}</b>${e.result ? `<div class="muted">${esc(e.result).slice(0, 120)}</div>` : e.text && !e.minor ? `<div class="muted">${esc(String(e.text)).slice(0, 100)}</div>` : ''}</div>`).join('');
    const eco = W.eco;
    $('#side').innerHTML = `
      <div><h4>세계 경제</h4><div class="feed-item">경기: <b>${({ boom: '호황', normal: '보통', recession: '침체', crisis: '위기' })[eco.phase]}</b> · 성장 ${eco.growth.toFixed(1)}% · 물가 ${eco.inflation.toFixed(1)}% · 금리 ${eco.rate.toFixed(1)}% · 실업 ${eco.unemp.toFixed(1)}%<br>주가지수 ${eco.stock.toFixed(0)} · 부동산 ${eco.re.toFixed(0)}${W.pandemic ? `<br><span class="bad">${esc(W.pandemic.name)} 대유행 중</span>` : ''}${W.wars.length ? `<br><span class="bad">전쟁 ${W.wars.length}건 진행 중</span>` : ''}</div></div>
      <div><h4>세계 뉴스</h4>${news || '<div class="empty">아직 소식이 없다.</div>'}</div>
      <div><h4>최근 사건</h4>${log || '<div class="empty">-</div>'}</div>`;
  };
  UI.renderMain = () => {
    const t = UI.TABS.find(x => x.id === UI.tab) || UI.TABS[0];
    let html;
    try { html = t.render(); } catch (e) { console.error(e); html = `<div class="card bad">화면을 그리는 중 오류: ${esc(e.message)}</div>`; }
    const main = $('#main'); const st = main.scrollTop;
    main.innerHTML = html;
    if (UI._keepScroll) main.scrollTop = st;
    UI._keepScroll = false;
    if (t.after) t.after();
  };
  UI.render = () => {
    if (!LU.G || !LU.G.P) return;
    UI.renderTop(); UI.renderNav(); UI.renderMain(); UI.renderSide();
    $('#btn-auto').classList.toggle('active', UI.auto);
    $('#btn-stop').classList.toggle('hidden', !UI.running);
    $('#tb-running').textContent = UI.running ? (UI.auto ? '자동 진행 중…' : `진행 중… (남은 ${UI.remaining}개월)`) : '';
  };
  UI.refresh = () => { UI._keepScroll = true; UI.render(); };

  // ---------- time loop ----------
  const SPEEDS = { 1: { step: 1, delay: 140 }, 2: { step: 1, delay: 30 }, 3: { step: 3, delay: 8 }, 4: { step: 24, delay: 0 } };
  UI.run = (months) => {
    if (!LU.G || LU.G.status !== 'alive') return;
    if (LU.G.pending) { UI.showEvent(); return; }
    UI.remaining = months; UI.running = true; UI.render(); UI.loop();
  };
  UI.stopRun = () => { UI.running = false; UI.auto = false; UI.remaining = 0; };
  UI.loop = () => {
    if (!UI.running) return;
    const G = LU.G;
    const sp = SPEEDS[LU.settings.speed] || SPEEDS[2];
    const step = UI.auto ? sp.step : Math.min(UI.remaining, sp.step);
    let n = 0;
    try { n = LU.Game.advance(step); } catch (e) { console.error(e); UI.toast('시뮬레이션 오류: ' + e.message, 'bad'); UI.stopRun(); UI.render(); return; }
    if (!UI.auto) UI.remaining -= n;
    UI.renderTop();
    $('#tb-running').textContent = UI.auto ? '자동 진행 중…' : `진행 중… (남은 ${UI.remaining}개월)`;
    if (G.status !== 'alive') { UI.stopRun(); LU.save(); UI.Pages.death(); return; }
    if (G.pending) { UI.render(); UI.showEvent(); return; }
    if (!UI.auto && UI.remaining <= 0) { UI.stopRun(); UI.render(); return; }
    setTimeout(UI.loop, sp.delay);
  };

  // ---------- in-page confirmation (window.confirm is blocked inside embedded viewers) ----------
  UI.ask = (msg, onYes) => {
    const root = document.createElement('div');
    root.className = 'modal-back ask-back';
    root.innerHTML = `<div class="modal ask" role="alertdialog" aria-modal="true"><p class="ev-text"></p><div class="row" style="margin-top:16px"><button type="button" class="btn primary" data-ask="yes">계속</button><button type="button" class="btn" data-ask="no">취소</button></div></div>`;
    root.querySelector('.ev-text').textContent = msg;
    const close = () => root.remove();
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-ask]'); if (!b && e.target !== root) return; close(); if (b && b.dataset.ask === 'yes') onYes(); });
    document.body.appendChild(root);
    root.querySelector('[data-ask="yes"]').focus();
  };
  // ---------- event modal ----------
  const modalRoot = () => $('#modal-root');
  UI.closeModal = () => { modalRoot().innerHTML = ''; };
  UI.showEvent = () => {
    const v = LU.Events.view();
    if (!v) { UI.closeModal(); if (UI.running) UI.loop(); return; }
    if (v.rank >= 4 && LU.settings.rareFx && !LU.G.pending.overlayShown) { LU.G.pending.overlayShown = true; UI.rareOverlay(v); return; }
    const odds = (o) => (o === null || o === undefined ? '' : `<span class="${o > 0.65 ? 'good' : o > 0.35 ? 'warn' : 'bad'}">성공 가능성 ${Math.round(o * 100)}%</span>`);
    const probHtml = v.rank >= 2 && v.prob ? `<div class="probbox">이 사건의 실제 설정 확률: <b>${LU.fmtOdds(v.prob)}</b> <span class="muted">(월 단위 판정)</span><br>평생(80년) 기준 발생 확률 ≈ ${LU.fmtOdds(v.lifetime)}<br>${v.mode === 'cond' ? '조건부 이벤트 — 조건을 충족해야 판정 대상이 됩니다.' : '무작위 이벤트 — 매달 이 확률로 판정됩니다.'}<br>모든 인생 통틀어 발생 기록: <b>${v.seenAll}</b>회</div>` : '';
    const cond = v.condText || v.condFromTrigger;
    modalRoot().innerHTML = `
      <div class="modal-back"><div class="modal rank-${v.rank} ${v.major ? 'major' : ''}" role="dialog" aria-modal="true">
        <div class="ev-head">${UI.rar(v.rarity)}${v.major ? `<span class="badge acc">대형 사건 #${v.majorNo} · ${esc(v.major)}</span>` : ''}${v.chainTitle ? `<span class="badge">연쇄 사건 · ${v.chainStep}단계</span>` : ''}<span class="muted small right">${v.date} · ${v.age}세</span></div>
        <h2>${esc(v.title)}</h2>
        <div class="ev-text">${esc(v.text)}</div>
        ${cond ? `<div class="cond">발생 조건: ${esc(cond)}</div>` : ''}
        ${probHtml}
        <div class="choices" id="ev-choices">${v.choices.map(c => `
          <button class="choice ${c.special ? 'special' : ''}" data-choice="${c.i}" ${c.ok ? '' : 'disabled'}>
            <span>${c.trait ? `<span class="badge acc">${esc(c.trait)}</span> ` : ''}${esc(c.text)}</span>
            <span class="meta">${c.hint ? esc(c.hint) : ''}${odds(c.odds)}${c.recommended ? '<span class="rec">지금까지의 당신에게 어울리는 선택</span>' : ''}${!c.ok ? `<span class="bad">${esc(c.why)}</span>` : ''}</span>
          </button>`).join('')}</div>
        <div id="ev-result"></div>
      </div></div>`;
    modalRoot().querySelectorAll('[data-choice]').forEach(b => b.addEventListener('click', () => UI.chooseEvent(Number(b.dataset.choice))));
  };
  UI.chooseEvent = (i) => {
    let res;
    try { res = LU.Events.choose(i); } catch (e) { console.error(e); res = { result: '오류: ' + e.message, changes: [] }; LU.G.pending = null; }
    if (!res) return;
    const chg = (res.changes || []).map(s => `<span class="chg ${/\+/.test(s) ? 'up' : /-/.test(s) ? 'down' : ''}">${esc(s)}</span>`).join('');
    $('#ev-choices').innerHTML = '';
    $('#ev-result').innerHTML = `<div class="result-box">${res.success === true ? '<span class="badge good">성공</span> ' : res.success === false ? '<span class="badge bad">실패</span> ' : ''}${esc(res.result)}
      ${chg ? `<div class="changes">${chg}</div>` : ''}
      ${res.nextInfo ? `<div class="small muted" style="margin-top:8px">${esc(res.nextInfo)}</div>` : ''}</div>
      <div class="row" style="margin-top:12px"><button class="btn primary right" id="ev-continue">계속</button></div>`;
    $('#ev-continue').addEventListener('click', UI.afterEvent);
    $('#ev-continue').focus();
    if (LU.settings.autosave) LU.save();
  };
  UI.afterEvent = () => {
    UI.closeModal();
    const G = LU.G;
    if (G.pending) { UI.showEvent(); return; }
    if (UI.running) { UI.render(); setTimeout(UI.loop, 10); } else UI.render();
  };
  UI.rareOverlay = (v) => {
    const el = document.createElement('div');
    el.id = 'rare-overlay';
    el.innerHTML = `<div class="ring"></div>
      <div class="ro-tier">${esc(v.rarityName)} 등급 사건 발생</div>
      <div class="ro-title">${esc(v.title)}</div>
      ${v.prob ? `<div class="ro-odds">${LU.fmtOdds(v.prob)}</div><div class="ro-note">이 사건의 실제 설정 확률 (월 단위) · 평생 기준 ≈ ${LU.fmtOdds(v.lifetime)}</div>` : '<div class="ro-odds">극히 희귀한 운명</div>'}
      <div class="ro-note">${v.seenAll ? `모든 인생 통틀어 ${v.seenAll}번째 기록` : '모든 인생을 통틀어 최초의 기록'}</div>
      <div class="ro-tap">화면을 눌러 계속</div>`;
    document.body.appendChild(el);
    el.addEventListener('click', () => { el.remove(); UI.showEvent(); });
  };

  // ---------- global click delegation ----------
  document.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) { UI.tab = tab.dataset.tab; UI.render(); $('#main').scrollTop = 0; return; }
    const adv = e.target.closest('[data-adv]');
    if (adv) { UI.auto = false; UI.run(Number(adv.dataset.adv)); return; }
    const a = e.target.closest('[data-action]');
    if (a && UI.actions[a.dataset.action]) { e.preventDefault(); try { UI.actions[a.dataset.action](a.dataset, a, e); } catch (err) { console.error(err); UI.toast('오류: ' + err.message, 'bad'); } }
  });
  document.addEventListener('change', (e) => {
    const a = e.target.closest('[data-change]');
    if (a && UI.actions[a.dataset.change]) UI.actions[a.dataset.change](a.dataset, a, e);
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if ($('#game-screen').classList.contains('hidden')) return;
    if (LU.G && LU.G.pending) {
      const n = Number(e.key);
      if (n >= 1 && n <= 9) { const b = document.querySelectorAll('#ev-choices [data-choice]:not([disabled])')[n - 1]; if (b) b.click(); }
      if (e.key === 'Enter' && $('#ev-continue')) $('#ev-continue').click();
      return;
    }
    if (e.key === 'Enter' && $('#ev-continue')) { $('#ev-continue').click(); return; }
    if (e.key === ' ') { e.preventDefault(); if (UI.running) { UI.stopRun(); UI.render(); } else UI.run(12); }
  });

  UI.on('adv-custom', () => { const n = Math.max(1, Math.min(1200, Number($('#adv-custom').value) || 1)); UI.auto = false; UI.run(n); });
  UI.on('adv-auto', () => { if (UI.auto) { UI.stopRun(); UI.render(); return; } UI.auto = true; UI.run(Infinity); });
  UI.on('adv-stop', () => { UI.stopRun(); UI.render(); });
  UI.on('toggle-side', () => { $('#side').classList.toggle('mobile-show'); });
})();
