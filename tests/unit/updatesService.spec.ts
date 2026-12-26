import type { Bundle } from '@/utils/updates';

/* Téléphone simulé : même piège du `then` que dans nativeServices.spec.ts. */
const NATIVE = 'a'.repeat(16);
const manifest = { version: '0.53.0', native: NATIVE, file: 'iman-0.53.0.zip', sha256: 'b'.repeat(64), size: 12_000_000 };
const phone = { http: 200, download: 'ok' as 'ok' | 'cut', bundles: [] as Bundle[], calls: [] as string[] };
const proxy = (methods: Record<string, (arg: any) => unknown>) =>
  new Proxy({}, { get: (_, name) => async (arg: any) => { phone.calls.push(String(name)); if (name === 'then') throw new Error('then'); return methods[String(name)]?.(arg); } });

vi.mock('@/utils/version', () => ({ APP_VERSION: '0.52.0-b47' }));
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
  CapacitorHttp: proxy({ get: () => ({ status: phone.http, data: JSON.stringify(manifest) }) }),
}));
vi.mock('@capgo/capacitor-updater', () => ({
  CapacitorUpdater: proxy({
    current: () => ({ bundle: { id: 'builtin', version: 'builtin', status: 'success' } }),
    list: () => ({ bundles: phone.bundles }),
    delete: ({ id }) => (phone.bundles = phone.bundles.filter((b) => b.id !== id)),
    download: ({ version }) => {
      phone.bundles.push({ id: 'n', version, status: phone.download === 'ok' ? 'pending' : 'error' });
      if (phone.download === 'cut') throw new Error('coupure');
    },
  }),
}));

const connection = (type: string) => Object.defineProperty(navigator, 'connection', { value: { type }, configurable: true });

describe('service de mise à jour', () => {
  let s: typeof import('@/services/updates');
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem('CapacitorStorage.iman.native.v1', JSON.stringify(NATIVE));
    Object.assign(phone, { http: 200, download: 'ok', bundles: [], calls: [] });
    connection('wifi');
    vi.resetModules();
    s = await import('@/services/updates');
  });

  it('télécharge, puis applique au lancement suivant seulement', async () => {
    await s.checkForUpdate();
    expect(s.updates.status).toBe('ready');
    expect(phone.calls).not.toContain('set');
    expect(await s.applyPendingUpdate()).toBe(true);
    expect(phone.calls).toContain('set');
    expect(phone.calls).not.toContain('then');
  });

  it('attend le Wi-Fi, sauf à la demande', async () => {
    connection('cellular');
    await s.checkForUpdate();
    expect(s.updates.status).toBe('wifi');
    expect(phone.calls).not.toContain('download');
    connection('wifi');
    await s.checkForUpdate();
    expect(s.updates.status).toBe('ready');
  });

  it('une coupure n’est pas une version ratée : nouvel essai dès le retour', async () => {
    phone.download = 'cut';
    await s.checkForUpdate();
    expect([s.updates.status, phone.bundles.length, s.updates.checkedAt]).toEqual(['error', 0, 0]);
    phone.download = 'ok';
    await s.checkForUpdate();
    expect(s.updates.status).toBe('ready');
  });

  it('serveur en erreur, réglage coupé et recherche récente', async () => {
    phone.http = 403;
    await s.checkForUpdate();
    expect(s.updates.status).toBe('error');
    phone.http = 200;
    await s.setAutoUpdate(false);
    phone.calls = [];
    await s.checkForUpdate();
    expect(phone.calls).toEqual([]);
    await s.checkForUpdate(true);
    expect(s.updates.status).toBe('ready');
    await s.setAutoUpdate(true);
    phone.calls = [];
    await s.checkForUpdate();
    expect(phone.calls).toEqual([]);
  });
});
