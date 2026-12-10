// Parcours navigateur de l'apparence : thème système, choix manuel persistant,
// absence de Material Symbols, police servie hors-ligne.
// Usage : npx ng build && NODE_PATH=<dossier node_modules global> node e2e/theme.e2e.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = fileURLToPath(new URL('../dist/daybyday-web/browser/', import.meta.url));
const design = readFileSync(fileURLToPath(new URL('../../_bmad-output/design-system/DESIGN.md', import.meta.url)), 'utf8');
const token = (name) => design.match(new RegExp(`^  ${name}: '(#[0-9A-Fa-f]{6})'`, 'm'))[1].toLowerCase();

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  let file = join(root, path === '/' ? 'index.html' : path);
  if (!file.startsWith(root) || !existsSync(file)) file = join(root, 'index.html');
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
  res.end(await readFile(file));
}).listen(0);
const base = `http://localhost:${server.address().port}/`;

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
let failed = 0;
const check = (label, ok, detail = '') => { if (!ok) failed += 1; console.log(`${ok ? 'OK    ' : 'ECHEC '} ${label}${detail ? ` — ${detail}` : ''}`); };

const browser = await chromium.launch({ args: ['--no-sandbox'] });
// Le thème se fond en 200 ms : on lit les couleurs une fois la transition finie.
const colors = async (page) => { await page.waitForTimeout(350); return page.evaluate(() => {
  const s = getComputedStyle(document.body);
  return { bg: s.backgroundColor, ink: s.color, primary: getComputedStyle(document.documentElement).getPropertyValue('--mat-sys-primary').trim().toLowerCase() };
}); };

try {
  // sombre du système, aucun choix enregistré.
  const context = await browser.newContext({ colorScheme: 'dark', viewport: { width: 390, height: 800 } });
  const page = await context.newPage();
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(base);
  await page.waitForSelector('app-today');
  let c = await colors(page);
  check('sombre système : fond = background-dark', c.bg === rgb(token('background-dark')), c.bg);
  check('sombre système : texte = ink-dark', c.ink === rgb(token('ink-dark')), c.ink);
  check('sombre système : accent = primary-dark', c.primary === token('primary-dark'), c.primary);

  // aucune icône Material, noms accessibles, cibles 44 px.
  const auditPage = () => page.evaluate(() => ({
    material: document.querySelectorAll('.material-symbols-rounded, mat-icon, [class*="material-symbols"]').length,
    // Un bouton ou lien sans texte doit porter un aria-label ; une icône décorative est masquée, une icône porteuse de sens est nommée.
    unnamed: [
      ...[...document.querySelectorAll('a, button')].filter((el) => el.querySelector('svg') && !el.textContent.trim() && !el.getAttribute('aria-label')),
      ...[...document.querySelectorAll('lucide-icon')].filter((el) => el.getAttribute('aria-hidden') !== 'true' && !el.getAttribute('aria-label')),
    ].length,
    icons: document.querySelectorAll('svg.lucide, svg[class*="lucide"]').length,
    small: [...document.querySelectorAll('.mat-mdc-icon-button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length,
  }));
  // Un élément dans le backlog pour auditer aussi ses icônes, puis tous les écrans.
  await page.getByRole('button', { name: 'Nouvelle tâche' }).click();
  await page.getByLabel('Nom de la nouvelle tâche').fill('Essai');
  await page.keyboard.press('Enter');
  const audit = { material: 0, unnamed: 0, icons: 0, small: 0 };
  for (const route of ['today', 'backlog', 'backlog/new', 'today/add', 'settings']) {
    await page.goto(`${base}#/${route}`);
    await page.waitForTimeout(400);
    const a = await auditPage();
    for (const k of Object.keys(audit)) audit[k] += a[k];
  }
  await page.goto(`${base}#/today`);
  check('aucune icône Material dans le rendu', audit.material === 0, String(audit.material));
  check('icônes Lucide rendues sur les 5 écrans', audit.icons >= 15, String(audit.icons));
  check('toute icône seule a un nom accessible', audit.unnamed === 0, String(audit.unnamed));
  check('boutons-icône >= 44 px', audit.small === 0, String(audit.small));
  check('aucune requête Google Fonts', !requests.some((u) => /googleapis|gstatic/.test(u)));

  // choix Clair depuis Réglages, sans rechargement, puis persistance.
  await page.getByRole('link', { name: 'Réglages' }).click();
  await page.waitForSelector('app-settings');
  check('route Réglages en hash', page.url().endsWith('#/settings'), page.url());
  const stateBefore = await page.evaluate(() => localStorage.getItem('daybyday.state'));
  await page.evaluate(() => { window.__noReload = true; });
  await page.getByRole('radio', { name: 'Clair' }).click();
  c = await colors(page);
  check('Clair appliqué sans rechargement', c.bg === rgb(token('background')) && await page.evaluate(() => window.__noReload === true), c.bg);
  check('clé dédiée daybyday.theme = light', await page.evaluate(() => localStorage.getItem('daybyday.theme')) === 'light');
  check('daybyday.state non touché', await page.evaluate(() => localStorage.getItem('daybyday.state')) === stateBefore);
  await page.reload();
  await page.waitForSelector('app-settings');
  c = await colors(page);
  check('Clair persiste après rechargement (système sombre)', c.bg === rgb(token('background')) && c.primary === token('primary'), c.bg);
  await page.getByRole('radio', { name: 'Auto' }).click();
  c = await colors(page);
  check('Auto : retour au sombre du système', c.bg === rgb(token('background-dark')) && await page.evaluate(() => localStorage.getItem('daybyday.theme')) === null, c.bg);

  // police hors-ligne après un premier chargement (service worker actif).
  await page.goto(base + '#/today');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(async () => (await caches.keys()).some((k) => k.includes('ngsw') && k.includes('assets')) || (await caches.keys()).length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('app-today');
  const font = await page.evaluate(async () => {
    await document.fonts.ready;
    const faces = [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === 'Plus Jakarta Sans');
    return { loaded: faces.some((f) => f.status === 'loaded'), statuses: faces.map((f) => f.status), used: getComputedStyle(document.body).fontFamily };
  });
  const cached = await page.evaluate(async () => { for (const k of await caches.keys()) { if ((await (await caches.open(k)).keys()).some((r) => /plus-jakarta-sans/.test(r.url))) return true; } return false; });
  check('woff2 présent dans le cache du service worker', cached);
  check('police Plus Jakarta Sans chargée hors-ligne', font.loaded, JSON.stringify(font));
  await context.setOffline(false);
  await context.close();
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `ECHEC : ${failed} contrôle(s)` : 'ALL PASS');
process.exit(failed ? 1 : 0);
