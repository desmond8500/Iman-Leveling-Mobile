import { NAMES, nameByNumber } from '@/data/names';
import { seeded } from '@/game/arabic/quiz';
import router from '@/router';
import { MOSAICS, answerName, buildNamesQuiz, currentMosaic, emptyNames, isNear, makeNameQuestion, mosaicDone, mosaicNames, mosaicOpen, pickReview, sanitizeNames, type NamesProgress } from '@/utils/namesQuiz';

const DAY = '2026-12-25';
const learn = (p: NamesProgress, mosaic: number) => mosaicNames(mosaic).reduce((q, x) => answerName(q, x.n, true, DAY, true), p);

describe('apprentissage des 99 noms', () => {
  it('répartit les 99 noms en 11 mosaïques, sans séparer deux noms à citer ensemble', () => {
    expect(MOSAICS).toBe(11);
    const all = Array.from({ length: MOSAICS }, (_, i) => mosaicNames(i + 1));
    expect(all.flat()).toEqual(NAMES);
    for (const list of all) for (const x of list) if (x.pair) expect(list.map((y) => y.n)).toContain(x.pair);
  });

  it('ouvre les mosaïques l\'une après l\'autre', () => {
    let p = emptyNames();
    expect([mosaicOpen(p, 1), mosaicOpen(p, 2), currentMosaic(p)]).toEqual([true, false, 1]);
    p = learn(p, 1);
    expect([mosaicDone(p, 1), mosaicOpen(p, 2), currentMosaic(p)]).toEqual([true, true, 2]);
    for (let m = 2; m <= MOSAICS; m++) p = learn(p, m);
    expect(currentMosaic(p)).toBeNull();
    expect(p.placed).toHaveLength(99);
  });

  it('une erreur ne retire jamais une pièce, et la révision ne pose rien', () => {
    let p = answerName(emptyNames(), 1, true, DAY, true);
    p = answerName(p, 1, false, DAY, true);
    expect(p.placed).toEqual([1]);
    expect(p.weak[1]).toBe(1);
    expect(answerName(p, 1, true, DAY, false).weak).toEqual({});
    expect(answerName(p, 2, true, DAY, false).placed).toEqual([1]);
  });

  it('propose quatre réponses distinctes, sans noms au sens voisin', () => {
    const rng = seeded('noms');
    for (const x of NAMES)
      for (const kind of ['sens', 'nom', 'lecture'] as const)
        for (let i = 0; i < 5; i++) {
          const q = makeNameQuestion(x.n, kind, rng);
          expect(q.choices).toHaveLength(4);
          expect(q.choices).toContain(x.n);
          for (const a of q.choices) for (const b of q.choices) if (a !== b) expect(isNear(a, b)).toBe(false);
          for (const field of ['french', 'translit', 'arabic'] as const) expect(new Set(q.choices.map((c) => nameByNumber(c)![field])).size).toBe(4);
        }
  });

  it('demande chaque nom une fois', () => {
    const quiz = buildNamesQuiz([1, 2, 3, 4, 5, 6, 7, 8, 9], seeded('x'));
    expect(quiz.map((q) => q.n).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(new Set(quiz.map((q) => q.kind))).toEqual(new Set(['sens', 'nom']));
  });

  it('révise d\'abord les noms ratés, puis les plus anciens', () => {
    const p = { placed: Array.from({ length: 20 }, (_, i) => i + 1), weak: { 7: 2, 3: 1 }, seen: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [i + 1, i === 11 ? '2026-12-01' : DAY])) };
    const picks = pickReview(p, seeded('r'));
    expect(picks).toHaveLength(10);
    expect(picks.slice(0, 3)).toEqual([7, 3, 12]);
  });

  it('nettoie des données abîmées', () => {
    expect(sanitizeNames(null)).toEqual(emptyNames());
    expect(sanitizeNames({ placed: [1, 1, 100, 'x', 2], weak: { 1: 2, 200: 1, 3: -1 }, seen: { 1: DAY, 2: 4 } })).toEqual({ placed: [1, 2], weak: { 1: 2 }, seen: { 1: DAY } });
  });

  it('a ses routes', () => {
    expect(router.resolve('/tabs/names/apprendre').name).toBe('names-learn');
    expect(router.resolve('/tabs/names/12').name).toBe('name-detail');
    for (const id of ['1', '9', '10', '11', 'reviser']) expect(router.resolve(`/noms/${id}`).name).toBe('names-session');
    expect(router.resolve('/noms/12').name).not.toBe('names-session');
  });
});
