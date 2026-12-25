import { createPinia, setActivePinia } from 'pinia';

/*
 * Imite un téléphone Android : comme les vrais composants Capacitor, le faux répond à n'importe quel
 * nom de méthode, `then` compris. C'est ce qui bloquait les rappels avant la 0.49.1.
 */
const calls: Array<{ name: string; arg: any }> = [];
const state = { display: 'prompt', exact: 'denied', pending: [] as Array<{ id: number }> };
const answer = (name: string, arg: any): unknown => {
  calls.push({ name, arg });
  switch (name) {
    case 'then': throw new Error('"LocalNotifications.then()" is not implemented on android');
    case 'checkPermissions': return { display: state.display };
    case 'requestPermissions': return { display: (state.display = 'granted') };
    case 'checkExactNotificationSetting': return { exact_alarm: state.exact };
    case 'getPending': return { notifications: [...state.pending] };
    case 'cancel': state.pending = state.pending.filter((p) => !arg.notifications.some((n: any) => n.id === p.id)); return undefined;
    case 'schedule': state.pending.push(...arg.notifications.map((n: any) => ({ id: n.id }))); return { notifications: [] };
  }
  return undefined;
};
const fake = () => new Proxy({}, { get: (_, name) => async (arg: any) => answer(String(name), arg) });

vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: fake() }));
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
  registerPlugin: () => fake(),
}));

const DAKAR = { lat: 14.69, lon: -17.45 };
const ON = { enabled: true, ablutionMinutes: 15, endMinutes: 15, whiteDays: false };
const named = (name: string) => calls.filter((c) => c.name === name);

beforeEach(() => {
  calls.length = 0;
  Object.assign(state, { display: 'prompt', exact: 'denied', pending: [] });
  setActivePinia(createPinia());
});

describe('rappels sur Android', () => {
  it('demande l’autorisation sans rester bloqué', async () => {
    const { requestNotificationPermission } = await import('@/services/notifications');
    expect(await requestNotificationPermission()).toBe(true);
    expect(named('then')).toHaveLength(0);
  });

  it('programme une semaine sur le canal des rappels, sans ouvrir les réglages si l’heure exacte est refusée', async () => {
    const { rescheduleNotifications } = await import('@/services/notifications');
    const n = await rescheduleNotifications(DAKAR, { method: 'MWL' }, ON, new Date(2026, 11, 25, 0, 5));
    expect(n).toBeGreaterThan(90);
    expect(named('createChannel')[0].arg).toMatchObject({ id: 'rappels', importance: 4, vibration: true });
    const list = named('schedule')[0].arg.notifications;
    expect(list).toHaveLength(n);
    expect(new Set(list.map((x: any) => x.id)).size).toBe(n);
    expect(list.every((x: any) => x.isExactNotification === false && x.channelId === 'rappels' && x.schedule.allowWhileIdle)).toBe(true);
    expect(named('changeExactNotificationSetting')).toHaveLength(0);
  });

  it('heure exacte dès qu’elle est autorisée', async () => {
    state.exact = 'granted';
    const { rescheduleNotifications } = await import('@/services/notifications');
    await rescheduleNotifications(DAKAR, { method: 'MWL' }, ON);
    expect(named('schedule')[0].arg.notifications.every((x: any) => x.isExactNotification)).toBe(true);
  });

  it('des appels rapprochés ne laissent que le dernier planning, et gardent le rappel d’essai', async () => {
    const { rescheduleNotifications, sendTestNotification } = await import('@/services/notifications');
    await sendTestNotification();
    void rescheduleNotifications(DAKAR, { method: 'MWL' }, ON);
    void rescheduleNotifications(DAKAR, { method: 'MWL' }, ON);
    await rescheduleNotifications(DAKAR, { method: 'MWL' }, { ...ON, enabled: false });
    expect(state.pending).toEqual([{ id: 9000 }]);
  });
});

describe('vibreur sur Android', () => {
  it('passe par le composant natif, et le réglage le coupe', async () => {
    const { VIBRATE, vibrate } = await import('@/services/vibrate');
    const { useSettingsStore } = await import('@/stores/settings');
    vibrate(VIBRATE.count);
    expect(named('vibrate')[0].arg).toEqual({ pattern: [40] });
    await useSettingsStore().setVibration(false);
    vibrate(VIBRATE.count);
    expect(named('vibrate')).toHaveLength(1);
  });
});
