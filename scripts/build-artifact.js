/* Builds the claude.ai artifact version of the site into dist-artifact/.
   The artifact page has no doctype/head/body: its <title>, font link and stylesheet come first,
   then the body markup and scripts. css/ and js/ are published next to it as supporting files.
   Usage: node scripts/build-artifact.js  -> prints the files map as JSON */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'dist-artifact');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const title = html.match(/<title>[\s\S]*?<\/title>/)[0];
const links = (html.match(/<link [^>]*>/g) || []).join('\n');
const body = html.match(/<body>([\s\S]*)<\/body>/)[1].trim();
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), `${title}\n<link rel="artifact-thumbnail" href="thumb.png">\n${links}\n${body}\n`);
fs.copyFileSync(path.join(root, 'img/og.png'), path.join(out, 'thumb.png'));
const files = {};
const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).forEach((e) => {
  const rel = path.posix.join(dir, e.name);
  if (e.isDirectory()) walk(rel); else files[rel] = rel;
});
walk('css'); walk('js');
console.log(JSON.stringify(files));
