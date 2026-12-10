import { ENCOURAGEMENTS, pickEncouragement } from './encouragement';

describe('pickEncouragement', () => {
  const lcg = (seed: number) => () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  it('contient exactement les dix phrases validées', () => {
    expect(ENCOURAGEMENTS.length).toBe(10);
    expect(new Set(ENCOURAGEMENTS).size).toBe(10);
  });

  it('200 tirages : toutes dans la liste, les dix sortent, jamais deux identiques d\'affilée', () => {
    const random = lcg(42);
    const seen = new Set<string>();
    let previous: string | null = null;
    for (let i = 0; i < 200; i++) {
      const phrase = pickEncouragement(previous, random);
      expect(ENCOURAGEMENTS).toContain(phrase);
      expect(phrase).not.toBe(previous as string);
      seen.add(phrase);
      previous = phrase;
    }
    expect(seen.size).toBe(10);
  });

  it('tient aux bornes de l\'aléa pour chaque phrase précédente', () => {
    for (const previous of [null, ...ENCOURAGEMENTS]) {
      for (const r of [0, 0.5, 0.999999, 1]) {
        const phrase = pickEncouragement(previous, () => r);
        expect(ENCOURAGEMENTS).toContain(phrase);
        expect(phrase).not.toBe(previous as string);
      }
    }
  });

  it('n\'utilise aucun mot sur le passé, de série ou de score (INV-6)', () => {
    const banned = /hier|série|serie|retard|score|streak|manqu/i;
    ENCOURAGEMENTS.forEach((p) => expect(p).not.toMatch(banned));
  });
});
