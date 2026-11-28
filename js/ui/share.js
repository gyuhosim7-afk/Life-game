/* 함께 나눈 삶: finished lives shared with other players.
   Uses the claude.ai artifact database when the page runs there; elsewhere it falls back to copying a text card. */
(function () {
  'use strict';
  const LU = window.LU, UI = LU.UI;
  const esc = LU.escape, $ = UI.$;
  LU.SHARE_URL = 'https://claude.ai/artifact/PuDdf7Rz56tNbfRzuPfxir';
  const S = LU.Share = { db: null, uid: null, ready: false, posts: [], mine: null, myRemember: {}, counts: {}, state: 'loading', canWrite: true };

  const keyOf = (uid, t) => `${uid.slice(0, 12)}-${t}`;
  S.summary = (rec) => {
    const jobs = rec.jobs.length ? `${rec.jobs.map(j => j.n).slice(-2).join(', ')}(으)로 일했다` : '일한 적은 없다';
    const edu = rec.edu.degrees.length ? `${rec.edu.degrees.slice(-1)[0]}까지 공부했고, ` : '';
    return `${rec.birth.country} ${rec.birth.city}의 ${rec.birth.cls} 가정에서 태어났다. ${edu}${jobs}. ${rec.family.spouse ? '배우자와 함께했고, ' : ''}${rec.family.kids.length ? `자녀 ${rec.family.kids.length}명을 두었다. ` : ''}${rec.death.age}세에 ${rec.death.cause}(으)로 세상을 떠났다.`;
  };
  S.textCard = (rec, quote) => `[인생 우주] ${rec.name} (${LU.yOf(rec.birth.T)}~${LU.yOf(rec.death.T)}, ${rec.death.age}세)\n${rec.type}, 등급 ${rec.grade}\n${S.summary(rec)}${quote ? `\n"${quote}"` : ''}`;

  S.init = async () => {
    if (!window.claude || typeof window.claude.use !== 'function') { S.state = 'offline'; S.render(); return; }
    const timer = setTimeout(() => { if (S.state === 'loading') { S.state = 'slow'; S.render(); } }, 10000);
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db) { clearTimeout(timer); S.state = 'offline'; S.render(); return; }
      S.db = db;
      S.uid = user ? await user.id() : null;
      if (user && typeof user.can === 'function') { const c = await user.can('data.write'); if (c === false) S.canWrite = false; }
      db.collection('lives').orderBy('updatedAt', 'desc').limit(80).onSnapshot((snap) => {
        clearTimeout(timer);
        const all = [];
        snap.docs.forEach(d => { const b = d.data() || {}; (Array.isArray(b.posts) ? b.posts : []).forEach(p => all.push(p)); if (d.id === S.uid) S.mine = b; });
        S.posts = all.filter(p => p && p.key && p.name).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 60);
        S.state = 'ready'; S.render();
      }, () => { clearTimeout(timer); S.state = 'error'; S.render(); });
      db.collection('remember').limit(1000).onSnapshot((snap) => {
        const counts = {};
        snap.docs.forEach(d => { const ids = (d.data() || {}).ids || {}; Object.keys(ids).forEach(k => (counts[k] = (counts[k] || 0) + 1)); if (d.id === S.uid) S.myRemember = Object.assign({}, ids); });
        S.counts = counts; S.render();
      }, () => {});
    } catch (e) { clearTimeout(timer); S.state = 'error'; S.render(); }
  };

  S.post = async (rec, quote) => {
    if (!S.db || !S.uid) return { ok: false, msg: '지금은 나눌 수 없다. claude.ai에 로그인한 상태로 온라인 버전에서 열어야 한다.' };
    quote = String(quote || '').trim().slice(0, 120);
    const at = Date.now();
    const post = {
      key: keyOf(S.uid, at), at, name: String(rec.name).slice(0, 40), country: rec.birth.country, gender: rec.gender === 'M' ? '남성' : '여성',
      born: LU.yOf(rec.birth.T), died: LU.yOf(rec.death.T), age: rec.death.age, type: rec.type, grade: rec.grade, summary: S.summary(rec).slice(0, 400), quote,
    };
    const prev = (S.mine && Array.isArray(S.mine.posts)) ? S.mine.posts : [];
    try { await S.db.doc('lives/' + S.uid).set({ updatedAt: at, posts: [post].concat(prev).slice(0, 12) }); rec.sharedKey = post.key; return { ok: true, msg: '삶을 나눴다. 다른 사람들이 볼 수 있다.' }; }
    catch (e) { if (e && e.code === 'invalid_argument') S.canWrite = false; return { ok: false, msg: e && e.code === 'quota_exceeded' ? '저장 공간이 가득 찼다.' : '나누지 못했다. 이 페이지에 글을 쓸 권한이 없을 수 있다.' }; }
  };
  S.remember = async (key) => {
    if (!S.db || !S.uid) return;
    const ids = Object.assign({}, S.myRemember);
    if (ids[key]) delete ids[key]; else ids[key] = Date.now();
    S.myRemember = ids; S.render();
    try { await S.db.doc('remember/' + S.uid).set({ ids }); } catch (e) { UI.toast('기억하지 못했다. 쓰기 권한이 없을 수 있다.', 'bad'); }
  };
  S.report = async (key) => {
    if (!S.db || !S.uid) return;
    try { const ref = S.db.doc('reports/' + S.uid); const cur = await ref.get(); const ids = Object.assign({}, cur.exists ? (cur.data().ids || {}) : {}); ids[key] = Date.now(); await ref.set({ ids }); UI.toast('신고했다. 관리자가 확인한다.'); }
    catch (e) { UI.toast('신고하지 못했다.', 'bad'); }
  };

  // ---------- rendering ----------
  const card = (p) => {
    const n = S.counts[p.key] || 0, mine = !!S.myRemember[p.key];
    return `<article class="life-card"><h3>${esc(p.name)}</h3>
      <p class="life-card__meta">${esc(p.country)}, ${esc(p.gender)}, <span class="mono">${esc(p.born)}~${esc(p.died)}</span>, ${esc(p.age)}세</p>
      <p class="life-card__type">${esc(p.type)} <span class="mono">${esc(p.grade)}</span></p>
      <p class="life-card__sum">${esc(p.summary)}</p>
      ${p.quote ? `<blockquote>${esc(p.quote)}</blockquote>` : ''}
      <div class="row life-card__acts"><button type="button" class="btn sm ${mine ? 'active' : ''}" data-action="share-remember" data-k="${esc(p.key)}" ${S.uid ? '' : 'disabled'}>기억해요</button><span class="small muted">${n ? `${n}명이 이 삶을 기억한다` : '아직 기억한 사람이 없다'}</span><button type="button" class="btn sm right" data-action="share-report" data-k="${esc(p.key)}" ${S.uid ? '' : 'disabled'}>신고</button></div></article>`;
  };
  S.feedHtml = (limit = 9) => {
    if (S.state === 'offline') return `<div class="share-go"><p>다른 사람들이 나눈 삶을 보고, 내 삶을 올리고, "기억해요"를 누르려면 공유 버전으로 가자. 그곳에서 태어나 인생을 마치면 바로 올릴 수 있다.</p>
      <p class="row"><a class="btn primary" href="${LU.SHARE_URL}" target="_blank" rel="noopener">공유 버전 열기</a><span class="mono small share-go__url">${LU.SHARE_URL.replace('https://', '')}</span></p>
      <p class="tiny muted">claude.ai에 로그인해야 올리고 기억할 수 있다. 보기만 할 때도 로그인이 필요할 수 있다.</p></div>`;
    if (S.state === 'loading') return '<p class="empty">나눈 삶을 불러오는 중이다.</p>';
    if (S.state === 'slow') return '<p class="empty">나눈 삶을 아직 불러오지 못했다. 연결을 확인하자.</p>';
    if (S.state === 'error') return '<p class="empty">나눈 삶을 불러오지 못했다.</p>';
    if (!S.posts.length) return '<p class="empty">아직 나눈 삶이 없다. 한 번의 인생을 마치면 첫 번째로 나눌 수 있다.</p>';
    return `<div class="life-cards">${S.posts.slice(0, limit).map(card).join('')}</div>`;
  };
  S.render = () => {
    document.querySelectorAll('[data-share-feed]').forEach(el => { el.innerHTML = S.feedHtml(Number(el.dataset.limit) || 9); });
    const online = !!S.db;
    const btn = $('#share-post'); if (btn) btn.hidden = !online;
    const go = $('#share-go-btn'); if (go) go.hidden = online || S.state === 'loading';
    document.querySelectorAll('[data-share-link]').forEach(a => { a.hidden = online; });
  };
  S.formHtml = (rec) => `<section class="card" style="margin-top:14px"><h3>이 삶을 나누기</h3>
      <p class="small muted">이름, 나라, 생애 요약과 남기는 한마디가 다른 사람에게 보인다. 실제 이름이나 연락처는 적지 말자.</p>
      ${S.db ? '' : '<p class="small warn" style="margin-top:6px">이 사이트의 인생은 이 브라우저에만 저장돼 공유 버전으로 옮길 수 없다. 글로 복사해 나누거나, 공유 버전에서 새 인생을 살면 끝날 때 바로 올릴 수 있다.</p>'}
      <label class="col small" for="share-quote" style="align-items:stretch;margin-top:8px">한마디 (120자까지)<input id="share-quote" maxlength="120" autocomplete="off" placeholder="예: 건강 관리가 제일 중요했다"></label>
      <div class="row" style="margin-top:10px"><button type="button" class="btn primary" id="share-post" data-action="share-post" ${rec.sharedKey ? 'disabled' : ''}>${rec.sharedKey ? '이미 나눴다' : '함께 나눈 삶에 올리기'}</button><a class="btn primary" id="share-go-btn" href="${LU.SHARE_URL}" target="_blank" rel="noopener" hidden>공유 버전 열기</a><button type="button" class="btn" data-action="share-copy">기록을 글로 복사</button></div>
      <pre class="share-text" id="share-text" hidden></pre></section>`;

  UI.on('share-remember', (d) => S.remember(d.k));
  UI.on('share-report', (d) => S.report(d.k));
  UI.on('share-post', async () => {
    const rec = LU.G && LU.G.lastRecord; if (!rec) return;
    const r = await S.post(rec, ($('#share-quote') || {}).value);
    UI.toast(r.msg, r.ok ? '' : 'bad');
    if (r.ok) { LU.save(); const b = $('#share-post'); if (b) { b.disabled = true; b.textContent = '이미 나눴다'; } }
  });
  UI.on('share-copy', async () => {
    const rec = LU.G && LU.G.lastRecord; if (!rec) return;
    const text = S.textCard(rec, ($('#share-quote') || {}).value);
    try { await navigator.clipboard.writeText(text); UI.toast('기록을 복사했다. 원하는 곳에 붙여 넣자.'); }
    catch (e) { const pre = $('#share-text'); pre.textContent = text; pre.hidden = false; const r = document.createRange(); r.selectNodeContents(pre); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); UI.toast('복사가 막혀 있어 글을 선택해 두었다.'); }
  });
})();
