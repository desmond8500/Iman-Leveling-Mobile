import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { isCountryCode } from '@/data/countries';
import { ApiClient, ApiError, DEFAULT_SERVER_URL, normalizeServerUrl, type AuthResponse } from '@/services/api';
import { detectPlace } from '@/services/geolocation';
import { loadJson, saveJson } from '@/services/storage';
import { useArabicStore } from '@/stores/arabic';
import { useAvatarStore } from '@/stores/avatar';
import { useFavoritesStore } from '@/stores/favorites';
import { useNamesStore } from '@/stores/names';
import { useProgressStore } from '@/stores/progress';
import { useReadingStore } from '@/stores/reading';
import { useRpgStore } from '@/stores/rpg';
import { useTasbihStore } from '@/stores/tasbih';
import type { Gender, ProgressData, SettingsData } from '@/types';
import { toDateKey } from '@/utils/date';
import { mergeExtras, sameExtras, sanitizeExtras, type Extras } from '@/utils/extras';
import { mergeProgress, sameProgress, sanitizeProgress } from '@/utils/merge';
import { normalizeNotificationSettings, defaultNotificationSettings, type NotificationSettings } from '@/utils/notifications';
import { isThemeSetting, type ThemeSetting } from '@/utils/theme';
import { parseStartKey } from '@/utils/ramadan';
import { defaultMethodForCountry, isMethodId, type MethodId } from '@/utils/prayerTimes';

const STORAGE_KEY = 'iman.settings.v1';
/** Dernière progression commune à l'appareil et au serveur, avec le compte concerné. */
const SYNC_BASE_KEY = 'iman.sync.base.v1';
const EXTRAS_BASE_KEY = 'iman.sync.extras.v1';

/** Synchronisation du Coran, des noms, de l'arabe, du chapelet, du Parcours et des favoris : `old` = serveur à mettre à jour. */
export type ExtrasState = 'ok' | 'old' | 'error' | null;

export const defaultSettings = (): SettingsData => ({
  version: 1,
  gender: null,
  countryCode: null,
  location: null,
  prayerMethod: null,
  theme: 'auto',
  notifications: defaultNotificationSettings(),
  ramadanStart: null,
  simpleMode: false,
  vibration: true,
  server: { url: DEFAULT_SERVER_URL, token: null, user: null, lastSync: null },
});

function normalizeLocation(value: unknown): SettingsData['location'] {
  if (typeof value !== 'object' || value === null) return null;
  const { lat, lon } = value as { lat?: unknown; lon?: unknown };
  if (typeof lat !== 'number' || typeof lon !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

/** Remet en forme des réglages lus sur l'appareil (anciennes versions, données altérées). */
export function normalizeSettings(stored: unknown): SettingsData {
  const base = defaultSettings();
  if (typeof stored !== 'object' || stored === null) return base;
  const s = stored as Partial<SettingsData>;
  const server = (s.server ?? {}) as Partial<SettingsData['server']>;
  const user = server.user;
  return {
    version: 1,
    gender: s.gender === 'male' || s.gender === 'female' ? s.gender : null,
    countryCode: isCountryCode(s.countryCode) ? s.countryCode : null,
    location: normalizeLocation(s.location),
    prayerMethod: isMethodId(s.prayerMethod) ? s.prayerMethod : null,
    theme: isThemeSetting(s.theme) ? s.theme : 'auto',
    notifications: normalizeNotificationSettings(s.notifications),
    ramadanStart: parseStartKey(s.ramadanStart) ? (s.ramadanStart as string) : null,
    simpleMode: s.simpleMode === true,
    vibration: s.vibration !== false,
    server: {
      url: typeof server.url === 'string' && server.url ? server.url : DEFAULT_SERVER_URL,
      token: typeof server.token === 'string' && server.token ? server.token : null,
      user:
        user && typeof user.name === 'string' && typeof user.email === 'string'
          ? { name: user.name, email: user.email }
          : null,
      lastSync: typeof server.lastSync === 'string' ? server.lastSync : null,
    },
  };
}

export const useSettingsStore = defineStore('settings', () => {
  const data = ref<SettingsData>(defaultSettings());
  const loaded = ref(false);
  const syncing = ref(false);
  const syncError = ref<string | null>(null);
  const extrasState = ref<ExtrasState>(null);

  const gender = computed(() => data.value.gender);
  const countryCode = computed(() => data.value.countryCode);
  const theme = computed(() => data.value.theme);
  const notifications = computed(() => data.value.notifications);
  const ramadanStart = computed(() => data.value.ramadanStart);
  const simpleMode = computed(() => data.value.simpleMode);
  const vibration = computed(() => data.value.vibration);
  const location = computed(() => data.value.location);
  /** Méthode choisie, ou celle du pays à défaut. */
  const prayerMethod = computed<MethodId>(() =>
    isMethodId(data.value.prayerMethod) ? data.value.prayerMethod : defaultMethodForCountry(data.value.countryCode),
  );
  const serverUrl = computed(() => data.value.server.url);
  const user = computed(() => data.value.server.user);
  const lastSync = computed(() => data.value.server.lastSync);
  const isLinked = computed(() => !!data.value.server.token);

  const persist = () => saveJson(STORAGE_KEY, data.value);

  async function load() {
    data.value = normalizeSettings(await loadJson<unknown>(STORAGE_KEY, null));
    useProgressStore().setGender(data.value.gender);
    loaded.value = true;
  }

  async function setGender(value: Gender | null) {
    data.value = { ...data.value, gender: value };
    useProgressStore().setGender(value);
    await persist();
  }

  async function setCountry(code: string | null) {
    if (code !== null && !isCountryCode(code)) return;
    data.value = { ...data.value, countryCode: code };
    await persist();
  }

  /** Détecte le pays et la position de l'appareil, puis les enregistre. Lève une LocationError. */
  async function detectAndSetCountry(): Promise<string> {
    const { code, lat, lon } = await detectPlace();
    data.value = { ...data.value, countryCode: code, location: { lat, lon } };
    await persist();
    return code;
  }

  async function setNotifications(value: NotificationSettings) {
    data.value = { ...data.value, notifications: normalizeNotificationSettings(value) };
    await persist();
  }

  /** Premier jour du Ramadan choisi à la main ; `null` revient au calendrier. */
  async function setRamadanStart(value: string | null) {
    if (value !== null && !parseStartKey(value)) return;
    data.value = { ...data.value, ramadanStart: value };
    await persist();
  }

  async function setVibration(value: boolean) {
    data.value = { ...data.value, vibration: value === true };
    await persist();
  }

  async function setSimpleMode(value: boolean) {
    data.value = { ...data.value, simpleMode: value === true };
    await persist();
  }

  async function setTheme(value: ThemeSetting) {
    if (!isThemeSetting(value)) return;
    data.value = { ...data.value, theme: value };
    await persist();
  }

  async function setPrayerMethod(value: MethodId | null) {
    if (value !== null && !isMethodId(value)) return;
    data.value = { ...data.value, prayerMethod: value };
    await persist();
  }

  /** Enregistre l'adresse du serveur. Renvoie `false` si elle est refusée (voir normalizeServerUrl). */
  async function setServerUrl(input: string): Promise<boolean> {
    const url = normalizeServerUrl(input);
    if (url === null) return false;
    // Changer de serveur invalide la session en cours.
    const changed = url !== data.value.server.url;
    data.value = {
      ...data.value,
      server: changed ? { url, token: null, user: null, lastSync: null } : data.value.server,
    };
    await persist();
    return true;
  }

  function client(): ApiClient {
    const { url, token } = data.value.server;
    if (!url) throw new ApiError("Renseigne d'abord l'adresse du serveur.", 0);
    return new ApiClient(url, token);
  }

  function clearSession() {
    data.value = {
      ...data.value,
      server: { ...data.value.server, token: null, user: null, lastSync: null },
    };
  }

  /** Crée un compte ou se connecte, puis lance une première synchronisation. */
  async function authenticate(
    mode: 'login' | 'register',
    form: { name?: string; email: string; password: string },
  ): Promise<void> {
    const api = client();
    const res: AuthResponse =
      mode === 'register'
        ? await api.register(form.name ?? '', form.email, form.password)
        : await api.login(form.email, form.password);
    if (!res?.token) throw new ApiError('Réponse inattendue du serveur.', 0);
    data.value = {
      ...data.value,
      server: {
        ...data.value.server,
        token: res.token,
        user: { name: res.user?.name ?? '', email: res.user?.email ?? form.email },
      },
    };
    await persist();
    await syncNow();
  }

  /** Déconnecte le compte. La progression reste sur l'appareil. */
  async function logout() {
    try {
      if (isLinked.value) await client().logout();
    } catch {
      // Le jeton local est supprimé même si le serveur est injoignable.
    }
    clearSession();
    syncError.value = null;
    await persist();
  }

  const accountId = () => `${data.value.server.url}|${data.value.server.user?.email ?? ''}`;

  async function loadBase(): Promise<ProgressData | null> {
    const saved = await loadJson<{ account?: string; data?: unknown } | null>(SYNC_BASE_KEY, null);
    return saved?.account === accountId() ? sanitizeProgress(saved.data) : null;
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  /** Demande arrivée pendant une synchronisation : elle est refaite juste après. */
  let again = false;

  /** Synchronisation automatique, regroupée : plusieurs demandes rapprochées n'en font qu'une. */
  function requestSync(delay = 0) {
    if (!isLinked.value) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (syncing.value) again = true;
      else void syncNow();
    }, delay);
  }

  /**
   * Coran, noms d'Allah, arabe, chapelet, Parcours et favoris. À part des jours : un serveur pas encore à jour ne doit pas
   * empêcher la synchronisation des prières.
   */
  async function syncExtras(api: ApiClient, account: string): Promise<void> {
    const stores = { reading: useReadingStore(), names: useNamesStore(), arabic: useArabicStore(), tasbih: useTasbihStore() };
    const rpg = useRpgStore();
    const avatar = useAvatarStore();
    const favorites = useFavoritesStore();
    try {
      if (!stores.reading.loaded) await stores.reading.load();
      await Promise.all([stores.names.load(), stores.arabic.load(), stores.tasbih.load(), favorites.load(), rpg.loaded || rpg.load(), avatar.loaded || avatar.load()]);
      const saved = await loadJson<{ account?: string; data?: unknown } | null>(EXTRAS_BASE_KEY, null);
      const base = saved?.account === account ? sanitizeExtras(saved.data) : null;
      const remote = await api.getExtras();
      if (!isLinked.value || accountId() !== account) return;
      // Copie : la base ne doit pas suivre les changements faits pendant l'envoi.
      const local = JSON.parse(
        JSON.stringify({
          reading: stores.reading.data,
          names: stores.names.data,
          arabic: stores.arabic.data,
          tasbih: { days: stores.tasbih.days },
          rpg: { ...rpg.progress, avatar: avatar.chosen ? avatar.id : '', name: avatar.name },
          hadith: { favorites: favorites.list.map(({ id, title }) => ({ id, title })) },
        }),
      ) as Extras;
      const merged = remote ? mergeExtras(local, remote, base, toDateKey(new Date())) : local;
      if (remote && !sameExtras(merged, local)) {
        await Promise.all([
          stores.reading.importData(merged.reading),
          stores.names.importData(merged.names),
          stores.arabic.importData(merged.arabic),
          stores.tasbih.importDays(merged.tasbih.days),
          rpg.importData({ cleared: merged.rpg.cleared, mistakes: merged.rpg.mistakes }),
          favorites.importData(merged.hadith.favorites),
        ]);
        avatar.importData(merged.rpg);
        // L'apport du serveur est maintenant compté ici : si l'envoi échoue, il ne le sera pas deux fois.
        await saveJson(EXTRAS_BASE_KEY, { account, data: remote });
      }
      if (!remote || !sameExtras(merged, remote)) await api.putExtras(merged);
      await saveJson(EXTRAS_BASE_KEY, { account, data: merged });
      extrasState.value = 'ok';
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) throw e;
      // 404 : route inconnue ; 500 : table pas encore créée.
      extrasState.value = e instanceof ApiError && (e.status === 404 || e.status === 500) ? 'old' : 'error';
    }
  }

  /** Récupère, fusionne puis envoie la progression. Renvoie `true` si tout s'est bien passé. */
  async function syncNow(): Promise<boolean> {
    if (!isLinked.value || syncing.value) return false;
    syncing.value = true;
    syncError.value = null;
    try {
      const api = client();
      const progress = useProgressStore();
      const account = accountId();
      const base = await loadBase();
      const remote = await api.getProgress();
      // Déconnexion ou autre compte pendant l'attente : ne rien mélanger.
      if (!isLinked.value || accountId() !== account) return false;
      const local = progress.exportData();
      const merged = remote ? mergeProgress(local, remote.data, base) : local;
      if (!sameProgress(merged, local)) await progress.importData(merged);
      const res = remote && sameProgress(merged, remote.data) ? null : await api.putProgress(merged);
      await saveJson(SYNC_BASE_KEY, { account, data: merged });
      if (!isLinked.value || accountId() !== account) return false;
      data.value = {
        ...data.value,
        server: {
          ...data.value.server,
          lastSync: res?.updated_at ?? new Date().toISOString(),
        },
      };
      await persist();
      await syncExtras(api, account);
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        clearSession();
        await persist();
        syncError.value = 'Session expirée : reconnecte-toi.';
      } else {
        syncError.value = e instanceof Error ? e.message : 'Synchronisation impossible.';
      }
      return false;
    } finally {
      syncing.value = false;
      if (again) {
        again = false;
        requestSync();
      }
    }
  }

  return {
    data,
    loaded,
    syncing,
    syncError,
    extrasState,
    gender,
    countryCode,
    location,
    prayerMethod,
    theme,
    notifications,
    ramadanStart,
    simpleMode,
    setSimpleMode,
    vibration,
    setVibration,
    serverUrl,
    user,
    lastSync,
    isLinked,
    load,
    setGender,
    setCountry,
    setPrayerMethod,
    setTheme,
    setNotifications,
    setRamadanStart,
    detectAndSetCountry,
    setServerUrl,
    authenticate,
    logout,
    syncNow,
    requestSync,
  };
});
