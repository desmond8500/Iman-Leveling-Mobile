import { CITADELLE, CITADELLE_COUNT } from '../../src/data/citadelle';

describe('Citadelle du musulman (sélection)', () => {
  const all = CITADELLE.flatMap((c) => c.duas);
  it('identifiants uniques', () => {
    expect(new Set(all.map((d) => d.id)).size).toBe(all.length);
    expect(new Set(CITADELLE.map((c) => c.id)).size).toBe(CITADELLE.length);
    expect(CITADELLE_COUNT).toBe(all.length);
  });
  it('chaque invocation a arabe, phonétique, français et source', () => {
    for (const d of all) {
      expect(d.arabic).toMatch(/[؀-ۿ]/);
      expect(d.phonetic.length).toBeGreaterThan(3);
      expect(d.french.length).toBeGreaterThan(3);
      expect(d.source.length).toBeGreaterThan(0);
    }
  });
  it('aucune catégorie vide', () => {
    for (const c of CITADELLE) expect(c.duas.length).toBeGreaterThan(0);
  });
});

describe('Amana Rassoul', () => {
  it('est présente, avec arabe, phonétique, français et source 2:285-286', () => {
    const dua = CITADELLE.flatMap((c) => c.duas).find((d) => d.id === 'amana-rassoul')!;
    expect(dua).toBeDefined();
    expect(dua.source).toContain('2:285-286');
    expect(dua.arabic.startsWith('آمَنَ الرَّسُولُ')).toBe(true);
    expect(dua.arabic).toContain('الْكَافِرِينَ');
    expect(dua.count).toBe(1);
  });
});

import { foldForSearch, searchCitadelle } from '../../src/data/citadelle';

describe('recherche dans la Citadelle', () => {
  const ids = (q: string) => searchCitadelle(q).flatMap((c) => c.duas.map((d) => d.id));

  it('sans recherche, tout est renvoyé', () => {
    expect(searchCitadelle('')).toHaveLength(CITADELLE.length);
    expect(searchCitadelle('   ')).toHaveLength(CITADELLE.length);
  });
  it('cherche dans le titre, le français et la phonétique, sans accents ni casse', () => {
    expect(ids('TOILETTES')).toContain('toilettes-entrer');
    expect(ids('eternuement')).toEqual(['eternuement']);
    expect(ids('ghufranaka')).toContain('toilettes-sortir');
    expect(ids('pluie bénéfique')).toEqual(['pluie']);
  });
  it('cherche en arabe, avec ou sans voyelles', () => {
    expect(ids('غفرانك')).toContain('toilettes-sortir');
    expect(ids('حسبنا الله')).toContain('difficulte');
    expect(ids('بِسْمِ اللَّهِ')).toContain('avant-repas');
  });
  it('tous les mots doivent correspondre', () => {
    expect(ids('pluie toilettes')).toEqual([]);
    expect(ids('zzzz')).toEqual([]);
  });
  it('retire les catégories vides', () => {
    const result = searchCitadelle('repas');
    expect(result.every((c) => c.duas.length > 0)).toBe(true);
    expect(result.map((c) => c.id)).toContain('repas');
  });
  it('foldForSearch', () => {
    expect(foldForSearch("Ghufrâna-ka  ")).toBe('ghufrana ka');
    expect(foldForSearch('أَعُوذُ')).toBe('اعوذ');
  });
});

describe('mérites de la Citadelle', () => {
  it('quelques invocations ont un mérite sourcé', () => {
    const duas = CITADELLE.flatMap((c) => c.duas).filter((d) => d.reward);
    expect(duas.length).toBeGreaterThanOrEqual(3);
    for (const d of duas) {
      expect(d.reward!.text.length).toBeGreaterThan(10);
      expect(d.reward!.source.length).toBeGreaterThan(3);
    }
  });
});

describe('invocations des prophètes', () => {
  const cat = (id: string) => CITADELLE.find((c) => c.id === id)!;

  it('Moussa, Younous et Ibrahim ont chacun leur catégorie', () => {
    expect(cat('prophete-moussa').duas.length).toBeGreaterThanOrEqual(3);
    expect(cat('prophete-younous').duas.length).toBeGreaterThanOrEqual(1);
    expect(cat('prophete-ibrahim').duas.length).toBeGreaterThanOrEqual(4);
  });
  it('textes et sources attendus', () => {
    const younous = cat('prophete-younous').duas[0];
    expect(younous.arabic).toBe('لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ');
    expect(younous.source).toContain('21:87');
    expect(younous.reward?.source).toContain('3505');
    expect(cat('prophete-moussa').duas.find((d) => d.id === 'moussa-poitrine')!.source).toContain('20:25-28');
    expect(cat('prophete-ibrahim').duas.find((d) => d.id === 'ibrahim-parents')!.arabic).toContain('وَلِوَالِدَيَّ');
  });
  it('se trouvent par la recherche', () => {
    const ids = (q: string) => searchCitadelle(q).flatMap((c) => c.duas.map((d) => d.id));
    expect(ids('younous')).toContain('younous-detresse');
    expect(ids('Moïse')).toContain('moussa-faqir');
    expect(ids('Abraham')).toContain('ibrahim-feu');
    expect(ids('الظالمين')).toContain('younous-detresse');
  });
});

describe('grossesse, naissance et baptême', () => {
  const cat = CITADELLE.find((c) => c.id === 'naissance')!;
  const dua = (id: string) => cat.duas.find((d) => d.id === id)!;

  it('a sa catégorie avec les étapes principales', () => {
    expect(cat.title).toContain('aqiqa');
    for (const id of ['enfant-zakariya', 'grossesse-imran', 'accouchement-facilite', 'naissance-adhan', 'naissance-protection', 'naissance-felicitations', 'aqiqa-sacrifice']) {
      expect(dua(id)).toBeTruthy();
    }
  });
  it('textes et sources attendus', () => {
    expect(dua('enfant-zakariya').source).toContain('3:38');
    expect(dua('grossesse-imran').arabic).toContain('مَا فِي بَطْنِي');
    expect(dua('naissance-protection').source).toContain('3371');
    expect(dua('naissance-adhan').source).toContain('faible');
    expect(dua('enfant-epoux').reward?.source).toContain('141');
  });
  it('se trouvent par la recherche', () => {
    const ids = (q: string) => searchCitadelle(q).flatMap((c) => c.duas.map((d) => d.id));
    expect(ids('accouchement')).toContain('accouchement-facilite');
    expect(ids('aqiqa')).toContain('aqiqa-sacrifice');
    expect(ids('enceinte')).toContain('grossesse-imran');
    expect(ids('bapteme')).toContain('aqiqa-sacrifice');
  });
});
