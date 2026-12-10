/** Durée de la pluie de confettis (E02-REQ-11) : ~3 s, puis les pièces sont retirées du DOM. */
export const CELEBRATION_DURATION_MS = 3000;

export interface ConfettiPiece {
  /** Position horizontale de départ, en % de la largeur. */
  left: number;
  /** Délai avant la chute, en ms. */
  delay: number;
  /** Durée de la chute, en ms (délai + durée ≤ 3 000 ms). */
  duration: number;
  /** Côté de la pièce, en px. */
  size: number;
  /** Dérive horizontale, en px (signée). */
  drift: number;
  /** Rotation finale, en degrés. */
  spin: number;
  /** Teinte d'indigo : 0 primary, 1 on-primary-soft, 2 primary mélangé au fond. */
  tone: 0 | 1 | 2;
}

/** 36 pièces aux valeurs déterministes (pas d'aléa : rendu stable, testable, léger). */
export const CONFETTI: readonly ConfettiPiece[] = Array.from({ length: 36 }, (_, i) => {
  const mix = (k: number) => ((i * k + 7) % 17) / 16; // 0..1 pseudo-régulier
  return {
    left: Math.round(((i * 100) / 36 + mix(5) * 2) * 10) / 10,
    delay: Math.round(mix(3) * 400),
    duration: 2200 + Math.round(mix(7) * 400),
    size: 8 + Math.round(mix(11) * 6),
    drift: Math.round((mix(13) - 0.5) * 90),
    spin: Math.round((mix(2) + 0.5) * 540),
    tone: (i % 3) as 0 | 1 | 2,
  };
});
