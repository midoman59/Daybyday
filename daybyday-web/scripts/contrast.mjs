// Vérifie les contrastes WCAG des 7 couples de la palette, en clair et en sombre,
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

// [libellé, premier plan, fond, minimum]. Le contour primary/tile est un élément d'interface (3:1).
const PAIRS = [
  ['ink/background', 'ink', 'background', 4.5],
  ['ink/tile', 'ink', 'tile', 4.5],
  ['ink-muted/tile', 'ink-muted', 'tile', 4.5],
  ['ink-muted/background', 'ink-muted', 'background', 4.5],
  ['on-primary/primary', 'on-primary', 'primary', 4.5],
  ['on-primary-soft/primary-soft', 'on-primary-soft', 'primary-soft', 4.5],
  ['primary/tile (interface)', 'primary', 'tile', 3],
];

let failures = 0;
for (const theme of ['light', 'dark']) {
  const palette = readMap(theme);
  for (const [label, fg, bg, min] of PAIRS) {
    const value = ratio(palette[fg], palette[bg]);
    const ok = value >= min;
    if (!ok) failures += 1;
    console.log(`${theme.padEnd(5)} ${label.padEnd(30)} ${value.toFixed(2).padStart(6)} (min ${min}) ${ok ? 'OK' : 'ECHEC'}`);
  }
}
console.log(failures ? `ECHEC : ${failures} couple(s) sous le seuil` : 'ALL PASS');
process.exit(failures ? 1 : 0);
