import { describe, expect, it } from 'vitest';
import { GAME_ART } from '@/data/gameArt';
import {
  artLabel,
  artPath,
  artQuality,
  categoryOf,
  checkReplacement,
  formatBytes,
  kindOf,
  mimeForPath,
  normalizeOverrides,
} from '@/utils/gameArt';

describe('images du jeu : classement', () => {
  it('tire le chemin, le nom et le dossier', () => {
    expect(artPath('../assets/world/elements/arbre.webp')).toBe('world/elements/arbre.webp');
    expect(artLabel('characters/ahmed-walk-down-0.webp')).toBe('ahmed walk down 0');
    expect(categoryOf('world/elements/arbre.webp').id).toBe('world/elements');
    expect(categoryOf('world/terrain.webp').id).toBe('world');
    expect(categoryOf('select-bg.webp').label).toBe('Divers');
    expect(categoryOf('inconnu/x.webp').label).toBe('Divers');
  });

  it('reconnaît fonds, sprites et interface', () => {
    expect(kindOf('ville/jour.webp', 1672, 941)).toBe('fond');
    expect(kindOf('npcs/imam-front.webp', 256, 256)).toBe('sprite');
    expect(kindOf('ui/bouton-pause.webp', 180, 180)).toBe('interface');
    expect(kindOf('home/logo.webp', 1200, 600)).toBe('interface');
    expect(kindOf('world/pin-maison.webp', 130, 126)).toBe('interface');
  });

  it('note la résolution par rapport à la taille conseillée', () => {
    expect(artQuality('ville/jour.webp', 1920, 1080).level).toBe('bonne');
    expect(artQuality('ville/jour.webp', 1536, 1024).level).toBe('moyenne');
    expect(artQuality('characters/a-walk-0.webp', 110, 130).level).toBe('faible');
    expect(artQuality('npcs/x.webp', 256, 256)).toMatchObject({ kind: 'sprite', recommended: 256, level: 'bonne' });
  });

  it('liste toutes les images livrées, avec leur adresse', () => {
    expect(GAME_ART.length).toBeGreaterThan(100);
    expect(new Set(GAME_ART.map((a) => a.path)).size).toBe(GAME_ART.length);
    expect(GAME_ART.every((a) => typeof a.url === 'string' && a.url.length > 0)).toBe(true);
    expect(GAME_ART.some((a) => a.path === 'world/terrain.webp')).toBe(true);
  });
});

describe('images du jeu : remplacement', () => {
  it('prévient si les proportions changent ou si l’image est moins fine', () => {
    expect(checkReplacement({ w: 110, h: 130 }, { w: 440, h: 520 })).toEqual([]);
    const w = checkReplacement({ w: 1672, h: 941 }, { w: 1024, h: 1024 });
    expect(w).toHaveLength(2);
    expect(w[0]).toMatch(/proportions/);
    expect(checkReplacement({ w: 10, h: 10 }, { w: 0, h: 0 })[0]).toMatch(/vide/);
  });

  it('nettoie la liste des remplacements', () => {
    const o = normalizeOverrides({
      'world/terrain.webp': { name: 'terrain-4k.png', w: 3840, h: 2160, size: 100, type: 'image/png', addedAt: 1 },
      '../secret.webp': { w: 1 },
      'ui/x.txt': {},
      'ui/y.webp': 'nope',
    });
    expect(Object.keys(o)).toEqual(['world/terrain.webp']);
    expect(o['world/terrain.webp'].w).toBe(3840);
    expect(normalizeOverrides(null)).toEqual({});
  });

  it('garde le format du fichier d’origine et affiche les poids', () => {
    expect(mimeForPath('a/b.webp')).toBe('image/webp');
    expect(mimeForPath('a/b.PNG')).toBe('image/png');
    expect(mimeForPath('a/b.jpg')).toBe('image/jpeg');
    expect(formatBytes(512)).toBe('512 o');
    expect(formatBytes(2048)).toBe('2 Ko');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3,0 Mo');
  });
});
