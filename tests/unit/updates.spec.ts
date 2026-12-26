import { createHash } from 'node:crypto';
import { nativeId } from '../../scripts/native-id.mjs';
import { decide, downloadUrl, formatSize, isNewer, obsolete, parseManifest, pickPending, type UpdateManifest } from '@/utils/updates';

const M: UpdateManifest = { version: '0.53.0', native: 'a'.repeat(16), file: 'iman-0.53.0.zip', sha256: createHash('sha256').update('x').digest('hex'), size: 15_300_000 };
const release = (m: object) => ({ body: `Texte.\n\n\`\`\`json\n${JSON.stringify(m)}\n\`\`\`\n` });
const b = (version: string, status = 'pending', id = version) => ({ id, version, status });

describe('mises à jour automatiques', () => {
  it('compare les versions, avec ou sans numéro de build', () => {
    expect(isNewer('0.53.0', '0.52.9-b47')).toBe(true);
    expect(isNewer('0.100.0', '0.99.9')).toBe(true);
    expect(isNewer('0.52.0', '0.52.0-b47')).toBe(false);
    expect(isNewer('0.51.0', '0.52.0')).toBe(false);
    expect(isNewer('0.53.0', 'dev')).toBe(false);
  });

  it('lit la publication et refuse toute forme inattendue', () => {
    expect(parseManifest(release(M))).toEqual(M);
    expect(downloadUrl(M)).toBe('https://github.com/desmond8500/Iman-Leveling-Mobile/releases/download/maj/iman-0.53.0.zip');
    for (const bad of [{ file: '../x.zip' }, { file: 'https://a.b/x.zip' }, { sha256: '' }, { version: '1' }, { native: '' }, { size: 0 }]) {
      expect(parseManifest(release({ ...M, ...bad })), JSON.stringify(bad)).toBeNull();
    }
    for (const bad of [null, {}, { body: 'rien' }, { body: '```json\n{\n```' }]) expect(parseManifest(bad)).toBeNull();
  });

  it('décide quoi faire', () => {
    const now = '0.52.0-b47';
    expect(decide(now, M.native, M, [])).toBe('download');
    expect(decide('0.53.0', M.native, M, [])).toBe('current');
    expect(decide(now, 'b'.repeat(16), M, [])).toBe('apk');
    expect(decide(now, '', M, [])).toBe('apk');
    expect(decide(now, M.native, M, [b('0.53.0')])).toBe('ready');
    expect(decide(now, M.native, M, [b('0.53.0', 'error')])).toBe('failed');
    expect(decide(now, M.native, M, [b('0.53.0', 'downloading')])).toBe('download');
  });

  it('applique la plus récente au lancement, jamais une version ratée ou ancienne', () => {
    expect(pickPending('0.52.0', [b('0.53.0'), b('0.54.0'), b('0.55.0', 'error'), b('0.51.0')])?.version).toBe('0.54.0');
    expect(pickPending('0.54.0', [b('0.53.0'), b('0.54.0')])).toBeNull();
  });

  it('nettoie les anciennes versions, mais garde la trace d’une version ratée', () => {
    const list = [b('0.52.0', 'success', 'ici'), b('0.51.0'), b('0.53.0', 'error'), b('builtin', 'success', 'builtin')];
    expect(obsolete('0.52.0', 'ici', list).map((x) => x.version)).toEqual(['0.51.0']);
  });

  it('taille lisible et empreinte Android stable', () => {
    expect(formatSize(M.size)).toBe('15,3 Mo');
    expect(nativeId()).toMatch(/^[0-9a-f]{16}$/);
    expect(nativeId()).toBe(nativeId());
  });
});
