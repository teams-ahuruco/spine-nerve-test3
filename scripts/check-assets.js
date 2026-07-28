const fs = require('fs');
const path = require('path');

JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
console.log('vercel.json: OK');

const missing = [];
const pages = fs.readdirSync('pages').filter((f) => f.endsWith('.html')).map((f) => path.join('pages', f));
const roots = ['index.html', '404.html', ...pages];
const re = /(?:href|src)=["']([^"'#?]+)/gi;

for (const file of roots) {
  const html = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = re.exec(html))) {
    let u = m[1];
    if (/^(https?:|mailto:|tel:|data:|\/\/)/i.test(u)) continue;
    if (u.startsWith('/')) u = u.slice(1);
    const base = path.dirname(file);
    const resolved = path.normalize(path.join(base === '.' ? '' : base, u));
    if (!fs.existsSync(resolved)) missing.push(`${file} -> ${u} (${resolved})`);
  }
}

const critical = [
  'css/styles.css',
  'css/custom.css',
  'js/app.js',
  'js/data.js',
  'js/icons.js',
  'js/page-nav.js',
  'assets/video/hero.mp4',
  'assets/logo/sl-blue.png',
  'assets/logo/sl-green.png',
  'assets/logo/sl-white-sm.png',
  'assets/patterns/pattern-topo.jpg',
  'api/appointments.js',
  'api/newsletter.js',
  'package.json'
];

for (const a of critical) {
  if (!fs.existsSync(a)) missing.push(`CRITICAL missing: ${a}`);
}

if (missing.length) {
  console.log('MISSING:');
  missing.forEach((x) => console.log(' - ' + x));
  process.exit(1);
}

console.log(`All local asset references resolve (${roots.length} HTML files).`);
