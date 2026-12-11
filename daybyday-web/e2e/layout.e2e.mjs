// Mesures de mise en page (360, 390, 1200 px, clair et sombre) et parcours V1 complet, hors-ligne compris.
// Usage : npx ng build && NODE_PATH=<dossier node_modules global> node e2e/layout.e2e.mjs [dossier-de-captures]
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

const dayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date()); // date de Paris (E03-REQ-03)
const seed = () => {
  const now = new Date().toISOString();
  const names = ['Appeler le plombier', 'Renouveler le passeport', 'Acheter du pain', 'Dentiste', 'Réserver le train', 'Ranger le garage', 'Payer la cantine', 'Écrire à Marie', 'Planifier les vacances', 'Changer les piles'];
  const backlog = names.map((name, i) => ({ id: `t${i}`, type: 'task', name, createdAt: now }));
  backlog.push({ id: 'h0', type: 'habit', name: 'Sport', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], createdAt: now });
  backlog.push({ id: 'h1', type: 'habit', name: 'Lire 20 minutes', daysOfWeek: [1, 3, 5], createdAt: now });
  const today = [{ itemId: 'h0', done: true }, ...names.slice(0, 8).map((_, i) => ({ itemId: `t${i}`, done: false }))];
  return JSON.stringify({ backlog, today, currentDayKey: dayKey() });
};

// Mesures communes à chaque écran.
const measure = (page) => page.evaluate(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const targets = [...document.querySelectorAll('a[href], button, input, select, textarea, [role="button"], [role="checkbox"], [role="radio"]')].filter(vis);
  const small = targets.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; })
    .map((el) => `${el.tagName.toLowerCase()}[${el.getAttribute('aria-label') ?? el.textContent.trim().slice(0, 20)}] ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
  const doc = document.documentElement;
  const bento = document.querySelector('.bento');
  const cols = bento ? getComputedStyle(bento).gridTemplateColumns.split(' ').length : 0;
  window.scrollTo(0, document.body.scrollHeight);
  const nav = document.querySelector('app-floating-nav .nav').getBoundingClientRect();
  const content = [...document.querySelectorAll('main > *, main .bento > *')].filter(vis);
  const lastBottom = Math.max(...content.map((el) => el.getBoundingClientRect().bottom));
  const bentoBox = bento?.getBoundingClientRect();
  return { small, overflow: doc.scrollWidth > window.innerWidth, scrollWidth: doc.scrollWidth, cols, gapToNav: Math.round(nav.top - lastBottom), contentWidth: Math.round(bentoBox?.width ?? 0) };
});

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const screens = [
  { name: 'today', hash: 'today', ready: 'app-today' },
  { name: 'backlog', hash: 'backlog', ready: 'app-backlog' },
  { name: 'suivi', hash: 'suivi', ready: 'app-suivi' },
  { name: 'edition', hash: 'backlog/new', ready: 'app-item-edit', prepare: async (page) => { await page.getByRole('button', { name: 'Habitude' }).click(); await page.getByLabel('Nom').fill('Sport du matin'); await page.getByRole('button', { name: 'lundi' }).click(); } },
  { name: 'depuis-le-backlog', hash: 'today/add', ready: 'app-today-add' },
  { name: 'reglages', hash: 'settings', ready: 'app-settings' },
];

try {
  for (const theme of ['light', 'dark']) {
    for (const width of [360, 390, 1200]) {
      const context = await browser.newContext({ colorScheme: theme, viewport: { width, height: 780 }, reducedMotion: 'reduce' });
      await context.addInitScript((state) => { if (!localStorage.getItem('daybyday.state')) localStorage.setItem('daybyday.state', state); }, seed());
      const page = await context.newPage();
      for (const s of screens) {
        await page.goto(`${base}#/${s.hash}`);
        await page.waitForSelector(s.ready);
        if (s.prepare) await s.prepare(page);
        await page.waitForTimeout(250);
        if (shotsDir && width === 390) await page.screenshot({ path: join(shotsDir, `${s.name}-${theme}-390.png`), fullPage: false });
        const m = await measure(page);
        const tag = `${theme} ${width}px ${s.name}`;
        check(`${tag} : 0 cible < 44 px`, m.small.length === 0, m.small.join('; '));
        check(`${tag} : 0 débordement horizontal`, !m.overflow, `scrollWidth ${m.scrollWidth}`);
        check(`${tag} : dernier élément au-dessus de la navigation`, m.gapToNav >= 0, `${m.gapToNav} px`);
        check(`${tag} : ${width >= 600 ? 4 : 2} colonnes`, m.cols === (width >= 600 ? 4 : 2), String(m.cols));
        if (width >= 600) check(`${tag} : contenu <= 960 px`, m.contentWidth <= 960, `${m.contentWidth} px`);
        const motion = await page.evaluate(() => [...document.querySelectorAll('.nav__link, .icon-btn, .btn-primary, .pill-group button, .day-picker__btn, .theme-choice__option, .tile--action')].filter((el) => getComputedStyle(el).transitionDuration.split(',').some((d) => parseFloat(d) > 0)).length);
        check(`${tag} : prefers-reduced-motion sans transition`, motion === 0, `${motion} élément(s) animé(s)`);
        if (s.name === 'reglages') {
          const radios = await page.evaluate(() => { const r = [...document.querySelectorAll('input[type=radio][name=theme]')]; return { n: r.length, checked: r.filter((x) => x.checked).length, main: document.querySelectorAll('main.screen').length }; });
          check(`${tag} : <main>, 3 boutons radio dont 1 coché`, radios.n === 3 && radios.checked === 1 && radios.main === 1, JSON.stringify(radios));
          await page.getByRole('radio', { name: 'Auto' }).focus();
          await page.keyboard.press('ArrowRight');
          await page.waitForTimeout(120);
          check(`${tag} : flèche droite -> Clair`, await page.getByRole('radio', { name: 'Clair' }).isChecked() && await page.getByRole('radio', { name: 'Clair' }).evaluate((el) => el === document.activeElement));
          await page.getByRole('radio', { name: 'Auto' }).click();
        }
        if (s.name === 'suivi') {
          const suivi = await page.evaluate(() => ({ cells: document.querySelectorAll('.suivi__cells [role="img"]').length, legend: document.querySelectorAll('.suivi__legend li').length, arrows: [...document.querySelectorAll('.suivi__head .icon-btn')].map((b) => [Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)]), nav: document.querySelectorAll('app-floating-nav a').length, current: document.querySelector('app-floating-nav [aria-current="page"]')?.getAttribute('aria-label') }));
          check(`${tag} : 7 cases, légende de 3 formes, 2 flèches >= 44 px, navigation à 3 destinations sur Suivi`, suivi.cells === 7 && suivi.legend === 3 && suivi.arrows.length === 2 && suivi.arrows.every(([w, h]) => w >= 44 && h >= 44) && suivi.nav === 3 && suivi.current === 'Suivi', JSON.stringify(suivi));
          // Story 4.2 : bascule Semaine / Mois et vue Mois.
          const seg = await page.evaluate(() => [...document.querySelectorAll('.pill-group button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), p: b.getAttribute('aria-pressed') }; }));
          check(`${tag} : bascule Semaine / Mois, segments >= 44 x 44 px, Semaine appuyée`, seg.length === 2 && seg[0].t === 'Semaine' && seg[1].t === 'Mois' && seg.every((b) => b.w >= 44 && b.h >= 44) && seg[0].p === 'true' && seg[1].p === 'false', JSON.stringify(seg));
          await page.getByRole('button', { name: 'Mois', exact: true }).click();
          await page.waitForTimeout(150);
          const mois = await page.evaluate(() => ({ cells: document.querySelectorAll('.suivi__cells [role="img"]').length, legend: document.querySelectorAll('.suivi__legend li').length, pressed: document.querySelector('.pill-group button[aria-pressed="true"]')?.textContent.trim(), arrows: [...document.querySelectorAll('.suivi__head .icon-btn')].map((b) => [Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)]), cellW: Math.round(document.querySelector('.suivi__cells .cell').getBoundingClientRect().width) }));
          const mm = await measure(page);
          check(`${tag} : vue Mois : 28 à 31 cases, légende, Mois appuyé, flèches >= 44 px, cases >= 20 px`, mois.cells >= 28 && mois.cells <= 31 && mois.legend === 3 && mois.pressed === 'Mois' && mois.arrows.every(([w, h]) => w >= 44 && h >= 44) && mois.cellW >= 20, JSON.stringify(mois));
          check(`${tag} : vue Mois : 0 cible < 44 px, 0 débordement horizontal, au-dessus de la navigation`, mm.small.length === 0 && !mm.overflow && mm.gapToNav >= 0, `${mm.small.join('; ')} / ${mm.scrollWidth} / ${mm.gapToNav}`);
        }
        if (s.name === 'edition') {
          const rows = await page.evaluate(() => { const b = [...document.querySelectorAll('.day-picker__btn')]; return { n: b.length, tops: new Set(b.map((x) => Math.round(x.getBoundingClientRect().top))).size, w: Math.round(b[0].getBoundingClientRect().width), h: Math.round(b[0].getBoundingClientRect().height) }; });
          check(`${tag} : 7 pastilles 48 px, ${width < 600 ? '4+3 sur 2 lignes' : '1 ligne'}`, rows.n === 7 && rows.w === 48 && rows.h === 48 && rows.tops === (width < 600 ? 2 : 1), JSON.stringify(rows));
        }
      }
      await context.close();
    }
  }

  // Parcours V1 complet, en clair à 390 px, puis hors-ligne.
  const context = await browser.newContext({ colorScheme: 'light', viewport: { width: 390, height: 780 } });
  const page = await context.newPage();
  // Laisse la détection de changements de l'app rendre l'état avant de le lire.
  const settle = () => page.waitForTimeout(120);
  const names = async (sel) => { await settle(); return page.locator(sel).allInnerTexts(); };
  const todayNames = async () => { await page.goto(`${base}#/today`); await page.waitForSelector('app-today'); return (await names('.today-item__name')).map((t) => t.trim()); };
  const backlogNames = async () => { await page.goto(`${base}#/backlog`); await page.waitForSelector('app-backlog'); return (await names('.backlog-row__name')).map((t) => t.trim()); };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ring = async () => { await settle(); return page.locator('.ring__text').innerText(); };

  await page.goto(base);
  await page.waitForSelector('app-today');
  check('Today vide : message et anneau 0/0', (await page.locator('.today__empty').innerText()).includes("Rien de prévu") && await ring() === '0/0');

  // ajouter des tâches depuis Today
  await page.getByRole('button', { name: 'Nouvelle tâche' }).click();
  await page.getByLabel('Nom de la nouvelle tâche').fill('Acheter du pain');
  await page.keyboard.press('Enter');
  await page.getByLabel('Nom de la nouvelle tâche').fill('Appeler le dentiste');
  await page.keyboard.press('Enter');
  check('deux tâches ajoutées à Today, composeur resté ouvert', same(await names('.today-item__name').then((a) => a.map((t) => t.trim())), ['Acheter du pain', 'Appeler le dentiste']) && await page.getByLabel('Nom de la nouvelle tâche').isVisible());
  await page.keyboard.press('Escape');
  check('Échap ferme le composeur', !(await page.getByLabel('Nom de la nouvelle tâche').isVisible()));
  check('les tâches rejoignent aussi le Backlog', same(await backlogNames(), ['Acheter du pain', 'Appeler le dentiste']));

  // ajouter une habitude (tous les jours) depuis le Backlog
  await page.getByRole('link', { name: 'Ajouter au backlog' }).click();
  await page.getByRole('button', { name: 'Habitude' }).click();
  await page.getByLabel('Nom').fill('Sport');
  check('Enregistrer désactivé sans jour', await page.getByRole('button', { name: 'Enregistrer' }).isDisabled());
  for (const d of ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']) await page.getByRole('button', { name: d }).click();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await page.waitForSelector('app-backlog');
  check('habitude en fin de Backlog, retour sur Backlog', same((await names('.backlog-row__name')).map((t) => t.trim()), ['Acheter du pain', 'Appeler le dentiste', 'Sport']));
  check('habitude du jour ajoutée à Today', same(await todayNames(), ['Acheter du pain', 'Appeler le dentiste', 'Sport']) && await ring() === '0/3');

  // cocher / décocher
  const box = page.getByRole('checkbox', { name: 'Acheter du pain' });
  await box.check();
  check('cocher : case cochée, nom barré, anneau 1/3', await box.isChecked() && await ring() === '1/3' && (await page.locator('.today-item--done').count()) === 1);
  await box.uncheck();
  check('décocher : retour à 0/3', !(await box.isChecked()) && await ring() === '0/3');
  await box.check();

  // retirer de Today (reste dans le Backlog)
  await page.getByRole('button', { name: "Retirer « Appeler le dentiste » de aujourd'hui" }).click();
  await settle();
  check('retirer : disparaît de Today', same((await names('.today-item__name')).map((t) => t.trim()), ['Acheter du pain', 'Sport']));
  check('retirer : reste dans le Backlog', same(await backlogNames(), ['Acheter du pain', 'Appeler le dentiste', 'Sport']));

  // recherche et filtres : ordre inchangé
  await page.getByLabel('Rechercher dans le backlog').fill('A');
  check('recherche : ordre du Backlog conservé', same((await names('.backlog-row__name')).map((t) => t.trim()), ['Acheter du pain', 'Appeler le dentiste']));
  await page.getByLabel('Rechercher dans le backlog').fill('zzz');
  check('recherche sans résultat', (await page.locator('.empty-note').innerText()).includes('Aucun résultat'));
  await page.getByLabel('Rechercher dans le backlog').fill('');
  await page.getByRole('button', { name: 'Habitudes' }).click();
  await settle();
  check('filtre Habitudes', same((await names('.backlog-row__name')).map((t) => t.trim()), ['Sport']));
  await page.getByRole('button', { name: 'Habitudes' }).click();
  await settle();
  check('second appui : tout revient', (await page.locator('.backlog-row').count()) === 3);

  // ajouter depuis le backlog
  await page.goto(`${base}#/today`);
  check('compteur « Depuis le backlog · 1 »', (await page.locator('.today__action--pick').innerText()).includes('· 1'));
  await page.getByRole('link', { name: /Depuis le backlog/ }).click();
  await page.waitForSelector('app-today-add');
  check('liste « Depuis le backlog » = éléments absents de Today', same((await names('.pick-row__name')).map((t) => t.trim()), ['Appeler le dentiste']));
  await page.getByRole('button', { name: "Ajouter « Appeler le dentiste » à aujourd'hui" }).click();
  await settle();
  check('élément ajouté, plus proposé', (await page.locator('.pick-row').count()) === 0 && (await page.locator('.empty-note').innerText()).includes('Tout est déjà dans Today'));
  check('ajouté à la fin de Today', same(await todayNames(), ['Acheter du pain', 'Sport', 'Appeler le dentiste']));

  // supprimer du Backlog avec confirmation
  await page.goto(`${base}#/backlog`);
  await page.waitForSelector('app-backlog');
  let dialogText = '';
  page.once('dialog', (d) => { dialogText = d.message(); d.dismiss(); });
  await page.getByRole('button', { name: 'Supprimer « Appeler le dentiste »' }).click();
  await settle();
  check('suppression annulée : élément conservé, confirmation demandée', (await page.locator('.backlog-row').count()) === 3 && dialogText.includes('Appeler le dentiste'), dialogText);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Supprimer « Appeler le dentiste »' }).click();
  await settle();
  check('suppression confirmée : retiré du Backlog', same((await names('.backlog-row__name')).map((t) => t.trim()), ['Acheter du pain', 'Sport']));
  check('suppression confirmée : retiré aussi de Today', same(await todayNames(), ['Acheter du pain', 'Sport']));

  // modification
  await page.goto(`${base}#/backlog`);
  await page.getByRole('link', { name: 'Modifier « Sport »' }).click();
  await settle();
  check('édition d\'une habitude : bascule absente, jours préremplis', (await page.getByRole('button', { name: 'Tâche' }).count()) === 0 && (await page.locator('.day-picker__btn[aria-pressed="true"]').count()) === 7);
  await page.getByLabel('Nom').fill('Sport du soir');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await page.waitForSelector('app-backlog');
  check('nom modifié', same((await names('.backlog-row__name')).map((t) => t.trim()), ['Acheter du pain', 'Sport du soir']));

  // L'app V2 n'écrit plus `daybyday.state` : le journal et l'identifiant d'appareil prennent le relais (story 3.1)
  const stored = await page.evaluate(() => ({ v1: localStorage.getItem('daybyday.state'), v2Keys: Object.keys(JSON.parse(localStorage.getItem('daybyday.v2'))).sort(), all: Object.keys(localStorage).sort() }));
  check('clés de stockage : V1 jamais écrit, journal V2 et deviceId présents', stored.v1 === null && same(stored.v2Keys, ['entries', 'items', 'version']) && stored.all.includes('daybyday.v2') && stored.all.includes('daybyday.deviceId') && !stored.all.includes('daybyday.state'), JSON.stringify(stored));

  // hors-ligne après premier chargement
  await page.goto(`${base}#/today`);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(async () => (await caches.keys()).length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('app-today');
  check('hors-ligne : Today se charge avec ses données', same((await names('.today-item__name')).map((t) => t.trim()), ['Acheter du pain', 'Sport du soir']));
  await page.getByRole('button', { name: 'Nouvelle tâche' }).click();
  await page.getByLabel('Nom de la nouvelle tâche').fill('Hors-ligne');
  await page.keyboard.press('Enter');
  await page.getByRole('checkbox', { name: 'Hors-ligne' }).check();
  check('hors-ligne : ajout et coche', await ring() === '2/3');
  await page.getByRole('button', { name: "Retirer « Hors-ligne » de aujourd'hui" }).click();
  check('hors-ligne : retrait', same((await names('.today-item__name')).map((t) => t.trim()), ['Acheter du pain', 'Sport du soir']));
  await page.getByRole('link', { name: 'Backlog', exact: true }).click();
  await page.waitForSelector('app-backlog');
  check('hors-ligne : navigation vers Backlog', (await page.locator('.backlog-row').count()) === 3);
  await page.getByRole('link', { name: 'Suivi', exact: true }).click();
  await page.waitForSelector('app-suivi');
  check('hors-ligne : navigation vers Suivi (7 cases, aujourd\'hui repéré)', (await page.locator('.suivi__cells [role="img"]').count()) === 7 && (await page.locator('.cell--today').count()) === 1);
  await page.getByRole('button', { name: 'Mois', exact: true }).click();
  await page.waitForTimeout(150);
  const monthCount = await page.locator('.suivi__cells [role="img"]').count();
  check('hors-ligne : vue Mois (28 à 31 cases, aujourd\'hui repéré)', monthCount >= 28 && monthCount <= 31 && (await page.locator('.cell--today').count()) === 1, String(monthCount));
  await page.getByRole('button', { name: 'Période précédente' }).click();
  await page.waitForTimeout(100);
  check('hors-ligne : mois précédent', (await page.locator('.suivi__title').innerText()).length > 0 && (await page.locator('.cell--today').count()) === 0);
  await context.setOffline(false);
  await context.close();
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `ECHEC : ${failed} contrôle(s)` : 'ALL PASS');
process.exit(failed ? 1 : 0);
