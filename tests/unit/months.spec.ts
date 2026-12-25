import { EVENTS } from '@/data/events';
import { MONTHS, monthByNumber } from '@/data/months';
import { hijriMonthsFrom } from '@/utils/events';
import { HIJRI_MONTHS, toHijri } from '@/utils/hijri';
import { isForbiddenFastDay } from '@/utils/fasting';

describe('mois de l’islam', () => {
  it('douze mois dans l’ordre, nommés comme dans le calendrier', () => {
    expect(MONTHS.map((m) => m.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(MONTHS.map((m) => m.name)).toEqual([...HIJRI_MONTHS]);
    expect(monthByNumber('7')?.name).toBe('Rajab');
    expect(monthByNumber('13')).toBeUndefined();
  });
  it('quatre mois sacrés : Mouharram, Rajab, Dhou al-qi‘da, Dhou al-hijja', () => {
    expect(MONTHS.filter((m) => m.sacred).map((m) => m.n)).toEqual([1, 7, 11, 12]);
  });
  it('chaque acte recommandé a une source, les dates sont valides et les liens existent', () => {
    const pages = ['/tabs/ramadan', ...EVENTS.map((e) => `/tabs/events/${e.id}`)];
    for (const m of MONTHS) {
      for (const a of m.acts) expect(a.source, a.text).toBeTruthy();
      for (const d of m.dates) {
        expect(d.day).toBeGreaterThan(0);
        expect(d.day).toBeLessThan(30);
        if (d.href) expect(pages).toContain(d.href);
        if (d.title.startsWith('Aïd')) expect(isForbiddenFastDay(m.n, d.day)).toBe(true);
      }
    }
  });
});

describe('hijriMonthsFrom', () => {
  it.each([new Date(2026, 11, 25), new Date(2027, 1, 28), new Date(2026, 5, 16)])('le mois en cours puis onze autres (%s)', (now) => {
    const list = hijriMonthsFrom(now);
    expect(list).toHaveLength(12);
    expect(list[0].month).toBe(toHijri(now).month);
    expect(list[0].start.getTime()).toBeLessThanOrEqual(now.getTime());
    expect(new Set(list.map((s) => s.month)).size).toBe(12);
    for (const s of list) {
      expect(toHijri(s.start)).toEqual({ year: s.year, month: s.month, day: 1 });
      expect([29, 30]).toContain(s.length);
    }
  });
});
