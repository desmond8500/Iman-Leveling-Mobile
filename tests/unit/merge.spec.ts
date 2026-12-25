import type { ProgressData } from '../../src/types';
import { mergeProgress, sameProgress, sanitizeProgress } from '../../src/utils/merge';

const data = (days: ProgressData['days']): ProgressData => ({ version: 1, days });

describe('mergeProgress', () => {
  it('réunit les jours des deux côtés', () => {
    const local = data({ '2026-11-08': { prayers: { fajr: true } } });
    const remote = data({ '2026-11-09': { prayers: { dhuhr: true } } });
    const merged = mergeProgress(local, remote);
    expect(Object.keys(merged.days).sort()).toEqual(['2026-11-08', '2026-11-09']);
  });

  it('garde une case cochée d\'un côté ou de l\'autre', () => {
    const local = data({ '2026-11-09': { prayers: { fajr: true, dhuhr: false } } });
    const remote = data({ '2026-11-09': { prayers: { dhuhr: true, asr: true } } });
    expect(mergeProgress(local, remote).days['2026-11-09'].prayers).toEqual({
      fajr: true,
      dhuhr: true,
      asr: true,
    });
  });

  it('fusionne aussi les sunnas et les invocations', () => {
    const local = data({ '2026-11-09': { prayers: {}, sunnah: { witr: true } } });
    const remote = data({
      '2026-11-09': { prayers: {}, sunnah: { 'fajr-before': true }, adhkar: { 'morning:kursi': true } },
    });
    const day = mergeProgress(local, remote).days['2026-11-09'];
    expect(day.sunnah).toEqual({ witr: true, 'fajr-before': true });
    expect(day.adhkar).toEqual({ 'morning:kursi': true });
  });

  it('est symétrique et idempotent', () => {
    const a = data({ '2026-11-09': { prayers: { fajr: true } } });
    const b = data({ '2026-11-09': { prayers: { isha: true } }, '2026-11-08': { prayers: {} } });
    expect(mergeProgress(a, b)).toEqual(mergeProgress(b, a));
    const once = mergeProgress(a, b);
    expect(mergeProgress(once, b)).toEqual(once);
  });

  it('ne modifie pas ses arguments', () => {
    const local = data({ '2026-11-09': { prayers: { fajr: true } } });
    const remote = data({ '2026-11-09': { prayers: { isha: true } } });
    const snapshot = JSON.stringify([local, remote]);
    mergeProgress(local, remote);
    expect(JSON.stringify([local, remote])).toBe(snapshot);
  });
});

describe('fusion avec la dernière version commune', () => {
  const D = '2026-11-09';
  const p = (prayers: Record<string, boolean>, counts?: Record<string, number>) => data({ [D]: { prayers, ...(counts ? { counts } : {}) } });

  it('propage cocher et décocher dans les deux sens', () => {
    const base = p({ fajr: true, dhuhr: true });
    const local = p({ fajr: false, dhuhr: true, asr: true });
    const remote = p({ fajr: true, dhuhr: false, isha: true });
    const expected = { fajr: false, dhuhr: false, asr: true, isha: true };
    expect(mergeProgress(local, remote, base).days[D].prayers).toEqual(expected);
    expect(mergeProgress(remote, local, base).days[D].prayers).toEqual(expected);
  });
  it('un jour absent du serveur n\'est jamais effacé ici', () => {
    const local = p({ fajr: true });
    expect(mergeProgress(local, data({}), local).days[D].prayers.fajr).toBe(true);
  });
  it('compteurs : suit le côté qui a changé, sinon garde le plus haut', () => {
    const merged = mergeProgress(p({}, { a: 2, b: 5, c: 7 }), p({}, { a: 5, b: 9, c: 6 }), p({}, { a: 5, b: 5, c: 5 }));
    expect(merged.days[D].counts).toEqual({ a: 2, b: 9, c: 7 });
  });
  it('compare sans tenir compte de l\'ordre ni des cases décochées', () => {
    expect(sameProgress(p({ a: true, b: true, c: false }), p({ b: true, a: true }))).toBe(true);
    expect(sameProgress(p({ a: true }), p({ a: false }))).toBe(false);
  });
});

describe('sanitizeProgress', () => {
  it('accepte des données valides', () => {
    const input = { version: 1, days: { '2026-11-09': { prayers: { fajr: true }, adhkar: { 'a:b': true } } } };
    expect(sanitizeProgress(input).days['2026-11-09']).toEqual({
      prayers: { fajr: true },
      adhkar: { 'a:b': true },
    });
  });

  it.each([[null], [undefined], [42], ['texte'], [[]], [{ days: null }], [{ days: [] }]])(
    'renvoie une progression vide pour %j',
    (input) => {
      expect(sanitizeProgress(input)).toEqual({ version: 1, days: {} });
    },
  );

  it('ignore les clés de jour invalides et les valeurs qui ne sont pas des booléens', () => {
    const out = sanitizeProgress({
      days: {
        'pas-une-date': { prayers: { fajr: true } },
        '2026-11-09': { prayers: { fajr: true, dhuhr: 'oui', asr: 1 } },
        '2026-11-10': 'cassé',
      },
    });
    expect(Object.keys(out.days)).toEqual(['2026-11-09']);
    expect(out.days['2026-11-09'].prayers).toEqual({ fajr: true });
  });
});

describe('compteurs de récitations', () => {
  const day = (counts?: Record<string, number>) => ({ version: 1 as const, days: { '2026-11-09': { prayers: {}, counts } } });

  it('garde la valeur la plus haute à la fusion', () => {
    const merged = mergeProgress(day({ 'morning:kursi': 1, a: 5 }), day({ 'morning:kursi': 3, b: 2 }));
    expect(merged.days['2026-11-09'].counts).toEqual({ 'morning:kursi': 3, a: 5, b: 2 });
  });
  it('nettoie les valeurs invalides venant d\'un serveur', () => {
    const clean = sanitizeProgress({ days: { '2026-11-09': { prayers: {}, counts: { ok: 3, neg: -1, flt: 1.5, str: '2', big: 10 ** 9 } } } });
    expect(clean.days['2026-11-09'].counts).toEqual({ ok: 3 });
  });
});

describe('jeûne', () => {
  it('la fusion garde le jeûne coché d\'un côté', () => {
    const local = { version: 1 as const, days: { '2026-11-09': { prayers: {}, fasting: { fast: true } } } };
    const remote = { version: 1 as const, days: { '2026-11-09': { prayers: {} } } };
    expect(mergeProgress(local, remote).days['2026-11-09'].fasting).toEqual({ fast: true });
    expect(mergeProgress(remote, local).days['2026-11-09'].fasting).toEqual({ fast: true });
  });
  it('nettoie les données reçues', () => {
    const clean = sanitizeProgress({ days: { '2026-11-09': { prayers: {}, fasting: { fast: true, x: 'oui' } } } });
    expect(clean.days['2026-11-09'].fasting).toEqual({ fast: true });
  });
});
