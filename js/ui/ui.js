/* UI core: real-time clock, top bar, tab groups, decision handling, rare overlay, toasts */
(function () {
  'use strict';
  const LU = window.LU;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = LU.escape;
  const UI = LU.UI = { group: 'life', tab: 'life', actions: {}, sub: {}, liveToasts: false };
  UI.$ = $;
  UI.on = (name, fn) => (UI.actions[name] = fn);

  // ---------- helpers ----------
  UI.bar = (v, max = 100, cls = '', pot) => `<div class="bar-m ${cls}" role="img" aria-label="${Math.round(v)} / ${max}"><i style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></i>${pot !== undefined ? `<span class="pot" style="left:${Math.min(100, pot / max * 100)}%"></span>` : ''}</div>`;
  UI.money = (n) => `<span class="mono ${n < 0 ? 'bad' : ''}">${LU.fmtMoney(n)}</span>`;
  UI.ageAt = (T) => Math.floor((T - LU.G.P.birthT) / 12);
  UI.rar = (r) => `<span class="rar rar-${r}">${LU.RARITY[r].name}</span>`;
  UI.btn = (label, action, data = {}, cls = '', disabled = false, title = '') => `<button type="button" class="btn sm ${cls}" data-action="${action}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} ${disabled ? 'disabled' : ''} ${title ? `title="${esc(title)}"` : ''}>${label}</button>`;
  UI.show = (id) => { ['screen-start', 'screen-page', 'screen-life'].forEach(s => { $('#' + s).hidden = s !== id; }); $('#clock').hidden = id !== 'screen-life'; window.scrollTo(0, 0); };
  UI.notify = (res) => { if (!res) return; UI.toast(res.msg, res.ok ? '' : 'bad'); UI.render(); };
  UI.toast = (text, kind = '') => {
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.textContent = text;
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), 3400);
    while ($('#toasts').children.length > 2) $('#toasts').firstChild.remove();
  };
  UI._achQ = [];
  UI.achToast = (x) => {
    UI._achQ.push(x);
    if (UI._achT) return;
    UI._achT = setTimeout(() => {
      const q = UI._achQ; UI._achQ = []; UI._achT = null;
      const t = document.createElement('div'); t.className = 'toast ach';
      t.innerHTML = q.length === 1 ? `업적 <b>${esc(q[0].name)}</b><br><span class="muted">${esc(q[0].desc)}</span>` : `업적 ${q.length}개 달성<br><span class="muted">${q.slice(0, 5).map(a => esc(a.name)).join(', ')}${q.length > 5 ? ` 외 ${q.length - 5}개` : ''}</span>`;
      $('#toasts').appendChild(t); setTimeout(() => t.remove(), 4500);
      while ($('#toasts').children.length > 2) $('#toasts').firstChild.remove();
    }, 150);
  };

  // ---------- tab groups ----------
  UI.TABS = [];
  UI.GROUPS = [
    { id: 'life', name: '인생', tabs: ['life'] },
    { id: 'grow', name: '성장', tabs: ['stats', 'edu', 'health'] },
    { id: 'work', name: '일', tabs: ['jobs', 'company'] },
    { id: 'people', name: '사람', tabs: ['rels', 'family'] },
    { id: 'money', name: '돈', tabs: ['money'] },
    { id: 'world', name: '세계', tabs: ['world', 'country', 'news'] },
    { id: 'record', name: '기록', tabs: ['timeline', 'events', 'ach', 'settings'] },
  ];
  UI.goto = (group, tab) => { const g = UI.GROUPS.find(x => x.id === group) || UI.GROUPS[0]; UI.group = g.id; UI.tab = tab && g.tabs.includes(tab) ? tab : g.tabs[0]; UI.render(); window.scrollTo(0, 0); };
  const tabName = (id) => (UI.TABS.find(t => t.id === id) || {}).name || id;

  UI.renderNav = () => {
    $('#nav').innerHTML = UI.GROUPS.map(g => `<button type="button" role="tab" aria-selected="${UI.group === g.id}" data-group="${g.id}">${g.name}</button>`).join('');
  };
  UI.renderClock = () => {
    const G = LU.G, P = G && G.P; if (!P) return;
    const age = LU.Player.ageY(P);
    const e0 = (G.birthStats && G.birthStats.e0) || 75;
    const frac = Math.min(1, ((G.T - P.birthT) / 12) / e0);
    const sp = UI.clock.speed;
    const playing = UI.clock.playing && G.status === 'alive';
    $('#clock').innerHTML = `
      <div class="clock__age" aria-label="나이"><b>${age}</b><span>세</span></div>
      <div class="clock__meta"><p>${LU.yOf(G.T)}년 ${LU.mOf(G.T)}월, ${esc(P.name)}, 1년은 약 ${Math.round(YEAR_MS / sp / 1000)}초</p>
        <div class="life-line" title="기대수명 ${e0.toFixed(0)}세 대비"><i style="transform:scaleX(${frac})"></i></div></div>
      <div class="controls">
        <button type="button" class="btn sm" data-action="clock-toggle" aria-pressed="${!playing}">${playing ? '멈춤' : '계속'}</button>
        <span class="seg" role="group" aria-label="배속">${[1, 2, 4, 8, 16].map(v => `<button type="button" class="btn sm" data-action="clock-speed" data-v="${v}" aria-pressed="${sp === v}">${v}×</button>`).join('')}</span>
        <button type="button" class="btn sm" data-action="clock-skip" aria-pressed="${UI.clock.skip}">다음 결정까지</button>
        <button type="button" class="btn sm" data-action="clock-auto" aria-pressed="${UI.clock.auto}" title="결정이 나오면 성향에 맞는 선택을 대신 고른다">자동 결정</button>
      </div>`;
  };
  UI.renderMain = () => {
    const g = UI.GROUPS.find(x => x.id === UI.group) || UI.GROUPS[0];
    const t = UI.TABS.find(x => x.id === UI.tab) || UI.TABS.find(x => x.id === g.tabs[0]);
    let html;
    try { html = t.render(); } catch (e) { console.error(e); html = `<div class="sheet bad">화면을 그리는 중 오류: ${esc(e.message)}</div>`; }
    const sub = g.tabs.length > 1 ? `<div class="pill-tabs" role="tablist">${g.tabs.map(id => `<button type="button" role="tab" class="${id === UI.tab ? 'on' : ''}" aria-selected="${id === UI.tab}" data-tab="${id}">${tabName(id)}</button>`).join('')}</div>` : '';
    $('#main').innerHTML = sub + html;
    if (t.after) t.after();
  };
  UI.render = () => { if (!LU.G || !LU.G.P) return; UI.renderClock(); UI.renderNav(); UI.renderMain(); };
  UI.refresh = UI.render;
  const busy = () => { const a = document.activeElement; return a && $('#main').contains(a) && (a.tagName === 'INPUT' || a.tagName === 'SELECT'); };

  // ---------- real-time clock ----------
  const YEAR_MS = 40000; // at 1x one year lasts about 40 seconds
  UI.clock = { playing: false, speed: 1, skip: false, auto: false, acc: 0, last: 0, raf: 0 };
  UI.YEAR_MS = YEAR_MS;
  const frame = (ts) => {
    const c = UI.clock; const G = LU.G;
    c.raf = requestAnimationFrame(frame);
    const dt = c.last ? Math.min(250, ts - c.last) : 0; c.last = ts;
    if (!G || !G.P || G.status !== 'alive' || !c.playing || G.pending || document.hidden) return;
    let ticks = 0;
    if (c.skip) ticks = 12;
    else { c.acc += dt * c.speed; const month = YEAR_MS / 12; while (c.acc >= month && ticks < 24) { c.acc -= month; ticks++; } }
    if (!ticks) return;
    let lastYear = LU.yOf(G.T);
    for (let i = 0; i < ticks; i++) {
      try { LU.Game.tick(); } catch (e) { console.error(e); UI.toast('시뮬레이션 오류: ' + e.message, 'bad'); c.playing = false; break; }
      if (G.pending || G.status !== 'alive') break;
    }
    if (G.status !== 'alive') { c.playing = false; c.skip = false; LU.save(); UI.Pages.death(); return; }
    if (G.pending) { c.skip = false; UI.onDecision(); return; }
    UI.renderClock();
    if (UI.group === 'life' && !busy()) UI.renderMain();
    else if (LU.yOf(G.T) !== lastYear && !busy() && UI.tab !== 'settings') UI.renderMain();
  };
  UI.startClock = () => { if (!UI.clock.raf) UI.clock.raf = requestAnimationFrame(frame); };
  UI.on('clock-toggle', () => { UI.clock.playing = !UI.clock.playing; UI.clock.acc = 0; UI.renderClock(); });
  UI.on('clock-speed', (d) => { UI.clock.speed = Number(d.v); UI.clock.playing = true; UI.clock.skip = false; UI.renderClock(); });
  UI.on('clock-skip', () => { UI.clock.skip = !UI.clock.skip; if (UI.clock.skip) UI.clock.playing = true; UI.renderClock(); });
  UI.on('clock-auto', () => { UI.clock.auto = !UI.clock.auto; UI.renderClock(); if (UI.clock.auto && LU.G.pending) UI.onDecision(); });

  // ---------- decisions ----------
  UI.decision = null; // {result} after a choice, until the player continues
  UI.onDecision = () => {
    const v = LU.Events.view();
    if (!v) { UI.render(); return; }
    if (v.rank >= 4 && LU.settings.rareFx && !LU.G.pending.overlayShown) { LU.G.pending.overlayShown = true; UI.rareOverlay(v); return; }
    if (UI.clock.auto) {
      const best = v.choices.filter(c => c.ok).sort((a, b) => (b.odds ?? 0.6) - (a.odds ?? 0.6))[0] || v.choices[0];
      setTimeout(() => { if (!LU.G.pending) return; const res = LU.Events.choose(best.i); UI.decision = null; if (res) LU.logEvent(`자동 결정: ${v.title}, "${best.text}"`, 'auto'); if (LU.settings.autosave) LU.save(); UI.render(); }, 500);
      UI.goto('life'); return;
    }
    UI.goto('life');
  };
  UI.choose = (i) => {
    let res;
    const view = LU.Events.view();
    try { res = LU.Events.choose(i); } catch (e) { console.error(e); res = { result: '오류: ' + e.message, changes: [] }; LU.G.pending = null; }
    if (!res) return;
    UI.decision = { title: view ? view.title : '', res };
    if (LU.settings.autosave) LU.save();
    UI.render();
    const b = $('#ev-continue'); if (b) b.focus();
  };
  UI.afterDecision = () => {
    UI.decision = null;
    if (LU.G.pending) { UI.onDecision(); return; }
    UI.render();
  };
  UI.rareOverlay = (v) => {
    const el = document.createElement('div');
    el.id = 'rare-overlay'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.tabIndex = 0;
    el.innerHTML = `<div class="ro-tier">${esc(v.rarityName)} 등급의 사건</div>
      <div class="ro-title">${esc(v.title)}</div>
      ${v.prob ? `<div class="ro-odds">${LU.fmtOdds(v.prob)}</div><div class="ro-note">실제 설정 확률, 매달 판정. 평생 기준으로는 약 ${LU.fmtOdds(v.lifetime)}</div>` : '<div class="ro-odds">극히 드문 운명</div>'}
      <div class="ro-note">${v.seenAll ? `모든 인생을 통틀어 ${v.seenAll + 1}번째 기록` : '모든 인생을 통틀어 첫 기록'}</div>
      <div class="ro-tap">눌러서 계속</div>`;
    document.body.appendChild(el); el.focus();
    const go = () => { el.remove(); UI.onDecision(); };
    el.addEventListener('click', go); el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  };

  // ---------- delegation ----------
  document.addEventListener('click', (e) => {
    const gr = e.target.closest('[data-group]');
    if (gr) { UI.goto(gr.dataset.group); return; }
    const tb = e.target.closest('[data-tab]');
    if (tb) { UI.tab = tb.dataset.tab; UI.render(); return; }
    const ch = e.target.closest('[data-choice]');
    if (ch) { UI.choose(Number(ch.dataset.choice)); return; }
    const a = e.target.closest('[data-action]');
    if (a && UI.actions[a.dataset.action]) { e.preventDefault(); try { UI.actions[a.dataset.action](a.dataset, a, e); } catch (err) { console.error(err); UI.toast('오류: ' + err.message, 'bad'); } }
  });
  document.addEventListener('change', (e) => {
    const a = e.target.closest('[data-change]');
    if (a && UI.actions[a.dataset.change]) UI.actions[a.dataset.change](a.dataset, a, e);
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if ($('#screen-life').hidden || !LU.G) return;
    if (LU.G.pending && !UI.decision) { const n = Number(e.key); if (n >= 1 && n <= 9) { const b = document.querySelectorAll('[data-choice]')[n - 1]; if (b && !b.disabled) b.click(); } return; }
    if (UI.decision && e.key === 'Enter') { UI.afterDecision(); return; }
    if (e.key === ' ' && e.target === document.body) { e.preventDefault(); UI.actions['clock-toggle'](); }
  });
  UI.on('ev-continue', () => UI.afterDecision());
  UI.on('home', () => { UI.clock.playing = false; if (LU.G && LU.G.P && LU.G.status === 'alive') LU.save(); UI.Pages.title(); });
})();
