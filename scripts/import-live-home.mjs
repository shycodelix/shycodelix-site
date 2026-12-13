// Build the `/` route from the captured live page.
// Input:  refs/live-home/ (index.html + 7 CSS + fonts + images, see qa/capture.md)
// Output: app/live-home/body.html, app/live-home/home.css, public/live-home/**
// The capture is never edited. Run: node scripts/import-live-home.mjs
import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

const ROOT = process.cwd();
const CAP = path.join(ROOT, 'refs/live-home');
const PUB = path.join(ROOT, 'public/live-home');
const OUT = path.join(ROOT, 'app/live-home');
const html = fs.readFileSync(path.join(CAP, 'index.html'), 'utf8');

const cssOrder = [...html.matchAll(/<link rel="stylesheet" href="(\/_next\/static\/css\/[a-z0-9]+\.css)"/g)].map((m) => m[1]);
if (cssOrder.length === 0) throw new Error('no css links found');
const htmlCls = (html.match(/<html[^>]*class="([^"]*)"/) || [, ''])[1];

// 1. Fonts only. Every font the page loads is already in app/fonts under its
//    OFL licence; serve copies under /live-home/fonts and map the hashes.
const FONTS = {
  '57442dcd0682b729-s.p.ttf': ['app/fonts/archivo-variable.ttf', 'archivo-variable.ttf'],
  '65458149c0216615-s.p.ttf': ['app/fonts/dm-sans-variable.ttf', 'dm-sans-variable.ttf'],
  '6e2c0b91fa085f0d-s.p.ttf': ['app/fonts/press-start-2p.ttf', 'press-start-2p.ttf'],
  '961d42bcc96a3f71-s.p.ttf': ['app/fonts/silkscreen.ttf', 'silkscreen.ttf'],
  'e96e15292515bfc8-s.p.woff2': ['app/fonts/outfit-latin.woff2', 'outfit-latin.woff2'],
};
fs.mkdirSync(path.join(PUB, 'fonts'), { recursive: true });
for (const [, [from, to]] of Object.entries(FONTS)) fs.copyFileSync(path.join(ROOT, from), path.join(PUB, 'fonts', to));

// Images stay where the repo already keeps them: the capture serves the same
// files, so nothing is copied or duplicated.
// 2. Body markup, minus scripts and Next's stream markers.
let body = html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1];
// Keep structured data; drop the Next runtime.
body = body.replace(/<script\b(?![^>]*application\/ld\+json)[\s\S]*?<\/script>/g, '');
body = body.replace(/<!--\$\/?-->/g, '').replace(/<template\b[\s\S]*?<\/template>/g, '');
// Assets move under /live-home (fonts only); routes keep their own paths.
body = body.replace(/src="\//g, 'src="/live-home/').replace(/srcset="\//g, 'srcset="/live-home/');
body = body.replace(/href="(\/[^"]+\.(?:css|woff2?|ttf|png|jpe?g|webp|svg|gif))"/g, 'href="/live-home/$1"');
for (const dir of ['photos', 'kit', 'brands', 'work', 'avante', 'icon.png']) body = body.replaceAll(`/live-home/${dir}`, `/${dir}`);
// Images are served from the repo's own folders, so strip the prefix again.
body = body.replace(/\/live-home\/(photos|kit|brands|work|avante|icon\.png)/g, '/$1');
// The skip link and the custom cursor belong to the shell, not to the home.
body = body.replace(/<a class="skip-link"[\s\S]*?<\/a>/, '');
body = body.replace(/<div class="cur-(?:ring|dot)" aria-hidden="true">[\s\S]*?<\/div>/g, '');
// Accessibility fixes on the captured markup, applied here so the capture stays
// byte-identical: the visible brand text is in the link's own name, the filters
// take their name from their content, and the page title sits inside <main>.
body = body.replace('aria-label="shycodelix — top of the reader"', 'aria-label="shy* — top of the reader"');
body = body.replace(/ aria-label="[^"]*?— \d+ stor(?:y|ies)"/g, '');
// Buttons carry their visible text; a divergent aria-label only trips
// label-content-name-mismatch.
body = body.replace(/<button\b[^>]*>/g, (tag) => tag.replace(/ aria-label="[^"]*"/, ''));
body = body.replace(/<h1 class="sr-only">([\s\S]*?)<\/h1>/, '');
body = body.replace('<main id="content" data-skip-target="true" tabindex="-1">', '<main id="content" data-skip-target="true" tabindex="-1"><h1 class="sr-only">shycodelix — operations, production, content</h1>');
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'body.html'), body.trim());

// 3. One scoped stylesheet: every selector gets `.live-home`, fonts and images
//    point at the copied files, and :root / html / body become the wrapper.
const scope = '#live-home';
const isKeyframeSel = (sel) => /^(from|to|\d+%)$/.test(sel.trim());
const prefix = (sel) => {
  const s = sel.trim();
  if (!s) return s;
  if (/^(html|body|:root)$/.test(s)) return scope;
  if (s.startsWith(':root')) return s.replace(':root', scope);
  if (/^(html|body)([ .:[])/.test(s)) return s.replace(/^(html|body)/, scope);
  if (s.startsWith('*')) return s.replace('*', `${scope} *`);
  return `${scope} ${s}`;
};
// The capture uses its own easing curves; the project keeps four in
// REFERENCE-TOKENS.md, so each curve snaps to the nearest of them.
const EASE = [
  ['cubic-bezier(0.16, 1, 0.3, 1)', [0.16, 1, 0.3, 1]],
  ['cubic-bezier(0.22, 1, 0.36, 1)', [0.22, 1, 0.36, 1]],
  ['cubic-bezier(0.4, 0, 0.2, 1)', [0.4, 0, 0.2, 1]],
  ['cubic-bezier(0.65, 0, 0.35, 1)', [0.65, 0, 0.35, 1]],
];
function normaliseEasing(value) {
  return value.replace(/cubic-bezier\(([^)]+)\)/g, (whole, nums) => {
    const v = nums.split(',').map((n) => parseFloat(n));
    let best = EASE[0];
    let bestD = Infinity;
    for (const [name, ref] of EASE) {
      const d = v.reduce((a, n, i) => a + Math.abs(n - (ref[i] ?? 0)), 0);
      if (d < bestD) { bestD = d; best = [name, ref]; }
    }
    return best[0];
  });
}
const parts = [];
for (const css of cssOrder) {
  const text = fs.readFileSync(path.join(CAP, css.slice(1)), 'utf8');
  const root = postcss.parse(text, { from: css });
  root.walkRules((rule) => {
    if (rule.parent?.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
    if (isKeyframeSel(rule.selector)) return;
    rule.selector = rule.selectors.map(prefix).join(',');
  });
  // Motion always plays: the project forbids a reduced-motion variant, so the
  // capture's blocks go.
  root.walkAtRules('media', (at) => { if (/prefers-reduced-motion/.test(at.params)) at.remove(); });
  root.walkDecls((decl) => {
    for (const [hash, [, to]] of Object.entries(FONTS)) decl.value = decl.value.replaceAll(`url(/_next/static/media/${hash})`, `url(/live-home/fonts/${to})`);
    if (decl.value.includes('cubic-bezier')) decl.value = normaliseEasing(decl.value);
  });
  root.walkAtRules('font-face', (at) => { at.params = ''; });
  parts.push(root.toString());
}
// One declaration per line: the motion gate reads the sheet line by line.
const pretty = parts.join('\n').replace(/\{/g, '{\n').replace(/;/g, ';\n').replace(/\}/g, '}\n');
fs.writeFileSync(path.join(OUT, 'home.css'), `/* Generated by scripts/import-live-home.mjs from refs/live-home. Do not edit. */\n${pretty}`);
console.log(JSON.stringify({ css: cssOrder.length, bodyBytes: body.length, cssBytes: parts.join('').length, htmlCls }));
