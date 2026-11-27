/* Death, life evaluation, archive, heirs. Plus the main game loop. */
(function () {
  'use strict';
  const LU = globalThis.LU;
  const R = LU.R, clamp = LU.clamp;

  LU.LIFE_TYPES = {
    ordinary: '평범하지만 행복한 인생', science: '과학적 천재', business: '세계적 기업가', politics: '정치적 지도자', explorer: '탐험가',
    hero: '역사적 영웅', artist: '세계적인 예술가', survivor: '재난 생존자', legend: '전설적인 인물', unlucky: '불운한 인생',
    extremeSuccess: '극단적인 성공', extremeFail: '극단적인 실패', historic: '역사에 기록된 인생', contributor: '사회에 기여한 인생',
    family: '가족 중심의 인생', adventurer: '모험적인 인생', independent: '독립적인 인생', manyJobs: '수많은 직업을 경험한 인생',
    athlete: '전설적인 운동선수', space: '우주를 누빈 인생',
  };

  const Life = LU.Life = {};
  Life.evaluate = (G) => {
    const P = G.P, W = G.world;
    const age = Math.floor(((P.deathT || G.T) - P.birthT) / 12);
    const nw = LU.Fin.netWorth(P);
    const peak = Math.max(nw, P.fin.peak || 0);
    const happyAvg = G.happyN ? G.happySum / G.happyN : P.happy;
    const kids = P.rels.filter(r => r.type === 'child');
    const grand = P.rels.filter(r => r.type === 'grandchild');
    const sp = P.rels.find(r => r.id === P.spouseId);
    const famClose = LU.avg(P.rels.filter(r => r.fam || r.type === 'spouse').map(r => r.closeness));
    const histN = W.history.filter(h => h.player).length;
    const majorsN = Object.keys(P.major).length;
    const offices = P.politics.offices.map(o => o.office).concat(P.job && LU.JOB[P.job.id].office ? [LU.JOB[P.job.id].office] : []);
    const sciTop = P.jobHist.concat(P.job ? [{ id: P.job.id, topLevel: P.job.level }] : []).filter(h => LU.JOB[h.id] && LU.JOB[h.id].cat === 'science').reduce((m, h) => Math.max(m, h.topLevel), -1);
    const sc = {
      science: P.discoveries.length * 12 + P.prizes.filter(p => /과학/.test(p.text)).length * 25 + (sciTop + 1) * 6 + P.inventions.length * 8,
      business: clamp((Math.log10(Math.max(1, peak)) - 5) * 15, 0, 80) + (P.counts.founded || 0) * 5 + (P.counts.exits || 0) * 8,
      politics: offices.length * 15 + (offices.includes('president') ? 40 : 0) + (P.counts.policies || 0) * 2,
      explorer: P.visited.length * 3 + P.space.missions.length * 15 + (P.jobsHad.includes('explorer') ? 15 : 0),
      hero: Math.min(60, P.rescues / 3) + (P.flags.hero ? 40 : 0),
      artist: P.works.length * 10 + (G.ach.masterpiece ? 40 : 0) + (P.jobsHad.some(id => LU.JOB[id] && LU.JOB[id].artist) ? 10 : 0),
      survivor: Math.max(0, [1, 10, 11, 12, 13, 14].filter(k => P.major[k]).length - 2) * 15 + (P.counts.cured || 0) * 8,
      legend: P.rare.filter(r => LU.RARITY[r.rarity].rank >= 4).length * 25 + (P.fame > 100 ? 30 : 0) + P.space.firsts.length * 30,
      unlucky: (happyAvg < 40 ? 40 : 0) + (age < 40 ? 30 : 0) + (P.counts.bankrupt || 0) * 15 + P.divorces * 8,
      historic: histN * 3,
      contributor: Math.max(0, P.karma) * 1.2 + Math.log10(1 + (P.counts.donated || 0)) * 4 + (P.counts.volunteer || 0) * 6 + (P.counts.saved || 0) / 5,
      family: kids.length * 12 + grand.length * 5 + (sp ? sp.closeness / 3 : 0) + famClose / 4,
      adventurer: (P.tr.adventure - 50) * 0.8 + P.visited.length * 2 + majorsN * 2,
      independent: (P.tr.independ - 50) * 0.8 + (!P.spouseId && !kids.length ? 20 : 0),
      manyJobs: P.jobsHad.length * 5,
      athlete: P.records.length * 15 + (P.counts.titles || 0) * 20,
      space: P.space.missions.length * 25 + P.space.firsts.length * 30,
    };
    sc.extremeSuccess = peak > 1e9 || P.fame > 110 ? 90 : 0;
    sc.extremeFail = (P.counts.bankrupt || 0) && nw < 0 && happyAvg < 45 ? 70 : 0;
    sc.ordinary = (P.fame < 25 && P.impact < 15 && happyAvg > 55 ? 60 : 0) + happyAvg * 0.3;
    const sorted = Object.entries(sc).sort((a, b) => b[1] - a[1]);
    const main = sorted[0][1] > 25 ? sorted[0][0] : 'ordinary';
    const subs = sorted.filter(([k, v]) => k !== main && v > 25).slice(0, 2).map(([k]) => k);
    const achPts = LU.Ach.points(G);
    let score = Math.round(happyAvg * 8 + age * 3 + achPts * 0.6 + Math.min(400, P.impact * 2) + Math.min(300, P.fame * 2) + clamp((Math.log10(Math.max(1, peak)) - 4) * 40, 0, 400) + kids.length * 15 + majorsN * 8 + P.rare.length * 15 + Math.max(0, P.karma) * 2);
    const grade = score > 3000 ? 'SSS' : score > 2200 ? 'SS' : score > 1600 ? 'S' : score > 1200 ? 'A' : score > 900 ? 'B' : score > 600 ? 'C' : 'D';
    const evalText = Life.historicVerdict(P, main, { histN, happyAvg, peak, age });
    return { age, nw, peak, happyAvg, main, subs, score, grade, scores: sc, evalText, achPts, majorsN, histN };
  };
  Life.historicVerdict = (P, main, x) => {
    const n = P.name;
    const lines = {
      ordinary: `${n}은(는) 세상에 큰 이름을 남기지는 않았지만, 주변 사람들에게 따뜻한 기억을 남긴 행복한 사람이었다.`,
      science: `${n}은(는) 인류의 지식 지평을 넓힌 과학자로 기억된다.`,
      business: `${n}은(는) 시대의 산업을 움직인 기업가로 경제사에 기록되었다.`,
      politics: `${n}은(는) 국가의 운명을 이끈 정치 지도자로 평가받는다.`,
      explorer: `${n}은(는) 미지의 세계를 향해 끝없이 나아간 탐험가였다.`,
      hero: `${n}은(는) 위기의 순간 수많은 생명을 구한 영웅으로 추앙받는다.`,
      artist: `${n}의 작품은 시대를 넘어 사람들의 마음을 울린다.`,
      survivor: `${n}은(는) 전쟁과 재난, 질병의 시대를 꿋꿋이 견뎌낸 생존자였다.`,
      legend: `${n}의 이야기는 믿기 힘든 전설로 후대에 전해진다.`,
      unlucky: `${n}의 삶은 불운의 연속이었지만, 그럼에도 끝까지 살아냈다.`,
      historic: `${n}의 이름은 세계사 연표 곳곳에 새겨져 있다.`,
      contributor: `${n}은(는) 평생을 타인을 위해 헌신한 사람으로 기억된다.`,
      family: `${n}은(는) 무엇보다 가족을 사랑했고, 그 사랑은 후손들에게 이어졌다.`,
      adventurer: `${n}은(는) 안주하지 않고 모험을 택한 사람이었다.`,
      independent: `${n}은(는) 누구에게도 기대지 않고 자신만의 길을 걸었다.`,
      manyJobs: `${n}은(는) ${P.jobsHad.length}개의 직업을 거치며 누구보다 다양한 삶을 살았다.`,
      athlete: `${n}은(는) 스포츠 역사에 길이 남을 기록을 세웠다.`,
      space: `${n}은(는) 별들 사이를 누빈 우주인으로 기억된다.`,
      extremeSuccess: `${n}은(는) 상상을 초월하는 성공을 거둔 인물이었다.`,
      extremeFail: `${n}의 삶은 거듭된 실패로 점철되었지만, 그 실패마저 하나의 이야기가 되었다.`,
    };
    return lines[main] || lines.ordinary;
  };

  Life.die = (cause) => {
    const G = LU.G, P = G.P;
    if (!P.alive) return;
    P.alive = false; P.deathT = G.T; P.cause = cause; P.deathAge = Math.floor((G.T - P.birthT) / 12);
    G.status = 'dead'; G.pending = null;
    LU.tl(`${cause}(으)로 세상을 떠났다. (향년 ${P.deathAge}세)`, 'death');
    if (P.fame > 40 || P.impact > 20) { LU.World.addNews(`${LU.G.world.countries[P.country].name}의 ${P.job ? LU.JOB[P.job.id].name + ' ' : ''}${P.name}, ${P.deathAge}세로 별세`, 'people', true); LU.hist(`${P.name} 별세 (${P.deathAge}세)`, 'people', true, true); }
    // achievements at death
    const ev0 = Life.evaluate(G);
    if (P.fame < 25 && P.impact < 15 && ev0.happyAvg > 55 && P.deathAge >= 60) LU.Ach.unlock('ordinary_life');
    if (ev0.happyAvg >= 70 && P.deathAge >= 60) LU.Ach.unlock('long_happy');
    LU.Ach.check();
    const ev = Life.evaluate(G);
    if (['SSS', 'SS'].includes(ev.grade)) { LU.Ach.unlock('legendary_life'); }
    // inheritance
    const estate = Math.max(0, LU.Fin.netWorth(P));
    const heirs = P.rels.filter(r => r.type === 'child' && r.alive);
    const spouse = P.rels.find(r => r.id === P.spouseId && r.alive);
    G.inheritance = {};
    let pool = estate * 0.85; // inheritance tax
    if (P.will === 'donate') { P.counts.donated = (P.counts.donated || 0) + pool * 0.7; pool *= 0.3; }
    if (heirs.length) {
      const shares = heirs.map(h => ({ h, w: P.will === 'favor' ? h.closeness : 1 }));
      const tot = LU.sum(shares.map(s => s.w)) + (spouse ? 1.5 : 0);
      shares.forEach(s => (G.inheritance[s.h.id] = pool * s.w / tot));
    }
    // cash out companies to heirs on heir continuation; mark others
    const rec = Life.record(G, ev);
    const arch = LU.getArchive(); arch.unshift(rec); if (arch.length > 40) arch.length = 40;
    while (!LU.store.set(LU.ARCHIVE_KEY, arch) && arch.length > 1) arch.pop(); // drop oldest lives if storage is full
    const meta = LU.getMeta(); meta.lives++; meta.totalYears += P.deathAge; meta.bestScore = Math.max(meta.bestScore, ev.score); LU.setMeta(meta);
    G.lastRecord = rec;
    if (LU.settings.autosave) LU.save();
  };

  Life.record = (G, ev) => {
    const P = G.P, W = G.world;
    const C = W.countries[P.country];
    const topStats = LU.STATS.map(s => [s.key, P.s[s.key]]).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k, v]) => ({ k, n: LU.statName(k), v: Math.round(v) }));
    const catAvg = Object.keys(LU.STAT_CATS).map(cat => ({ cat, n: LU.STAT_CATS[cat], v: Math.round(LU.avg(LU.STATS.filter(s => s.cat === cat).map(s => P.s[s.key]))) }));
    return {
      id: 'life_' + Date.now(), lifeNo: G.lifeNo, generation: G.generation, dynasty: G.dynasty, name: P.name, gender: P.gender,
      birth: { T: P.birthT, country: W.countries[P.birthCountry] ? W.countries[P.birthCountry].name : P.birthCountry, city: P.birthCity, cls: P.household.clsName, env: P.household.envName },
      death: { T: P.deathT, age: P.deathAge, cause: P.cause, country: C ? C.name : '' },
      netWorth: ev.nw, peak: ev.peak, finalJob: P.job ? `${LU.JOB[P.job.id].name} (${LU.JOB_LEVELS[P.job.level]})` : (P.retired ? '은퇴' : '무직'),
      jobs: P.jobHist.map(h => ({ n: LU.jobName(h.id), lv: LU.JOB_LEVELS[h.topLevel], y: Math.round((h.end - h.start) / 12) })).concat(P.job ? [{ n: LU.jobName(P.job.id), lv: LU.JOB_LEVELS[P.job.level], y: Math.round((G.T - P.job.start) / 12) }] : []),
      edu: { level: LU.EDU_NAMES[P.edu.level], degrees: P.edu.degrees.map(d => `${d.type}${d.field ? ' ' + LU.MAJORS[d.field].name : ''}`) },
      major: Object.keys(P.major).map(k => LU.MAJOR_TYPES[k]), majorCount: Object.keys(P.major).length,
      rare: P.rare.map(r => ({ title: r.title, rarity: LU.RARITY[r.rarity].name, rank: LU.RARITY[r.rarity].rank, p: r.p, age: r.age })),
      discoveries: P.discoveries.map(d => d.text), inventions: P.inventions.map(d => d.text), prizes: P.prizes.map(d => d.text), works: P.works.map(d => d.text), records: P.records.map(d => d.text),
      rels: { total: P.rels.length, friends: P.rels.filter(r => ['friend', 'mentor', 'mentee', 'partner', 'researchPartner', 'polAlly', 'famous'].includes(r.type)).length, famous: P.rels.filter(r => r.npcId).map(r => r.name) },
      family: {
        spouse: (() => { const s = P.rels.find(r => r.id === P.spouseId); return s ? s.name : null; })(), marriages: P.marriages, divorces: P.divorces,
        kids: P.rels.filter(r => r.type === 'child').map(k => ({ name: k.name, age: Math.floor((G.T - k.birthT) / 12), alive: k.alive, job: k.job ? LU.jobName(k.job) : null, edu: LU.EDU_NAMES[k.edu || 0], inherit: G.inheritance && G.inheritance[k.id] || 0 })),
        grandkids: P.rels.filter(r => r.type === 'grandchild').length,
      },
      impact: Math.round(P.impact), fame: Math.round(P.fame), karma: Math.round(P.karma), rescues: P.rescues, visited: P.visited.length,
      history: W.history.filter(h => h.player).slice(-40).map(h => ({ T: h.T, text: h.text })),
      topStats, catAvg, ach: Object.keys(G.ach), achPts: ev.achPts,
      type: LU.LIFE_TYPES[ev.main], subs: ev.subs.map(k => LU.LIFE_TYPES[k]), score: ev.score, grade: ev.grade, verdict: ev.evalText, happyAvg: Math.round(ev.happyAvg),
      timeline: G.timeline.slice(-400),
      world: {
        year: LU.yOf(G.T), eco: W.eco.phase, tech: Object.fromEntries(LU.TECH_KEYS.map(k => [LU.TECHS[k].name, Math.round(W.tech[k])])),
        top: Object.values(W.countries).filter(c => c.alive).sort((a, b) => b.influence - a.influence).slice(0, 5).map(c => `${c.name}(${LU.REGIMES[c.regime]})`),
        aliens: W.aliens, wars: W.wars.length, pandemic: !!W.pandemic, countries: Object.values(W.countries).filter(c => c.alive).length,
      },
    };
  };

  // ================== GAME LOOP ==================
  const Game = LU.Game = {};
  Game.tick = () => {
    const G = LU.G;
    if (!G || G.status !== 'alive' || G.pending) return false;
    G.T += 1;
    LU.World.tickMonth();
    LU.Player.tickMonth();
    if (!G.P.alive) return false;
    LU.Ach.tick();
    const pending = LU.Events.process();
    if (LU.mOf(G.T) === 1 && LU.settings.autosave) LU.save();
    return !pending;
  };
  // Advance up to `months`, stopping on events/death. Returns months actually advanced.
  Game.advance = (months) => {
    const G = LU.G; let n = 0;
    for (let i = 0; i < months; i++) {
      if (G.pending || G.status !== 'alive') break;
      Game.tick(); n++;
      if (G.pending || G.status !== 'alive') break;
    }
    return n;
  };
  Game.newLife = (opts) => {
    LU.newLife(opts);
    LU.Ach.unlock('born');
    LU.Events.process();
    if (LU.settings.autosave) LU.save();
    return LU.G;
  };
  Game.continueAsHeir = (childId) => {
    const prev = LU.G; const child = prev.P.rels.find(r => r.id === childId);
    if (!child || !child.alive) return null;
    LU.newLife({ keepWorld: true, heir: child });
    LU.G.ach = {};
    LU.Ach.unlock('born');
    LU.Ach.check();
    if (LU.settings.autosave) LU.save();
    return LU.G;
  };
})();
