import { itemsOf, LESSONS, LETTERS, letterById, letterForms } from '@/data/arabic';
import { GRAMMAR } from '@/data/arabicGrammar';
import { PHRASES } from '@/data/arabicPhrases';
import { VOCAB } from '@/data/arabicWords';
import { bare, RULES, SPELLING_WORDS } from '@/data/arabicSpelling';
import { emptyArabic, finish, currentLesson, isUnlocked, knownItems, levelOf, sanitizeArabic, starsFor, touchStreak, visibleStreak } from '@/game/arabic/progress';
import { buildDaily, buildLesson, cardOf, DAILY_SIZE, makeQuestion, seeded, type Question } from '@/game/arabic/quiz';

const questions = (steps: ReturnType<typeof buildLesson>) => steps.flatMap((s) => (s.type === 'question' ? [s.question] : []));
const sound = (q: Question) => {
  if (q.pairs) {
    expect(new Set(q.pairs.map((p) => p.ar)).size).toBe(4);
    expect(new Set(q.pairs.map((p) => p.fr)).size).toBe(4);
    expect([...(q.order ?? [])].sort()).toEqual([0, 1, 2, 3]);
    return;
  }
  if (q.tiles) {
    const rest = [...q.tiles];
    for (const c of q.sentence ? q.answer.split(' ') : q.answer) expect(rest.splice(rest.indexOf(c), 1), `${q.answer} ${q.tiles}`).toEqual([c]);
    expect(rest).toHaveLength(2);
    return;
  }
  expect(new Set(q.choices.map((c) => c.id)).size, JSON.stringify(q)).toBe(4);
  expect(new Set(q.choices.map((c) => c.text)).size).toBe(4);
  expect(q.choices.map((c) => c.id)).toContain(q.answer);
};
const strip = (s: string) => s.normalize('NFD').replace(/[\u064B-\u065F\u0654\u0655]/g, '');

describe('contenu', () => {
  it('28 lettres uniques, chacune enseignée une fois', () => {
    expect(LETTERS).toHaveLength(28);
    for (const key of ['id', 'char', 'name'] as const) expect(new Set(LETTERS.map((l) => l[key])).size).toBe(28);
    expect(itemsOf(1).slice().sort()).toEqual(LETTERS.map((l) => l.id).sort());
  });
  it('le mot d’exemple et le nom arabe commencent par la lettre', () => {
    for (const l of LETTERS) {
      expect(strip(l.word.ar)[0], l.id).toBe(l.char);
      expect(strip(l.nameAr)[0], l.id).toBe(l.char);
    }
  });
  it('six lettres ne s’attachent pas à la suivante', () => {
    expect(LETTERS.filter((l) => !l.joins).map((l) => l.char).join('')).toBe('ادذرزو');
    expect(letterForms(letterById('ba')!).map((f) => f.text)).toEqual(['بـ', 'ـبـ', 'ـب']);
  });
});

describe('orthographe', () => {
  it('chaque règle est enseignée une fois et a sa carte', () => {
    expect(itemsOf(2).slice().sort()).toEqual(RULES.map((r) => r.id).sort());
    for (const r of RULES) expect(cardOf(r.id)?.word?.fr).toBeTruthy();
  });
  it('les pièges de lecture diffèrent de la bonne réponse et entre eux', () => {
    for (const x of SPELLING_WORDS) expect(new Set([x.tr, ...x.wrong]).size, x.tr).toBe(4);
    expect(new Set(SPELLING_WORDS.map((x) => x.ar)).size).toBe(SPELLING_WORDS.length);
  });
  it('les mots illustrent vraiment leur règle', () => {
    const need: Record<string, RegExp> = {
      fatha: /\u064E/, kasra: /\u0650/, damma: /\u064F/, 'long-a': /\u064Eا/, 'long-i': /\u0650ي/, 'long-u': /\u064Fو/, sukun: /\u0652/, shadda: /\u0651/,
      'tanwin-an': /\u064B/, 'tanwin-in': /\u064D/, 'tanwin-un': /\u064C/, hamza: /[ءأؤئ]/, 'ta-marbuta': /ة$/, join: /^[^ادذرزو]+.$/, nojoin: /[ادذرزو]/,
    };
    for (const r of RULES) for (const x of r.words) expect(['join', 'nojoin'].includes(r.id) ? bare(x.ar) : x.ar, `${r.id} ${x.tr}`).toMatch(need[r.id]);
  });
  it('toutes les questions de toutes les règles sont valides', () => {
    for (const id of [...itemsOf(1), ...itemsOf(2)]) for (let v = 0; v < 4; v++) for (let s = 0; s < 25; s++) sound(makeQuestion(id, v, itemsOf(1), seeded(`${id}${v}${s}`)));
  });
});

describe('mots', () => {
  it('58 mots uniques, tous enseignés', () => {
    expect(VOCAB).toHaveLength(58);
    for (const key of ['id', 'ar', 'tr', 'fr'] as const) expect(new Set(VOCAB.map((w) => w[key])).size).toBe(58);
    expect(itemsOf(3).slice().sort()).toEqual(VOCAB.map((w) => w.id).sort());
  });
  it('écoute seulement avec une voix, image seulement si le mot en a une, paires en fin de leçon', () => {
    const kinds = (id: string, voice: boolean) => new Set([0, 1, 2, 3, 4, 5].map((v) => makeQuestion(id, v, [], seeded(`${id}${v}`), voice).kind));
    expect([...kinds('mot-ab', false)].sort()).toEqual(['meaning', 'translate']);
    expect([...kinds('mot-ma', true)].sort()).toEqual(['listen', 'meaning', 'picture', 'translate']);
    expect(questions(buildLesson(LESSONS.find((l) => l.id === 'm1')!, seeded('a'))).at(-1)?.kind).toBe('pairs');
    for (const w of VOCAB) for (const v of [0, 1, 2, 3, 100]) sound(makeQuestion(w.id, v, itemsOf(3), seeded(`${w.id}${v}`), true));
  });
});

describe('phrases', () => {
  it('36 phrases uniques, toutes enseignées, découpées mot à mot', () => {
    expect(PHRASES).toHaveLength(36);
    for (const key of ['id', 'ar', 'tr', 'fr'] as const) expect(new Set(PHRASES.map((p) => p[key])).size).toBe(36);
    expect(itemsOf(4).slice().sort()).toEqual(PHRASES.map((p) => p.id).sort());
    for (const p of PHRASES) {
      expect(p.parts.length).toBeGreaterThan(1);
      expect(p.parts.every((x) => x.ar && x.fr && !x.ar.includes('؟')), p.id).toBe(true);
      expect(p.ar.replace('؟', '')).toBe(p.parts.map((x) => x.ar).join(' '));
      expect(p.ar.endsWith('؟')).toBe(p.fr.endsWith('?'));
    }
  });
  it('questions valides, sans second mot de même sens ; les formules restent entières', () => {
    const inFormula = new Set(PHRASES.filter((p) => p.whole).flatMap((p) => p.parts.map((x) => x.ar)));
    for (const p of PHRASES)
      for (let v = 0; v < 5; v++)
        for (let s = 0; s < 25; s++) {
          const q = makeQuestion(p.id, v, [], seeded(`${p.id}${v}${s}`), true);
          sound(q);
          if (p.whole) expect(['meaning', 'translate', 'listen']).toContain(q.kind);
          if (q.kind === 'gap') {
            const sense = (ar: string) => PHRASES.flatMap((x) => x.parts).find((x) => x.ar === ar)!.fr;
            expect(new Set(q.choices.map((c) => sense(c.text))).size).toBe(4);
          }
          for (const t of q.tiles ?? []) expect(inFormula.has(t), t).toBe(false);
        }
  });
});

describe('grammaire', () => {
  it('chaque règle est enseignée une fois et ses formes sont distinctes', () => {
    expect(itemsOf(5).slice().sort()).toEqual(GRAMMAR.map((r) => r.id).sort());
    for (const r of GRAMMAR) {
      expect(r.cells.length + (r.gaps?.length ?? 0) + (r.readings?.length ?? 0), r.id).toBeGreaterThan(2);
      for (const { row, col } of r.cells) {
        expect(row[col], r.id).toBeTruthy();
        for (const key of ['ar', 'tr', 'fr'] as const) expect(new Set(row.map((x) => x[key])).size, `${r.id} ${key}`).toBe(4);
      }
      for (const g of r.gaps ?? []) expect(g.prompt.split('……')).toHaveLength(2);
    }
  });
  it('toutes les questions sont valides, et une leçon ne se répète pas', () => {
    for (const r of GRAMMAR) for (let v = 0; v < 4; v++) for (let s = 0; s < 25; s++) sound(makeQuestion(r.id, v, [], seeded(`${r.id}${v}${s}`)));
    for (const l of LESSONS.filter((x) => x.world === 5))
      for (let s = 0; s < 40; s++) {
        const keys = questions(buildLesson(l, seeded(`${l.id}${s}`))).map((q) => `${q.kind}/${q.prompt}/${q.answer}`);
        expect(new Set(keys).size, l.id).toBe(keys.length);
      }
  });
});

describe('quiz', () => {
  it('chaque leçon présente ses lettres avant de les demander', () => {
    for (const lesson of LESSONS) {
      for (let s = 0; s < 20; s++) {
        const steps = buildLesson(lesson, seeded(`${lesson.id}${s}`));
        const seen = new Set(LESSONS.slice(0, LESSONS.indexOf(lesson)).flatMap((l) => l.items));
        for (const st of steps) {
          if (st.type === 'learn') seen.add(st.item);
          else expect(seen.has(st.question.item)).toBe(true);
        }
        questions(steps).forEach(sound);
        expect(questions(steps)).toHaveLength(lesson.boss ? 14 : lesson.world === 3 ? 13 : lesson.world === 4 ? 12 : 10);
      }
    }
  });
  it('quiz du jour : stable, lettres apprises seulement, fragiles en premier', () => {
    const known = LESSONS[0].items;
    const a = buildDaily(known, () => 1, seeded('jour'));
    expect(a).toEqual(buildDaily(known, () => 1, seeded('jour')));
    expect(a).toHaveLength(DAILY_SIZE);
    a.forEach((q) => (sound(q), expect(known).toContain(q.item)));
    expect(buildDaily(known, (id) => (id === 'tha' ? 9 : 0), seeded('x'))[0].item).toBe('tha');
    expect(buildDaily([], () => 1, seeded('x'))).toEqual([]);
  });
});

describe('progression', () => {
  const all = (n: number, ok = n) => Array.from({ length: n }, (_, i) => ({ item: 'ba', ok: i < ok }));
  it('étoiles et déverrouillage', () => {
    expect([starsFor(10, 10), starsFor(9, 10), starsFor(7, 10), starsFor(0, 10)]).toEqual([3, 3, 2, 1]);
    const p = finish(emptyArabic(), 'l1', all(10, 7), '2026-12-25').progress;
    expect(p.stars.l1).toBe(2);
    expect([isUnlocked(p, 'l1'), isUnlocked(p, 'l2'), isUnlocked(p, 'l3'), isUnlocked(p, 'inconnue')]).toEqual([true, true, false, false]);
    expect(knownItems(p)).toEqual(LESSONS[0].items);
    expect(finish(p, 'l1', all(10, 1), '2026-12-25').progress.stars.l1).toBe(2);
  });
  it('défi final : jouable tout de suite, 70 % pour valider le monde et ouvrir le suivant', () => {
    expect([isUnlocked(emptyArabic(), 'boss1'), isUnlocked(emptyArabic(), 'o1'), isUnlocked(emptyArabic(), 'boss2')]).toEqual([true, false, false]);
    const lost = finish(emptyArabic(), 'boss1', all(14, 9), '2026-12-25');
    expect([lost.stars, lost.xp, lost.progress.stars.boss1]).toEqual([0, 45, undefined]);
    const won = finish(emptyArabic(), 'boss1', all(14, 10), '2026-12-25').progress;
    expect(won.stars.boss1).toBe(2);
    expect(knownItems(won)).toHaveLength(28);
    expect(currentLesson(won)?.id).toBe('o1');
    expect([isUnlocked(won, 'l5'), isUnlocked(won, 'o1'), isUnlocked(won, 'o2'), isUnlocked(won, 'boss2')]).toEqual([true, true, false, true]);
  });
  it('XP : niveau 2 dès la première leçon parfaite, rejouer rapporte moins, le quiz une fois par jour', () => {
    const first = finish(emptyArabic(), 'l1', all(10), '2026-12-25');
    expect([first.xp, first.leveledUp]).toEqual([80, true]);
    expect(finish(first.progress, 'l1', all(10), '2026-12-25').xp).toBe(40);
    const d = finish(first.progress, null, all(8), '2026-12-25');
    expect(d.xp).toBe(70);
    expect(finish(d.progress, null, all(8), '2026-12-25').xp).toBe(0);
    expect(finish(d.progress, null, all(8), '2026-12-26').xp).toBe(70);
  });
  it('rythme : environ niveau 7 après un mois, sans emballement sur un an', () => {
    expect(levelOf(30 * 60 + 600).level).toBeGreaterThanOrEqual(6);
    expect(levelOf(30 * 60 + 600).level).toBeLessThanOrEqual(8);
    expect(levelOf(365 * 60).level).toBeLessThan(25);
  });
  it('série : une protection couvre un jour manqué, sinon retour à 1', () => {
    let s = emptyArabic().streak;
    for (let d = 1; d <= 7; d++) s = touchStreak(s, `2026-12-0${d}`);
    expect(s).toMatchObject({ count: 7, shields: 1 });
    expect(touchStreak(s, '2026-12-07')).toBe(s);
    expect(visibleStreak(s, '2026-12-09')).toBe(7);
    expect(touchStreak(s, '2026-12-09')).toMatchObject({ count: 8, shields: 0 });
    expect(touchStreak(s, '2026-12-10')).toMatchObject({ count: 1, best: 7 });
    expect(visibleStreak(s, '2026-12-10')).toBe(0);
  });
  it('relit une sauvegarde abîmée', () => {
    expect(sanitizeArabic(null)).toEqual(emptyArabic());
    expect(sanitizeArabic({ xp: -4, stars: { l1: 9, x: 2 }, streak: { last: 'hier' }, letters: { ba: { ok: 'a' } } })).toMatchObject({ xp: 0, stars: { l1: 3 }, streak: { last: null }, letters: { ba: { ok: 0, ko: 0 } } });
  });
});
