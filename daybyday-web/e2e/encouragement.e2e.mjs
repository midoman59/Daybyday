// Parcours navigateur de la bulle d'encouragement (story 2.1) : 390 px clair et sombre, hors-ligne,
// mouvement réduit, contraste mesuré, parcours V1 inchangé (coche/décoche/anneau).
// Usage : npx ng build && NODE_PATH=<dossier node_modules global> node e2e/encouragement.e2e.mjs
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

const PHRASES = ['Bravo, une de faite !', 'Et hop, une de moins !', 'Super, ça avance !', 'Joli coup !', 'Yes, au suivant !', 'Quelle belle journée en route !', 'Chaque case compte, et celle-là aussi !', 'Nickel, continuez comme ça !', 'Vous êtes sur la bonne pente !', 'Bien joué, tranquillement !'];
let failed = 0;
const check = (label, ok, detail = '') => { if (!ok) failed += 1; console.log(`${ok ? 'OK    ' : 'ECHEC '} ${label}${detail ? ` — ${detail}` : ''}`); };
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const seed = () => {
  const now = new Date().toISOString();
  const names = ['Appeler le plombier', 'Acheter du pain', 'Dentiste', 'Ranger le garage', 'Écrire à Marie'];
  return JSON.stringify({ backlog: names.map((name, i) => ({ id: `t${i}`, type: 'task', name, createdAt: now })), today: names.map((_, i) => ({ itemId: `t${i}`, done: false })), currentDayKey: dayKey() });
};
const lum = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const bubbleText = (page) => page.locator('.encourage__bubble').allInnerTexts();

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
      // Hors-ligne : plus aucune requête réseau ne doit partir à partir d'ici.
      await context.setOffline(true);
      requests.length = 0;
      check(`${tag} : aucune bulle avant la première coche`, (await bubbleText(page)).length === 0);
      const live = await page.locator('.encourage').getAttribute('aria-live');
      check(`${tag} : région aria-live="polite"`, live === 'polite', String(live));

      const boxes = page.locator('input[type=checkbox]');
      await boxes.nth(0).focus();
      await boxes.nth(0).click();
      await page.waitForSelector('.encourage__bubble');
      const t0 = Date.now();
      const first = (await bubbleText(page))[0].trim();
      check(`${tag} : coche -> une des dix phrases`, PHRASES.includes(first), first);
      check(`${tag} : focus resté sur la case`, await page.evaluate(() => document.activeElement?.tagName === 'INPUT'));
      const m = await page.evaluate(() => {
        const b = document.querySelector('.encourage__bubble'); const s = getComputedStyle(b); const r = b.getBoundingClientRect();
        const nav = document.querySelector('app-floating-nav .nav').getBoundingClientRect();
        return { bg: s.backgroundColor, fg: s.color, anim: s.animationName, dur: s.animationDuration, pe: getComputedStyle(b.parentElement).pointerEvents, bottom: r.bottom, navTop: nav.top, left: r.left, right: r.right };
      });
      check(`${tag} : contraste texte/fond ≥ 4,5`, ratio(m.fg, m.bg) >= 4.5, `${ratio(m.fg, m.bg).toFixed(2)} (${m.fg} sur ${m.bg})`);
      check(`${tag} : bulle au-dessus de la navigation, dans l'écran`, m.bottom <= m.navTop && m.left >= 0 && m.right <= 390, `bas ${m.bottom} / nav ${m.navTop}`);
      check(`${tag} : bulle sans capture du toucher`, m.pe === 'none');
      if (reduced) check(`${tag} : aucune animation`, m.anim === 'none', m.anim);
      else check(`${tag} : fondu court autorisé (≤ 200 ms)`, m.anim !== 'none' && parseFloat(m.dur) <= 0.2, `${m.anim} ${m.dur}`);

      // coche rapprochée à ~1 s : remplacement, 1,8 s relancées
      await page.waitForTimeout(1000);
      await boxes.nth(1).click();
      await page.waitForTimeout(60);
      const second = await bubbleText(page);
      check(`${tag} : coche rapprochée -> une seule bulle, nouvelle phrase`, second.length === 1 && second[0].trim() !== first && PHRASES.includes(second[0].trim()), JSON.stringify(second));
      const t1 = Date.now();
      await page.waitForTimeout(1600);
      check(`${tag} : encore visible 1,6 s après la seconde coche`, (await bubbleText(page)).length === 1);
      await page.waitForSelector('.encourage__bubble', { state: 'detached', timeout: 1000 });
      const shown = Date.now() - t1;
      check(`${tag} : retirée ≈ 1,8 s après la seconde coche`, shown >= 1700 && shown <= 2300, `${shown} ms`);

      // 10 coches/décoches de suite : jamais deux fois la même phrase d'affilée
      let prev = null; let repeats = 0;
      for (let i = 0; i < 10; i++) {
        await boxes.nth(2).check();
        await page.waitForTimeout(60);
        await page.waitForSelector('.encourage__bubble');
        const p = (await bubbleText(page))[0].trim();
        if (p === prev) repeats += 1;
        prev = p;
        await boxes.nth(2).uncheck();
      }
      check(`${tag} : 10 coches de suite sans répétition`, repeats === 0);

      // décoche : aucune bulle
      await page.waitForSelector('.encourage__bubble', { state: 'detached', timeout: 3000 });
      await boxes.nth(0).uncheck();
      await page.waitForTimeout(150);
      check(`${tag} : décoche -> aucune bulle`, (await bubbleText(page)).length === 0);

      // V1 inchangé : anneau et état coché
      await page.waitForTimeout(150);
      const ring = await page.locator('.ring__text').innerText();
      check(`${tag} : anneau 1/5 et ordre conservé`, ring === '1/5' && (await page.locator('.today-item__name').allInnerTexts()).map((s) => s.trim()).join('|') === 'Appeler le plombier|Acheter du pain|Dentiste|Ranger le garage|Écrire à Marie', ring);
      check(`${tag} : zéro requête réseau`, requests.length === 0, requests.join(', '));
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `ECHEC : ${failed}` : 'ALL PASS');
process.exit(failed ? 1 : 0);
