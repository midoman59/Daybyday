// Vérifie les contrastes WCAG de la palette, en clair et en sombre : texte (4,5:1, WCAG 1.4.3)
// et éléments d'interface (3:1, WCAG 1.4.11 : contours de champs, pastilles, bascules, case à cocher),
// à partir des maps $light et $dark de src/styles.scss (la source des tokens).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const scss = readFileSync(fileURLToPath(new URL('../src/styles.scss', import.meta.url)), 'utf8');

function readMap(name) {
  const body = scss.match(new RegExp(`\\$${name}:\\s*\\(([^)]*)\\)`))?.[1];
  if (!body) throw new Error(`Map $${name} introuvable dans styles.scss`);
  return Object.fromEntries([...body.matchAll(/([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
}

const channel = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [libellé, premier plan, fond, minimum]. Les couples « (interface) » sont non textuels (3:1).
const PAIRS = [
  ['ink/background', 'ink', 'background', 4.5],
  ['ink/tile', 'ink', 'tile', 4.5],
  ['ink-muted/tile', 'ink-muted', 'tile', 4.5],
  ['ink-muted/background', 'ink-muted', 'background', 4.5],
  ['on-primary/primary', 'on-primary', 'primary', 4.5],
  ['on-primary-soft/primary-soft', 'on-primary-soft', 'primary-soft', 4.5],
  ['primary/tile (interface)', 'primary', 'tile', 3],
  ['control-border/tile (champs, pastilles)', 'control-border', 'tile', 3],
  ['control-border/background (champs)', 'control-border', 'background', 3],
  ['primary/primary-soft (bascule choisie)', 'primary', 'primary-soft', 3],
  ['ink-muted/tile (case à cocher)', 'ink-muted', 'tile', 3],
  ['primary/background (jour choisi, focus)', 'primary', 'background', 3],
  ['background/ink (bulle)', 'background', 'ink', 4.5],
  ['on-primary/primary (bandeau, sous-titre héros)', 'on-primary', 'primary', 4.5],
  // Suivi (E04-REQ-28). Déjà couverts plus haut : coche on-primary/primary (case complète), bordure et anneau primary/tile et
  // primary/background, bordure « pas faite » control-border/tile, initiales et légende ink-muted/tile, « ½ » entre rayures ink/tile.
  ['ink/track-partial (« ½ » sur les rayures de la case en partie)', 'ink', 'track-partial', 4.5],
];

// Pour mémoire, sans seuil : les rayures ne portent pas l'état (la bordure `primary` et le « ½ » le font), et track-line seul
// reste sous 3:1 en clair : la bordure de la case « pas faite » utilise `control-border`.
const INFO = [
  ['track-partial/tile (rayures, décoratives)', 'track-partial', 'tile'],
  ['track-line/background (remplacé par control-border)', 'track-line', 'background'],
];

let failures = 0;
for (const theme of ['light', 'dark']) {
  const palette = readMap(theme);
  for (const [label, fg, bg, min] of PAIRS) {
    const value = ratio(palette[fg], palette[bg]);
    const ok = value >= min;
    if (!ok) failures += 1;
    console.log(`${theme.padEnd(5)} ${label.padEnd(60)} ${value.toFixed(2).padStart(6)} (min ${min}) ${ok ? 'OK' : 'ECHEC'}`);
  }
}
for (const theme of ['light', 'dark']) {
  const palette = readMap(theme);
  for (const [label, fg, bg] of INFO) {
    console.log(`${theme.padEnd(5)} ${label.padEnd(60)} ${ratio(palette[fg], palette[bg]).toFixed(2).padStart(6)} (info)`);
  }
}
console.log(failures ? `ECHEC : ${failures} couple(s) sous le seuil` : 'ALL PASS');
process.exit(failures ? 1 : 0);
