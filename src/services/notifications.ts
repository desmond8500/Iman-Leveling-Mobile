import { Capacitor } from '@capacitor/core';
// Import direct, jamais renvoyé par une fonction `async` : JavaScript chercherait alors une méthode
// `then` sur le composant natif, qui répond à tout nom, et l'attente ne finirait jamais.
import { LocalNotifications } from '@capacitor/local-notifications';
import { buildSchedule, buildWhiteDaySchedule, type NotificationSettings } from '@/utils/notifications';
import type { CalcOptions, Coordinates } from '@/utils/prayerTimes';

/**
 * Notifications locales (Android / iOS uniquement). Sur le web, elles ne sont pas disponibles :
 * toutes les fonctions renvoient alors un résultat neutre.
 *
 * Le son de l'adhan n'est pas fourni : voir README (« Appel du muezzin »).
 */
export const notificationsSupported = () => Capacitor.isNativePlatform();
const isAndroid = () => Capacitor.getPlatform() === 'android';

/** Canal Android des rappels : bannière à l'écran, son et vibration, visible écran verrouillé. */
const CHANNEL = 'rappels';
/** Rappel d'essai : hors des identifiants du planning. */
const TEST_ID = 9000;
export const TEST_DELAY = 10;

async function ensureChannel() {
  if (!isAndroid()) return;
  await LocalNotifications.createChannel({
    id: CHANNEL,
    name: 'Rappels de prière',
    description: 'Heures de prière, ablutions et jours blancs',
    importance: 4,
    visibility: 1,
    vibration: true,
  });
}

/** Demande l'autorisation d'afficher des notifications. `true` si accordée. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported()) return false;
  const current = await LocalNotifications.checkPermissions();
  if (current.display === 'granted') return true;
  const asked = await LocalNotifications.requestPermissions();
  return asked.display === 'granted';
}

/** Android 12+ : l'app peut-elle sonner à la minute près ? Sinon, le téléphone peut retarder un rappel. */
export async function exactAllowed(): Promise<boolean> {
  if (!isAndroid()) return true;
  return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
}

/** Ouvre l'écran « Alarmes et rappels » du téléphone. */
export async function askExact(): Promise<boolean> {
  if (!isAndroid()) return true;
  return (await LocalNotifications.changeExactNotificationSetting()).exact_alarm === 'granted';
}

/** Programme un rappel d'essai dans quelques secondes. */
export async function sendTestNotification(): Promise<void> {
  if (!notificationsSupported()) return;
  await ensureChannel();
  const exact = await exactAllowed();
  await LocalNotifications.schedule({
    notifications: [
      {
        id: TEST_ID,
        title: 'Rappel d’essai',
        body: 'Les rappels fonctionnent sur ce téléphone.',
        channelId: CHANNEL,
        isExactNotification: exact,
        schedule: { at: new Date(Date.now() + TEST_DELAY * 1000), allowWhileIdle: true },
      },
    ],
  });
}

async function reschedule(coords: Coordinates | null, calc: CalcOptions, settings: NotificationSettings, now: Date): Promise<number> {
  const pending = await LocalNotifications.getPending();
  const old = pending.notifications.filter((n) => n.id !== TEST_ID).map((n) => ({ id: n.id }));
  if (old.length) await LocalNotifications.cancel({ notifications: old });
  // Les rappels de prière dépendent de la position ; ceux des jours blancs, non.
  const prayers = coords && settings.enabled ? buildSchedule(now, coords, calc, settings) : [];
  const plan = [...prayers, ...buildWhiteDaySchedule(now, settings)];
  if (!plan.length) return 0;
  await ensureChannel();
  // Sans l'autorisation, demander l'heure exacte ouvrirait les réglages du téléphone à chaque passage ici.
  const exact = await exactAllowed();
  await LocalNotifications.schedule({
    notifications: plan.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      channelId: CHANNEL,
      isExactNotification: exact,
      schedule: { at: n.at, allowWhileIdle: true },
    })),
  });
  return plan.length;
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Remplace toutes les notifications programmées par celles des prochains jours (prières et jours blancs).
 * Les appels rapprochés passent l'un après l'autre : le dernier l'emporte toujours.
 */
export function rescheduleNotifications(
  coords: Coordinates | null,
  calc: CalcOptions,
  settings: NotificationSettings,
  now: Date = new Date(),
): Promise<number> {
  if (!notificationsSupported()) return Promise.resolve(0);
  const run = queue.then(() => reschedule(coords, calc, settings, now));
  queue = run.catch(() => undefined);
  return run;
}
