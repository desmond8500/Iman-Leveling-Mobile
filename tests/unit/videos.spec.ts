import { createPinia, setActivePinia } from 'pinia';
import { formatDuration, normalizeVideos, parseVideoLink, titleFromPath, youtubeWatchUrl } from '@/utils/videos';
import { downloadVideo } from '@/services/videoFiles';
import { useVideosStore } from '@/stores/videos';

const ID = 'vHzrPW9kh1c';

describe('parseVideoLink', () => {
  it.each([
    [`https://www.youtube.com/shorts/${ID}?feature=share`, true],
    [`https://www.youtube.com/watch?v=${ID}&t=10`, false],
    [`https://youtu.be/${ID}?si=abc`, false],
    [`m.youtube.com/watch?v=${ID}`, false],
    [`https://www.youtube.com/live/${ID}`, false],
  ])('reconnaît %s', (url, short) => {
    expect(parseVideoLink(url)).toEqual({ type: 'youtube', youtubeId: ID, short });
  });

  it('refuse chaînes, liens http et textes', () => {
    for (const s of ['https://www.youtube.com/@chaine', 'http://exemple.org/a.mp4', 'bonjour', '', 'javascript:alert(1)']) expect(parseVideoLink(s).type).toBe('invalid');
  });

  it('ne confond pas un autre site avec YouTube', () => {
    expect(parseVideoLink('https://notyoutube.com/a.mp4')).toEqual({ type: 'direct', url: 'https://notyoutube.com/a.mp4' });
  });
});

describe('affichage et relecture', () => {
  it('titre, durée, lien', () => {
    expect(titleFromPath('https://a.org/x/Mon%20cours_1.mp4?dl=1')).toBe('Mon cours 1');
    expect(titleFromPath('100%.mp4')).toBe('100%');
    expect([formatDuration(59.6), formatDuration(3725)]).toEqual(['1:00', '1:02:05']);
    expect(youtubeWatchUrl({ youtubeId: ID, short: true })).toContain('/shorts/');
  });
  it('écarte les entrées abîmées', () => {
    expect(normalizeVideos(null)).toEqual([]);
    expect(normalizeVideos([null, { id: 'a', title: 't', kind: 'youtube', youtubeId: 'x' }, { id: 'b', title: 't', kind: 'file', size: 3 }])).toHaveLength(1);
  });
});

describe('téléchargement', () => {
  afterEach(() => vi.unstubAllGlobals());
  const get = (res: Response | Error) => {
    vi.stubGlobal('fetch', vi.fn(() => (res instanceof Error ? Promise.reject(res) : Promise.resolve(res))));
    return downloadVideo('https://a.org/v.mp4', new AbortController().signal, () => undefined);
  };
  it('garde le fichier entier et son type', async () => {
    const blob = await get(new Response(new Uint8Array(10), { headers: { 'content-type': 'video/webm', 'content-length': '10' } }));
    expect([blob.size, blob.type]).toEqual([10, 'video/webm']);
  });
  it('explique les échecs', async () => {
    await expect(get(new Response('<html>', { headers: { 'content-type': 'text/html' } }))).rejects.toThrow('pas un fichier vidéo');
    await expect(get(new Response('', { status: 404 }))).rejects.toThrow('404');
    await expect(get(new TypeError('Failed to fetch'))).rejects.toThrow('importe-le');
  });
});

describe('store', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('hors ligne'))));
  });
  afterEach(() => vi.unstubAllGlobals());
  it('ajoute un Short sans connexion, refuse le doublon, renomme, relit et supprime', async () => {
    const s = useVideosStore();
    expect(await s.addLink(`https://youtube.com/shorts/${ID}`)).toBe('youtube');
    expect(s.items[0].title).toBe('Short YouTube');
    await expect(s.addLink(`https://youtu.be/${ID}`)).rejects.toThrow('déjà');
    expect(s.job).toBeNull();
    await s.rename(s.items[0].id, 'Dhikr');
    setActivePinia(createPinia());
    const again = useVideosStore();
    await again.load();
    expect(again.items[0].title).toBe('Dhikr');
    await again.remove(again.items[0].id);
    expect(again.items).toEqual([]);
  });
});
