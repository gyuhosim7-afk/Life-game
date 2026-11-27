/* LIFE UNIVERSE – core utilities (namespace, RNG, formatting) */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const LU = root.LU = root.LU || {};
  LU.VERSION = '1.0.0';
  LU.SAVE_KEY = 'lifeuniverse_save_v1';
  LU.ARCHIVE_KEY = 'lifeuniverse_archive_v1';
  LU.META_KEY = 'lifeuniverse_meta_v1';
  LU.SETTINGS_KEY = 'lifeuniverse_settings_v1';

  const R = LU.R = {
    r: () => Math.random(),
    int: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
    float: (a, b) => a + Math.random() * (b - a),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    chance: (p) => Math.random() < p,
    gauss: (m = 0, s = 1) => {
      let u = 0, v = 0;
      while (!u) u = Math.random();
      while (!v) v = Math.random();
      return m + s * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    range: (x) => Array.isArray(x) ? R.int(x[0], x[1]) : x,
    weighted: (items, wfn) => {
      let tot = 0; const ws = items.map(it => { const w = Math.max(0, wfn ? wfn(it) : it.w); tot += w; return w; });
      if (tot <= 0) return items[Math.floor(Math.random() * items.length)];
      let x = Math.random() * tot;
      for (let i = 0; i < items.length; i++) { x -= ws[i]; if (x <= 0) return items[i]; }
      return items[items.length - 1];
    },
    shuffle: (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    sample: (arr, n) => R.shuffle(arr).slice(0, n),
  };

  LU.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  LU.lerp = (a, b, t) => a + (b - a) * t;
  LU.sigmoid = (x) => 1 / (1 + Math.exp(-x));

  // Internal money is real (2020) US dollars; it is shown to the player in Korean won.
  LU.KRW = 1350;
  LU.fmtMoney = (n) => {
    if (n === undefined || n === null || isNaN(n)) return '0원';
    const neg = n < 0; const v = Math.abs(n) * LU.KRW; let s;
    if (v >= 1e12) s = (v / 1e12).toFixed(v >= 1e14 ? 0 : 1) + '조';
    else if (v >= 1e8) s = (v / 1e8).toFixed(v >= 1e10 ? 0 : 1).replace(/\.0$/, '') + '억';
    else if (v >= 1e4) s = Math.round(v / 1e4).toLocaleString('ko-KR') + '만';
    else s = Math.round(v).toLocaleString('ko-KR');
    return (neg ? '-' : '') + s + '원';
  };
  LU.fmtNum = (n, d = 0) => Number(n).toLocaleString('ko-KR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  LU.fmtOdds = (p) => {
    if (p <= 0) return '0';
    const inv = 1 / p;
    if (inv < 1.5) return (p * 100).toFixed(1) + '%';
    return '1 / ' + Math.round(inv).toLocaleString('en-US');
  };
  LU.yOf = (T) => Math.floor(T / 12);
  LU.mOf = (T) => (T % 12) + 1;
  LU.fmtDate = (T) => `${LU.yOf(T)}년 ${LU.mOf(T)}월`;

  // Korean particle helper: josa('사과','을/를') -> '사과를'
  LU.josa = (word, pair) => {
    if (!word) return '';
    const [a, b] = pair.split('/');
    const ch = word.charCodeAt(word.length - 1);
    if (ch < 0xac00 || ch > 0xd7a3) return word + b; // non-hangul: assume vowel ending
    const hasJong = (ch - 0xac00) % 28 !== 0;
    if (pair === '으로/로') {
      const jong = (ch - 0xac00) % 28;
      return word + (hasJong && jong !== 8 ? '으로' : '로');
    }
    return word + (hasJong ? a : b);
  };

  LU.uid = (prefix = 'id') => {
    const G = LU.G;
    if (G) { G.seq = (G.seq || 0) + 1; return prefix + G.seq; }
    return prefix + Math.random().toString(36).slice(2, 9);
  };

  LU.deepClone = (o) => JSON.parse(JSON.stringify(o));
  LU.sum = (arr) => arr.reduce((a, b) => a + b, 0);
  LU.avg = (arr) => arr.length ? LU.sum(arr) / arr.length : 0;
  LU.escape = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Simple storage wrapper (works in browser and in tests)
  LU.store = {
    get(key, def) {
      try { const v = root.localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
    },
    set(key, val) {
      try { root.localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { console.warn('save failed', e); return false; }
    },
    del(key) { try { root.localStorage.removeItem(key); } catch (e) { /* ignore */ } },
  };

  LU.settings = Object.assign({ autosave: true, eventFreq: 1, speed: 2, devMode: false, rareFx: true }, LU.store.get(LU.SETTINGS_KEY, {}));
  LU.saveSettings = () => LU.store.set(LU.SETTINGS_KEY, LU.settings);
})();
