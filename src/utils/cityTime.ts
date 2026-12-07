/**
 * La ville suit l'heure réelle : lumière, bâtiments ouverts ou fermés, foule.
 * Toutes les heures sont des heures décimales locales (18,5 = 18 h 30).
 */
export type CityPeriod = 'night' | 'dawn' | 'day' | 'dusk' | 'evening';
export type Crowd = 'empty' | 'few' | 'full';
export type CityPrayer = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type CityPrayerTimes = Record<CityPrayer | 'sunrise', number>;

export interface BuildingTime {
  open: boolean;
  crowd: Crowd;
  /** Heures d'ouverture (absentes pour un lieu toujours ouvert). */
  opens?: number;
  closes?: number;
}

export interface CityState {
  hour: number;
  period: CityPeriod;
  /** Voile de couleur posé sur la ville (en mode « multiplier »). */
  tint: { color: string; opacity: number };
  lampsOn: boolean;
  /** Prière en cours à la mosquée, s'il y en a une. */
  prayer: CityPrayer | null;
  buildings: Record<string, BuildingTime>;
  /** Passants sur la place et dans les rues. */
  street: Crowd;
}

/** Horaires des bâtiments publics. La mosquée et le parc ne ferment pas. */
export const OPENING_HOURS: Record<string, [number, number]> = {
  universite: [8, 18],
  bibliotheque: [9, 19],
  marche: [7, 20],
};

/** Heures de prière par défaut, quand l'application ne connaît pas la position. */
export const DEFAULT_PRAYER_TIMES: CityPrayerTimes = { fajr: 5.75, sunrise: 7.25, dhuhr: 13.25, asr: 16.25, maghrib: 18.5, isha: 20 };

const PRAYERS: CityPrayer[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
/** La mosquée est bondée de peu avant l'appel jusqu'à la fin de la prière en groupe. */
const BEFORE = 0.15;
const AFTER = 0.45;

export const PERIOD_LABELS: Record<CityPeriod, string> = {
  night: 'Nuit',
  dawn: 'Aube',
  day: 'Jour',
  dusk: 'Crépuscule',
  evening: 'Soirée',
};
export const PRAYER_LABELS: Record<CityPrayer, string> = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };

const TINTS: Record<CityPeriod, { color: string; opacity: number }> = {
  night: { color: '#0d1b45', opacity: 0.62 },
  dawn: { color: '#ff9e6e', opacity: 0.28 },
  day: { color: '#ffffff', opacity: 0 },
  dusk: { color: '#ff7a3a', opacity: 0.32 },
  evening: { color: '#24306e', opacity: 0.45 },
};

export function periodAt(hour: number, t: CityPrayerTimes): CityPeriod {
  if (hour < t.fajr || hour >= t.isha + 0.75) return 'night';
  if (hour < t.sunrise + 0.5) return 'dawn';
  if (hour < t.maghrib - 0.75) return 'day';
  if (hour < t.maghrib + 0.5) return 'dusk';
  return 'evening';
}

export function prayerAt(hour: number, t: CityPrayerTimes): CityPrayer | null {
  return PRAYERS.find((p) => hour >= t[p] - BEFORE && hour < t[p] + AFTER) ?? null;
}

export function isOpen(buildingId: string, hour: number): boolean {
  const h = OPENING_HOURS[buildingId];
  return !h || (hour >= h[0] && hour < h[1]);
}

/** État de la ville à une heure donnée. */
export function cityState(hour: number, times: CityPrayerTimes = DEFAULT_PRAYER_TIMES): CityState {
  const period = periodAt(hour, times);
  const prayer = prayerAt(hour, times);
  const dark = period === 'night' || period === 'evening';
  const awake = hour >= times.fajr && hour < times.isha + 1;

  const buildings: Record<string, BuildingTime> = {};
  for (const [id, [opens, closes]] of Object.entries(OPENING_HOURS)) {
    const open = isOpen(id, hour);
    buildings[id] = { open, opens, closes, crowd: open ? 'few' : 'empty' };
  }
  buildings.mosquee = { open: true, crowd: prayer ? 'full' : awake ? 'few' : 'empty' };
  // Le parc se remplit le soir, quand les familles sortent ; il est vide la nuit.
  const parkCrowd: Crowd = hour >= 17 && hour < 21.5 ? 'full' : hour >= 8 && hour < 22.5 ? 'few' : 'empty';
  buildings.parc = { open: true, crowd: parkCrowd };

  return {
    hour,
    period,
    tint: TINTS[period],
    lampsOn: dark || period === 'dusk',
    prayer,
    buildings,
    street: period === 'night' ? 'empty' : 'few',
  };
}

/** « 8 h », « 18 h 30 ». */
export function formatHour(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.round((hour - Math.floor(hour)) * 60);
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

/** Heure décimale d'une date, dans le fuseau de l'appareil. */
export const hourOf = (d: Date): number => d.getHours() + d.getMinutes() / 60;

/** Fond de la ville pour chaque moment : la soirée et la nuit partagent le fond de nuit. */
export const BACKGROUND_OF: Record<CityPeriod, 'aube' | 'jour' | 'crepuscule' | 'nuit'> = {
  dawn: 'aube',
  day: 'jour',
  dusk: 'crepuscule',
  evening: 'nuit',
  night: 'nuit',
};
