/*
 * Les douze mois du calendrier hégirien : nom, sens, mérites, dates et repères historiques.
 * Seuls les actes appuyés par une source sont recommandés ; les points discutés sont signalés.
 * À faire relire par une personne qualifiée avant toute diffusion large.
 */
import { HIJRI_MONTHS } from '@/utils/hijri';

export interface MonthFact {
  text: string;
  source?: string;
}

export interface MonthDate {
  /** Jour du mois hégirien. */
  day: number;
  title: string;
  text: string;
  source?: string;
  href?: string;
}

export interface IslamicMonth {
  /** De 1 (Mouharram) à 12 (Dhou al-hijja). */
  n: number;
  name: string;
  arabic: string;
  /** L'un des quatre mois sacrés (Coran 9:36). */
  sacred: boolean;
  subtitle: string;
  /** Origine du nom, selon les explications courantes des lexicographes. */
  meaning: string;
  intro: string;
  acts: MonthFact[];
  dates: MonthDate[];
  history: MonthFact[];
  /** Mise au point : croyance sans fondement ou avis divergents. */
  caution?: MonthFact;
}

const month = (n: number, m: Omit<IslamicMonth, 'n' | 'name'>): IslamicMonth => ({ n, name: HIJRI_MONTHS[n - 1], ...m });

export const MONTHS_INTRO = {
  text: "L'année musulmane compte douze mois lunaires de 29 ou 30 jours, soit 10 à 12 jours de moins que l'année solaire. Quatre mois sont sacrés : Dhou al-qi'da, Dhou al-hijja, Mouharram et Rajab. Le péché y est plus grave ; Allah dit : « ne faites pas de tort à vous-mêmes pendant ces mois ».",
  source: 'Coran 9:36 ; al-Bukhari 3197, Muslim 1679',
};

/** Pratiques valables tous les mois. */
export const MONTHLY_ACTS: MonthFact[] = [
  { text: 'Jeûner trois jours, de préférence les jours blancs : 13, 14 et 15 (sauf le 13 Dhou al-hijja, où le jeûne est interdit).', source: 'al-Bukhari 1981 ; at-Tirmidhi 761' },
  { text: 'Jeûner le lundi et le jeudi.', source: 'at-Tirmidhi 745' },
];

export const MONTHS: readonly IslamicMonth[] = [
  month(1, {
    arabic: 'مُحَرَّم',
    sacred: true,
    subtitle: "Premier mois de l'année, jour de Achoura",
    meaning: '« Rendu sacré, interdit » : les combats y étaient interdits.',
    intro: "Mouharram ouvre l'année hégirienne. Le Prophète ﷺ l'a appelé « le mois d'Allah ».",
    acts: [{ text: 'Multiplier le jeûne : après Ramadan, le meilleur jeûne est celui du mois de Mouharram.', source: 'Muslim 1163' }],
    dates: [
      { day: 1, title: 'Nouvel an hégirien', text: "Début de l'année. Aucune prière ni aucun jeûne particulier n'est rapporté pour ce jour." },
      { day: 9, title: 'Tassou‘a', text: 'Le Prophète ﷺ avait formé le souhait de jeûner aussi le neuvième jour.', source: 'Muslim 1134' },
      { day: 10, title: 'Achoura', text: "Jour où Allah sauva Moussa (Moïse) et son peuple. Son jeûne, recommandé, fait espérer le pardon des péchés de l'année écoulée.", source: 'al-Bukhari 2004 ; Muslim 1162' },
    ],
    history: [
      { text: "Le calendrier est compté à partir de l'Hégire, l'émigration du Prophète ﷺ à Médine. Ce choix date du califat de ʿUmar.", source: 'al-Bukhari 3934' },
      { text: "Al-Husayn, petit-fils du Prophète ﷺ, fut tué à Karbala le 10 Mouharram de l'an 61." },
    ],
  }),
  month(2, {
    arabic: 'صَفَر',
    sacred: false,
    subtitle: 'Un mois comme les autres, sans malheur',
    meaning: '« Vide » : les maisons se vidaient, dit-on, car les Arabes repartaient en voyage ou au combat.',
    intro: "Avant l'islam, certains croyaient que Safar portait malheur. Le Prophète ﷺ a rejeté cette croyance.",
    acts: [],
    dates: [],
    history: [{ text: "Selon les biographes, le Prophète ﷺ quitta La Mecque pour l'Hégire à la fin de Safar." }],
    caution: { text: "Aucun mois ne porte malheur : on peut se marier, voyager ou commencer un projet en Safar. Aucune prière spéciale n'est établie pour son dernier mercredi.", source: 'al-Bukhari 5757 ; Muslim 2220' },
  }),
  month(3, {
    arabic: 'رَبِيع ٱلْأَوَّل',
    sacred: false,
    subtitle: 'Mois de la naissance du Prophète ﷺ',
    meaning: '« Le premier printemps ».',
    intro: "Selon l'avis le plus répandu, le Prophète ﷺ est né en Rabi' al-awwal. C'est aussi le mois de son arrivée à Médine et celui de sa mort.",
    acts: [{ text: 'Le Prophète ﷺ jeûnait le lundi et disait : « C’est le jour où je suis né. »', source: 'Muslim 1162' }],
    dates: [{ day: 12, title: 'Date souvent retenue pour la naissance', text: "Le jour exact est discuté : seul le lundi est établi par un hadith authentique. D'autres dates sont citées, comme le 8 ou le 9." }],
    history: [
      { text: "Arrivée du Prophète ﷺ à Médine et construction de la mosquée de Qouba, l'an 1.", source: 'al-Bukhari 3906' },
      { text: "Mort du Prophète ﷺ, un lundi de Rabi' al-awwal de l'an 11." },
    ],
    caution: { text: "La célébration de la naissance (Mawlid) n'était pas pratiquée par les premières générations. Des savants l'admettent si elle ne contient rien d'interdit, d'autres la considèrent comme une innovation. Suis les savants en qui tu as confiance, sans dispute." },
  }),
  month(4, {
    arabic: 'رَبِيع ٱلثَّانِي',
    sacred: false,
    subtitle: 'Garder ses bonnes habitudes',
    meaning: '« Le second printemps », aussi appelé Rabi‘ al-akhir.',
    intro: "Aucune adoration propre à ce mois n'est rapportée. C'est l'occasion de tenir ce que tu fais déjà : les œuvres les plus aimées d'Allah sont les plus régulières, même petites.",
    acts: [{ text: 'Choisir une petite œuvre et la garder chaque jour.', source: 'al-Bukhari 6464 ; Muslim 783' }],
    dates: [],
    history: [],
  }),
  month(5, {
    arabic: 'جُمَادَىٰ ٱلْأُولَىٰ',
    sacred: false,
    subtitle: 'La bataille de Mou’ta',
    meaning: "De la racine « geler, se figer » : le nom aurait été donné en une saison où l'eau gelait.",
    intro: "Aucune adoration propre à ce mois n'est rapportée. On y continue ses pratiques habituelles.",
    acts: [],
    dates: [],
    history: [{ text: "Bataille de Mou'ta, l'an 8, où tombèrent Zayd ibn Haritha, Jaʿfar ibn Abi Talib et ʿAbd Allah ibn Rawaha. Le mois est celui donné par les biographes.", source: 'Bataille : al-Bukhari 4262' }],
  }),
  month(6, {
    arabic: 'جُمَادَىٰ ٱلثَّانِيَة',
    sacred: false,
    subtitle: 'Se préparer aux mois qui arrivent',
    meaning: '« La seconde Joumada », aussi appelée Joumada al-akhira.',
    intro: "Aucune adoration propre à ce mois n'est rapportée. Il précède Rajab, mois sacré : un bon moment pour rattraper les jours de Ramadan manqués.",
    acts: [{ text: 'Rattraper ses jours de Ramadan : ʿAïcha rattrapait parfois les siens jusqu’en Cha‘ban.', source: 'al-Bukhari 1950 ; Muslim 1146' }],
    dates: [],
    history: [{ text: "Mort d'Abou Bakr as-Siddiq, premier calife, l'an 13, selon les historiens." }],
  }),
  month(7, {
    arabic: 'رَجَب',
    sacred: true,
    subtitle: 'Mois sacré isolé des trois autres',
    meaning: '« Honorer, respecter » : les Arabes vénéraient déjà ce mois.',
    intro: "Rajab est le seul mois sacré séparé des trois autres. On y évite les péchés avec plus de soin et on s'y prépare à Ramadan.",
    acts: [{ text: 'Faire le bien et délaisser les péchés, comme dans tout mois sacré.', source: 'Coran 9:36' }],
    dates: [],
    history: [{ text: "Expédition de Tabouk, l'an 9, dernière expédition du Prophète ﷺ." }],
    caution: { text: "Aucun hadith authentique ne fixe de jeûne, de prière (comme « ar-Ragha'ib ») ou de nuit propres à Rajab, comme l'a montré Ibn Hajar. Le Voyage nocturne (al-Isra wal-Miʿraj) est certain, mais sa date, souvent placée au 27 Rajab, n'est pas établie.", source: 'Ibn Hajar, Tabyin al-ʿajab ; Voyage nocturne : Coran 17:1' },
  }),
  month(8, {
    arabic: 'شَعْبَان',
    sacred: false,
    subtitle: 'Le mois où le Prophète ﷺ jeûnait beaucoup',
    meaning: '« Se disperser » : les tribus partaient chercher de l’eau ou au combat après Rajab.',
    intro: "Cha'ban prépare à Ramadan. Le Prophète ﷺ a dit que les gens le négligent, alors que les œuvres y sont élevées vers Allah.",
    acts: [
      { text: "Jeûner souvent : en dehors de Ramadan, le Prophète ﷺ ne jeûnait aucun mois autant que Cha'ban.", source: "al-Bukhari 1969 ; Muslim 1156 ; an-Nasa'i 2357" },
      { text: 'Finir de rattraper les jours de Ramadan manqués.', source: 'al-Bukhari 1950' },
      { text: "Ne pas jeûner un ou deux jours juste avant Ramadan, sauf si c'est un jeûne habituel.", source: 'al-Bukhari 1914 ; Muslim 1082' },
    ],
    dates: [{ day: 15, title: "Milieu de Cha'ban", text: "La nuit qui précède ce jour a un mérite selon certains savants ; d'autres jugent faibles les hadiths à son sujet. Aucune prière particulière n'y est établie.", source: 'Ibn Majah 1390 (authenticité discutée)' }],
    history: [],
  }),
  month(9, {
    arabic: 'رَمَضَان',
    sacred: false,
    subtitle: 'Le mois du jeûne et du Coran',
    meaning: '« Chaleur brûlante ».',
    intro: "Le Coran a été révélé en Ramadan. Son jeûne est l'un des cinq piliers de l'islam. Ramadan ne fait pas partie des quatre mois dits « sacrés », mais il est le meilleur des mois.",
    acts: [
      { text: 'Jeûner tout le mois, pour celui qui en est capable ; malades et voyageurs peuvent rattraper plus tard.', source: 'Coran 2:183-185' },
      { text: 'Jeûner et prier la nuit avec foi et en espérant la récompense : les péchés passés sont pardonnés.', source: 'al-Bukhari 37, 38 ; Muslim 759, 760' },
      { text: 'Lire le Coran et donner davantage.', source: 'al-Bukhari 6' },
      { text: "Chercher la Nuit du Destin (Laylat al-Qadr), meilleure que mille mois, dans les nuits impaires des dix dernières.", source: 'Coran 97 ; al-Bukhari 2017' },
    ],
    dates: [
      { day: 1, title: 'Début du jeûne', text: "Le mois commence à la vue du croissant ou, à défaut, après 30 jours de Cha'ban.", source: 'al-Bukhari 1909', href: '/tabs/ramadan' },
      { day: 21, title: 'Dix dernières nuits', text: "Elles commencent au coucher du soleil, la veille du 21. Le Prophète ﷺ y redoublait d'efforts et réveillait sa famille.", source: 'al-Bukhari 2024' },
    ],
    history: [
      { text: "Bataille de Badr, le 17 Ramadan de l'an 2, selon l'avis le plus connu." },
      { text: "Conquête de La Mecque, l'an 8.", source: 'al-Bukhari 4275' },
    ],
  }),
  month(10, {
    arabic: 'شَوَّال',
    sacred: false,
    subtitle: 'Aïd al-Fitr et les six jours',
    meaning: '« Lever, soulever » : la chamelle pleine relève la queue en cette saison.',
    intro: "Chawwal s'ouvre par la fête de la rupture. Il aide à garder l'élan de Ramadan, et les mois du Hajj commencent.",
    acts: [
      { text: "Jeûner six jours, à la suite ou séparés, après l'Aïd : avec Ramadan, c'est comme jeûner toute l'année.", source: 'Muslim 1164' },
      { text: "On peut s'y marier : le Prophète ﷺ épousa ʿAïcha en Chawwal, contre l'idée qu'il portait malheur.", source: 'Muslim 1423' },
    ],
    dates: [{ day: 1, title: 'Aïd al-Fitr', text: 'Fête de la rupture. Le jeûne est interdit ce jour-là.', source: 'al-Bukhari 1990 ; Muslim 1137', href: '/tabs/events/aid-al-fitr' }],
    history: [{ text: "Bataille d'Ouhoud, l'an 3." }],
  }),
  month(11, {
    arabic: 'ذُو ٱلْقَعْدَة',
    sacred: true,
    subtitle: 'Mois sacré, mois du Hajj',
    meaning: '« Celui où l’on s’assoit » : on cessait de combattre et de voyager.',
    intro: "C'est le premier des trois mois sacrés qui se suivent, et l'un des mois du Hajj : les pèlerins s'y préparent.",
    acts: [{ text: 'Faire la ʿOumra si on le peut : toutes celles du Prophète ﷺ ont eu lieu en Dhou al-qi‘da, sauf celle jointe à son Hajj.', source: 'al-Bukhari 1780 ; Muslim 1253' }],
    dates: [],
    history: [{ text: "Pacte d'al-Houdaybiya, l'an 6.", source: 'al-Bukhari 1780' }],
  }),
  month(12, {
    arabic: 'ذُو ٱلْحِجَّة',
    sacred: true,
    subtitle: 'Hajj, jour de Arafa et Aïd al-Adha',
    meaning: '« Celui du pèlerinage ».',
    intro: "Dernier mois de l'année et mois du Hajj. Aucun jour ne voit les bonnes œuvres plus aimées d'Allah que ses dix premiers.",
    acts: [
      { text: 'Multiplier les bonnes œuvres les dix premiers jours : prière, jeûne (sauf le 10), aumône, dhikr.', source: 'al-Bukhari 969' },
      { text: 'Qui veut offrir un sacrifice ne se coupe ni les cheveux ni les ongles du début du mois jusqu’au sacrifice.', source: 'Muslim 1977' },
    ],
    dates: [
      { day: 1, title: 'Début des dix jours', text: 'Les dix premiers jours du mois commencent.', source: 'al-Bukhari 969' },
      { day: 9, title: 'Jour de Arafa', text: "Cœur du Hajj. Pour ceux qui ne sont pas en pèlerinage, le jeûne de ce jour fait espérer le pardon de l'année passée et de l'année à venir.", source: 'Muslim 1162' },
      { day: 10, title: 'Aïd al-Adha', text: 'Fête du sacrifice. Le jeûne est interdit ce jour-là.', source: 'al-Bukhari 1990 ; Muslim 1137', href: '/tabs/events/aid-al-adha' },
      { day: 11, title: 'Jours de tachriq (11 au 13)', text: "Jours où l'on mange, boit et évoque Allah. On n'y jeûne pas, sauf cas particulier du pèlerin sans offrande.", source: 'Muslim 1141 ; al-Bukhari 1997' },
    ],
    history: [{ text: "Pèlerinage d'adieu du Prophète ﷺ, l'an 10.", source: 'Muslim 1218' }],
  }),
];

export const monthByNumber = (n: number | string) => MONTHS.find((m) => m.n === Number(n));
