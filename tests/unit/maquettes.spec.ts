import { describe, expect, it } from 'vitest';
import { PARCOURS_SCREENS, PARCOURS_SCREEN_IDS } from '@/data/maquettes';
import {
  buildExport,
  cleanName,
  defaultMaquettes,
  fitWithin,
  groupRepoMaquettes,
  maquettesProgress,
  mergeMaquettes,
  newMaquetteId,
  nextStatus,
  normalizeMaquettes,
  parseExport,
  screenForPath,
} from '@/utils/maquettes';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';

describe('maquettes : statuts et noms', () => {
  it('fait tourner les statuts', () => {
    expect(nextStatus('a-faire')).toBe('en-cours');
    expect(nextStatus('en-cours')).toBe('integree');
    expect(nextStatus('integree')).toBe('a-faire');
  });

  it('tire un nom lisible du fichier', () => {
    expect(cleanName('02-salon_nuit.webp')).toBe('02 salon nuit');
    expect(cleanName('dossier/a.PNG')).toBe('a');
    expect(cleanName('.webp')).toBe('Maquette');
  });

  it('crée des identifiants distincts', () => {
    expect(newMaquetteId(1, 0.1)).not.toBe(newMaquetteId(1, 0.2));
  });
});

describe('maquettes : normalisation', () => {
  it('renvoie un état vide pour des données illisibles', () => {
    expect(normalizeMaquettes(null)).toEqual(defaultMaquettes());
    expect(normalizeMaquettes('x')).toEqual(defaultMaquettes());
  });

  it('nettoie écrans, images et calque', () => {
    const s = normalizeMaquettes({
      screens: {
        maison: { status: 'integree', notes: 'ok', images: [{ id: 'a', name: ' RDC ' }, { id: 'a' }, { name: 'sans id' }] },
        'Mauvais Id!': { status: 'integree' },
        ville: { status: '???' },
      },
      overlay: { screen: 'maison', image: 'a', opacity: 9, split: -3, fit: 'nope', mode: 'rideau' },
    });
    expect(Object.keys(s.screens)).toEqual(['maison', 'ville']);
    expect(s.screens.maison.images).toEqual([{ id: 'a', name: 'RDC', addedAt: 0 }]);
    expect(s.screens.ville.status).toBe('a-faire');
    expect(s.overlay).toMatchObject({ opacity: 1, split: 0, fit: 'cover', mode: 'rideau', visible: true });
  });
});

describe('maquettes : fichiers du dépôt', () => {
  it('regroupe par écran et trie par nom', () => {
    const g = groupRepoMaquettes({
      '/src/assets/maquettes/maison/10-r1.webp': 'u10',
      '/src/assets/maquettes/maison/2-rdc.webp': 'u2',
      '/src/assets/maquettes/accueil/a.png': 'ua',
      '/src/assets/maquettes/seul.webp': 'x',
    });
    expect(Object.keys(g).sort()).toEqual(['accueil', 'maison']);
    expect(g.maison.map((m) => m.url)).toEqual(['u2', 'u10']);
    expect(g.maison[0]).toMatchObject({ id: 'depot:maison/2-rdc.webp', name: '2 rdc', source: 'depot' });
  });
});

describe('maquettes : avancement', () => {
  it('compte intégrés, en cours et écrans avec maquette', () => {
    const state = normalizeMaquettes({
      screens: { a: { status: 'integree' }, b: { status: 'en-cours', images: [{ id: 'i' }] } },
    });
    const repo = { c: [{ id: 'depot:c/x', name: 'x', source: 'depot' as const, url: 'u' }] };
    expect(maquettesProgress(state, ['a', 'b', 'c', 'd'], repo)).toEqual({ total: 4, done: 1, inProgress: 1, withMaquette: 2, percent: 25 });
  });

  it('réduit une image sans l’agrandir', () => {
    expect(fitWithin(4000, 2000, 2000)).toEqual({ w: 2000, h: 1000 });
    expect(fitWithin(800, 600, 2000)).toEqual({ w: 800, h: 600 });
    expect(fitWithin(0, 10, 100)).toEqual({ w: 0, h: 0 });
  });
});

describe('maquettes : écrans du parcours', () => {
  it('a des identifiants uniques et valides', () => {
    expect(new Set(PARCOURS_SCREEN_IDS).size).toBe(PARCOURS_SCREEN_IDS.length);
    for (const id of PARCOURS_SCREEN_IDS) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  it('retrouve l’écran depuis l’adresse', () => {
    const at = (p: string) => screenForPath(p, PARCOURS_SCREENS)?.id ?? null;
    expect(at('/tabs/rpg')).toBe('ville');
    expect(at('/tabs/rpg/')).toBe('ville');
    expect(at('/tabs/rpg/start')).toBe('accueil');
    expect(at('/tabs/rpg/character?edit=1')).toBe('personnage');
    expect(at('/tabs/rpg/maison/plan')).toBe('maison');
    expect(at('/tabs/rpg/place/ecole')).toBe('lieu');
    expect(at('/tabs/rpg/q/maison-pere')).toBe('question');
    expect(at('/tabs/rpg/maquettes')).toBeNull();
    expect(at('/tabs/home')).toBeNull();
  });
});

describe('maquettes : export et import', () => {
  it('fait l’aller-retour et écarte les images absentes', () => {
    const state = normalizeMaquettes({
      screens: { maison: { status: 'en-cours', notes: 'n', images: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] } },
      overlay: { screen: 'maison', image: 'a' },
    });
    const json = JSON.stringify(buildExport(state, { a: PNG }, new Date('2026-12-09T00:00:00Z')));
    const back = parseExport(json);
    expect(back.state.overlay).toBeNull();
    expect(back.state.screens.maison.images.map((i) => i.id)).toEqual(['a']);
    expect(back.images).toEqual({ a: PNG });
  });

  it('refuse un fichier qui n’est pas un export', () => {
    expect(() => parseExport('pas du json')).toThrow(/JSON/);
    expect(() => parseExport('{"kind":"autre"}')).toThrow(/export de maquettes/);
  });

  it('fusionne sans écraser le travail en cours', () => {
    const cur = normalizeMaquettes({
      screens: { a: { status: 'integree', notes: 'mes notes', images: [{ id: '1' }] }, b: { status: 'a-faire' } },
    });
    const inc = normalizeMaquettes({
      screens: { a: { status: 'en-cours', notes: 'autres', images: [{ id: '1' }, { id: '2' }] }, b: { status: 'en-cours', notes: 'nb' }, c: {} },
    });
    const m = mergeMaquettes(cur, inc);
    expect(m.screens.a).toMatchObject({ status: 'integree', notes: 'mes notes' });
    expect(m.screens.a.images.map((i) => i.id)).toEqual(['1', '2']);
    expect(m.screens.b).toMatchObject({ status: 'en-cours', notes: 'nb' });
    expect(m.screens.c.status).toBe('a-faire');
  });
});
