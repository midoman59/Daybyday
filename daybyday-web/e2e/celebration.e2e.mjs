// Parcours navigateur de la fin de journée (story 2.2) : 390 px clair/sombre/mouvement réduit,
// bandeau role=status, confettis ~3 s (inertes) ou absents, retrait à la décoche, hors-ligne,
// contraste mesuré, 0 débordement, 0 cible < 44 px.
// Usage : npx ng build && NODE_PATH=<dossier node_modules global> node e2e/celebration.e2e.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('../dist/daybyday-web/browser/', import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  let file = join(root, path === '/' ? 'index.html' : path);
  if (!file.startsWith(root) || !existsSync(file)) file = join(root, 'index.html');
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
  res.end(await readFile(file));
}).listen(0);
const base = `http://localhost:${server.address().port}/`;

let failed = 0;
const check = (label, ok, detail = '') => { if (!ok) failed += 1; console.log(`${ok ? 'OK    ' : 'ECHEC '} ${label}${detail ? ` — ${detail}` : ''}`); };
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const NAMES = ['Appeler le plombier', 'Acheter du pain', 'Dentiste'];
const seed = (doneAll = false) => {
  const now = new Date().toISOString();
  return JSON.stringify({ backlog: NAMES.map((name, i) => ({ id: `t${i}`, type: 'task', name, createdAt: now })), today: NAMES.map((_, i) => ({ itemId: `t${i}`, done: doneAll })), currentDayKey: dayKey() });
};
const lum = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const count = (page, sel) => page.locator(sel).count();

async function audit(page, tag) {
  const r = await page.evaluate(() => {
    const small = [...document.querySelectorAll('button, a, input[type=checkbox], label.check')]
      .filter((e) => e.getBoundingClientRect().width > 0)
      .map((e) => { const b = e.getBoundingClientRect(); return { n: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30), w: b.width, h: b.height }; })
      .filter((b) => b.w < 43.5 || b.h < 43.5);
    return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, small };
  });
  check(`${tag} : 0 débordement horizontal`, r.overflow <= 0, `${r.overflow}px`);
  check(`${tag} : 0 cible < 44 px`, r.small.length === 0, JSON.stringify(r.small));
}

try {
  for (const theme of ['light', 'dark']) {
    for (const reduced of [false, true]) {
      const tag = `${theme} 390px${reduced ? ' mouvement réduit' : ''}`;
      const context = await browser.newContext({ colorScheme: theme, viewport: { width: 390, height: 780 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
      await context.addInitScript((s) => { if (!localStorage.getItem('daybyday.state')) localStorage.setItem('daybyday.state', s); }, seed());
      const page = await context.newPage();
      const requests = [];
      page.on('request', (r) => requests.push(r.url()));
      await page.goto(base);
      await page.waitForSelector('app-today');
      await page.waitForTimeout(300);
      await context.setOffline(true);
      requests.length = 0;

      const boxes = page.locator('input[type=checkbox]');
      check(`${tag} : aucun bandeau ni confetti au départ`, (await count(page, '.today__banner')) === 0 && (await count(page, '.confetti__piece')) === 0);
      await boxes.nth(0).click();
      await boxes.nth(1).click();
      await page.waitForTimeout(100);
      check(`${tag} : deux cases sur trois -> ni bandeau ni confetti`, (await count(page, '.today__banner')) === 0 && (await count(page, '.confetti__piece')) === 0);

      await boxes.nth(2).focus();
      await boxes.nth(2).click();
      await page.waitForSelector('.today__banner');
      const t0 = Date.now();
      const role = await page.locator('.today__banner').getAttribute('role');
      check(`${tag} : bandeau role="status" « Journée terminée — bravo ! »`, role === 'status' && (await page.locator('.today__banner').innerText()).trim() === 'Journée terminée — bravo !');
      check(`${tag} : sous-titre héros « Journée terminée. »`, (await page.locator('.today__subtitle').innerText()).trim() === 'Journée terminée.');
      check(`${tag} : focus resté sur la case`, await page.evaluate(() => document.activeElement?.tagName === 'INPUT'));
      const pieces = await count(page, '.confetti__piece');
      if (reduced) {
        check(`${tag} : zéro confetti`, pieces === 0, String(pieces));
      } else {
        check(`${tag} : confettis présents`, pieces > 0, `${pieces} pièces`);
        const m = await page.evaluate(() => {
          const c = document.querySelector('.confetti'); const p = document.querySelector('.confetti__piece');
          const hit = document.elementFromPoint(195, 200);
          return { pe: getComputedStyle(c).pointerEvents, pos: getComputedStyle(c).position, anim: getComputedStyle(p).animationName, hitIsConfetti: !!hit?.closest('.confetti'), ah: c.getAttribute('aria-hidden') };
        });
        check(`${tag} : confettis inertes (pointer-events none, aria-hidden, aucun toucher capté)`, m.pe === 'none' && m.ah === 'true' && !m.hitIsConfetti, JSON.stringify(m));
        check(`${tag} : confettis animés`, m.anim.endsWith('confetti-fall'), m.anim);
        // pendant les confettis : une case reste touchable (décocher puis recocher relance)
        await audit(page, `${tag} pendant confettis`);
        await page.waitForSelector('.confetti', { state: 'detached', timeout: 4000 });
        const dur = Date.now() - t0;
        check(`${tag} : confettis retirés après ≈ 3 s`, dur >= 2700 && dur <= 3600, `${dur} ms`);
      }
      const bm = await page.evaluate(() => { const b = document.querySelector('.today__banner'); const s = getComputedStyle(b); const h = document.querySelector('.today__hero').getBoundingClientRect(); const r = b.getBoundingClientRect(); return { fg: s.color, bg: s.backgroundColor, below: r.top >= h.bottom, left: r.left, right: r.right, html: b.innerText }; });
      check(`${tag} : bandeau sous la tuile héros, dans l'écran`, bm.below && bm.left >= 0 && bm.right <= 390);
      check(`${tag} : contraste bandeau ≥ 4,5`, ratio(bm.fg, bm.bg) >= 4.5, ratio(bm.fg, bm.bg).toFixed(2));
      check(`${tag} : ni score, ni série, ni rouge`, !/série|score|streak|retard|hier/i.test(await page.locator('main').innerText()));
      await audit(page, `${tag} bandeau affiché`);

      // décoche : bandeau retiré
      await boxes.nth(2).uncheck();
      await page.waitForTimeout(150);
      check(`${tag} : décoche -> bandeau retiré, sous-titre retiré`, (await count(page, '.today__banner')) === 0 && (await count(page, '.today__subtitle')) === 0 && (await count(page, '.confetti__piece')) === 0);
      // recoche : bandeau + confettis relancés (sauf mouvement réduit)
      await boxes.nth(2).check();
      await page.waitForSelector('.today__banner');
      await page.waitForTimeout(100);
      check(`${tag} : recoche -> bandeau${reduced ? ', zéro confetti' : ' et confettis relancés'}`, reduced ? (await count(page, '.confetti__piece')) === 0 : (await count(page, '.confetti__piece')) > 0);
      // décoche pendant les confettis : arrêt immédiat
      await boxes.nth(2).uncheck();
      await page.waitForTimeout(100);
      check(`${tag} : décoche pendant les confettis -> arrêt immédiat`, (await count(page, '.confetti__piece')) === 0 && (await count(page, '.today__banner')) === 0);
      check(`${tag} : zéro requête réseau (hors-ligne)`, requests.length === 0, requests.join(', '));
      await context.close();

      // rechargement avec tout coché : bandeau sans confettis
      const ctx2 = await browser.newContext({ colorScheme: theme, viewport: { width: 390, height: 780 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
      await ctx2.addInitScript((s) => { localStorage.setItem('daybyday.state', s); }, seed(true));
      const p2 = await ctx2.newPage();
      await p2.goto(base);
      await p2.waitForSelector('app-today');
      await p2.waitForTimeout(300);
      check(`${tag} : rechargement tout coché -> bandeau sans confetti`, (await count(p2, '.today__banner')) === 1 && (await count(p2, '.confetti__piece')) === 0);
      await audit(p2, `${tag} rechargé`);
      await ctx2.close();
    }
  }
  // Today vide : pas de bandeau
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 } });
  await ctx.addInitScript(() => localStorage.setItem('daybyday.state', JSON.stringify({ backlog: [], today: [], currentDayKey: (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })() })));
  const pg = await ctx.newPage();
  await pg.goto(base); await pg.waitForSelector('app-today'); await pg.waitForTimeout(200);
  check('Today vide : aucun bandeau', (await count(pg, '.today__banner')) === 0);
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `ECHEC : ${failed}` : 'ALL PASS');
process.exit(failed ? 1 : 0);
