<script setup>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import ListeningPrint from './ListeningPrint.vue';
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
        <ListeningPrint :song-id="song.id" />
        <div class="song-heading">
          <p class="listening-caption"><b>{{ song.number }}</b>{{ song.caption }}</p>
          <h4 :id="songCardId(song)+'-title'" lang="ja">{{ song.title }}</h4>
          <p class="listening-focus">这一遍，听听<span>{{ song.focus }}</span></p>
        </div>
        <p class="listening-description">{{ song.text }}</p>
        <div class="song-links">
          <a :href="officialListening" target="_blank" rel="noopener noreferrer"
            :aria-label="`听官方专辑《結束バンド》，含《${song.title}》（新窗口）`">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M2 14v-4a8 8 0 0 1 16 0v4M2 11h4v6H4q-2 0-2-2ZM18 11h-4v6h2q2 0 2-2Z"/>
            </svg>
            听官方专辑 ↗
          </a>
          <RouterLink :to="songNoteLocation(song)" custom v-slot="{ href, navigate }">
            <a class="song-note" :href="href" :aria-label="`读完整听歌札记 · 《${song.title}》`" @click="openNote($event, song, navigate)">读完整听歌札记</a>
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
.listening-grid article {
  display: grid;
  grid-template-columns: clamp(78px, 7vw, 98px) minmax(0, 1fr);
  column-gap: clamp(12px, 1.25vw, 20px);
  align-content: start;
  align-items: center;
  min-width: 0;
  padding: 16px 0 8px;
  border-bottom: 1px solid #89675b71;
}
.listening-caption { display: flex; align-items: center; gap: .5em; font-size: .8125rem; color: var(--room-ink-muted); margin: 0; }
.listening-caption b { background: var(--song-color); color: #302333; padding: 0 .4em; font: 700 .8125rem/1.55 var(--mono); }
.listening-grid h4 { font-size: clamp(1.025rem, 1.45vw, 1.26rem); line-height: 1.35; margin: 4px 0; overflow-wrap: anywhere; }
.listening-focus { font-size: .85rem; line-height: 1.55; margin: 0; }
.listening-focus span { font-weight: 720; background: linear-gradient(transparent 62%, var(--song-color) 62%); }
.listening-description { font-size: calc(.9375rem * var(--reader-scale, 1)); line-height: 1.65; margin: 9px 0 0; text-wrap: pretty; }
.listening-description, .song-links { grid-column: 2; }
.song-links { display: flex; flex-wrap: wrap; column-gap: clamp(15px, 2.2vw, 32px); }
.song-links a, .listening-footer a { display: inline-flex; align-items: center; min-height: 44px; font-size: .875rem; text-decoration: underline; text-underline-offset: 4px; color: var(--room-ink-muted); }
.song-links a:first-child { gap: .4em; font-weight: 700; color: var(--room-berry); text-decoration: none; }
.listening-guide a:hover { color: var(--room-berry); text-decoration: underline; }
.listening-guide a:focus-visible { outline-color: var(--room-berry); }
.listening-footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 14px; margin-top: 4px; }
@media (max-width: 700px) {
  .listening-heading { display: grid; justify-items: start; gap: 0; padding-bottom: 0; }
  .listening-grid { grid-template-columns: minmax(0, 1fr); }
  .listening-grid article { grid-template-columns: clamp(60px, 19vw, 83px) minmax(0, 1fr); gap: 0 10px; }
}
@media (max-width: 1000px) {
  .listening-description, .song-links { grid-column: 1 / -1; }
}
@media (max-width: 355px) {
  .listening-caption, .listening-focus, .song-links a { font-size: .8rem; }
}

.track-index { display:none; }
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
