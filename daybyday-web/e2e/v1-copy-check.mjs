// Contrôle d'une COPIE RÉELLE de `daybyday.state` (story 3.3, E03-REQ-42), à lancer par le créateur sur sa machine.
// La copie reste en dehors du dépôt : on passe son chemin en argument, rien n'est écrit dans le dépôt, et les noms ne
// sont affichés qu'avec --verbose. Le script charge l'app construite, dépose la copie comme l'aurait fait la V1, puis
// compare Today et Backlog affichés à ceux que la V1 aurait montrés (son algorithme de changement de jour compris).
// Usage : npx ng build && NODE_PATH=<dossier node_modules global> node e2e/v1-copy-check.mjs <copie.json> [--verbose]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const copyPath = args.find((a) => !a.startsWith('--'));
if (!copyPath) {
  console.error('Usage : node e2e/v1-copy-check.mjs <copie de daybyday.state.json> [--verbose]');
  process.exit(2);
}
if (resolve(copyPath).startsWith(resolve(fileURLToPath(new URL('../..', import.meta.url))))) {
  console.error('Refusé : la copie réelle ne doit jamais se trouver dans le dépôt. Déplacez-la en dehors puis relancez.');
  process.exit(2);
}

let v1Raw = (await readFile(copyPath, 'utf8')).replace(/^﻿/, '').trim();
try {
  const once = JSON.parse(v1Raw);
  if (typeof once === 'string') v1Raw = once; // valeur copiée avec ses guillemets
} catch {
  console.error('La copie n\'est pas un JSON lisible.');
  process.exit(2);
}
const v1 = JSON.parse(v1Raw);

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

// Ce que la V1 aurait affiché aujourd'hui (date de Paris) : l'état tel quel s'il est du jour, sinon son changement de jour.
const parisToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const weekday = new Date(`${parisToday}T12:00:00Z`).getUTCDay();
const backlog = Array.isArray(v1.backlog) ? v1.backlog.filter((i) => i && typeof i.id === 'string') : [];
const todayRows = (Array.isArray(v1.today) ? v1.today : []).filter((e) => backlog.some((i) => i.id === e?.itemId));
let expBacklog = backlog;
let expToday = todayRows.map((e) => ({ name: backlog.find((i) => i.id === e.itemId).name, done: e.done === true }));
if (v1.currentDayKey !== parisToday) {
  const doneIds = new Set(todayRows.filter((e) => e.done).map((e) => e.itemId));
  expBacklog = backlog.filter((i) => !(i.type === 'task' && doneIds.has(i.id)));
  expToday = expBacklog.filter((i) => i.type === 'habit' && (i.daysOfWeek ?? []).includes(weekday)).map((i) => ({ name: i.name, done: false }));
}

let failed = 0;
const check = (label, ok, detail = '') => { if (!ok) failed += 1; console.log(`${ok ? 'OK    ' : 'ECHEC '} ${label}${detail ? ` — ${detail}` : ''}`); };
const text = async (page, sel) => (await page.locator(sel).allInnerTexts()).map((s) => s.trim());

const browser = await chromium.launch({ args: ['--no-sandbox'] });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 780 } });
  await context.addInitScript(([s]) => { if (localStorage.getItem('__seeded') === null) { localStorage.setItem('__seeded', '1'); localStorage.setItem('daybyday.state', s); } }, [v1Raw]);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const snapshot = async () => {
    await page.goto(`${base}#/today`); await page.waitForSelector('app-today'); await page.waitForTimeout(200);
    const today = await text(page, '.today-item__name');
    await page.goto(`${base}#/backlog`); await page.waitForSelector('app-backlog'); await page.waitForTimeout(200);
    return { today, backlog: await text(page, '.backlog-row__name') };
  };
  const show = (list) => (verbose ? `: ${list.join(' | ')}` : '');

  console.log(`Copie : ${backlog.length} éléments, ${todayRows.length} lignes de Today, jour de la copie ${v1.currentDayKey || '(absent)'}, aujourd'hui ${parisToday}`);
  const first = await snapshot();
  check(`Backlog : ${first.backlog.length} éléments affichés, ${expBacklog.length} attendus, même ordre`, JSON.stringify(first.backlog) === JSON.stringify(expBacklog.map((i) => i.name)), show(first.backlog));
  check(`Today : ${first.today.length} lignes affichées, ${expToday.length} attendues, même ordre`, JSON.stringify(first.today) === JSON.stringify(expToday.map((e) => e.name)), show(first.today));
  await page.goto(`${base}#/today`); await page.waitForSelector('app-today'); await page.waitForTimeout(200);
  const checked = await page.locator('.today-item input[type="checkbox"], .today-item [role="checkbox"]').evaluateAll((els) => els.map((e) => e.checked === true || e.getAttribute('aria-checked') === 'true'));
  if (checked.length === expToday.length) {
    check('Today : cases cochées identiques', JSON.stringify(checked) === JSON.stringify(expToday.map((e) => e.done)));
  }
  check('daybyday.state identique octet pour octet', (await page.evaluate(() => localStorage.getItem('daybyday.state'))) === v1Raw);
  const v2 = await page.evaluate(() => localStorage.getItem('daybyday.v2'));
  check('journal V2 écrit', !!v2, v2 ? `${v2.length} caractères` : 'absent');
  await page.reload();
  const second = await snapshot();
  check('rouvert : même affichage', JSON.stringify(second) === JSON.stringify(first));
  check('aucune erreur de page', errors.length === 0, errors.join(' ; '));
} finally {
  await browser.close();
  server.close();
}
console.log(failed === 0 ? '\nTOUT EST BON : comparez maintenant à l\'œil l\'écran de l\'app déployée (ordre et cases) et dites-le à Amelia.' : `\n${failed} ECHEC(S)`);
process.exit(failed === 0 ? 0 : 1);
