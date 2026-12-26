import { Capacitor, CapacitorHttp } from '@capacitor/core';
// Import direct, jamais renvoyé par une fonction `async` (voir services/notifications.ts).
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { reactive } from 'vue';
import { loadJson, saveJson } from '@/services/storage';
import { MANIFEST_URL, decide, downloadUrl, obsolete, parseManifest, pickPending, type UpdateManifest } from '@/utils/updates';
import { APP_VERSION } from '@/utils/version';

/**
 * Mises à jour automatiques de la partie web de l'app Android, depuis les publications GitHub du dépôt.
 * Une version est téléchargée en arrière-plan puis appliquée au lancement suivant, jamais pendant
 * l'utilisation. Si elle ne démarre pas, le composant natif revient seul à la version précédente.
 */
const KEY = 'iman.updates.v1';
const NATIVE_KEY = 'iman.native.v1';
const EVERY = 3 * 3600_000;

export type UpdateStatus = 'idle' | 'checking' | 'current' | 'downloading' | 'wifi' | 'ready' | 'apk' | 'failed' | 'error';
export const updates = reactive({ status: 'idle' as UpdateStatus, version: '', size: 0, auto: true, checkedAt: 0 });

export const updatesSupported = () => Capacitor.getPlatform() === 'android';

const NATIVE_ID = typeof __NATIVE_ID__ === 'string' ? __NATIVE_ID__ : '';

/** À appeler avant d'afficher l'app. `true` : une mise à jour vient d'être appliquée, la page se recharge. */
export async function applyPendingUpdate(): Promise<boolean> {
  if (!updatesSupported()) return false;
  try {
    const { bundle } = await CapacitorUpdater.current();
    // L'app livrée dans l'APK connaît seule la partie Android installée : elle la note pour les suivantes.
    if (bundle.id === 'builtin') await saveJson(NATIVE_KEY, NATIVE_ID);
    const { bundles } = await CapacitorUpdater.list();
    const next = pickPending(APP_VERSION, bundles);
    if (!next || next.id === bundle.id) return false;
    await CapacitorUpdater.set({ id: next.id });
    return true;
  } catch {
    return false;
  }
}

/** L'app s'est affichée : la version en service est bonne, les anciennes peuvent partir. */
export async function confirmUpdate(): Promise<void> {
  if (!updatesSupported()) return;
  try {
    const { bundle } = await CapacitorUpdater.notifyAppReady();
    const { bundles } = await CapacitorUpdater.list();
    for (const old of obsolete(APP_VERSION, bundle.id, bundles)) await CapacitorUpdater.delete({ id: old.id }).catch(() => undefined);
  } catch {
    // Sans gravité : nouvel essai au prochain lancement.
  }
}

const save = () => saveJson(KEY, { auto: updates.auto, checkedAt: updates.checkedAt }).catch(() => undefined);

export async function loadUpdateSettings() {
  const saved = await loadJson<{ auto?: unknown; checkedAt?: unknown } | null>(KEY, null);
  updates.auto = saved?.auto !== false;
  updates.checkedAt = typeof saved?.checkedAt === 'number' ? saved.checkedAt : 0;
}

export async function setAutoUpdate(on: boolean) {
  updates.auto = on;
  await save();
}

const onCellular = () => (navigator as { connection?: { type?: string } }).connection?.type === 'cellular';

async function fetchManifest(): Promise<UpdateManifest | null> {
  // Requête native : GitHub n'autorise pas une page web à lire ses fichiers de publication.
  const res = await CapacitorHttp.get({ url: MANIFEST_URL, connectTimeout: 15_000, readTimeout: 15_000, headers: { 'Cache-Control': 'no-cache' } });
  if (res.status !== 200) throw new Error(`réponse ${res.status}`);
  return parseManifest(res.data);
}

/** Recherche menée au bout : la suivante attendra. Après un échec, on réessaie dès le retour dans l'app. */
async function checked(status: UpdateStatus) {
  updates.status = status;
  updates.checkedAt = Date.now();
  await save();
}

/** Un téléchargement interrompu ne doit pas passer pour une version qui ne démarre pas. */
async function forget(version: string) {
  const { bundles } = await CapacitorUpdater.list();
  for (const b of bundles.filter((x) => x.version === version)) await CapacitorUpdater.delete({ id: b.id }).catch(() => undefined);
}

/**
 * Cherche une version plus récente et la télécharge. Tout seul : au plus toutes les 3 heures, et en
 * Wi-Fi seulement. À la demande (`manual`) : tout de suite, quel que soit le réseau.
 */
export async function checkForUpdate(manual = false): Promise<void> {
  if (!updatesSupported() || updates.status === 'checking' || updates.status === 'downloading') return;
  const age = Date.now() - updates.checkedAt;
  if (!manual && (!updates.auto || (age >= 0 && age < EVERY))) return;
  updates.status = 'checking';
  try {
    const manifest = await fetchManifest();
    if (!manifest) throw new Error('publication illisible');
    updates.version = manifest.version;
    updates.size = manifest.size;
    const { bundles } = await CapacitorUpdater.list();
    const decision = decide(APP_VERSION, await loadJson<string>(NATIVE_KEY, ''), manifest, bundles);
    if (decision !== 'download') {
      await checked(decision);
      return;
    }
    if (!manual && onCellular()) {
      updates.status = 'wifi';
      return;
    }
    updates.status = 'downloading';
    // L'empreinte est vérifiée par le composant : un fichier abîmé ou modifié est refusé.
    try {
      await CapacitorUpdater.download({ url: downloadUrl(manifest), version: manifest.version, checksum: manifest.sha256 });
    } catch (e) {
      await forget(manifest.version);
      throw e;
    }
    await checked('ready');
  } catch (e) {
    console.warn('Mise à jour :', e instanceof Error ? e.message : e);
    updates.status = 'error';
  }
}
