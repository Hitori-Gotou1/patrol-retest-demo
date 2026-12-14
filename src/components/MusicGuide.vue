<script setup>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { listeningSelections, officialAlbum, officialListening } from '../data/editorial.js';
import { rememberSongCard, songCardId, songNoteLocation } from '../services/listeningNavigation.js';

const route = useRoute();
const cue = ref('');
function findTrack(song) {
  const card = document.getElementById(songCardId(song));
  if (!card) return;
  cue.value = song.id;
  const header = document.querySelector('.site-navigation-header');
  const top = scrollY + card.getBoundingClientRect().top - (header?.getBoundingClientRect().bottom || 0) - 12;
  window.scrollTo({top, behavior:'instant'});
  card.focus({preventScroll:true});
}
function openNote(event, song, navigate) {
  if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    rememberSongCard(song, route);
  }
  return navigate(event);
}
</script>

<template>
  <section class="listening-guide" aria-labelledby="listening-title">
    <div class="listening-heading">
      <div><h3 id="listening-title">从四首歌开始，听见结束乐队。</h3><p>先听喜欢的声音，再慢慢认识合奏。以下为本站原创导听文字。</p></div>
      <a :href="officialListening" target="_blank" rel="noopener noreferrer">去官方平台收听</a>
    </div>
    <div class="track-index" role="group" aria-label="直接找到一首歌">
      <button v-for="song in listeningSelections" :key="song.id" type="button"
        :aria-controls="songCardId(song)" :style="{ '--song-color':song.color }" @click="findTrack(song)">
        <b>{{ song.number }}</b><span lang="ja">{{ song.title }}</span>
      </button>
    </div>
    <div class="listening-grid">
      <article v-for="song in listeningSelections" tabindex="-1" :aria-labelledby="songCardId(song)+'-title'" :class="{'is-cued':cue===song.id}" :id="songCardId(song)" :key="song.id" :style="{ '--song-color': song.color }">
        <div class="listening-number" :aria-label="`导听第 ${song.number} 首`">
          {{ song.number }}
          <svg aria-hidden="true" viewBox="0 0 48 36" stroke="currentColor" fill="none" stroke-width="1.6">
            <path v-if="song.number==='01'" d="M0 24h8l4-10 5 19L24 2l5 26 4-14 4 10h11"/>
            <g v-else-if="song.number==='02'"><circle cx="24" cy="17" r="12"/><ellipse cx="24" cy="17" rx="24" ry="5" transform="rotate(-25 24 17)"/><path d="M5 3v7M1.5 6.5h7"/></g>
            <path v-else-if="song.number==='03'" d="M6 26V10m6 21V5m6 20V11m12 16V9m6 24V3m6 18V15" stroke-width="3"/>
            <g v-else><path d="m4 25 13-15 12 17 14-20"/><circle v-for="[x,y] in [[4,25],[17,10],[29,27],[43,7]]" :key="x" :cx="x" :cy="y" r="2.8" fill="currentColor"/></g>
          </svg>
        </div>
        <div>
          <p class="listening-caption">{{ song.caption }}</p>
          <h4 :id="songCardId(song)+'-title'" lang="ja">{{ song.title }}</h4>
          <p class="listening-focus">这一遍，听听{{ song.focus }}</p>
          <p class="listening-description">{{ song.text }}</p>
          <RouterLink :to="songNoteLocation(song)" custom v-slot="{ href, navigate }">
            <a :href="href" @click="openNote($event, song, navigate)">读完整听歌札记</a>
          </RouterLink>
        </div>
      </article>
    </div>
    <div class="listening-footer">
      <a :href="officialAlbum" target="_blank" rel="noopener noreferrer">曲目资料 · 官方专辑页</a>
      <RouterLink to="/room/ambient">在雨夜 STARRY 坐坐</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.listening-guide {
  padding: clamp(13px, 2.8vw, 34px);
  color: var(--room-ink);
  background: var(--room-paper);
  border: 1px solid var(--room-paper-edge);
}
.listening-heading { display: flex; justify-content: space-between; align-items: center; gap: 14px; padding-bottom: 13px; border-bottom: 1px solid var(--room-paper-edge); }
.listening-heading h3 { font-size: clamp(1.18rem, 2.1vw, 1.85rem); line-height: 1.38; margin: 0; }
.listening-heading p { font-size: .875rem; line-height: 1.55; margin: 6px 0 0; color: var(--room-ink-muted); }
.listening-heading > a { min-height: 44px; display: inline-flex; align-items: center; color: var(--room-ink-muted); font-size: .875rem; text-underline-offset: 4px; flex: none; }
.listening-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: clamp(22px, 4vw, 60px);
}
.listening-grid article { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 12px; min-width: 0; padding: 13px 0 8px; border-bottom: 1px solid #89675b71; }
.listening-number { width: 43px; height: 30px; font: 750 1.12rem/30px var(--mono); text-align: center; background: var(--song-color); color: #302333; }
.listening-caption { font-size: .8125rem; color: var(--room-ink-muted); margin: 0 0 2px; }
.listening-grid h4 { font-size: clamp(1rem, 1.45vw, 1.26rem); line-height: 1.4; margin: 0 0 5px; overflow-wrap: anywhere; }
.listening-focus { font-size: .85rem; font-weight: 720; margin: 0 0 4px; }
.listening-description { font-size: calc(.9375rem * var(--reader-scale, 1)); line-height: 1.55; color: var(--room-ink); margin: 0; }
.listening-grid a, .listening-footer a { display: inline-flex; align-items: center; min-height: 44px; font-size: .875rem; text-decoration: underline; text-underline-offset: 4px; color: var(--room-ink-muted); }
.listening-guide a:focus-visible { outline-color: var(--room-berry); }
.listening-footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 14px; margin-top: 4px; }
@media (max-width: 700px) {
  .listening-heading { display: grid; justify-items: start; gap: 0; padding-bottom: 0; }
  .listening-grid { grid-template-columns: minmax(0, 1fr); }
  .listening-grid article { gap: 9px; }
  .listening-number { width: 34px; }
}

.track-index { display:none; }
.listening-number { height:auto; align-self:start; padding:2px 0 5px; }
.listening-number svg { display:block; width:84%; margin:0 auto; }
.listening-grid article:focus { outline:2px solid var(--room-berry); outline-offset:2px; }
.listening-grid .is-cued:focus-within { background:color-mix(in srgb,var(--song-color) 16%,transparent); }
@media(max-width:700px) {
  .track-index { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:5px; margin:12px 0 4px; }
  .track-index button {
    display:flex; gap:6px; align-items:center; text-align:left; min-height:48px; padding:4px;
    color:var(--room-ink); background:#fff9ec; border:1px solid var(--room-paper-edge);
    font:600 .8rem/1.45 var(--font); overflow-wrap:anywhere; cursor:pointer;
  }
  .track-index span { text-wrap:balance; }
  .track-index b { font:700 .8rem/2 var(--mono); flex:none; min-width:26px; text-align:center; color:#302333; background:var(--song-color); }
  .track-index button:focus-visible { outline:2px solid var(--room-berry); outline-offset:-2px; }
}
</style>
