// Parcours navigateur du changement de jour (story 3.2) avec horloge simulée (Playwright clock) :
// passage de minuit de Paris app ouverte, retour au premier plan après plusieurs jours, deux onglets à minuit,
// parité avec l'algorithme V1 (changement de jour exécuté), aucun réseau, `daybyday.state` intact.
// Usage : npx ng build && NODE_PATH=<dossier node_modules global> node e2e/day-change.e2e.mjs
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
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const text = async (page, sel) => (await page.locator(sel).allInnerTexts()).map((s) => s.trim());
const settle = (page) => page.waitForTimeout(120);
const raw = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);
const journal = async (page) => JSON.parse(await raw(page, 'daybyday.v2'));

const MON = '2026-12-07'; // lundi
const t = (id, name) => ({ id, type: 'task', name, createdAt: '2026-11-01T08:00:00.000Z' });
const h = (id, name, daysOfWeek) => ({ id, type: 'habit', name, daysOfWeek, createdAt: '2026-11-01T08:00:00.000Z' });
const BACKLOG = [t('t1', 'Appeler le plombier'), h('h1', 'Sport', [1, 2, 3, 4, 5]), t('t2', 'Acheter du pain'), h('h2', 'Lire le mardi', [2]), t('t3', 'Dentiste')];
const v1 = (currentDayKey, today) => JSON.stringify({ backlog: BACKLOG, today, currentDayKey });

/** Contexte avec horloge simulée à `iso`, état V1 déposé une seule fois (comme l'ancienne app). */
async function open(iso, state, options = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, ...options });
  await context.addInitScript(([s]) => { if (s && localStorage.getItem('__seeded') === null) { localStorage.setItem('__seeded', '1'); localStorage.setItem('daybyday.state', s); } }, [state]);
  const page = await context.newPage();
  await page.clock.install({ time: new Date(iso) });
  const errors = [];
  const external = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => { if (!r.url().startsWith(base)) external.push(r.url()); });
  await page.goto(`${base}#/today`);
  await page.waitForSelector('app-today');
  await settle(page);
  return { context, page, errors, external };
}
const names = (page) => text(page, '.today-item__name');
const backlogNames = async (page) => { await page.goto(`${base}#/backlog`); await page.waitForSelector('app-backlog'); await settle(page); const r = await text(page, '.backlog-row__name'); await page.goto(`${base}#/today`); await page.waitForSelector('app-today'); await settle(page); return r; };
const foreground = (page) => page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });

/** Algorithme V1 (changement de jour exécuté), rejoué hors navigateur : la référence de parité. */
function v1Rollover(state, weekday) {
  const done = new Set(state.today.filter((e) => e.done).map((e) => e.itemId));
  const backlog = state.backlog.filter((i) => !(i.type === 'task' && done.has(i.id)));
  const today = backlog.filter((i) => i.type === 'habit' && i.daysOfWeek.includes(weekday)).map((i) => ({ itemId: i.id, done: false }));
  return { backlog, today };
}
const extra = [];
const nameOf = (id) => [...BACKLOG, ...extra].find((i) => i.id === id).name;

try {
  // 1. Minuit de Paris, app ouverte (lundi 23 h 59 min 30 s -> mardi), sans aucune action.
  {
    const V1 = v1(MON, [{ itemId: 'h1', done: false }]);
    const { page, errors, external, context } = await open('2026-12-07T22:59:30Z', V1, { timezoneId: 'Pacific/Auckland' });
    check('minuit : Today du lundi (Sport)', same(await names(page), ['Sport']), (await names(page)).join(' | '));
    check('minuit : date du lundi', (await text(page, '.today__date'))[0].toLowerCase() === 'lundi 7 décembre');
    await page.locator('.check__input').first().check();
    await settle(page);
    check('minuit : bandeau « Journée terminée » avant minuit', await page.locator('.today__banner').count() === 1);
    await page.clock.runFor(31_000);
    await settle(page);
    check('minuit : Today du mardi sans action (Sport décochée, Lire)', same(await names(page), ['Sport', 'Lire le mardi']), (await names(page)).join(' | '));
    check('minuit : date du mardi', (await text(page, '.today__date'))[0].toLowerCase() === 'mardi 8 décembre', (await text(page, '.today__date'))[0]);
    check('minuit : bandeau de la veille disparu', await page.locator('.today__banner').count() === 0);
    check('minuit : anneau 0/2', (await text(page, '.ring__text'))[0] === '0/2');
    check('minuit : aucune case cochée, aucune bulle', await page.locator('.check__input:checked').count() === 0 && await page.locator('.today__bubble').count() === 0);
    const j = await journal(page);
    check('minuit : l\'entrée du lundi est conservée cochée', j.entries.some((e) => e.date === MON && e.itemId === 'h1' && e.done));
    check('minuit : une seule entrée par habitude pour le mardi', j.entries.filter((e) => e.date === '2026-12-08').length === 2);
    check('minuit : daybyday.state intact', await raw(page, 'daybyday.state') === V1);
    check('minuit : aucune requête externe, aucune erreur', external.length === 0 && errors.length === 0, [...external, ...errors].join(' '));
    await page.locator('.check__input').first().check();
    await settle(page);
    check('minuit : on peut cocher le nouveau jour', (await text(page, '.ring__text'))[0] === '1/2');
    await context.close();
  }

  // 2. Retour au premier plan après plusieurs jours (lundi -> vendredi), Task cochée lundi disparue du Backlog.
  {
    const V1 = v1(MON, [{ itemId: 't2', done: true }, { itemId: 'h1', done: true }, { itemId: 't3', done: false }]);
    const { page, errors, context } = await open('2026-12-07T10:00:00Z', V1);
    check('plusieurs jours : Today du lundi migré', same(await names(page), ['Acheter du pain', 'Sport', 'Dentiste']), (await names(page)).join(' | '));
    await page.clock.setSystemTime(new Date('2026-12-11T09:00:00Z')); // vendredi, sans aucun minuteur tiré
    await foreground(page);
    await settle(page);
    check('plusieurs jours : Today du vendredi seulement (Sport décochée)', same(await names(page), ['Sport']), (await names(page)).join(' | '));
    check('plusieurs jours : date du vendredi', (await text(page, '.today__date'))[0].toLowerCase() === 'vendredi 11 décembre');
    const j = await journal(page);
    check('plusieurs jours : rien créé pour mardi, mercredi, jeudi', same([...new Set(j.entries.map((e) => e.date))].sort(), [MON, '2026-12-11']));
    check('plusieurs jours : Backlog sans la Task cochée, Habit et Tasks non faites conservées', same(await backlogNames(page), ['Appeler le plombier', 'Sport', 'Lire le mardi', 'Dentiste']), (await backlogNames(page)).join(' | '));
    check('plusieurs jours : aucune erreur', errors.length === 0, errors.join(' '));
    await page.reload();
    await page.waitForSelector('app-today');
    await settle(page);
    const raw1 = await raw(page, 'daybyday.v2');
    await page.reload();
    await page.waitForSelector('app-today');
    await settle(page);
    check('plusieurs jours : relances sans changement (même texte)', await raw(page, 'daybyday.v2') === raw1 && same(await names(page), ['Sport']));
    await context.close();
  }

  // 3. Habitude retirée un jour : elle ne revient ni à la relance ni après le retour au premier plan.
  {
    const V1 = v1(MON, [{ itemId: 'h1', done: false }]);
    const { page, context } = await open('2026-12-08T09:00:00Z', V1); // mardi : Today V1 du lundi, jour passé
    check('retrait : Today du mardi (Sport, Lire) créé à l\'ouverture', same(await names(page), ['Sport', 'Lire le mardi']), (await names(page)).join(' | '));
    await page.getByRole('button', { name: /Retirer « Lire le mardi »/ }).click();
    await settle(page);
    await page.reload();
    await page.waitForSelector('app-today');
    await settle(page);
    await foreground(page);
    await settle(page);
    check('retrait : Lire ne revient pas', same(await names(page), ['Sport']), (await names(page)).join(' | '));
    await context.close();
  }

  // 4. Deux onglets ouverts à minuit : pas de doublon, pas d'écrasement.
  {
    const V1 = v1(MON, [{ itemId: 'h1', done: false }]);
    const a = await open('2026-12-07T22:59:30Z', V1);
    const pageB = await a.context.newPage();
    await pageB.clock.install({ time: new Date('2026-12-07T22:59:30Z') });
    await pageB.goto(`${base}#/today`);
    await pageB.waitForSelector('app-today');
    await settle(pageB);
    await Promise.all([a.page.clock.runFor(31_000), pageB.clock.runFor(31_000)]);
    await settle(a.page);
    await settle(pageB);
    const j = await journal(a.page);
    const tuesday = j.entries.filter((e) => e.date === '2026-12-08');
    check('deux onglets : une entrée par habitude le mardi', tuesday.length === 2 && new Set(tuesday.map((e) => e.itemId)).size === 2, JSON.stringify(tuesday.map((e) => e.itemId)));
    check('deux onglets : Today identique dans les deux', same(await names(a.page), await names(pageB)) && same(await names(a.page), ['Sport', 'Lire le mardi']));
    await a.page.locator('.check__input').first().check();
    await settle(a.page);
    await pageB.bringToFront();
    await foreground(pageB);
    await settle(pageB);
    check('deux onglets : la coche de l\'un est vue par l\'autre', (await text(pageB, '.ring__text'))[0] === '1/2');
    await a.context.close();
  }

  // 5. Parité avec la V1 : mêmes Today et Backlog que le changement de jour exécuté, sur une suite de jours.
  {
    let state = { backlog: BACKLOG, today: [{ itemId: 't2', done: true }, { itemId: 'h1', done: true }, { itemId: 't3', done: false }], currentDayKey: MON };
    const V1 = JSON.stringify(state);
    const { page, context } = await open('2026-12-07T10:00:00Z', V1);
    const days = ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'];
    let ok = true;
    let detail = '';
    for (const day of days) {
      const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
      state = v1Rollover(state, weekday);
      // Une action de l'utilisateur chaque jour : cocher la première ligne, la même dans les deux mondes.
      await page.clock.setSystemTime(new Date(`${day}T10:00:00Z`));
      await foreground(page);
      await settle(page);
      const expectedToday = state.today.map((e) => nameOf(e.itemId));
      const expectedBacklog = state.backlog.map((i) => i.name);
      const gotToday = await names(page);
      const gotBacklog = await backlogNames(page);
      if (!same(gotToday, expectedToday) || !same(gotBacklog, expectedBacklog)) { ok = false; detail += ` ${day}: today ${gotToday} vs ${expectedToday}; backlog ${gotBacklog} vs ${expectedBacklog}`; }
      if (state.today.length) {
        state.today[0].done = true;
        await page.locator('.check__input').first().check();
        await settle(page);
      }
      if (day === '2026-12-09') { // mercredi : une Task créée depuis Today puis cochée disparaît du Backlog le lendemain, comme en V1
        await page.locator('.today__action--new').click();
        await page.locator('.today__composer-input').fill('Tâche du mercredi');
        await page.locator('.today__composer-input').press('Enter');
        await settle(page);
        const created = { id: 'n1', type: 'task', name: 'Tâche du mercredi', createdAt: '' };
        extra.push(created);
        state.backlog = [...state.backlog, created];
        state.today = [...state.today, { itemId: 'n1', done: true }];
        await page.locator('.today-item', { hasText: 'Tâche du mercredi' }).locator('.check__input').check();
        await settle(page);
      }
    }
    check('parité V1 : Today et Backlog identiques pendant 7 jours', ok, detail);
    await context.close();
  }

  // 6. Heure d'été -> hiver (nuit du 24 au 25 octobre) : minuit de Paris à 22 h 00 UTC.
  {
    const V1 = JSON.stringify({ backlog: [h('h1', 'Dimanche', [0]), h('h2', 'Samedi', [6])], today: [{ itemId: 'h2', done: false }], currentDayKey: '2026-10-24' });
    const { page, context } = await open('2026-10-24T21:59:30Z', V1);
    check('changement d\'heure : samedi avant minuit', same(await names(page), ['Samedi']), (await names(page)).join(' | '));
    await page.clock.runFor(31_000);
    await settle(page);
    check('changement d\'heure : dimanche 25 octobre à 22 h 00 UTC', same(await names(page), ['Dimanche']) && (await text(page, '.today__date'))[0].toLowerCase() === 'dimanche 25 octobre', (await names(page)).join(' | '));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed === 0 ? '\n0 ECHEC' : `\n${failed} ECHEC`);
process.exit(failed === 0 ? 0 : 1);
