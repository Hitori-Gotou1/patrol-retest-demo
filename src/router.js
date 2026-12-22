import { cancelSceneJump, jumpToScene, trackWall } from './services/sceneJump.js';
import { settledDocumentPosition, settledListeningGuide, settledSceneAnchor } from './services/sceneAnchor.js';
import { journalStartId, songCardId, songForCard, songForNote, songSectionId } from './services/listeningNavigation.js';
import { journalEntry, restoreArticle } from './services/journalHistory.js';
import { activityDirectoryEntry, restoreDirectoryCard } from './services/activityDirectoryHistory.js';
import { festivalPath } from './data/festival.js';
import {motionPreference as createMotionQuery} from './room/preferences.js';
import { createRouter, createWebHashHistory } from 'vue-router';
// 兼容迁移前分享过的 #gallery 等锚点，不额外产生一条历史记录。
const legacyScenes = new Set(['#home', '#about', '#theater', '#gallery', '#video']);
if (legacyScenes.has(location.hash)) {
  history.replaceState(history.state, '', `${location.pathname}${location.search}#/${location.hash}`);
}
let scrollGeneration = 0;
let festivalDeskScroll = 0;

function readingPosition(element, focus = element) {
  const header = document.querySelector('.site-navigation-header');
  const offset = Math.max(0, header?.getBoundingClientRect().bottom ?? 0) + 12;
  window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - offset, behavior: 'instant' });
  focus?.focus({ preventScroll: true });
}

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: () => import('./views/HomeView.vue') },
    { path: '/studio', component: () => import('./studio/StudioView.vue') },
    { path: '/collections', component: () => import('./views/GalleryCollectionsView.vue') },
    { path: '/collections/:id', component: () => import('./views/GalleryCollectionsView.vue') },
    { path: '/settings/device', component: () => import('./views/DeviceSettingsView.vue') },
    { path: '/manage-gallery', component: () => import('./views/GalleryAdminView.vue') },
    { path: '/about', component: () => import('./views/AboutView.vue') },
    { path: '/room', component: () => import('./views/RoomLayout.vue'), children: [
      { path: '', redirect: '/room/play' },
      { path: 'play', component: () => import('./components/room/PlayroomHome.vue') },
      { path: 'aftershow', component: () => import('./components/room/AftershowExperience.vue') },
      { path: 'festival', component: () => import('./components/room/festival/FestivalLayout.vue'), children: [
        { path: '', component: () => import('./components/room/festival/FestivalHome.vue') },
        { path: 'patch', component: () => import('./components/room/festival/PatchBooth.vue') },
        { path: 'animation', component: () => import('./components/room/festival/AnimationBooth.vue') },
        { path: 'soundcheck', component: () => import('./components/room/festival/SoundcheckBooth.vue') },
        { path: 'zine', component: () => import('./components/room/festival/ZineBooth.vue') }
      ] },
      { path: 'pilgrimage', component: () => import('./components/room/PilgrimageGuide.vue') },
      { path: 'project', component: () => import('./components/room/ProjectStudio.vue') },
      { path: 'sources', component: () => import('./components/room/SourceArchive.vue') },
      { path: 'stats', component: () => import('./components/room/UsageDashboard.vue') },
      { path: 'calendar', component: () => import('./components/room/BandCalendar.vue') },
      { path: 'works', component: () => import('./components/room/WorkshelfView.vue') },
      { path: 'cards', component: () => import('./components/room/BandCardGame.vue') },
      { path: 'jigsaw', component: () => import('./components/room/GalleryJigsaw.vue') },
      { path: 'shop', component: () => import('./components/room/InstrumentShop.vue') },
      { path: 'platform', component: () => import('./components/room/PlatformJump.vue') },
      { path: 'lights', component: () => import('./components/room/LightChoreography.vue') },
      { path: 'comic', component: () => import('./components/room/ComicWorkshop.vue') },
      { path: 'mix', component: () => import('./components/room/MixRepair.vue') },
      { path: 'graffiti', component: () => import('./components/room/GraffitiWall.vue') },
      { path: 'relay', component: () => import('./components/room/RelayTheater.vue') },
      { path: 'pinball', component: () => import('./components/room/MusicPinball.vue') },
      { path: 'maze', component: () => import('./components/room/CardboardMaze.vue') },
      { path: 'effects', component: () => import('./components/room/GuitarEffects.vue') },
      { path: 'companion', component: () => import('./components/room/CompanionDesk.vue') },
      { path: 'echo', component: () => import('./components/room/MelodyEcho.vue') },
      { path: 'escape', component: () => import('./components/room/EscapeNight.vue') },
      { path: 'duet', component: () => import('./components/room/DuetChallenge.vue') },
      { path: 'photobooth', component: () => import('./components/room/PhotoBooth.vue') },
      { path: 'decorate', component: () => import('./components/room/RoomDecorator.vue') },
      { path: 'walk', component: () => import('./components/room/StrollMap.vue') },
      { path: 'search', component: () => import('./components/room/RehearsalSearch.vue') },
      { path: 'concert', component: () => import('./components/room/ConcertPlanner.vue') },
      { path: 'ambient', component: () => import('./components/room/AmbientMixer.vue') },
      { path: 'rhythm', component: () => import('./components/room/RhythmGame.vue') },
      { path: 'stories', component: () => import('./components/room/BranchingStories.vue') },
      { path: 'studio', component: () => import('./components/room/PatternStudio.vue') },
      { path: 'practice', component: () => import('./components/room/PracticeTimer.vue') },
      { path: 'notes', component: () => import('./components/room/JournalView.vue') },
      { path: 'notes/:slug', component: () => import('./components/room/JournalView.vue') },
      { path: 'guestbook', component: () => import('./components/room/GuestbookWall.vue') }
    ] },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ],
  async scrollBehavior(to, from, savedPosition) {
    const generation = ++scrollGeneration;
    cancelSceneJump();
    // Modal query changes keep the current page position; fresh links still
    // use their gallery anchor and ordinary scene navigation stays unchanged.
    if (from.matched.length && to.path === '/' && from.path === '/'
      && (to.query.image != null || from.query.image != null)
      && (to.hash === from.hash || (to.query.image != null && from.query.image == null && !from.hash && to.hash === '#gallery'))) return false;
    if (to.path.startsWith('/collections/') && to.path === from.path
      && (to.query.image != null || from.query.image != null)) return false;
    if (to.path === '/room/concert' && from.path === to.path && to.query.poster !== from.query.poster) return false;
    const card = songForCard(to);
    const song = songForNote(to);
    if (card || song) {
      let element;
      if (card) {
        await settledListeningGuide();
        element = document.getElementById(songCardId(card));
      } else {
        const id = to.hash === `#${journalStartId}` ? journalStartId : songSectionId(song.section);
        element = document.getElementById(id);
        if (element) await settledDocumentPosition(element);
      }
      if (generation !== scrollGeneration || router.currentRoute.value.fullPath !== to.fullPath) return false;
      if (element) {
        readingPosition(element, card ? element.querySelector('.song-note') : element);
        return false;
      }
    }
    const journal = journalEntry(to);
    if (journal && restoreArticle(journal)) return false;
    const directory = activityDirectoryEntry(to);
    if (directory && restoreDirectoryCard(directory)) return false;
    if (savedPosition && from.path === '/studio' && to.path === '/' && savedPosition.top > 0) {
      await settledSceneAnchor('#theater');
      if (generation !== scrollGeneration) return false;
      return { ...savedPosition, behavior: 'instant' };
    }
    if (savedPosition) return savedPosition;
    if (to.path === '/' && to.hash) await settledSceneAnchor(to.hash);
    if (generation !== scrollGeneration) return false;
    // Direct links bypass jumpToScene, but late gallery rows still shift the theatre below.
    if (to.path === '/' && to.hash === '#video' && (!from.matched.length || from.path !== '/')) {
      trackWall();
    }
    if (from.matched.length && from.path === '/' && to.path === '/' && legacyScenes.has(to.hash)) {
      const target = document.getElementById(to.hash.slice(1));
      if (target && jumpToScene(target)) return false;
    }
    if (to.hash) return { el: to.hash, behavior: from.path === to.path && from.matched.length && !createMotionQuery().matches ? 'smooth' : 'instant' };
    if (to.path === festivalPath && from.path.startsWith(festivalPath + '/')) return { top: festivalDeskScroll, behavior: 'instant' };
    return { top: 0, behavior: 'instant' };
  }
});

router.beforeEach((to, from) => {
  if (from.path === festivalPath && to.path.startsWith(festivalPath + '/')) festivalDeskScroll = window.scrollY;
});

export default router;
