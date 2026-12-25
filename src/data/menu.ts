import {
  bookmarkOutline, bookOutline, calendarOutline, cashOutline, chatbubbleEllipsesOutline, flameOutline, heartOutline, languageOutline, layersOutline, leafOutline,
  libraryOutline, mapOutline, moonOutline, peopleOutline, radioButtonOnOutline, refreshOutline, todayOutline, videocamOutline,
} from 'ionicons/icons';
import { TOPICS } from './topics';

export interface MenuItem {
  href: string;
  title: string;
  subtitle: string;
  icon: string;
}
export interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const TOPIC_ICONS: Record<string, string> = { 'piliers-islam': layersOutline, 'piliers-foi': heartOutline, 'portes-paradis': leafOutline, 'portes-enfer': flameOutline };
const topics: MenuItem[] = TOPICS.map((t) => ({ href: `/tabs/topics/${t.id}`, title: t.title, subtitle: t.subtitle, icon: TOPIC_ICONS[t.id] ?? bookOutline }));

/** Menu « Plus », rangé par usage. */
export const MENU: readonly MenuGroup[] = [
  {
    title: 'Pratiquer',
    items: [
      { href: '/tabs/quran', title: 'Coran', subtitle: 'Arabe, phonétique, français', icon: libraryOutline },
      { href: '/tabs/tasbih', title: 'Chapelet', subtitle: 'Compter sans regarder', icon: radioButtonOnOutline },
      { href: '/tabs/prayer', title: 'Prière', subtitle: 'Ablutions et déroulement', icon: bookmarkOutline },
      { href: '/tabs/sahw', title: 'Oubli en prière', subtitle: 'Doutes et corrections', icon: refreshOutline },
      { href: '/tabs/reminders', title: 'Rappels', subtitle: 'Hadith du jour, favoris', icon: chatbubbleEllipsesOutline },
      { href: '/tabs/videos', title: 'Vidéos', subtitle: 'Hors ligne et YouTube', icon: videocamOutline },
    ],
  },
  {
    title: 'Progresser en jouant',
    items: [
      { href: '/tabs/arabe', title: 'Apprendre l’arabe', subtitle: 'Leçons et quiz du jour', icon: languageOutline },
      { href: '/tabs/rpg/start', title: 'Parcours', subtitle: 'Maison, école, travail', icon: mapOutline },
    ],
  },
  {
    title: 'Calendrier',
    items: [
      { href: '/tabs/ramadan', title: 'Ramadan', subtitle: 'Les 30 jours', icon: moonOutline },
      { href: '/tabs/months', title: 'Mois de l’islam', subtitle: 'Dates et jeûnes', icon: todayOutline },
      { href: '/tabs/events', title: 'Événements', subtitle: 'Aïd, mariage, naissance, décès', icon: calendarOutline },
    ],
  },
  { title: 'Connaître', items: topics },
  {
    title: 'Calculer',
    items: [
      { href: '/tabs/zakat', title: 'Zakat', subtitle: 'Al-Maal et al-Fitr', icon: cashOutline },
      { href: '/tabs/heritage', title: 'Héritage', subtitle: 'Répartition des parts', icon: peopleOutline },
    ],
  },
];
