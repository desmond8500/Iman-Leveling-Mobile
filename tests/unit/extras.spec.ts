import { createPinia, setActivePinia } from 'pinia';
import { setProgressRepository, useProgressStore } from '@/stores/progress';
import { RPG_PLACES } from '@/data/rpg';
import { useArabicStore } from '@/stores/arabic';
import { useAvatarStore } from '@/stores/avatar';
import { useFavoritesStore } from '@/stores/favorites';
import { useRpgStore } from '@/stores/rpg';
import { useNamesStore } from '@/stores/names';
import { useReadingStore } from '@/stores/reading';
import { useSettingsStore } from '@/stores/settings';
import { useTasbihStore } from '@/stores/tasbih';
import { emptyExtras, mergeExtras, mergeStreak, sameExtras, sanitizeExtras, type Extras } from '@/utils/extras';

const DAY = '2026-12-25';
const make = (change: (e: Extras) => void): Extras => {
  const e = emptyExtras();
  change(e);
  return e;
};
const streak = (count: number, last: string | null, shields = 0) => ({ count, best: count, last, shields });

describe('fusion du reste de la progression', () => {
  it('réunit les versets lus, les noms appris et les étoiles', () => {
    const a = make((e) => {
      e.reading.months = { '2026-12': { '1': [[1, 4]], '2': [[1, 10]] } };
      e.names.placed = [3, 1];
      e.arabic.stars = { l1: 2, l2: 1 };
    });
    const b = make((e) => {
      e.reading.months = { '2026-12': { '1': [[4, 7]] }, '2026-11': { '3': [[1, 2]] } };
      e.names.placed = [2, 3];
      e.arabic.stars = { l1: 3 };
    });
    const m = mergeExtras(a, b, null, DAY);
    expect(m.reading.months).toEqual({ '2026-12': { '1': [[1, 7]], '2': [[1, 10]] }, '2026-11': { '3': [[1, 2]] } });
    expect(m.names.placed).toEqual([1, 2, 3]);
    expect(m.arabic.stars).toEqual({ l1: 3, l2: 1 });
  });

  it('additionne les XP et les récitations faits sur chaque appareil', () => {
    const at = (xp: number, n: number) => make((e) => ((e.arabic.xp = xp), (e.tasbih.days = { [DAY]: n })));
    const m = mergeExtras(at(150, 133), at(180, 100), at(100, 100), DAY);
    expect([m.arabic.xp, m.tasbih.days[DAY]]).toEqual([230, 133]);
    // Première fois : rien ne dit ce qui est commun, on garde le plus grand.
    expect(mergeExtras(at(150, 33), at(180, 99), null, DAY).arabic.xp).toBe(180);
  });

  it('marque-page : celui qui a bougé l’emporte', () => {
    const at = (surah: number, verse: number) => make((e) => (e.reading.bookmark = { surah, verse }));
    expect(mergeExtras(at(2, 5), at(2, 40), at(2, 5), DAY).reading.bookmark).toEqual({ surah: 2, verse: 40 });
    expect(mergeExtras(at(3, 1), at(2, 5), at(2, 5), DAY).reading.bookmark).toEqual({ surah: 3, verse: 1 });
    expect(mergeExtras(emptyExtras(), at(2, 5), null, DAY).reading.bookmark).toEqual({ surah: 2, verse: 5 });
  });

  it('séries : bout à bout elles s’ajoutent, séparées la plus récente reste', () => {
    expect(mergeStreak(streak(5, '2026-12-24'), streak(1, '2026-12-25'))).toMatchObject({ count: 6, best: 6, last: '2026-12-25' });
    expect(mergeStreak(streak(3, '2026-12-25'), streak(5, '2026-12-24'))).toMatchObject({ count: 6 });
    expect(mergeStreak(streak(5, '2026-12-20'), streak(2, '2026-12-25'))).toMatchObject({ count: 2, best: 5 });
    expect(mergeStreak(streak(4, '2026-12-25', 1), streak(4, '2026-12-25', 1))).toEqual(streak(4, '2026-12-25', 1));
    expect(mergeStreak(streak(0, null), streak(4, '2026-12-25'))).toMatchObject({ count: 4 });
  });

  it('chapelet : un jour ancien effacé par l’un ne revient pas', () => {
    const m = mergeExtras(make((e) => (e.tasbih.days = { [DAY]: 3 })), make((e) => (e.tasbih.days = { '2026-12-01': 99 })), null, DAY);
    expect(m.tasbih.days).toEqual({ [DAY]: 3 });
  });

  it('Parcours : les rencontres se réunissent, et recommencer se propage', () => {
    const [x, y, z] = RPG_PLACES.flatMap((p) => p.encounters.map((e) => e.id));
    const at = (cleared: string[], mistakes = {}, avatar = '', name = '') => make((e) => (e.rpg = { cleared, mistakes, avatar, name }));
    expect(mergeExtras(at([x]), at([y]), null, DAY).rpg.cleared).toEqual([x, y]);
    expect(mergeExtras(at([x, y]), at([x, z]), at([x]), DAY).rpg.cleared).toEqual([x, y, z]);
    // Recommencé ici ; rien de neuf ailleurs.
    const reset = mergeExtras(at([]), at([x, y], { [x]: 2 }), at([x, y], { [x]: 2 }), DAY).rpg;
    expect([reset.cleared, reset.mistakes]).toEqual([[], {}]);
    // Erreurs faites de chaque côté, personnage et nom changés d'un seul côté.
    const m = mergeExtras(at([], { [x]: 3 }, 'ahmed', 'Ali'), at([], { [x]: 2 }, 'fatima', 'Ali'), at([], { [x]: 1 }, 'ahmed', 'Awa'), DAY).rpg;
    expect(m).toEqual({ cleared: [], mistakes: { [x]: 4 }, avatar: 'fatima', name: 'Ali' });
  });

  it('Parcours : une rencontre d’une version plus récente n’est pas perdue', () => {
    const at = (cleared: string[]) => make((e) => (e.rpg.cleared = cleared));
    expect(mergeExtras(at([]), at(['lieu-futur']), at(['lieu-futur']), DAY).rpg.cleared).toEqual(['lieu-futur']);
    expect(sanitizeExtras({ rpg: { cleared: ['lieu-futur', '../x', 4], avatar: 'inconnu' } }).rpg).toMatchObject({ cleared: ['lieu-futur'], avatar: '' });
  });

  it('favoris : ajouts réunis, retraits propagés', () => {
    const at = (...ids: string[]) => make((e) => (e.hadith.favorites = ids.map((id) => ({ id, title: `H${id}` }))));
    const ids = (e: Extras) => e.hadith.favorites.map((h) => h.id);
    expect(ids(mergeExtras(at('1'), at('2'), null, DAY))).toEqual(['1', '2']);
    expect(ids(mergeExtras(at('1', '3'), at('1', '2'), at('1', '2'), DAY))).toEqual(['1', '3']);
    // Base enregistrée avant la 0.54.0 : elle ne connaît pas les favoris, rien ne doit disparaître.
    expect(ids(mergeExtras(at('1'), at('2'), sanitizeExtras({ names: {} }), DAY))).toEqual(['1', '2']);
  });

  it('écarte ce qui est abîmé et compare sans tenir compte de l’ordre', () => {
    expect(sanitizeExtras({ names: { placed: 'x' }, tasbih: [], reading: 3 })).toEqual(emptyExtras());
    expect(sameExtras(make((e) => (e.names.placed = [2, 1])), make((e) => (e.names.placed = [1, 2])))).toBe(true);
  });
});

describe('deux appareils et un serveur', () => {
  const original = globalThis.fetch;
  const server = { extras: null as any, mode: 'ok' as 'ok' | 'old' | 'cut', puts: 0, hadith: true };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  beforeEach(() => {
    Object.assign(server, { extras: null, mode: 'ok', puts: 0, hadith: true });
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      if (url.endsWith('/auth/login')) return json({ token: 't', user: { name: 'A', email: 'a@b.c' } });
      if (url.includes('hadeethenc.com')) {
        if (!server.hadith) throw new TypeError('Failed to fetch');
        return json({ id: '900', title: 'Titre', hadeeth: 'Texte complet' });
      }
      if (url.endsWith('/progress')) return init.method === 'PUT' ? json({ updated_at: 'D' }) : json({}, 404);
      if (server.mode === 'old') return json({ message: 'The route api/extras could not be found.' }, 404);
      if (init.method !== 'PUT') return json({ data: server.extras, updated_at: null });
      if (server.mode === 'cut') throw new TypeError('Failed to fetch');
      server.puts++;
      server.extras = { ...server.extras, ...JSON.parse(init.body as string).data };
      return json({ updated_at: 'D' });
    }) as unknown as typeof fetch;
  });
  afterEach(() => (globalThis.fetch = original));

  const device = async () => {
    localStorage.clear();
    setProgressRepository({ load: async () => ({ version: 1, days: {} }), save: async () => undefined });
    setActivePinia(createPinia());
    const d = { progress: useProgressStore(), settings: useSettingsStore(), names: useNamesStore(), arabic: useArabicStore(), tasbih: useTasbihStore(), reading: useReadingStore(), rpg: useRpgStore(), avatar: useAvatarStore(), favorites: useFavoritesStore() };
    await Promise.all([d.progress.load(), d.settings.load(), d.names.load(), d.arabic.load(), d.tasbih.load(), d.reading.load(), d.rpg.load(), d.avatar.load(), d.favorites.load()]);
    await d.settings.authenticate('login', { email: 'a@b.c', password: 'x' });
    return { ...d, disk: { ...localStorage } as Record<string, string> };
  };
  type Device = Awaited<ReturnType<typeof device>>;
  const on = async (d: Device, act?: () => unknown) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(d.disk)) localStorage.setItem(k, v);
    await act?.();
    await d.settings.syncNow();
    d.disk = { ...localStorage } as Record<string, string>;
  };
  const taps = (d: Device, n: number) => () => Array.from({ length: n }, () => d.tasbih.tap());
  const lesson = (d: Device) => () => d.arabic.complete('l1', Array.from({ length: 10 }, () => ({ item: 'ba', ok: true })));

  it('tout se retrouve des deux côtés, sans envoi inutile', async () => {
    const phone = await device();
    const web = await device();
    await on(phone, async () => {
      phone.names.answer(1, true, true);
      await phone.reading.record(1, 7, 1, 7);
      await lesson(phone)();
      taps(phone, 10)();
    });
    await on(web, async () => {
      web.names.answer(2, true, true);
      taps(web, 5)();
    });
    await on(phone);
    for (const d of [phone, web]) {
      expect(d.settings.extrasState).toBe('ok');
      expect([...d.names.data.placed].sort()).toEqual([1, 2]);
      expect(d.reading.bookmark).toEqual({ surah: 1, verse: 7 });
      expect(d.arabic.data.xp).toBe(80);
      expect(d.tasbih.todayCount).toBe(15);
    }
    const puts = server.puts;
    await on(web);
    await on(phone);
    expect(server.puts).toBe(puts);
  });

  it('Parcours et favoris : ajout, texte chargé sur l’autre appareil, puis retrait', async () => {
    const phone = await device();
    const web = await device();
    const encounter = RPG_PLACES[0].encounters[0];
    const hadeeth = { id: '900', title: 'Titre', text: 'Texte complet', explanation: 'x'.repeat(5000), hints: [], attribution: '', grade: '' };
    await on(phone, async () => {
      phone.rpg.answer(encounter.id, encounter.correct);
      phone.avatar.choose('fatima');
      phone.avatar.rename('Awa');
      await phone.favorites.toggle(hadeeth);
    });
    // Le texte ne passe pas par le compte.
    expect(server.extras.hadith.favorites).toEqual([{ id: '900', title: 'Titre' }]);
    server.hadith = false;
    await on(web);
    expect(web.rpg.cleared(encounter.id)).toBe(true);
    expect([web.avatar.id, web.avatar.name, web.avatar.chosen]).toEqual(['fatima', 'Awa', true]);
    expect(web.favorites.list).toMatchObject([{ id: '900', title: 'Titre', text: '' }]);
    server.hadith = true;
    await on(web, () => web.favorites.hydrate());
    expect(web.favorites.list[0].text).toBe('Texte complet');
    // Retiré et recommencé sur le web : le téléphone suit.
    await on(web, async () => {
      await web.favorites.toggle(web.favorites.list[0]);
      web.rpg.reset();
    });
    await on(phone);
    expect(phone.favorites.list).toEqual([]);
    expect(phone.rpg.cleared(encounter.id)).toBe(false);
    const puts = server.puts;
    await on(web);
    await on(phone);
    expect(server.puts).toBe(puts);
  });

  it('une coupure pendant l’envoi ne fait rien compter deux fois', async () => {
    const phone = await device();
    const web = await device();
    await on(web, taps(web, 20));
    server.mode = 'cut';
    await on(phone, taps(phone, 3));
    expect(phone.settings.extrasState).toBe('error');
    await on(phone, taps(phone, 1));
    expect(phone.tasbih.todayCount).toBe(24);
    server.mode = 'ok';
    await on(phone);
    await on(web);
    expect([phone.tasbih.todayCount, web.tasbih.todayCount]).toEqual([24, 24]);
  });

  it('serveur pas encore à jour : les prières passent, le reste attend sans être perdu', async () => {
    server.mode = 'old';
    const phone = await device();
    await on(phone, taps(phone, 4));
    expect([phone.settings.syncError, phone.settings.extrasState, phone.tasbih.todayCount]).toEqual([null, 'old', 4]);
    server.mode = 'ok';
    await on(phone);
    expect(phone.settings.extrasState).toBe('ok');
    expect(Object.values(server.extras.tasbih.days)).toEqual([4]);
  });
});
