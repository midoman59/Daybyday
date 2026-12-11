// Parcours navigateur de l'écran Suivi (story 4.1) : journal seedé sur plusieurs semaines, horloge simulée (Paris),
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
      await context.close();
      // texte zoomé à 200 % : le viewport CSS est divisé par deux, la mise en page ne doit pas déborder
      const z = await open(Math.round(width / 2), theme);
      const overflow = await z.page.evaluate(() => ({ o: document.documentElement.scrollWidth > window.innerWidth, w: document.documentElement.scrollWidth, v: window.innerWidth, tile: document.querySelector('.suivi__tile').getBoundingClientRect().width, vis: document.querySelectorAll('.suivi__legend li').length }));
      check(`${tag} zoom 200 % (${Math.round(width / 2)} px) : aucun défilement horizontal, légende présente`, !overflow.o && overflow.vis === 3, JSON.stringify(overflow));
      await z.context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `ECHEC : ${failed} contrôle(s)` : 'ALL PASS');
process.exit(failed ? 1 : 0);
