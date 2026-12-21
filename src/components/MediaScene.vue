<script setup>
import { computed, defineAsyncComponent, ref, onMounted, onUnmounted, watch } from 'vue';
import { useRoute } from 'vue-router';
const MusicPlayer = defineAsyncComponent(() => import('./MusicPlayer.vue'));
import { useLocalFilm } from '../composables/useLocalFilm.js';
import MoodPreview from './MoodPreview.vue';
import CinemaAtmosphere from './motion/CinemaAtmosphere.vue';
import { useSceneMotion } from '../composables/useSceneMotion.js';
import { cinemaMoods, cinemaMoodKey, readCinemaMood, saveCinemaMood } from '../room/cinemaMood.js';
import { songForCard } from '../services/listeningNavigation.js';
import MusicGuide from './MusicGuide.vue';
import CinemaClosing from './CinemaClosing.vue';
import { site, assetUrl } from '../data/site.js';
const root = ref(null), moodPrefs = ref(readCinemaMood()), moodNotice = ref('');
const { active, visible, reduced } = useSceneMotion(root);
const atmosphereActive = computed(() => active.value && moodPrefs.value.dynamic);
const currentMood = computed(() => cinemaMoods.find(m => m.id === moodPrefs.value.mood));
function setMood(id) { moodPrefs.value.mood = id; persistMood(); }
function persistMood() { moodNotice.value = saveCinemaMood(moodPrefs.value) ? '' : '本次选择已应用；浏览器暂时无法记住设置。'; }
function syncMood(event) { if (event.key === cinemaMoodKey || event.key === null) moodPrefs.value = readCinemaMood(); }
function energy(value) { root.value?.style.setProperty('--audio-glow', atmosphereActive.value ? Math.min(.12, value * .12).toFixed(3) : '0'); }
watch(atmosphereActive, value => { if (!value) energy(0); });
const musicOpened = ref(false), moodBar = ref(null);
const mode = ref('guide'), music = ref(null);
const { video, fileInput, chooseButton, film, videoStatus, selectFile, endFilm, pauseVideo } = useLocalFilm();
const videoSource = computed(() => film.value?.url || (site.video.src && assetUrl(site.video.src)));
watch(visible, inView => { if (!inView) pauseVideo(); });
watch(mode, value => {
  if (moodBar.value) moodBar.value.open = false;
  if (value === 'music') musicOpened.value = true;
  else music.value?.pause();
  if (value !== 'video') pauseVideo();
});
function returnToDeck() {
  const tab = root.value?.querySelector('.media-tabs [aria-pressed="true"]');
  if (!tab) return;
  // Normal screens can include the heading. Keep the tabs visible in short landscape windows.
  const headerBottom = document.querySelector('.site-navigation-header')?.getBoundingClientRect().bottom || 0;
  const offset = window.innerHeight >= 640
    ? root.value.getBoundingClientRect().top
    : tab.getBoundingClientRect().top - headerBottom - 54;
  tab.focus({ preventScroll: true });
  window.scrollTo({ top: window.scrollY + offset, behavior: reduced.value ? 'instant' : 'smooth' });
}
const route = useRoute();
watch(() => route.fullPath, () => {
  if (songForCard(route)) mode.value='guide';
  else if (route.query.listen==='demo' && route.hash==='#video') mode.value='music';
}, { immediate:true });
onMounted(() => window.addEventListener('storage', syncMood));
onUnmounted(() => window.removeEventListener('storage', syncMood));
</script>
<template>
  <section id="video" ref="root" :data-mood="moodPrefs.mood" :data-dynamic="atmosphereActive" class="video-section scene" data-scene-name="音乐放映室" aria-labelledby="video-title">
    <CinemaAtmosphere :mood="moodPrefs.mood" />
    <div class="scene-inner">
      <div class="section-label"><span>音乐放映室</span></div>
      <div class="section-heading media-heading" data-arrive="0"><div><h2 id="video-title">把灯调暗，再听一遍<span class="pink-period">.</span></h2><p>从一首喜欢的歌，到自己的第一段合奏。</p></div></div>
      <div class="media-toolbar" data-arrive="1">
        <div class="media-tabs" role="group" aria-label="选择音乐或视频">
          <button type="button" :aria-pressed="mode === 'guide'" @click="mode = 'guide'">原曲导听</button>
          <button type="button" :aria-pressed="mode === 'music'" @click="mode = 'music'">练习唱片</button>
          <button type="button" :aria-pressed="mode === 'video'" @click="mode = 'video'">私人放映</button>
        </div>
        <details ref="moodBar" class="cinema-mood-bar">
          <summary><MoodPreview :mood="currentMood.id" /><span>氛围</span> <strong>{{ currentMood.name }}</strong></summary>
          <div class="cinema-mood-panel">
            <div class="cinema-mood-choices" role="group" aria-label="今晚氛围">
              <button v-for="item in cinemaMoods" :key="item.id" type="button" :aria-pressed="moodPrefs.mood === item.id" :data-mood-choice="item.id" @click="setMood(item.id)">
                <MoodPreview :mood="item.id" />{{ item.name }}
              </button>
            </div>
            <p class="cinema-mood-label">{{ currentMood.note }}</p>
            <button type="button" class="cinema-dynamic-toggle" :disabled="reduced" :aria-pressed="moodPrefs.dynamic && !reduced" @click="moodPrefs.dynamic = !moodPrefs.dynamic; persistMood()">{{ reduced ? '已减少动态' : '背景动态 ' + (moodPrefs.dynamic ? '开' : '关') }}</button>
            <p v-if="moodNotice" class="cinema-mood-notice" role="status">{{ moodNotice }}</p>
          </div>
        </details>
      </div>
      <div class="media-panel" :data-panel="mode">
      <div v-show="mode === 'guide'" class="media-pane" :class="{'is-current':mode==='guide'}"><MusicGuide /></div>
      <div v-show="mode === 'music'" class="media-pane" :class="{'is-current':mode==='music'}"><MusicPlayer v-if="musicOpened" ref="music" :visual-active="active && mode==='music'" @energy="energy" @pause="energy(0)" @play="pauseVideo" /></div>
      <div v-show="mode === 'video'" class="video-layout media-pane" :class="{ 'is-current': mode === 'video', 'has-film': film }">
        <div id="video-stage" class="video-stage" :style="film && { '--film-ratio': film.width / film.height }">
          <div v-if="!videoSource" id="video-empty" class="video-empty">
            <div class="projection-invite">
              <span>私人放映</span>
              <button id="choose-video" ref="chooseButton" type="button" @click="fileInput?.click()">
                <svg width="20" height="18" viewBox="0 0 22 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M1 15V2h7l2 3h10v3M1 16l3-8h17l-3 8Z"/>
                </svg>
                选择本地视频
              </button>
              <small>仅在本机预览，不会上传</small>
            </div>
          </div>
          <video v-else id="video-player" ref="video" :src="videoSource"
            :poster="!film && site.video.poster ? assetUrl(site.video.poster) : undefined"
            controls playsinline preload="metadata" :aria-label="film?.title || site.video.title"
            @play="music?.pause()" @error="videoStatus = '视频无法播放，请换用浏览器支持的 MP4 / WebM 文件。'"></video>
        </div>
        <input id="video-file" ref="fileInput" type="file" accept="video/*" hidden @change="selectFile">
        <div class="video-info" v-show="videoSource || videoStatus">
          <template v-if="videoSource">
            <h3 id="video-name">{{ film?.title || site.video.title }}</h3>
            <p id="video-description" v-if="film">
              {{ film.width }} × {{ film.height }}　·　{{ film.duration }}<br>仅在本机放映，不会上传
            </p>
            <p v-else id="video-description">{{ site.video.description }}</p>
            <div class="film-actions">
              <button class="button button-outline" type="button" @click="fileInput?.click()">更换本地视频</button>
              <button v-if="film" class="button button-outline" type="button" @click="endFilm">结束放映</button>
            </div>
          </template>
          <p id="video-status" class="video-status" role="status">{{ videoStatus }}</p>
        </div>
      </div>
      </div>
      <CinemaClosing @return-to-deck="returnToDeck" />
      <footer class="site-footer">
        <RouterLink class="brand" :to="{path:'/',hash:'#home'}"><span class="brand-mark" aria-hidden="true"><i></i><i></i></span>一里小屋</RouterLink>
        <RouterLink to="/room/practice" class="room-entry-link">练琴计时 ↗</RouterLink>
        <RouterLink to="/about" class="about-site-link">关于这个小小的空间 ↗</RouterLink>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.video-section {
  --deck-edge: #bb886e;
  --screen-edge: #b37353;
  --screen-glow: #bc754a4d;
}
.video-section[data-mood="rain"] {
  --deck-edge: #8d82ad;
  --screen-edge: #74678e;
  --screen-glow: #7869a448;
}
.video-section[data-mood="stage"] {
  --deck-edge: #c19ab9;
  --screen-edge: #a96695;
  --screen-glow: #bf7fa64d;
}
.video-section .section-label { margin-bottom: 7px; color: #f1d8ba; font-size: .81rem; }
.video-section .media-heading h2 { font-weight: 760; font-size: clamp(1.8rem, 4vw, 3.35rem); line-height: 1.2; }
.video-section .media-heading p { color: var(--room-console-muted); margin-top: .4rem; font-size: .9375rem; }
.video-section .media-heading { margin-bottom: .85rem; }
.media-toolbar {
  display: flex;
  align-items: start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: .25rem 1rem;
  padding-bottom: .6rem;
  margin-bottom: .7rem;
  border-bottom: 1px solid var(--room-console-edge);
}
.media-tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3px; padding: 3px; border: 1px solid var(--room-console-edge); background: #1e1923; }
.video-section .media-tabs button { min-height: 44px; padding: .45rem .8rem; font-size: .875rem; color: var(--room-console-muted); background: transparent; border: 1px solid transparent; }
.video-section .media-tabs button[aria-pressed='true'] { color: #361e31; background: var(--room-berry-light); border-color: var(--room-berry-light); font-weight: 750; }
.video-section :is(summary, button):focus-visible { outline: 2px solid var(--room-berry-light); outline-offset: 2px; }
.cinema-mood-bar { min-width: 0; }
@media (min-width: 761px) {
  .cinema-mood-bar { width: min(27rem, 100%); margin-left: auto; }
}
.cinema-mood-bar summary { display: flex; align-items: center; gap: .5rem; width: fit-content; min-height: 44px; padding-inline: .3rem; color: var(--room-console-muted); font-size: .875rem; cursor: pointer; list-style: none; margin-left: auto; }
.cinema-mood-bar summary::-webkit-details-marker { display: none; }
.cinema-mood-bar summary strong { color: var(--room-console-ink); }
.cinema-mood-bar summary::after { content: ''; width: .42rem; height: .42rem; border: solid currentColor; border-width: 0 1px 1px 0; transform: rotate(45deg); margin: -.2rem .2rem 0 .1rem; flex-shrink: 0; }
.cinema-mood-bar[open] summary::after { transform: rotate(225deg); margin-top: .2rem; }
.cinema-mood-panel { padding: .55rem .55rem .2rem; background: var(--room-console); border: 1px solid var(--room-console-edge); color: var(--room-console-muted); }
.cinema-mood-bar summary .mood-preview { width: 54px; }
.cinema-mood-panel { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .25rem .65rem; }
.cinema-mood-choices, .cinema-mood-notice { grid-column: 1/-1; }
.cinema-mood-choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .35rem; }
.cinema-mood-choices .mood-preview { display: block; width: 100%; margin-bottom: .4rem; }
.cinema-mood-choices button, .cinema-dynamic-toggle { min-height: 44px; padding: .35rem .55rem; background: transparent; color: var(--room-console-muted); border: 1px solid var(--room-console-top); font-size: .8125rem; }
.cinema-mood-choices button { padding: .25rem .25rem .45rem; line-height: 1.35; min-width: 0; text-wrap: balance; }
@media (max-width: 760px) {
  .cinema-mood-bar summary { margin-left: 0; }
  .cinema-mood-panel { padding-inline: .35rem; }
  .cinema-mood-choices { gap: .25rem; }
  .cinema-mood-choices button { font-size: clamp(.7rem, 3.3vw, .82rem); padding-inline: .15rem; }
}
.cinema-mood-choices button[aria-pressed='true'] { color: #361e31; background: var(--room-berry-light); border-color: var(--room-berry-light); font-weight: 700; }
.cinema-mood-label, .cinema-mood-notice { margin: .35rem 0; font-size: .8125rem; }
.cinema-dynamic-toggle { border-color: transparent; text-decoration: underline; text-underline-offset: .22em; padding-inline: 0; }
.cinema-dynamic-toggle:disabled { opacity: .8; text-decoration: none; cursor: default; }
.video-section .video-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 9px;
  margin-top: 0;
  padding: clamp(8px, 2.2vw, 24px);
  border: 1px solid var(--room-console-edge);
  border-top-color: var(--room-console-top);
  background: var(--room-console);
}
.video-section .video-layout::before, .video-section .video-layout::after { display: none; }
.video-section .video-stage {
  display: flex;
  width: min(100%, 870px);
  min-height: 0;
  max-height: none;
  aspect-ratio: 16 / 9;
  border: 2px solid var(--screen-edge);
  background: #090a10;
  box-shadow: 0 0 24px var(--screen-glow);
}
.video-section .has-film .video-stage {
  /* Keep the frame outside the measured image, even on the narrowest screen. */
  --film-height: max(290px, 100svh - 485px);
  width: min(100%, calc(var(--film-height) * var(--film-ratio)));
  aspect-ratio: var(--film-ratio);
  align-self: center;
  border: 0;
  outline: 2px solid var(--screen-edge);
}
#video-player { min-width: 0; min-height: 0; object-fit: contain; }
.film-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.video-info .film-actions button { font-size: .84rem; padding-inline: .75rem; }
@media (min-width: 900px) {
  .video-section .video-layout.has-film {
    grid-template-columns: minmax(0, 1fr) minmax(240px, 30%);
    gap: clamp(16px, 3vw, 42px);
  }
  .video-section .has-film .video-stage { --film-height: max(290px, 100svh - 370px); }
  .video-section .has-film .video-info { border-left: 1px solid var(--room-console-edge); padding-left: 1.4rem; }
}
.video-section .video-empty {
  display: flex;
  height: 100%;
  flex-direction:row;
  justify-content:flex-start;
  align-items:center;
  padding:clamp(9px,3.5vw,56px);
  background: linear-gradient(90deg,#100c17eb, #150e1bc4 32%, transparent 63%), url('/assets/bocchi-cover.webp') center / cover;
}
.projection-invite {
  position:relative; z-index:1; display:grid; justify-items:start;
  gap:clamp(7px,1.4vw,20px); text-align:left;
}
.projection-invite > span { color:#fff1de; font:700 clamp(1rem,2.8vw,2.25rem)/1.2 var(--room-serif); }
.projection-invite small { color:#fff1de; font-size:clamp(.69rem,1.3vw,.875rem); }
#choose-video {
  display:flex; align-items:center; gap:.45em;
  font-size:clamp(.78rem,1.5vw,1rem); font-weight:700;
  min-height:44px; padding:.6em .85em; border:0; cursor:pointer;
  background:var(--room-berry-light); color:#351d32;
}
#choose-video:hover { background:#fff1dd; }
.video-section .video-info { min-width:0; overflow-wrap:anywhere; }
@media(max-width:360px) {
  .video-section .video-empty { padding:8px; }
  #choose-video { padding-inline:.5em; }
  .projection-invite small { max-width:8em; line-height:1.45; text-wrap:balance; }

}
.video-section .video-info { width: min(100%, 870px); padding: 0; }
.video-section .video-info h3 { color: #f7e9ed; font-size: clamp(1rem, 2vw, 1.36rem); margin: 6px 0; }
.video-section .video-info > p { color: #e6d4df; font-size: .86rem; margin: 4px 0 9px; }
.video-section .video-info .local-note, .video-section .video-info .video-status { color: #e5c4d5; }
.video-section .video-info .button { min-height: 44px; color: #fff0e4; }
.video-section .video-info .video-status:empty { display: none; }
@media (max-width: 760px) {
  /* Leave scroll room below the short poster so the final anchor can reach the top. */
  .video-section.scene { padding-top: 116px; min-height: calc(100svh + 1rem); }
  .video-section .media-heading h2 { font-size:clamp(1rem,6.5vw,1.8rem); }
  .video-section .media-heading { margin-bottom: .6rem; }
  .media-toolbar > * { width: 100%; }
  .video-section .media-tabs button { padding-inline: .3rem; }
  .media-toolbar { gap: 0; padding-bottom: .12rem; margin-bottom: .65rem; }
}
.video-section .media-panel { overflow-anchor:none; }
.video-section .media-pane.is-current { animation-duration:.16s; }
html[data-motion="reduce"] .video-section .media-pane.is-current { animation:none; }
html[data-motion="reduce"] .video-section :deep(.cinema-mood) { transition: none; }
.video-section.scene { padding-bottom: max(18px, env(safe-area-inset-bottom)); }
.video-section .site-footer { margin-top: 10px; padding-block: 0; border-top: 0; flex-wrap: wrap; gap: 4px 22px; }
.site-footer a { display: inline-flex; align-items: center; min-height: 44px; }
.site-footer .room-entry-link { margin: 0 0 0 auto; }
@media (min-width: 601px) and (max-width: 1379px) {
  .video-section .site-footer { padding-right: 84px; }
}
@media (max-width: 600px) {
  .site-footer .brand { display: none; }
  .site-footer .room-entry-link { margin: 0; }
}
</style>
