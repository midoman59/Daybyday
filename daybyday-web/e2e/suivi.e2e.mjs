// Parcours navigateur de l'écran Suivi (stories 4.1 et 4.2, vues Semaine et Mois) : journal seedé sur plusieurs semaines, horloge simulée (Paris),
// navigation, bornes d'un an, changement de jour, lecture seule, hors-ligne, 360 / 390 / 1200 px en clair et en sombre,
// texte zoomé à 200 %. Usage : npx ng build && NODE_PATH=<dossier node_modules global> node e2e/suivi.e2e.mjs [dossier-de-captures]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('../dist/daybyday-web/browser/', import.meta.url));
const shotsDir = process.argv[2];
if (shotsDir) await mkdir(shotsDir, { recursive: true });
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
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// --- journal de test : vendredi 11 décembre 2026 (Paris), 400 jours d'historique ---
const TODAY = '2026-12-11';
const shift = (key, days) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10); };
const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const weekday = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
// État attendu d'un jour passé selon le motif du journal (d = jours avant aujourd'hui) : 0 complète, 1 en partie, 2 rien de coché, 3 sans entrée.
const PATTERN = ['complète', 'en partie', 'pas faite', 'pas faite'];
const expected = (key, today = TODAY) => {
  const [y, m, d] = key.split('-').map(Number);
  const year = y === Number(today.slice(0, 4)) ? '' : ` ${y}`;
  const days = Math.round((Date.parse(TODAY) - Date.parse(key)) / 86_400_000); // le journal est posé relativement au 11 décembre
  const state = key > today ? 'à venir' : days < 0 || days > 365 ? 'pas faite' : PATTERN[days % 4];
  return `${WEEKDAYS[weekday(key)]} ${d === 1 ? '1er' : d} ${MONTHS[m - 1]}${year}${key === today ? ", aujourd'hui" : ''} : ${state}`;
};
const mondayOf = (key) => shift(key, -((weekday(key) + 6) % 7));
const weekLabels = (monday, today = TODAY) => Array.from({ length: 7 }, (_, i) => expected(shift(monday, i), today));
const daysIn = (first) => { const [y, m] = first.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
const monthLabels = (first, today = TODAY) => Array.from({ length: daysIn(first) }, (_, i) => expected(shift(first, i), today));
const monthName = (first) => { const [y, m] = first.split('-').map(Number); const n = MONTHS[m - 1]; return `${n[0].toUpperCase()}${n.slice(1)} ${y}`; };

function journal() {
  const items = Array.from({ length: 6 }, (_, i) => ({ id: `i${i}`, type: 'task', name: `Tâche ${i}`, createdAt: '2025-01-05T08:00:00.000Z', updatedAt: 1, deviceId: 'd' }));
  const entries = [];
  for (let d = 0; d <= 400; d++) {
    const date = shift(TODAY, -d);
    if (d % 4 === 3) continue; // jour sans entrée
    const done = d % 4 === 0 ? 4 : d % 4 === 1 ? 2 : 0;
    for (let k = 0; k < 4; k++) entries.push({ date, itemId: `i${k}`, done: k < done, added: true, addedAt: 10 + k, updatedAt: Date.parse(`${date}T09:00:00Z`) + k, deviceId: 'd' });
  }
  return JSON.stringify({ version: 2, items, entries });
}
// Les cases cochées d'aujourd'hui : d = 0 -> 4 cochées sur 4 (complète). Les entrées de J-400 sont purgées à l'ouverture (plus d'un an).
const SEED = journal();

const browser = await chromium.launch({ args: ['--no-sandbox'] });
async function open(width, theme, { iso = `${TODAY}T12:00:00Z`, hash = 'suivi', reduced = true, timezoneId } = {}) {
  const context = await browser.newContext({ ...(timezoneId ? { timezoneId } : {}), colorScheme: theme, viewport: { width, height: 780 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await context.addInitScript((s) => { if (localStorage.getItem('__seeded') === null) { localStorage.setItem('__seeded', '1'); localStorage.setItem('daybyday.v2', s); } }, SEED);
  const page = await context.newPage();
  await page.clock.install({ time: new Date(iso) });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}#/${hash}`);
  await page.waitForSelector(hash === 'suivi' ? 'app-suivi' : 'app-today');
  await page.waitForTimeout(150);
  return { context, page, errors };
}
const labels = (page) => page.locator('.suivi__cells [role="img"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
const title = (page) => page.locator('.suivi__title').innerText();
const raw = (page) => page.evaluate(() => localStorage.getItem('daybyday.v2'));
const choose = async (page, name) => { await page.getByRole('button', { name, exact: true }).click(); await page.waitForTimeout(80); };
const arrow = (page, name) => page.getByRole('button', { name, exact: true });
const settle = (page) => page.waitForTimeout(80);
const foreground = (page) => page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });

try {
  // 1. Parcours à 390 px, clair : navigation, états, semaines, bornes, lecture seule, hors requêtes.
  {
    const { context, page, errors } = await open(390, 'light', { hash: 'today' });
    check('Today : aucune case ni libellé du Suivi', (await page.locator('.cell, .suivi').count()) === 0 && !(await page.locator('main').innerText()).includes('Suivi'));
    const links = await page.locator('app-floating-nav a').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    check('trois destinations : Today, Backlog, Suivi', same(links, ['Today', 'Backlog', 'Suivi']), links.join(', '));
    const rawToday = await raw(page);
    await page.getByRole('link', { name: 'Suivi', exact: true }).click();
    await page.waitForSelector('app-suivi');
    await settle(page);
    check('Suivi : route /suivi, destination marquée courante', page.url().endsWith('#/suivi') && (await page.locator('app-floating-nav [aria-current="page"]').getAttribute('aria-label')) === 'Suivi');
    check('icône chart-no-axes-column dans la navigation', (await page.locator('app-floating-nav a[aria-label="Suivi"] svg').count()) === 1);
    check('titre « Semaine du 7 au 13 décembre »', (await title(page)) === 'Semaine du 7 au 13 décembre', await title(page));
    check('initiales L M M J V S D', same(await page.locator('.suivi__initials span').allInnerTexts(), ['L', 'M', 'M', 'J', 'V', 'S', 'D']));
    check('semaine courante : libellés des sept jours', same(await labels(page), weekLabels('2026-12-07')), (await labels(page)).join(' | '));
    const forms = await page.locator('.suivi__cells .cell').evaluateAll((els) => els.map((e) => ({ c: e.className.replace('cell', '').trim(), t: e.textContent.trim(), svg: !!e.querySelector('svg') })));
    check('formes : coche, vide, vide, ½, aujourd\'hui plein, à venir ×2 (sans numéro visible)', forms[0].svg && forms[3].t === '½' && !forms[1].svg && forms[1].t === '' && forms[2].t === '' && forms[4].c.includes('cell--today') && forms[5].c.includes('cell--future') && forms[6].c.includes('cell--future') && forms.every((f) => !/\d/.test(f.t)), JSON.stringify(forms));
    check('légende permanente', same((await page.locator('.suivi__legend li').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()), ['Journée complète', '½ En partie', 'Pas faite']));
    const text = (await page.locator('main').innerText()).toLowerCase();
    check('aucune statistique (%, série, score, moyenne)', !/%|série|serie|streak|score|moyenne/.test(text));

    // aucune requête pendant la navigation entre semaines (calcul local)
    const requests = [];
    page.on('request', (r) => requests.push(r.url()));
    await arrow(page, 'Période précédente').click(); await settle(page);
    check('flèche précédente : semaine du 30 novembre au 6 décembre', (await title(page)) === 'Semaine du 30 novembre au 6 décembre' && same(await labels(page), weekLabels('2026-11-30')));
    for (let i = 0; i < 2; i++) { await arrow(page, 'Période précédente').click(); await settle(page); }
    check('trois semaines en arrière : libellés exacts', same(await labels(page), weekLabels('2026-11-16')) && (await title(page)) === 'Semaine du 16 au 22 novembre');
    check('semaine passée : ni anneau ni « à venir »', (await page.locator('.cell--today, .cell--future').count()) === 0);
    await arrow(page, 'Période suivante').click(); await settle(page);
    check('flèche suivante : +7 jours', (await title(page)) === 'Semaine du 23 au 29 novembre');
    check('navigation sans aucune requête', requests.length === 0, requests.join(', '));

    // retour à la semaine courante, flèche suivante en butée
    for (let i = 0; i < 2; i++) { await arrow(page, 'Période suivante').click(); await settle(page); }
    check('semaine courante : flèche suivante visible, désactivée et annoncée', (await arrow(page, 'Période suivante').getAttribute('aria-disabled')) === 'true' && await arrow(page, 'Période suivante').isVisible());
    await arrow(page, 'Période suivante').click({ force: true }); await settle(page); // `aria-disabled` : Playwright la juge inactive, on force le clic
    check('flèche en butée inerte', (await title(page)) === 'Semaine du 7 au 13 décembre');

    // un an en arrière : 52 clics jusqu'à la semaine contenant J-365 (jeudi 11 décembre 2025)
    for (let i = 0; i < 52; i++) { await arrow(page, 'Période précédente').click(); }
    await settle(page);
    check('52 semaines en arrière : « Semaine du 8 au 14 décembre 2025 »', (await title(page)) === 'Semaine du 8 au 14 décembre 2025', await title(page));
    check('semaine de J-365 : flèche précédente désactivée, jours de la semaine exacts', (await arrow(page, 'Période précédente').getAttribute('aria-disabled')) === 'true' && same(await labels(page), weekLabels('2025-12-08')), (await labels(page)).join(' | '));
    await arrow(page, 'Période précédente').click({ force: true }); await settle(page);
    check('au-delà d\'un an : la semaine ne bouge pas', (await title(page)) === 'Semaine du 8 au 14 décembre 2025');
    check('jours de plus d\'un an purgés : « pas faite »', (await labels(page))[0] === 'lundi 8 décembre 2025 : pas faite');
    await arrow(page, 'Période précédente').focus();
    await page.keyboard.press('Enter'); await settle(page);
    check('clavier : la flèche en butée garde le focus', await arrow(page, 'Période précédente').evaluate((el) => el === document.activeElement));
    check('lecture seule : daybyday.v2 identique à l\'octet près', (await raw(page)) === rawToday);
    check('daybyday.state jamais écrit', (await page.evaluate(() => localStorage.getItem('daybyday.state'))) === null);
    check('aucune erreur JS', errors.length === 0, errors.join('; '));
    await context.close();
  }


  // 1b. Vue Mois à 390 px, clair (story 4.2) : bascule, alignement, mois voisins, bornes, lecture seule.
  {
    const { context, page, errors } = await open(390, 'light');
    const rawBefore = await raw(page);
    const pressed = () => page.locator('.pill-group button').evaluateAll((els) => els.map((e) => `${e.textContent.trim()}=${e.getAttribute('aria-pressed')}`));
    check('bascule : Semaine appuyée à l\'ouverture', same(await pressed(), ['Semaine=true', 'Mois=false']), (await pressed()).join(','));
    await arrow(page, 'Période précédente').click(); await settle(page);
    await choose(page, 'Mois');
    check('Mois : segment appuyé annoncé', same(await pressed(), ['Semaine=false', 'Mois=true']));
    check('changement de vue : retour au mois courant « Décembre 2026 »', (await title(page)) === 'Décembre 2026', await title(page));
    check('Mois : 31 cases aux libellés exacts (états identiques au journal)', same(await labels(page), monthLabels('2026-12-01')), (await labels(page)).slice(0, 8).join(' | '));
    const geo = await page.evaluate(() => { const x = (el) => Math.round(el.getBoundingClientRect().left); const ini = [...document.querySelectorAll('.suivi__initials span')].map(x); const cells = [...document.querySelectorAll('.suivi__cells .cell')]; const tops = new Set(cells.map((c) => Math.round(c.getBoundingClientRect().top))); return { first: x(cells[0]), second: x(cells[1]), ini, rows: tops.size, text: cells.map((c) => c.textContent.trim()).join('') }; });
    check('le 1er décembre (mardi) est sous la 2e initiale « M », le 7 sous « L »', Math.abs(geo.first - geo.ini[1]) <= 2 && Math.abs(geo.second - geo.ini[2]) <= 2, JSON.stringify(geo));
    check('5 lignes de cases en décembre 2026 ; aucun numéro de jour visible', geo.rows === 5 && !/\d/.test(geo.text), `${geo.rows} lignes`);
    const forms = await page.locator('.suivi__cells .cell').evaluateAll((els) => els.map((e) => e.className.replace('cell', '').trim() + (e.textContent.trim() ? ':' + e.textContent.trim() : '') + (e.querySelector('svg') ? ':svg' : '')));
    check('Mois : formes complète (coche), ½, aujourd\'hui, à venir', forms[0].includes('cell--complete') === false && forms[10].includes('cell--today') && forms[11].includes('cell--future') && forms.filter((f) => f.includes('cell--future')).length === 20 && forms.filter((f) => f.includes('cell--today')).length === 1, forms.slice(0, 12).join(' | '));
    check('Mois : légende permanente', (await page.locator('.suivi__legend li').count()) === 3);
    check('Mois : aucune statistique', !/%|série|score|moyenne/.test((await page.locator('main').innerText()).toLowerCase()));

    const requests = [];
    page.on('request', (r) => requests.push(r.url()));
    await arrow(page, 'Période précédente').click(); await settle(page);
    check('mois précédent : Novembre 2026, 30 cases, libellés exacts', (await title(page)) === 'Novembre 2026' && same(await labels(page), monthLabels('2026-11-01')));
    check('novembre 2026 commence un dimanche : première case en colonne 7', await page.evaluate(() => { const c = document.querySelector('.suivi__cells .cell').getBoundingClientRect().left; const d = [...document.querySelectorAll('.suivi__initials span')][6].getBoundingClientRect().left; return Math.abs(c - d) <= 2; }));
    await arrow(page, 'Période suivante').click(); await settle(page);
    check('mois suivant : retour à Décembre 2026, flèche suivante désactivée', (await title(page)) === 'Décembre 2026' && (await arrow(page, 'Période suivante').getAttribute('aria-disabled')) === 'true');
    await arrow(page, 'Période suivante').click({ force: true }); await settle(page);
    check('pas de mois futur : flèche en butée inerte', (await title(page)) === 'Décembre 2026');

    // un an en arrière : 12 clics jusqu'au mois contenant J-365 (11 décembre 2025)
    const seen = [];
    for (let i = 0; i < 12; i++) { await arrow(page, 'Période précédente').click(); await settle(page); seen.push(await title(page)); }
    check('12 mois en arrière : Décembre 2025, tous les mois traversés', seen.join(',') === ['Novembre 2026', 'Octobre 2026', 'Septembre 2026', 'Août 2026', 'Juillet 2026', 'Juin 2026', 'Mai 2026', 'Avril 2026', 'Mars 2026', 'Février 2026', 'Janvier 2026', 'Décembre 2025'].join(','), seen.join(','));
    check('Décembre 2025 : flèche précédente désactivée, libellés exacts (jours de plus d\'un an : pas faite)', (await arrow(page, 'Période précédente').getAttribute('aria-disabled')) === 'true' && same(await labels(page), monthLabels('2025-12-01')), (await labels(page)).slice(8, 14).join(' | '));
    await arrow(page, 'Période précédente').click({ force: true }); await settle(page);
    check('au-delà d\'un an : le mois ne bouge pas', (await title(page)) === 'Décembre 2025');
    // février : 28 jours (2026) ; mars 2026 : 31 jours commençant un dimanche, six lignes
    await choose(page, 'Mois'); // segment déjà actif : sans effet
    check('segment actif recliqué : période inchangée', (await title(page)) === 'Décembre 2025');
    for (let i = 0; i < 2; i++) { await arrow(page, 'Période suivante').click(); await settle(page); }
    check('Février 2026 : 28 cases', (await title(page)) === 'Février 2026' && (await labels(page)).length === 28 && same(await labels(page), monthLabels('2026-02-01')));
    await arrow(page, 'Période suivante').click(); await settle(page);
    const rows6 = await page.evaluate(() => new Set([...document.querySelectorAll('.suivi__cells .cell')].map((c) => Math.round(c.getBoundingClientRect().top))).size);
    check('Mars 2026 : 31 cases sur 6 lignes, libellés exacts', (await title(page)) === 'Mars 2026' && rows6 === 6 && same(await labels(page), monthLabels('2026-03-01')), `${rows6} lignes`);
    check('navigation par mois sans aucune requête', requests.length === 0, requests.join(', '));

    await choose(page, 'Semaine');
    check('retour à Semaine : semaine courante du 7 au 13 décembre', (await title(page)) === 'Semaine du 7 au 13 décembre' && same(await labels(page), weekLabels('2026-12-07')));
    await choose(page, 'Mois');
    check('mêmes libellés en Semaine et en Mois sur les jours communs', same((await labels(page)).slice(6, 13), weekLabels('2026-12-07')));
    const otherKeys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k !== '__seeded' && k !== 'daybyday.v2' && k !== 'daybyday.deviceId').join(','));
    check('Mois : daybyday.v2 identique à l\'octet près, rien d\'écrit pour la vue', (await raw(page)) === rawBefore && otherKeys === '', `${(await raw(page)) === rawBefore} / ${otherKeys}`);
    // la vue n'est pas mémorisée : rechargement = Semaine
    await page.reload(); await page.waitForSelector('app-suivi'); await settle(page);
    check('rechargement : retour sur Semaine (vue non mémorisée)', (await title(page)).startsWith('Semaine du'));
    check('aucune erreur JS', errors.length === 0, errors.join('; '));
    await context.close();
  }

  // 1c. Changement de jour en vue Mois, dernier jour du mois compris (E04-REQ-37).
  {
    const { context, page } = await open(390, 'light', { iso: '2026-12-31T20:00:00Z' }); // jeudi 31 décembre 21 h à Paris
    await choose(page, 'Mois');
    check('31 décembre : repère sur le 31, aucun jour à venir', (await labels(page))[30] === expected('2026-12-31', '2026-12-31') && (await page.locator('.cell--future').count()) === 0, (await labels(page))[30]);
    await page.clock.setSystemTime(new Date('2026-12-31T22:59:30Z'));
    await foreground(page); await settle(page);
    await page.clock.runFor(31_000); await settle(page); // minuit de Paris : 1er janvier 2027, minuteur interne
    check('minuit de Paris, mois courant : Janvier 2027, repère sur le 1er, 30 jours à venir', (await title(page)) === 'Janvier 2027' && (await labels(page)).length === 31 && (await labels(page))[0] === expected('2027-01-01', '2027-01-01') && (await page.locator('.cell--future').count()) === 30, `${await title(page)} / ${(await labels(page))[0]}`);
    await context.close();
    const b = await open(390, 'light');
    await choose(b.page, 'Mois');
    await arrow(b.page, 'Période précédente').click(); await settle(b.page);
    await b.page.clock.setSystemTime(new Date('2026-12-12T10:00:00Z'));
    await foreground(b.page); await settle(b.page);
    check('mois passé affiché : ne bouge pas quand la date change', (await title(b.page)) === 'Novembre 2026' && (await b.page.locator('.cell--today').count()) === 0);
    await choose(b.page, 'Semaine'); await choose(b.page, 'Mois');
    check('retour sur Mois : mois de la nouvelle date, repère sur le 12', (await title(b.page)) === 'Décembre 2026' && (await labels(b.page))[11].includes("aujourd'hui"));
    await b.context.close();
    // fuseau d'appareil sans effet : minuit de Paris le 1er décembre = 30 novembre ailleurs
    for (const timezoneId of ['America/Los_Angeles', 'Pacific/Auckland', 'Europe/Paris']) {
      const c = await open(390, 'light', { iso: '2026-11-30T23:30:00Z', timezoneId });
      await choose(c.page, 'Mois');
      check(`appareil en ${timezoneId} : 1er décembre à Paris, Décembre 2026, repère sur le 1er`, (await title(c.page)) === 'Décembre 2026' && (await labels(c.page))[0] === expected('2026-12-01', '2026-12-01'), `${await title(c.page)} / ${(await labels(c.page))[0]}`);
      await c.context.close();
    }
  }

  // 2. Changement de jour, écran ouvert (E04-REQ-24).
  {
    const { context, page } = await open(390, 'light');
    check('avant minuit : vendredi repéré', (await labels(page))[4].includes("aujourd'hui") && (await labels(page))[5].endsWith('à venir'));
    await page.clock.setSystemTime(new Date('2026-12-12T10:00:00Z'));
    await foreground(page); await settle(page);
    check('samedi : repère déplacé, samedi n\'est plus « à venir »', (await labels(page))[4] === expected('2026-12-11', '2026-12-12') && (await labels(page))[5] === expected('2026-12-12', '2026-12-12') && (await page.locator('.cell--today').count()) === 1, (await labels(page)).join(' | '));
    await page.clock.setSystemTime(new Date('2026-12-13T22:59:30Z')); // dimanche 23:59:30 à Paris
    await foreground(page); await settle(page);
    check('dimanche 23 h 59 : toujours la semaine du 7 au 13', (await title(page)) === 'Semaine du 7 au 13 décembre' && (await labels(page))[6].includes("aujourd'hui"));
    await page.clock.runFor(31_000); await settle(page); // le minuteur de minuit tire seul
    check('minuit de Paris, sans action : semaine du 14 au 20, repère sur lundi', (await title(page)) === 'Semaine du 14 au 20 décembre' && (await labels(page))[0].includes("aujourd'hui") && (await labels(page))[1].endsWith('à venir'), `${await title(page)} / ${(await labels(page))[0]}`);
    await context.close();
  }

  // 3. Dimanche 23 h UTC = lundi à Paris (fuseau), puis dimanche de bascule d'heure.
  {
    const a = await open(390, 'light', { iso: '2026-12-06T23:30:00Z' });
    check('dimanche 23 h 30 UTC = lundi 0 h 30 à Paris : semaine du 7', (await title(a.page)) === 'Semaine du 7 au 13 décembre' && (await labels(a.page))[0].includes("aujourd'hui"));
    await a.context.close();
    const b = await open(390, 'light', { iso: '2026-03-29T21:30:00Z' });
    check('semaine du passage à l\'heure d\'été : 7 jours du 23 au 29 mars', (await title(b.page)) === 'Semaine du 23 au 29 mars' && (await labels(b.page)).length === 7, `${await title(b.page)} / ${(await labels(b.page)).join(' | ')}`);
    await b.context.close();
    // Le fuseau de l'appareil ne compte pas : même instant, appareils à Los Angeles, Auckland et Paris.
    for (const timezoneId of ['America/Los_Angeles', 'Pacific/Auckland', 'Europe/Paris']) {
      const c = await open(390, 'light', { iso: '2026-12-06T23:30:00Z', timezoneId });
      check(`appareil en ${timezoneId} : lundi 7 à Paris, semaine du 7 au 13, repère sur lundi`, (await title(c.page)) === 'Semaine du 7 au 13 décembre' && (await labels(c.page))[0] === expected('2026-12-07', '2026-12-07'), `${await title(c.page)} / ${(await labels(c.page))[0]}`);
      await c.context.close();
    }
  }

  // 4. Hors-ligne : l'écran s'affiche et se parcourt sans réseau.
  {
    const { context, page } = await open(390, 'light');
    await context.setOffline(true);
    await arrow(page, 'Période précédente').click(); await settle(page);
    check('hors-ligne : navigation entre semaines', (await title(page)) === 'Semaine du 30 novembre au 6 décembre' && same(await labels(page), weekLabels('2026-11-30')));
    await choose(page, 'Mois');
    await arrow(page, 'Période précédente').click(); await settle(page);
    check('hors-ligne : vue Mois et mois précédent', (await title(page)) === 'Novembre 2026' && same(await labels(page), monthLabels('2026-11-01')));
    await context.setOffline(false);
    await context.close();
  }

  // 5. Mesures : 360 / 390 / 1200 px, clair et sombre, texte zoomé à 200 % (viewport moitié).
  for (const theme of ['light', 'dark']) {
    for (const width of [360, 390, 1200]) {
      const { context, page } = await open(width, theme);
      const tag = `${theme} ${width}px`;
      const m = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect();
        const arrows = ['Période précédente', 'Période suivante'].map((n) => box(document.querySelector(`button[aria-label="${n}"]`)));
        const cells = [...document.querySelectorAll('.suivi__cells .cell')].map(box);
        const doc = document.documentElement;
        const reds = [...document.querySelectorAll('app-suivi *')].filter((n) => { const s = getComputedStyle(n); return [s.color, s.backgroundColor, s.borderTopColor, s.outlineColor].some((c) => { const k = c.match(/rgba?\((\d+), (\d+), (\d+)/); return k && Number(k[1]) > 150 && Number(k[1]) > Number(k[2]) + 60 && Number(k[1]) > Number(k[3]) + 60; }); }).length;
        const anim = [...document.querySelectorAll('app-suivi *')].filter((n) => getComputedStyle(n).transitionDuration.split(',').some((d) => parseFloat(d) > 0) || getComputedStyle(n).animationName !== 'none').length;
        const styles = (el) => { const s = getComputedStyle(el); return { bg: s.backgroundColor, bgi: s.backgroundImage, bs: s.borderTopStyle, bc: s.borderTopColor }; };
        const c = [...document.querySelectorAll('.suivi__cells .cell')];
        return { arrows: arrows.map((r) => [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]), cellW: Math.round(cells[0].width), cellH: Math.round(cells[0].height), overflow: doc.scrollWidth > window.innerWidth, reds, anim, styles: [0, 3, 1, 4, 5].map((i) => styles(c[i])), legend: document.querySelectorAll('.suivi__legend li').length, bg: getComputedStyle(document.body).backgroundColor, primary: getComputedStyle(document.documentElement).getPropertyValue('--dbd-primary').trim() };
      });
      check(`${tag} : flèches >= 44 x 44 px`, m.arrows.every(([w, h]) => w >= 44 && h >= 44), JSON.stringify(m.arrows));
      check(`${tag} : cases carrées`, m.cellW === m.cellH && m.cellW >= 20, `${m.cellW}x${m.cellH}`);
      check(`${tag} : aucun défilement horizontal`, !m.overflow);
      check(`${tag} : aucune teinte rouge`, m.reds === 0, String(m.reds));
      check(`${tag} : prefers-reduced-motion sans transition ni animation`, m.anim === 0, String(m.anim));
      const [full, part, none, today, future] = m.styles;
      check(`${tag} : plein / rayé / vide / tirets distincts par la forme`, full.bg !== 'rgba(0, 0, 0, 0)' && part.bgi.includes('repeating-linear-gradient') && none.bgi === 'none' && none.bg === 'rgba(0, 0, 0, 0)' && future.bs === 'dashed' && none.bs === 'solid', JSON.stringify(m.styles));
      if (shotsDir && width !== 360) await page.screenshot({ path: join(shotsDir, `suivi-${theme}-${width}.png`) });
      // vue Mois : bascule, flèches, cases, formes, couleurs
      const seg = await page.evaluate(() => [...document.querySelectorAll('.pill-group button')].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }));
      check(`${tag} : segments de la bascule >= 44 x 44 px`, seg.length === 2 && seg.every(([w, h]) => w >= 44 && h >= 44), JSON.stringify(seg));
      await choose(page, 'Mois');
      const mm = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect();
        const cells = [...document.querySelectorAll('.suivi__cells .cell')];
        const doc = document.documentElement;
        const reds = [...document.querySelectorAll('app-suivi *')].filter((n) => { const s = getComputedStyle(n); return [s.color, s.backgroundColor, s.borderTopColor, s.outlineColor].some((c) => { const k = c.match(/rgba?\((\d+), (\d+), (\d+)/); return k && Number(k[1]) > 150 && Number(k[1]) > Number(k[2]) + 60 && Number(k[1]) > Number(k[3]) + 60; }); }).length;
        const small = [...document.querySelectorAll('app-suivi button, app-floating-nav a')].filter((b) => box(b).width < 43.5 || box(b).height < 43.5).length;
        const kinds = (cls) => cells.filter((c) => c.classList.contains(cls)).length;
        const partial = document.querySelector('.cell--partial:not(.cell--legend)');
        return { n: cells.length, w: Math.round(box(cells[0]).width), h: Math.round(box(cells[0]).height), overflow: doc.scrollWidth > window.innerWidth, reds, small, complete: kinds('cell--complete'), part: kinds('cell--partial'), future: kinds('cell--future'), today: kinds('cell--today'), stripes: partial ? getComputedStyle(partial).backgroundImage.includes('repeating-linear-gradient') : false, dashed: getComputedStyle(document.querySelector('.cell--future')).borderTopStyle };
      });
      check(`${tag} : Mois : 31 cases carrées >= 20 px, aucun défilement horizontal, aucune teinte rouge, cibles >= 44 px`, mm.n === 31 && mm.w === mm.h && mm.w >= 20 && !mm.overflow && mm.reds === 0 && mm.small === 0, JSON.stringify(mm));
      check(`${tag} : Mois : formes plein / rayé / tirets, un seul repère d'aujourd'hui`, mm.complete > 0 && mm.part > 0 && mm.stripes && mm.dashed === 'dashed' && mm.future === 20 && mm.today === 1, JSON.stringify(mm));
      if (shotsDir && width !== 360) await page.screenshot({ path: join(shotsDir, `suivi-mois-${theme}-${width}.png`) });
      await context.close();
      // texte zoomé à 200 % : le viewport CSS est divisé par deux, la mise en page ne doit pas déborder
      const z = await open(Math.round(width / 2), theme);
      const overflow = await z.page.evaluate(() => ({ o: document.documentElement.scrollWidth > window.innerWidth, w: document.documentElement.scrollWidth, v: window.innerWidth, tile: document.querySelector('.suivi__tile').getBoundingClientRect().width, vis: document.querySelectorAll('.suivi__legend li').length }));
      check(`${tag} zoom 200 % (${Math.round(width / 2)} px) : aucun défilement horizontal, légende présente`, !overflow.o && overflow.vis === 3, JSON.stringify(overflow));
      await choose(z.page, 'Mois');
      const zm = await z.page.evaluate(() => ({ o: document.documentElement.scrollWidth > window.innerWidth, w: document.documentElement.scrollWidth, v: window.innerWidth, vis: document.querySelectorAll('.suivi__legend li').length, seg: [...document.querySelectorAll('.pill-group button')].every((b) => b.getBoundingClientRect().height >= 43.5) }));
      check(`${tag} zoom 200 % (${Math.round(width / 2)} px) : Mois sans défilement horizontal, légende présente, segments >= 44 px`, !zm.o && zm.vis === 3 && zm.seg, JSON.stringify(zm));
      await z.context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `ECHEC : ${failed} contrôle(s)` : 'ALL PASS');
process.exit(failed ? 1 : 0);
