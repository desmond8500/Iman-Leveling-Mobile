import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';
import AdhkarPage from '@/views/AdhkarPage.vue';
import HomePage from '@/views/HomePage.vue';
import MorePage from '@/views/MorePage.vue';
import NameDetailPage from '@/views/NameDetailPage.vue';
import NamesLearnPage from '@/views/NamesLearnPage.vue';
import NamesSessionPage from '@/views/NamesSessionPage.vue';
import NamesPage from '@/views/NamesPage.vue';
import PrayerPage from '@/views/PrayerPage.vue';
import RpgCharacterPage from '@/views/RpgCharacterPage.vue';
import RpgLessonPage from '@/views/RpgLessonPage.vue';
import RpgArtPage from '@/views/RpgArtPage.vue';
import RpgPage from '@/views/RpgPage.vue';
import RpgPlacePage from '@/views/RpgPlacePage.vue';
import RpgStartPage from '@/views/RpgStartPage.vue';
import RpgSettingsPage from '@/views/RpgSettingsPage.vue';
import RpgWorldPage from '@/views/RpgWorldPage.vue';
import RpgHousePlanPage from '@/views/RpgHousePlanPage.vue';
import RpgQuestionPage from '@/views/RpgQuestionPage.vue';
import HeritagePage from '@/views/HeritagePage.vue';
import EventPage from '@/views/EventPage.vue';
import EventsPage from '@/views/EventsPage.vue';
import TasbihPage from '@/views/TasbihPage.vue';
import TopicPage from '@/views/TopicPage.vue';
import RemindersPage from '@/views/RemindersPage.vue';
import QuranPage from '@/views/QuranPage.vue';
import QuranReadPage from '@/views/QuranReadPage.vue';
import RamadanDayPage from '@/views/RamadanDayPage.vue';
import RamadanPage from '@/views/RamadanPage.vue';
import SahwPage from '@/views/SahwPage.vue';
import SettingsPage from '@/views/SettingsPage.vue';
import ZakatPage from '@/views/ZakatPage.vue';
import VideosPage from '@/views/VideosPage.vue';
import MonthPage from '@/views/MonthPage.vue';
import MonthsPage from '@/views/MonthsPage.vue';
import ArabicLessonPage from '@/views/ArabicLessonPage.vue';
import ArabicPage from '@/views/ArabicPage.vue';
import RecitePage from '@/views/RecitePage.vue';
import TabsPage from '@/views/TabsPage.vue';

const routes: Array<RouteRecordRaw> = [
  { path: '/', redirect: '/tabs/home' },
  {
    path: '/tabs/',
    component: TabsPage,
    children: [
      { path: '', redirect: '/tabs/home' },
      { path: 'home', name: 'home', component: HomePage },
      { path: 'adhkar', name: 'adhkar', component: AdhkarPage },
      { path: 'names', name: 'names', component: NamesPage },
      { path: 'names/apprendre', name: 'names-learn', component: NamesLearnPage },
      { path: 'names/:n(\\d+)', name: 'name-detail', component: NameDetailPage, props: true },
      { path: 'more', name: 'more', component: MorePage },
      { path: 'prayer', name: 'prayer', component: PrayerPage },
      { path: 'sahw', name: 'sahw', component: SahwPage },
      { path: 'quran', name: 'quran', component: QuranPage },
      { path: 'quran/:n(\\d+)', name: 'quran-read', component: QuranReadPage, props: (route) => ({ n: route.params.n, v: route.query.v }) },
      { path: 'ramadan', name: 'ramadan', component: RamadanPage },
      { path: 'ramadan/:n(\\d+)', name: 'ramadan-day', component: RamadanDayPage, props: true },
      { path: 'reminders', name: 'reminders', component: RemindersPage },
      { path: 'rpg', name: 'rpg', component: RpgPage },
      { path: 'rpg/start', name: 'rpg-start', component: RpgStartPage },
      { path: 'rpg/character', name: 'rpg-character', component: RpgCharacterPage },
      { path: 'rpg/settings', name: 'rpg-settings', component: RpgSettingsPage },
      { path: 'rpg/images', name: 'rpg-art', component: RpgArtPage },
      { path: 'rpg/maquettes', redirect: '/tabs/rpg/images' },
      { path: 'rpg/monde', name: 'rpg-world', component: RpgWorldPage },
      // L'ancien écran « devant la maison » n'existe plus : on entre directement dans la maison.
      { path: 'rpg/maison', redirect: '/tabs/rpg/maison/plan' },
      { path: 'rpg/maison/plan', name: 'rpg-house-plan', component: RpgHousePlanPage },
      { path: 'rpg/place/:id', name: 'rpg-place', component: RpgPlacePage, props: true },
      { path: 'rpg/q/:id', name: 'rpg-question', component: RpgQuestionPage, props: true },
      { path: 'rpg/lesson/:id', name: 'rpg-lesson', component: RpgLessonPage, props: true },
      { path: 'heritage', name: 'heritage', component: HeritagePage },
      { path: 'events', name: 'events', component: EventsPage },
      { path: 'events/:id', name: 'event', component: EventPage, props: true },
      { path: 'arabe', name: 'arabic', component: ArabicPage },
      { path: 'months', name: 'months', component: MonthsPage },
      { path: 'months/:n(\\d+)', name: 'month', component: MonthPage, props: true },
      { path: 'tasbih', name: 'tasbih', component: TasbihPage },
      { path: 'topics/:id', name: 'topic', component: TopicPage, props: true },
      { path: 'videos', name: 'videos', component: VideosPage },
      { path: 'zakat', name: 'zakat', component: ZakatPage },
      { path: 'settings', name: 'settings', component: SettingsPage },
    ],
  },
  // Hors des onglets : ces pages occupent tout l'écran.
  { path: '/invocations/:period(morning|evening)', name: 'recite', component: RecitePage, props: true },
  { path: '/noms/:id(1[01]|[1-9]|reviser)', name: 'names-session', component: NamesSessionPage, props: true },
  { path: '/arabe/:id', name: 'arabic-lesson', component: ArabicLessonPage, props: true },
  { path: '/:pathMatch(.*)*', redirect: '/tabs/home' },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default router;
