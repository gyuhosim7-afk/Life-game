/* Loads the game engine into a Node VM context (no browser needed). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load() {
  const root = path.join(__dirname, '..');
  const files = require(path.join(root, 'js/manifest.js'));
  const store = {};
  const ctx = {
    console, Math, Date, JSON, Object, Array, Number, String, Boolean, Error, Set, Map, isNaN, parseFloat, parseInt, setTimeout, clearTimeout,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of files) {
    const code = fs.readFileSync(path.join(root, f), 'utf8');
    vm.runInContext(code, ctx, { filename: f });
  }
  ctx.LU.Ach.init();
  return { LU: ctx.LU, store };
}
module.exports = { load };
