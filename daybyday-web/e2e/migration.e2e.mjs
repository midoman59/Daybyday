// Parcours navigateur de la migration V1 -> journal (story 3.1) : on dépose un `daybyday.state` au format V1,
// on charge la nouvelle version, on vérifie que Today et Backlog sont ceux de la V1, que `daybyday.state` ne bouge
// pas d'un octet (même après actions), hors-ligne, appareil réglé loin de Paris, V1 illisible, écriture refusée, deux onglets.
// Usage : npx ng build && NODE_PATH=<dossier node_modules global> node e2e/migration.e2e.mjs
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
const parisDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());

const t = (id, name, createdAt) => ({ id, type: 'task', name, createdAt });
const h = (id, name, daysOfWeek, createdAt) => ({ id, type: 'habit', name, daysOfWeek, createdAt });
const BACKLOG = [
  t('t1', 'Appeler le plombier', '2026-10-01T08:00:00.000Z'),
  h('h1', 'Sport', [0, 1, 2, 3, 4, 5, 6], '2026-10-02T08:00:00.000Z'),
  t('t2', 'Acheter du pain', '2026-10-03T08:00:00.000Z'),
  h('h2', 'Lire 20 minutes', [0, 1, 2, 3, 4, 5, 6], '2026-10-04T08:00:00.000Z'), // retirée de Today par l'utilisateur
  t('t3', 'Dentiste', '2026-10-05T08:00:00.000Z'),
];
// Formats d'écriture de la V1 : JSON.stringify sans indentation, ordre de clés backlog / today / currentDayKey.
const v1State = (currentDayKey = parisDay()) => JSON.stringify({
  backlog: BACKLOG,
  today: [{ itemId: 't2', done: true }, { itemId: 'h1', done: false }, { itemId: 't3', done: false }],
  currentDayKey,
});
const TODAY_V1 = ['Acheter du pain', 'Sport', 'Dentiste'];
const BACKLOG_V1 = BACKLOG.map((i) => i.name);

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const settle = (page) => page.waitForTimeout(150);
const text = async (page, sel) => (await page.locator(sel).allInnerTexts()).map((s) => s.trim());
const todayNames = async (page) => { await page.goto(`${base}#/today`); await page.waitForSelector('app-today'); await settle(page); return text(page, '.today-item__name'); };
const backlogNames = async (page) => { await page.goto(`${base}#/backlog`); await page.waitForSelector('app-backlog'); await settle(page); return text(page, '.backlog-row__name'); };
const ring = async (page) => { await settle(page); return page.locator('.ring__text').innerText(); };
const raw = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);

/** Dépose l'état V1 une seule fois (premier chargement), comme le ferait l'ancienne app. */
async function seeded(options, state, extra = () => {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, ...options });
  await context.addInitScript(([s]) => { if (localStorage.getItem('__seeded') === null) { localStorage.setItem('__seeded', '1'); localStorage.setItem('daybyday.state', s); } }, [state]);
  await context.addInitScript(extra);
  return context;
}

try {
  // 1. Parcours nominal : appareil réglé en Nouvelle-Zélande, V1 du jour, hors-ligne après le chargement.
  {
    const V1 = v1State();
    const context = await seeded({ timezoneId: 'Pacific/Auckland' }, V1);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    const requests = [];
    page.on('request', (r) => { if (!r.url().startsWith(base)) requests.push(r.url()); });
    await page.goto(base);
    await page.waitForSelector('app-today');
    await settle(page);
    check('migration : Today identique à la V1, même ordre', same(await text(page, '.today-item__name'), TODAY_V1), (await text(page, '.today-item__name')).join(' | '));
    check('migration : anneau 1/3 (état coché repris)', await ring(page) === '1/3');
    check('migration : Backlog identique, même ordre, habitude retirée comprise', same(await backlogNames(page), BACKLOG_V1));
    check('migration : daybyday.state identique octet pour octet', await raw(page, 'daybyday.state') === V1);
    const v2 = JSON.parse((await raw(page, 'daybyday.v2')) ?? 'null');
    check('migration : journal V2 écrit (5 éléments, 4 entrées dont 1 marqueur)', v2?.version === 2 && v2.items.length === 5 && v2.entries.length === 4 && v2.entries.filter((e) => e.deletedAt !== undefined).length === 1, JSON.stringify(v2 && [v2.items.length, v2.entries.length]));
    check('migration : entrées datées à la date de Paris malgré le fuseau de l\'appareil', v2.entries.every((e) => e.date === parisDay()), v2.entries.map((e) => e.date).join());
    check('migration : un deviceId créé et porté par chaque enregistrement', !!(await raw(page, 'daybyday.deviceId')) && [...v2.items, ...v2.entries].every((r) => r.deviceId === v2.items[0].deviceId));
    const afterFirstLoad = await raw(page, 'daybyday.v2');

    // un second chargement ne touche à rien
    await page.goto(`${base}#/today`);
    await page.reload();
    await page.waitForSelector('app-today');
    await settle(page);
    check('relancement : V2 inchangé octet pour octet, Today identique', await raw(page, 'daybyday.v2') === afterFirstLoad && same(await text(page, '.today-item__name'), TODAY_V1));

    // toutes les actions V1, hors-ligne
    await context.setOffline(true);
    requests.length = 0;
    await page.getByRole('checkbox', { name: 'Sport' }).check();
    await page.getByRole('checkbox', { name: 'Acheter du pain' }).uncheck();
    check('hors-ligne : cocher/décocher, anneau 1/3', await ring(page) === '1/3');
    await page.getByRole('button', { name: 'Nouvelle tâche' }).click();
    await page.getByLabel('Nom de la nouvelle tâche').fill('Écrire à Marie');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await settle(page);
    check('hors-ligne : ajout en fin de Today', same(await text(page, '.today-item__name'), [...TODAY_V1, 'Écrire à Marie']), (await text(page, '.today-item__name')).join(' | '));
    await page.getByRole('button', { name: "Retirer « Dentiste » de aujourd'hui" }).click();
    await settle(page);
    check('hors-ligne : retrait, l\'élément reste au Backlog', same(await text(page, '.today-item__name'), ['Acheter du pain', 'Sport', 'Écrire à Marie']) && (await backlogNames(page)).includes('Dentiste'));
    await page.getByRole('link', { name: 'Modifier « Appeler le plombier »' }).click();
    await page.getByLabel('Nom').fill('Appeler le plombier demain');
    await page.getByRole('button', { name: 'Enregistrer' }).click();
    await page.waitForSelector('app-backlog');
    await settle(page);
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'Supprimer « Lire 20 minutes »' }).click();
    await settle(page);
    check('hors-ligne : modification et suppression du Backlog', same(await text(page, '.backlog-row__name'), ['Appeler le plombier demain', 'Sport', 'Acheter du pain', 'Dentiste', 'Écrire à Marie']));
    check('hors-ligne : aucune requête réseau', requests.length === 0, requests.join());
    check('après actions : daybyday.state toujours identique octet pour octet', await raw(page, 'daybyday.state') === V1);
    await context.setOffline(false);
    check('relancement après actions : l\'état persiste', await (async () => { await page.goto(`${base}#/today`); await page.reload(); await page.waitForSelector('app-today'); await settle(page); return same(await text(page, '.today-item__name'), ['Acheter du pain', 'Sport', 'Écrire à Marie']); })());
    check('aucune erreur de page', errors.length === 0, errors.join());
    await context.close();
  }

  // 2. V1 illisible : journal vide, V1 intact, pas d'erreur.
  for (const bad of ['{oups', 'null', '[]']) {
    const context = await seeded({}, bad);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(base);
    await page.waitForSelector('app-today');
    await settle(page);
    check(`V1 illisible (${bad}) : Today vide, Backlog vide, aucune erreur`, same(await text(page, '.today-item__name'), []) && same(await backlogNames(page), []) && errors.length === 0, errors.join());
    check(`V1 illisible (${bad}) : chaîne V1 intacte, rien écrit en V2`, await raw(page, 'daybyday.state') === bad && await raw(page, 'daybyday.v2') === null);
    await page.goto(`${base}#/today`);
    await page.getByRole('button', { name: 'Nouvelle tâche' }).click();
    await page.getByLabel('Nom de la nouvelle tâche').fill('Après');
    await page.keyboard.press('Enter');
    await settle(page);
    check(`V1 illisible (${bad}) : l'app reste utilisable, V1 toujours intact`, same(await text(page, '.today-item__name'), ['Après']) && await raw(page, 'daybyday.state') === bad);
    await context.close();
  }

  // 3. Écriture V2 refusée au premier lancement, puis acceptée au suivant.
  {
    const V1 = v1State();
    const refuse = () => {
      if (sessionStorage.getItem('refuse') === null) sessionStorage.setItem('refuse', '1');
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === 'daybyday.v2' && sessionStorage.getItem('refuse') === '1') throw new DOMException('quota', 'QuotaExceededError');
        return set.call(this, k, v);
      };
    };
    const context = await seeded({}, V1, refuse);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(base);
    await page.waitForSelector('app-today');
    await settle(page);
    check('quota : l\'app affiche quand même Today et Backlog', same(await text(page, '.today-item__name'), TODAY_V1) && same(await backlogNames(page), BACKLOG_V1) && errors.length === 0, errors.join());
    check('quota : V1 intact, aucun V2 écrit', await raw(page, 'daybyday.state') === V1 && await raw(page, 'daybyday.v2') === null);
    await page.evaluate(() => sessionStorage.setItem('refuse', '0'));
    await page.goto(`${base}#/today`);
    await page.reload();
    await page.waitForSelector('app-today');
    await settle(page);
    check('quota levé : la migration aboutit au lancement suivant, mêmes Today et Backlog', await raw(page, 'daybyday.v2') !== null && same(await text(page, '.today-item__name'), TODAY_V1) && await raw(page, 'daybyday.state') === V1);
    await context.close();
  }

  // 4. V1 d'un jour passé : rien n'est perdu ; depuis la story 3.2, le jour courant démarre tout seul (habitudes du jour,
  //    Task cochée de la V1 sortie du Backlog comme le ferait le changement de jour V1) sans toucher aux entrées migrées.
  {
    const V1 = v1State('2026-01-05');
    const context = await seeded({}, V1);
    const page = await context.newPage();
    await page.goto(base);
    await page.waitForSelector('app-today');
    await settle(page);
    check('jour passé : Today du jour = habitudes du jour (INV-1), Backlog sans la Task cochée en V1, V1 intact', same(await text(page, '.today-item__name'), ['Sport', 'Lire 20 minutes']) && same(await backlogNames(page), BACKLOG_V1.filter((n) => n !== 'Acheter du pain')) && await raw(page, 'daybyday.state') === V1);
    const entries = JSON.parse(await raw(page, 'daybyday.v2')).entries;
    check('jour passé : entrées migrées conservées à leur date', entries.filter((e) => e.date === '2026-01-05' && e.deletedAt === undefined).length === 3);
    await context.close();
  }

  // 5. Deux onglets : aucune action n'en écrase une autre.
  {
    const V1 = v1State();
    const context = await seeded({}, V1);
    const a = await context.newPage();
    const b = await context.newPage();
    await a.goto(base); await a.waitForSelector('app-today');
    await b.goto(base); await b.waitForSelector('app-today');
    await settle(a); await settle(b);
    check('deux onglets : un seul journal migré, mêmes données', same(await text(a, '.today-item__name'), TODAY_V1) && same(await text(b, '.today-item__name'), TODAY_V1));
    for (const [page, name] of [[a, 'Depuis A'], [b, 'Depuis B'], [a, 'Encore A']]) {
      await page.bringToFront();
      await page.getByRole('button', { name: 'Nouvelle tâche' }).click();
      await page.getByLabel('Nom de la nouvelle tâche').fill(name);
      await page.keyboard.press('Enter');
      await settle(page);
    }
    await a.goto(`${base}#/today`); await a.reload(); await a.waitForSelector('app-today'); await settle(a);
    check('deux onglets : les trois ajouts sont présents, dans l\'ordre', same(await text(a, '.today-item__name'), [...TODAY_V1, 'Depuis A', 'Depuis B', 'Encore A']), (await text(a, '.today-item__name')).join(' | '));
    check('deux onglets : V1 intact', await raw(a, 'daybyday.state') === V1);
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `ECHEC : ${failed}` : 'ALL PASS');
process.exit(failed ? 1 : 0);
