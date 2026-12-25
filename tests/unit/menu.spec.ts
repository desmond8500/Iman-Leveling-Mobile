import router from '@/router';
import { MENU } from '@/data/menu';
import { TOPICS } from '@/data/topics';

describe('menu Plus', () => {
  const items = MENU.flatMap((g) => g.items);
  it('chaque entrée mène à une vraie page, une seule fois, avec sa propre icône', () => {
    for (const i of items) {
      const to = router.resolve(i.href);
      expect(to.name, i.href).toBeTruthy();
      expect(to.fullPath).toBe(i.href);
    }
    expect(new Set(items.map((i) => i.href)).size).toBe(items.length);
    expect(new Set(items.map((i) => i.icon)).size).toBe(items.length);
  });
  it('reprend tous les sujets', () => {
    for (const t of TOPICS) expect(items.some((i) => i.href.endsWith(`/${t.id}`))).toBe(true);
  });
});
