/** Les dix encouragements validés (EXPERIENCE.md#voice-and-tone). Aucun autre texte n'est affiché dans la bulle. */
export const ENCOURAGEMENTS: readonly string[] = [
  'Bravo, une de faite !',
  'Et hop, une de moins !',
  'Super, ça avance !',
  'Joli coup !',
  'Yes, au suivant !',
  'Quelle belle journée en route !',
  'Chaque case compte, et celle-là aussi !',
  'Nickel, continuez comme ça !',
  'Vous êtes sur la bonne pente !',
  'Bien joué, tranquillement !',
];

/** Durée d'affichage de la bulle (E02-REQ-05). */
export const ENCOURAGEMENT_DURATION_MS = 1800;

/**
 * Tire une phrase locale, différente de `previous` (E02-REQ-04, AD-9).
 * On tire parmi les autres phrases par décalage d'index : pas de boucle de reprise.
 */
export function pickEncouragement(previous: string | null, random: () => number = Math.random): string {
  const prevIndex = previous === null ? -1 : ENCOURAGEMENTS.indexOf(previous);
  const pool = prevIndex === -1 ? ENCOURAGEMENTS.length : ENCOURAGEMENTS.length - 1;
  let index = Math.min(Math.floor(random() * pool), pool - 1);
  if (prevIndex !== -1 && index >= prevIndex) {
    index += 1;
  }
  return ENCOURAGEMENTS[index];
}
