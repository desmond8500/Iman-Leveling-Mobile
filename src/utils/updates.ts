/** Règles des mises à jour automatiques, sans rien de natif pour pouvoir les tester. */

export const UPDATE_REPO = 'desmond8500/Iman-Leveling-Mobile';
/** Publication unique, réécrite à chaque version (voir .github/workflows/check.yml). */
export const MANIFEST_URL = `https://api.github.com/repos/${UPDATE_REPO}/releases/tags/maj`;
export const APK_URL = `https://github.com/${UPDATE_REPO}/releases/latest`;
const FILE_URL = `https://github.com/${UPDATE_REPO}/releases/download/maj/`;

export interface UpdateManifest {
  version: string;
  /** Empreinte de la partie Android attendue (scripts/native-id.mjs). */
  native: string;
  /** Nom du fichier zip. */
  file: string;
  sha256: string;
  size: number;
}

/** Version installée ou téléchargée, telle que la connaît le composant natif. */
export interface Bundle {
  id: string;
  version: string;
  status: string;
}

const parts = (v: string) => /^(\d+)\.(\d+)\.(\d+)/.exec(v)?.slice(1).map(Number);

/** « 0.52.0-b47 » (APK) et « 0.52.0 » (mise à jour) sont la même version. */
export function isNewer(a: string, b: string): boolean {
  const x = parts(a);
  const y = parts(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

/** Lit la description de la publication. `null` si elle n'a pas exactement la forme attendue. */
export function parseManifest(release: unknown): UpdateManifest | null {
  const body = (release as { body?: unknown } | null)?.body;
  const json = typeof body === 'string' ? /```json\s*([\s\S]*?)```/.exec(body)?.[1] : undefined;
  if (!json) return null;
  try {
    const m = JSON.parse(json) as UpdateManifest;
    const ok =
      /^\d+\.\d+\.\d+$/.test(m.version) && /^[0-9a-f]{16}$/.test(m.native) && /^[\w.-]+\.zip$/.test(m.file) && /^[0-9a-f]{64}$/.test(m.sha256) && Number.isInteger(m.size) && m.size > 0;
    return ok ? { version: m.version, native: m.native, file: m.file, sha256: m.sha256, size: m.size } : null;
  } catch {
    return null;
  }
}
export const downloadUrl = (m: UpdateManifest) => FILE_URL + m.file;

export type Decision =
  | 'current' // rien de plus récent
  | 'apk' // la partie Android a changé : nouvelle APK nécessaire
  | 'failed' // déjà essayée, elle ne démarrait pas
  | 'ready' // déjà téléchargée
  | 'download';

export function decide(current: string, native: string, manifest: UpdateManifest, bundles: Bundle[]): Decision {
  if (!isNewer(manifest.version, current)) return 'current';
  if (manifest.native !== native) return 'apk';
  const known = bundles.filter((b) => b.version === manifest.version);
  if (known.some((b) => b.status === 'error')) return 'failed';
  return known.some((b) => b.status === 'pending' || b.status === 'success') ? 'ready' : 'download';
}

/** Mise à jour à appliquer au lancement : la plus récente déjà téléchargée. */
export function pickPending(current: string, bundles: Bundle[]): Bundle | null {
  return bundles.filter((b) => b.status === 'pending' && isNewer(b.version, current)).reduce<Bundle | null>((best, b) => (!best || isNewer(b.version, best.version) ? b : best), null);
}

/** Fichiers devenus inutiles : tout ce qui n'est ni en service, ni plus récent que l'app. */
export const obsolete = (current: string, currentId: string, bundles: Bundle[]): Bundle[] =>
  bundles.filter((b) => b.id !== currentId && b.id !== 'builtin' && b.status !== 'downloading' && !isNewer(b.version, current));

export const formatSize = (bytes: number) => `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} Mo`;
