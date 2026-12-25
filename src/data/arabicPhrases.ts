/*
 * Monde 4, les phrases : des phrases courtes, faites surtout avec les mots des mondes précédents.
 * Le dernier mot est écrit comme à la pause (sans voyelle finale) ; les autres portent leur terminaison.
 * Contenu à faire relire par un arabophone avant une diffusion large.
 */
export interface PhrasePart {
  ar: string;
  /** Sens du mot seul. */
  fr: string;
}

export interface Phrase {
  id: string;
  theme: string;
  parts: readonly PhrasePart[];
  /** La phrase entière, ponctuation comprise. */
  ar: string;
  tr: string;
  fr: string;
  tip?: string;
  /** Formule où l'on nomme Allah, ou hadith : jamais découpée ni mélangée à d'autres mots. */
  whole?: boolean;
}

/** `parts` : « mot=sens » séparés par « | ». */
type Row = [id: string, parts: string, tr: string, fr: string, more?: { tip?: string; whole?: boolean }];

const THEMES: Record<string, Row[]> = {
  saluer: [
    ['salam', 'السَّلَامُ=la paix|عَلَيْكُم=sur vous', 'as-salâmou ʿalaykoum', 'Que la paix soit sur vous'],
    ['wa-salam', 'وَعَلَيْكُمُ=et sur vous|السَّلَام=la paix', 'wa ʿalaykoumou s-salâm', 'Et sur vous la paix', { tip: 'La réponse reprend le salut en inversant les mots.' }],
    ['hal', 'كَيْفَ=comment|حَالُك؟=ton état', 'kayfa ḥâlouk', 'Comment vas-tu ?'],
    ['bikhayr', 'أَنَا=moi, je|بِخَيْر=en bien', 'ana bikhayr', 'Je vais bien', { tip: 'Pas de verbe « être » au présent : on dit « moi en bien ».' }],
    ['ism', 'مَا=quel est|اسْمُك؟=ton nom', 'ma smouk', 'Comment t’appelles-tu ?'],
    ['ismi', 'اِسْمِي=mon nom|مَرْيَم=Maryam', 'ismî maryam', 'Je m’appelle Maryam', { tip: 'Un « î » à la fin veut souvent dire « mon » ou « ma ».' }],
  ],
  famille: [
    ['abi', 'هٰذَا=voici (masculin)|أَبِي=mon père', 'hâdhâ abî', 'Voici mon père', { tip: 'hâdhâ pour un masculin, hâdhihi pour un féminin.' }],
    ['ummi', 'هٰذِهِ=voici (féminin)|أُمِّي=ma mère', 'hâdhihi oummî', 'Voici ma mère'],
    ['li-akh', 'لِي=j’ai|أَخٌ=un frère|وَأُخْت=et une sœur', 'lî akhoun wa oukht', 'J’ai un frère et une sœur', { tip: '« Et » se dit « wa » et s’attache au mot suivant.' }],
    ['ayna-akhi', 'أَيْنَ=où est|أَخِي؟=mon frère', 'ayna akhî', 'Où est mon frère ?'],
    ['ukhti', 'أُخْتِي=ma sœur|فِي=dans|الْبَيْت=la maison', 'oukhtî fi l-bayt', 'Ma sœur est à la maison'],
    ['jaddi', 'جَدِّي=mon grand-père|فِي=dans|الْمَسْجِد=la mosquée', 'jaddî fi l-masjid', 'Mon grand-père est à la mosquée'],
  ],
  maison: [
    ['bayti', 'هٰذَا=voici (masculin)|بَيْتِي=ma maison', 'hâdhâ baytî', 'Voici ma maison', { tip: '« Maison » est masculin en arabe : on dit donc hâdhâ.' }],
    ['maftuh', 'الْبَابُ=la porte|مَفْتُوح=ouvert', 'al-bâbou maftoûḥ', 'La porte est ouverte', { tip: '« al- » au début du mot veut dire « le » ou « la ».' }],
    ['ayna-miftah', 'أَيْنَ=où est|الْمِفْتَاح؟=la clé', 'ayna l-miftâḥ', 'Où est la clé ?'],
    ['ala-sarir', 'الْمِفْتَاحُ=la clé|عَلَى=sur|السَّرِير=le lit', 'al-miftâḥou ʿala s-sarîr', 'La clé est sur le lit'],
    ['matbakh', 'أُمِّي=ma mère|فِي=dans|الْمَطْبَخ=la cuisine', 'oummî fi l-maṭbakh', 'Ma mère est dans la cuisine'],
    ['kursi', 'الْكُرْسِيُّ=la chaise|أَمَامَ=devant|النَّافِذَة=la fenêtre', 'al-koursiyyou amâma n-nâfidha', 'La chaise est devant la fenêtre'],
  ],
  table: [
    ['bismillah', 'بِسْمِ=au nom de|اللَّه=Allah', 'bismi llâh', 'Au nom d’Allah', { whole: true, tip: 'À dire avant de manger.' }],
    ['ma', 'أَشْرَبُ=je bois|الْمَاء=l’eau', 'achrabou l-mâ’', 'Je bois de l’eau'],
    ['samak', 'آكُلُ=je mange|السَّمَك=le poisson', 'âkoulou s-samak', 'Je mange du poisson', { tip: 'Le « a » au début du verbe veut dire « je ».' }],
    ['khubz', 'أُرِيدُ=je veux|الْخُبْزَ=le pain|وَالْحَلِيب=et le lait', 'ourîdou l-khoubza wa l-ḥalîb', 'Je veux le pain et le lait'],
    ['qahwa', 'الْقَهْوَةُ=le café|سَاخِنَة=chaude', 'al-qahwatou sâkhina', 'Le café est chaud', { tip: '« Café » est féminin en arabe : l’adjectif aussi.' }],
    ['hamd', 'الْحَمْدُ=la louange|لِلَّه=à Allah', 'al-ḥamdou li-llâh', 'Louange à Allah', { whole: true, tip: 'À dire après avoir mangé.' }],
  ],
  compter: [
    ['bab', 'الْبَابُ=la porte|أَخْضَر=vert', 'al-bâbou akhḍar', 'La porte est verte'],
    ['halib', 'الْحَلِيبُ=le lait|أَبْيَض=blanc', 'al-ḥalîbou abyaḍ', 'Le lait est blanc'],
    ['qalam', 'قَلَمِي=mon stylo|أَزْرَق=bleu', 'qalamî azraq', 'Mon stylo est bleu'],
    ['kutub', 'عِنْدِي=j’ai|ثَلَاثَةُ=trois|كُتُب=livres', 'ʿindî thalâthatou koutoub', 'J’ai trois livres'],
    ['aqlam', 'عِنْدِي=j’ai|خَمْسَةُ=cinq|أَقْلَام=stylos', 'ʿindî khamsatou aqlâm', 'J’ai cinq stylos', { tip: 'qalam, un stylo ; aqlâm, des stylos : le pluriel change souvent l’intérieur du mot.' }],
    ['abwab', 'فِي=dans|الْبَيْتِ=la maison|أَرْبَعَةُ=quatre|أَبْوَاب=portes', 'fi l-bayti arbaʿatou abwâb', 'Il y a quatre portes dans la maison'],
  ],
  mosquee: [
    ['adhhab', 'أَذْهَبُ=je vais|إِلَى=à, vers|الْمَسْجِد=la mosquée', 'adhhabou ila l-masjid', 'Je vais à la mosquée'],
    ['adhan', 'أَسْمَعُ=j’entends|الْأَذَان=l’appel à la prière', 'asmaʿou l-adhân', 'J’entends l’appel à la prière'],
    ['qibla', 'أَيْنَ=où est|الْقِبْلَة؟=la direction de la prière', 'ayna l-qibla', 'Où est la direction de la prière ?'],
    ['imam', 'الْإِمَامُ=l’imam|فِي=dans|الْمَسْجِد=la mosquée', 'al-imâmou fi l-masjid', 'L’imam est dans la mosquée'],
    ['quran', 'أَقْرَأُ=je lis|الْقُرْآن=le Coran', 'aqra’ou l-qour’ân', 'Je lis le Coran'],
    ['nur', 'الصَّلَاةُ=la prière|نُور=lumière', 'aṣ-ṣalâtou noûr', 'La prière est une lumière', { whole: true, tip: 'Parole du Prophète ﷺ, rapportée par Muslim (223).' }],
  ],
};

export const PHRASES: readonly Phrase[] = Object.entries(THEMES).flatMap(([theme, rows]) =>
  rows.map(([id, text, tr, fr, more]) => {
    const pairs = text.split('|').map((p) => p.split('='));
    return {
      id: `phrase-${id}`, theme, tr, fr, ...more,
      ar: pairs.map(([ar]) => ar).join(' '),
      // Le point d'interrogation reste à la phrase : sur un mot isolé, il donnerait la réponse.
      parts: pairs.map(([ar, sense]) => ({ ar: ar.replace('؟', ''), fr: sense })),
    };
  }),
);
export const phraseById = (id: string) => PHRASES.find((p) => p.id === id);
export const themePhrases = (theme: string) => PHRASES.filter((p) => p.theme === theme).map((p) => p.id);
