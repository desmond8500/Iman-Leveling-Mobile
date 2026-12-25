import { LESSONS, LETTERS, letterById, letterForms } from '@/data/arabic';
import { emptyArabic, finish, isUnlocked, knownLetters, levelOf, sanitizeArabic, starsFor, touchStreak, visibleStreak } from '@/game/arabic/progress';
import { buildDaily, buildLesson, DAILY_SIZE, seeded, type Question } from '@/game/arabic/quiz';

const questions = (steps: ReturnType<typeof buildLesson>) => steps.flatMap((s) => (s.type === 'question' ? [s.question] : []));
const sound = (q: Question) => {
  expect(new Set(q.choices).size).toBe(4);
  expect(q.choices).toContain(q.letter);
};
const strip = (s: string) => s.normalize('NFD').replace(/[\u064B-\u065F\u0654\u0655]/g, '');

describe('contenu', () => {
  it('28 lettres uniques, chacune enseignée une fois', () => {
    expect(LETTERS).toHaveLength(28);
    for (const key of ['id', 'char', 'name'] as const) expect(new Set(LETTERS.map((l) => l[key])).size).toBe(28);
    expect(LESSONS.flatMap((l) => l.letters).sort()).toEqual(LETTERS.map((l) => l.id).sort());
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

describe('quiz', () => {
  it('chaque leçon présente ses lettres avant de les demander', () => {
    for (const lesson of LESSONS) {
      for (let s = 0; s < 20; s++) {
        const steps = buildLesson(lesson, seeded(`${lesson.id}${s}`));
        const seen = new Set(LESSONS.slice(0, LESSONS.indexOf(lesson)).flatMap((l) => l.letters));
        for (const st of steps) {
          if (st.type === 'learn') seen.add(st.letter);
          else expect(seen.has(st.question.letter)).toBe(true);
        }
        questions(steps).forEach(sound);
        expect(questions(steps)).toHaveLength(lesson.boss ? 14 : 10);
      }
    }
  });
  it('quiz du jour : stable, lettres apprises seulement, fragiles en premier', () => {
    const known = LESSONS[0].letters;
    const a = buildDaily(known, () => 1, seeded('jour'));
    expect(a).toEqual(buildDaily(known, () => 1, seeded('jour')));
    expect(a).toHaveLength(DAILY_SIZE);
    a.forEach((q) => (sound(q), expect(known).toContain(q.letter)));
    expect(buildDaily(known, (id) => (id === 'tha' ? 9 : 0), seeded('x'))[0].letter).toBe('tha');
    expect(buildDaily([], () => 1, seeded('x'))).toEqual([]);
  });
});

describe('progression', () => {
  const all = (n: number, ok = n) => Array.from({ length: n }, (_, i) => ({ letter: 'ba', ok: i < ok }));
  it('étoiles et déverrouillage', () => {
    expect([starsFor(10, 10), starsFor(9, 10), starsFor(7, 10), starsFor(0, 10)]).toEqual([3, 3, 2, 1]);
    const p = finish(emptyArabic(), 'l1', all(10, 7), '2026-12-25').progress;
    expect(p.stars.l1).toBe(2);
    expect([isUnlocked(p, 'l1'), isUnlocked(p, 'l2'), isUnlocked(p, 'l3'), isUnlocked(p, 'inconnue')]).toEqual([true, true, false, false]);
    expect(knownLetters(p)).toEqual(LESSONS[0].letters);
    expect(finish(p, 'l1', all(10, 1), '2026-12-25').progress.stars.l1).toBe(2);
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
