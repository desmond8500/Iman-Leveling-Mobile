import type { PrayerId } from '@/types';

/** Icônes des cinq prières : la course du soleil, de l'aube à la nuit. Tracés centrés sur 0,0 (cadre 24 × 24). */
export const PRAYER_ICONS: Record<PrayerId, string> = {
  fajr: 'M-11 6H11M-6 6a6 6 0 0 1 12 0M-4 10H4M8 3.1L10.3 2.2M4.3-1.4L5.5-3.5M-4.3-1.4L-5.5-3.5M-8 3.1L-10.3 2.2',
  dhuhr: 'M5 0a5 5 0 1 0-10 0a5 5 0 1 0 10 0M8 0H11M5.7-5.7L7.8-7.8M0-8V-11M-5.7-5.7L-7.8-7.8M-8 0H-11M-5.7 5.7L-7.8 7.8M0 8V11M5.7 5.7L7.8 7.8',
  asr: 'M4-1a4 4 0 1 0-8 0a4 4 0 1 0 8 0M-10 9H10M7-1H9.5M5-6L6.7-7.7M0-8V-10.5M-5-6L-6.7-7.7M-7-1H-9.5',
  maghrib: 'M-11 2H11M-6 2a6 6 0 0 1 12 0M-8 6H8M-4 10H4',
  isha: 'M3-10a10 10 0 1 0 7 14a8 8 0 0 1-7-14Z',
};
