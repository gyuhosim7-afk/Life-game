/* Event engine: registry, random selection, chains (사건 연쇄), resolution */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;

  LU.RARITY = {
    common: { name: '일반', rank: 0 }, uncommon: { name: '흔치 않음', rank: 1 }, rare: { name: '희귀', rank: 2 },
    veryRare: { name: '매우 희귀', rank: 3 }, extreme: { name: '극히 희귀', rank: 4 }, legendary: { name: '전설', rank: 5 }, astronomical: { name: '천문학적 희귀', rank: 6 },
  };
  LU.EVENTS = {};
  LU.CHAINS = {};
  LU.MAJOR_TYPES = {}; // id -> name

  LU.ev = (def) => {
    if (LU.EVENTS[def.id]) console.warn('duplicate event', def.id);
    def.rarity = def.rarity || 'common';
    LU.EVENTS[def.id] = def;
    return def;
  };
  LU.evs = (arr) => arr.forEach(LU.ev);
  // chain(id, meta, stages) ; meta: {title, major, cat, rarity, start, multi}
  LU.chain = (id, meta, stages) => {
    LU.CHAINS[id] = Object.assign({ id, start: Object.keys(stages)[0] }, meta);
    if (meta.major) LU.MAJOR_TYPES[meta.major] = LU.MAJOR_TYPES[meta.major] || meta.majorName || meta.title;
    for (const [st, def] of Object.entries(stages)) {
      def.id = `${id}:${st}`; def.chain = id; def.stage = st;
      def.cat = def.cat || meta.cat || 'chain';
      def.rarity = def.rarity || meta.rarity || 'common';
      def.major = meta.major;
      if (!def.title) def.title = meta.title;
      LU.ev(def);
    }
  };

  LU.logEvent = (text, cat = 'misc') => {
    const G = LU.G; if (!G) return;
    G.eventLog.push({ T: G.T, title: text, cat, minor: true });
    if (G.eventLog.length > 1500) G.eventLog.splice(0, G.eventLog.length - 1500);
    if (LU.UI && LU.UI.toast && LU.UI.liveToasts) LU.UI.toast(text);
  };

  const Events = LU.Events = {};
  let randomList = null;
  Events.randomList = () => {
    if (!randomList) randomList = Object.values(LU.EVENTS).filter(e => !e.chain && (e.p !== undefined || e.pf));
    return randomList;
  };
  Events.lifetimeOdds = (p) => 1 - Math.pow(1 - p, 960);

  Events.startChain = (id, data = {}, delay = 0) => {
    const G = LU.G; const meta = LU.CHAINS[id];
    if (!meta || !G.P || !G.P.alive) return null;
    if (!meta.multi && G.chains.some(ch => ch.id === id)) return null;
    if (G.chains.length > 14) { // keep chains bounded: drop oldest low-priority
      const drop = G.chains.findIndex(ch => !LU.CHAINS[ch.id].major);
      if (drop >= 0) G.chains.splice(drop, 1); else return null;
    }
    const ch = { cid: LU.uid('ch'), id, stage: meta.start, dueT: G.T + delay, data, startT: G.T, title: meta.title, log: [], retries: 0 };
    G.chains.push(ch);
    return ch;
  };
  Events.chainRecord = (ch, text) => { ch.log.push({ T: LU.G.T, text }); };

  const eligible = (ev, c) => {
    try { return !ev.cond || ev.cond(c); } catch (e) { console.error('cond error', ev.id, e); return false; }
  };
  const probOf = (ev, c) => {
    let p = ev.pf ? ev.pf(c) : ev.p;
    if (!p) return 0;
    const rank = LU.RARITY[ev.rarity].rank;
    if (rank < 2) p *= 1.5 * (LU.settings.eventFreq || 1);
    return p;
  };

  // Called each month after simulation. Returns true if an interactive event is pending.
  Events.process = () => {
    const G = LU.G, P = G.P;
    if (G.pending || !P.alive) return !!G.pending;
    // 1. due chain stages
    for (let i = 0; i < G.chains.length; i++) {
      const ch = G.chains[i];
      if (ch.dueT > G.T) continue;
      const ev = LU.EVENTS[`${ch.id}:${ch.stage}`];
      if (!ev) { G.chains.splice(i, 1); i--; continue; }
      const c = LU.ctx({ d: ch.data, ch });
      if (!eligible(ev, c)) {
        ch.retries++;
        if (ch.retries > (LU.CHAINS[ch.id].retries ?? 3)) { G.chains.splice(i, 1); i--; }
        else ch.dueT = G.T + R.int(2, 6);
        continue;
      }
      if (!ev.choices) { Events.applyAuto(ev, c, ch); i = -1; continue; }
      G.pending = { id: ev.id, cid: ch.cid, T: G.T };
      // Very young children do not make decisions about world crises: resolve silently (still recorded)
      if (c.age < 6 && LU.CHAINS[ch.id].major && !LU.CHAINS[ch.id].kidOK) {
        const v = Events.view(); const pick = v && v.choices.find(x => x.ok);
        Events.choose(pick ? pick.i : 0);
        i = -1; continue;
      }
      return true;
    }
    // 2. random events
    const c = LU.ctx();
    const lastInter = G.evState.lastInteractive || -99;
    const pace = G.T - lastInter <= 1 ? 0.4 : 1;
    const hits = [];
    let autos = 0;
    for (const ev of Events.randomList()) {
      if (ev.once && G.evState.once[ev.id]) continue;
      const last = G.evState.last[ev.id];
      const cd = ev.cd ?? (ev.choices ? 72 : 24);
      if (last !== undefined && G.T - last < cd) continue;
      if (ev.minAge !== undefined && c.age < ev.minAge) continue;
      if (ev.maxAge !== undefined && c.age > ev.maxAge) continue;
      let p = probOf(ev, c);
      if (!p) continue;
      if (ev.choices && LU.RARITY[ev.rarity].rank < 2) { p *= pace; if (G.evState.lastCat === ev.cat) p *= 0.6; }
      if (R.r() >= p) continue;
      if (!eligible(ev, c)) continue;
      if (!ev.choices && !ev.start) { if (autos < 2) { autos++; Events.applyAuto(ev, c, null); } continue; }
      hits.push(ev);
    }
    if (hits.length) {
      hits.sort((a, b) => LU.RARITY[b.rarity].rank - LU.RARITY[a.rarity].rank || (b.major ? 1 : 0) - (a.major ? 1 : 0) || R.r() - 0.5);
      const ev = hits[0];
      if (ev.start) { // event that immediately starts a chain
        const ch = Events.startChain(ev.start, ev.startData ? ev.startData(c) : {}, 0);
        if (!ch) return false;
        if (ev.fx) LU.applyFx(c, ev.fx);
        G.evState.last[ev.id] = G.T; if (ev.once) G.evState.once[ev.id] = G.T;
        G.evState.count[ev.id] = (G.evState.count[ev.id] || 0) + 1;
        const rk = LU.RARITY[ev.rarity].rank;
        ch.trigger = { id: ev.id, p: ev.p || (ev.pf ? ev.pf(c) : null), rarity: ev.rarity, title: typeof ev.title === 'function' ? ev.title(c) : ev.title };
        if (rk >= 2) {
          ch.rareLogged = true;
          P.rare.push({ id: ev.id, title: ch.trigger.title, T: G.T, rarity: ev.rarity, p: ch.trigger.p, age: c.age });
          LU.tl(`[${LU.RARITY[ev.rarity].name}] ${ch.trigger.title}`, 'rare');
          const meta = LU.getMeta(); meta.rareSeen[ev.id] = (meta.rareSeen[ev.id] || 0) + 1; LU.setMeta(meta);
        }
        return Events.process();
      }
      G.pending = { id: ev.id, cid: null, T: G.T };
      return true;
    }
    return false;
  };

  Events.markOccur = (ev, c, ch) => {
    const G = LU.G, P = G.P;
    G.evState.last[ev.id] = G.T;
    G.evState.count[ev.id] = (G.evState.count[ev.id] || 0) + 1;
    if (ev.once) G.evState.once[ev.id] = G.T;
    if (ev.choices) { G.evState.lastInteractive = G.T; G.evState.lastCat = ev.cat; }
    // major event bookkeeping (once per chain instance)
    if (ev.major && (!ch || !ch.majorCounted)) {
      P.major[ev.major] = (P.major[ev.major] || 0) + 1;
      if (ch) ch.majorCounted = true;
      LU.tl(`[대형 사건] ${LU.MAJOR_TYPES[ev.major] || ev.title}`, 'major');
    }
    const rank = LU.RARITY[ev.rarity].rank;
    if (!(ch && ch.rareLogged) && (rank >= 2 && !ev.chain || (rank >= 2 && ch && ch.stage === LU.CHAINS[ch.id].start && ch.log.length === 0))) {
      if (ch) ch.rareLogged = true;
      const p = ev.p || (ev.pf ? ev.pf(c) : null);
      P.rare.push({ id: ev.id, title: typeof ev.title === 'function' ? ev.title(c) : ev.title, T: G.T, rarity: ev.rarity, p, age: c.age });
      LU.tl(`[${LU.RARITY[ev.rarity].name}] ${typeof ev.title === 'function' ? ev.title(c) : ev.title}`, 'rare');
      const meta = LU.getMeta(); meta.rareSeen[ev.id] = (meta.rareSeen[ev.id] || 0) + 1; LU.setMeta(meta);
    }
  };

  Events.applyAuto = (ev, c, ch) => {
    const G = LU.G;
    Events.markOccur(ev, c, ch);
    if (ev.fx) LU.applyFx(c, typeof ev.fx === 'function' ? ev.fx(c) : ev.fx);
    let txt = ev.run ? ev.run(c) : null;
    const text = txt || (typeof ev.text === 'function' ? ev.text(c) : ev.text) || (typeof ev.title === 'function' ? ev.title(c) : ev.title);
    G.eventLog.push({ T: G.T, id: ev.id, title: typeof ev.title === 'function' ? ev.title(c) : ev.title, text, cat: ev.cat, rarity: ev.rarity, changes: LU.fmtChanges(c.changes), auto: true });
    if (ch) {
      Events.chainRecord(ch, text);
      const nxt = typeof ev.next === 'function' ? ev.next(c) : ev.next;
      Events.advanceChain(ch, nxt);
    }
    if (ev.notify && LU.UI && LU.UI.toast) LU.UI.toast(text, true);
    LU.Ach.checkSoon();
  };

  Events.advanceChain = (ch, nxt) => {
    const G = LU.G;
    if (!nxt) { G.chains = G.chains.filter(x => x.cid !== ch.cid); Events.finishChain(ch); return; }
    let stage = nxt, delay = [1, 4];
    if (Array.isArray(nxt)) { stage = nxt[0]; delay = nxt[1]; }
    if (typeof nxt === 'object' && !Array.isArray(nxt)) { stage = nxt.stage; delay = nxt.delay ?? [1, 4]; }
    if (!LU.EVENTS[`${ch.id}:${stage}`]) { G.chains = G.chains.filter(x => x.cid !== ch.cid); Events.finishChain(ch); return; }
    ch.stage = stage; ch.retries = 0;
    ch.dueT = G.T + (Array.isArray(delay) ? R.int(delay[0], delay[1]) : delay);
  };
  Events.finishChain = (ch) => {
    const G = LU.G;
    G.chainHistory = G.chainHistory || [];
    G.chainHistory.push({ id: ch.id, title: ch.title, startT: ch.startT, endT: G.T, log: ch.log.slice(-8), major: LU.CHAINS[ch.id].major });
    if (G.chainHistory.length > 200) G.chainHistory.shift();
  };

  const evalText = (v, c) => (typeof v === 'function' ? v(c) : v);

  // Build the view of the pending event for UI
  Events.view = () => {
    const G = LU.G; if (!G.pending) return null;
    const ev = LU.EVENTS[G.pending.id];
    if (!ev) { G.pending = null; return null; }
    const ch = G.pending.cid ? G.chains.find(x => x.cid === G.pending.cid) : null;
    const c = LU.ctx({ d: ch ? ch.data : (G.pending.data = G.pending.data || {}), ch });
    if (!G.pending.tc) G.pending.tc = { title: evalText(ev.title, c), text: evalText(ev.text, c) };
    const tc = G.pending.tc;
    const choices = (ev.choices || []).map((ch2, i) => {
      let ok = true, why = '', reqOk = true;
      if (ch2.req) { try { ok = reqOk = !!ch2.req(c); } catch (e) { ok = reqOk = false; } why = ch2.reqText || '조건 미충족'; }
      if (ok && ch2.trait) { ok = LU.getStat(G.P, ch2.trait[0]) >= ch2.trait[1]; why = `성격: ${LU.statName(ch2.trait[0])} ${ch2.trait[1]} 이상`; }
      if (ok && ch2.cost) { const m = evalText(ch2.cost, c); if (LU.Fin.liquid(G.P) < m) { ok = false; why = `${LU.fmtMoney(m)} 필요`; } }
      const hidden = !reqOk && ch2.hideIfLocked;
      let odds = null;
      if (ch2.check) { const k = evalText(ch2.check, c); odds = LU.chanceOf(G.P, k.stats, k.diff, k.luck); }
      if (ch2.oddsF) { try { odds = clamp(ch2.oddsF(c), 0, 1); } catch (e) { odds = null; } }
      return { i, text: evalText(ch2.t, c), hint: evalText(ch2.hint, c), ok, why, hidden, odds, trait: ch2.trait ? LU.statName(ch2.trait[0]) : null, special: !!ch2.trait || !!ch2.special };
    }).filter(x => !x.hidden);
    // Personalise: keep only available choices, ranked by fit with abilities, personality and past choices; show at most 3.
    const P = G.P;
    const seed = String(G.pending.T) + ev.id;
    const jitter = (i) => { let h = 0; for (const ch of seed + i) h = (h * 31 + ch.charCodeAt(0)) | 0; return (Math.abs(h) % 1000) / 1000; };
    const scoreOf = (x) => {
      const def = ev.choices[x.i] || {};
      let sc = 1 + jitter(x.i) * 0.8;
      if (x.odds !== null && x.odds !== undefined) sc += x.odds * 1.6 - (x.odds < 0.15 ? 1.2 : 0);
      if (def.trait) sc += 2.5;
      if (def.special) sc += 2;
      const t = Object.assign({}, def.fx && def.fx.t, def.ok && def.ok.fx && def.ok.fx.t);
      for (const k of Object.keys(t)) { const dir = Math.sign(typeof t[k] === 'number' ? t[k] : 1); sc += dir * ((P.tr[k] - 50) / 25 + ((P.tend && P.tend[k]) || 0) * 0.25); }
      return sc;
    };
    const avail = choices.filter(x => x.ok);
    if (avail.length > 3) {
      const keep = new Set(avail.map(x => [x, scoreOf(x)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([x]) => x.i));
      choices.splice(0, choices.length, ...avail.filter(x => keep.has(x.i)));
    } else choices.splice(0, choices.length, ...avail);
    if (!choices.some(x => x.ok)) choices.push({ i: -1, text: '어쩔 수 없이 상황을 받아들인다', hint: '다른 선택지를 고를 수 있는 조건이 되지 않는다', ok: true, why: '', hidden: false, odds: null, trait: null, special: false });
    let p = ev.p || (ev.pf ? (() => { try { return ev.pf(c); } catch (e) { return null; } })() : null);
    const meta = ev.chain ? LU.CHAINS[ev.chain] : null;
    let rarity = ev.rarity;
    const trig = ch && ch.trigger && ch.log.length === 0 ? ch.trigger : null;
    if (trig) { if (trig.p) p = trig.p; if (LU.RARITY[trig.rarity].rank > LU.RARITY[rarity].rank) rarity = trig.rarity; }
    const seenId = trig ? trig.id : ev.id;
    return {
      id: ev.id, title: tc.title, text: tc.text, rarity, rarityName: LU.RARITY[rarity].name, rank: LU.RARITY[rarity].rank,
      cat: ev.cat, major: ev.major ? LU.MAJOR_TYPES[ev.major] : null, majorNo: ev.major || null, condText: evalText(ev.condText, c) || (meta && evalText(meta.condText, c)) || null,
      chainTitle: meta ? meta.title : null, chainStep: ch ? ch.log.length + 1 : null, choices, prob: p, lifetime: p ? Events.lifetimeOdds(p) : null,
      seenAll: (LU.getMeta().rareSeen[seenId] || 0), first: !(G.evState.count[ev.id]), condFromTrigger: trig ? (LU.EVENTS[trig.id] && LU.EVENTS[trig.id].condText) : null, mode: (LU.EVENTS[seenId] && LU.EVENTS[seenId].mode) || null,
      date: LU.fmtDate(G.T), age: c.age,
    };
  };

  // Resolve the pending event with choice index
  Events.choose = (idx) => {
    const G = LU.G, P = G.P;
    const pend = G.pending; if (!pend) return null;
    const ev = LU.EVENTS[pend.id];
    const ch = pend.cid ? G.chains.find(x => x.cid === pend.cid) : null;
    const c = LU.ctx({ d: ch ? ch.data : (pend.data = pend.data || {}), ch });
    const choice = idx === -1 ? { t: '어쩔 수 없이 상황을 받아들인다', r: '선택의 여지가 없었다. 상황을 받아들이고 살아간다.', fx: { stress: 5 } } : ev.choices[idx];
    if (!choice) return null;
    if (!pend.tc) { try { pend.tc = { title: evalText(ev.title, c), text: evalText(ev.text, c) }; } catch (e) { pend.tc = { title: String(ev.id), text: '' }; } }
    const choiceText = evalText(choice.t, c);
    Events.markOccur(ev, c, ch);
    // remember the player's tendencies from what they chose
    const tdir = Object.assign({}, choice.fx && choice.fx.t, choice.ok && choice.ok.fx && choice.ok.fx.t);
    P.tend = P.tend || {};
    for (const k of Object.keys(tdir)) P.tend[k] = LU.clamp((P.tend[k] || 0) + Math.sign(typeof tdir[k] === 'number' ? tdir[k] : 1), -10, 10);
    let branch = choice, success = null;
    if (choice.check || choice.oddsF) {
      let p;
      if (choice.oddsF) p = clamp(choice.oddsF(c), 0, 1);
      else { const k = evalText(choice.check, c); p = LU.chanceOf(P, k.stats, k.diff, k.luck); }
      success = R.chance(p);
      c.d.lastOk = success; c.success = success;
      branch = Object.assign({}, choice, success ? choice.ok : choice.fail);
    }
    if (choice.cost) { const m = evalText(choice.cost, c); let t = m; const fc = Math.min(P.fin.cash, t); P.fin.cash -= fc; t -= fc; P.fin.bank -= t; c.changes.push(`비용 -${LU.fmtMoney(m)}`); }
    if (branch.fx) LU.applyFx(c, typeof branch.fx === 'function' ? branch.fx(c) : branch.fx);
    let runText = null;
    if (branch.run) { try { runText = branch.run(c); } catch (e) { console.error('run error', ev.id, e); } }
    const result = runText || evalText(branch.r, c) || '선택의 결과가 인생에 기록되었다.';
    // chain progression
    let nextInfo = null;
    let startedId = null;
    const st = branch.start ? evalText(branch.start, c) : null;
    if (st) { const sc = Events.startChain(st.chain, st.data || c.d, st.delay ? R.int(st.delay[0], st.delay[1]) : 1); if (sc) { startedId = st.chain; } }
    if (ch) {
      Events.chainRecord(ch, `${choiceText} → ${result}`);
      const nx = branch.next !== undefined ? (typeof branch.next === 'function' ? branch.next(c) : branch.next) : null;
      Events.advanceChain(ch, nx);
      if (nx) nextInfo = `이 사건은 끝나지 않았다. "${LU.CHAINS[ch.id].title}" 연쇄 사건이 이어질 것이다.`;
      else nextInfo = `"${LU.CHAINS[ch.id].title}" 사건이 일단락되었다.`;
    } else if (branch.next) {
      // a standalone event may launch a chain via next: {chain}
    }
    if (startedId) nextInfo = (nextInfo ? nextInfo + ' ' : '') + `새로운 연쇄 사건 "${LU.CHAINS[startedId].title}"이(가) 시작되었다.`;
    const entry = { T: G.T, id: ev.id, title: pend.tc.title, text: pend.tc.text, cat: ev.cat, rarity: ev.rarity, choice: choiceText, result, changes: LU.fmtChanges(c.changes), major: ev.major || null, chain: ev.chain || null, success };
    G.eventLog.push(entry);
    if (ev.major || LU.RARITY[ev.rarity].rank >= 3) LU.tl(`${entry.title}: ${result.slice(0, 80)}`, ev.major ? 'major' : 'rare');
    G.pending = null;
    LU.Ach.check();
    return { result, changes: entry.changes, success, nextInfo };
  };

  // Developer helper: force an event (testing)
  Events.force = (id) => {
    const G = LU.G; const ev = LU.EVENTS[id];
    if (!ev) return false;
    if (ev.chain) { const ch = Events.startChain(ev.chain, {}, 0); if (!ch) return false; ch.stage = ev.stage; G.pending = { id, cid: ch.cid, T: G.T }; }
    else if (ev.start) { Events.startChain(ev.start, {}, 0); Events.process(); }
    else if (ev.choices) G.pending = { id, cid: null, T: G.T };
    else Events.applyAuto(ev, LU.ctx(), null);
    G.P.flags.forcedEvent = G.T;
    return true;
  };
})();
