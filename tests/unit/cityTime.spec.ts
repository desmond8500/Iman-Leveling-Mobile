import { cityState, DEFAULT_PRAYER_TIMES as T, formatHour, isOpen, periodAt, prayerAt } from '../../src/utils/cityTime';

describe('la ville à l’heure réelle', () => {
  test('les périodes suivent les heures de prière', () => {
    expect(periodAt(3, T)).toBe('night');
    expect(periodAt(6, T)).toBe('dawn');
    expect(periodAt(12, T)).toBe('day');
    expect(periodAt(18.3, T)).toBe('dusk');
    expect(periodAt(20, T)).toBe('evening');
    expect(periodAt(23, T)).toBe('night');
  });
  test('la mosquée est bondée aux heures de prière', () => {
    expect(prayerAt(13.3, T)).toBe('dhuhr');
    expect(prayerAt(15, T)).toBeNull();
    expect(cityState(13.3).buildings.mosquee.crowd).toBe('full');
    expect(cityState(15).buildings.mosquee.crowd).toBe('few');
    expect(cityState(2).buildings.mosquee.crowd).toBe('empty');
    expect(cityState(2).buildings.mosquee.open).toBe(true);
  });
  test('les bâtiments publics ferment la nuit et sont vides', () => {
    const night = cityState(23);
    for (const id of ['universite', 'bibliotheque', 'marche']) {
      expect(night.buildings[id].open).toBe(false);
      expect(night.buildings[id].crowd).toBe('empty');
    }
    expect(isOpen('universite', 8)).toBe(true);
    expect(isOpen('universite', 18)).toBe(false);
  });
  test('le parc est bondé le soir et vide la nuit', () => {
    expect(cityState(19).buildings.parc.crowd).toBe('full');
    expect(cityState(11).buildings.parc.crowd).toBe('few');
    expect(cityState(1).buildings.parc.crowd).toBe('empty');
  });
  test('la nuit, les lampadaires s’allument et la rue se vide', () => {
    expect(cityState(23).lampsOn).toBe(true);
    expect(cityState(23).street).toBe('empty');
    expect(cityState(12).lampsOn).toBe(false);
    expect(cityState(12).tint.opacity).toBe(0);
  });
  test('formatHour', () => {
    expect(formatHour(8)).toBe('8 h');
    expect(formatHour(18.5)).toBe('18 h 30');
  });
});

describe('fonds de la ville', () => {
  test('chaque moment a son fond, soirée et nuit partagent celui de nuit', async () => {
    const { BACKGROUND_OF } = await import('../../src/utils/cityTime');
    expect(BACKGROUND_OF[periodAt(6, T)]).toBe('aube');
    expect(BACKGROUND_OF[periodAt(12, T)]).toBe('jour');
    expect(BACKGROUND_OF[periodAt(18.3, T)]).toBe('crepuscule');
    expect(BACKGROUND_OF[periodAt(20, T)]).toBe('nuit');
    expect(BACKGROUND_OF[periodAt(2, T)]).toBe('nuit');
  });
});
