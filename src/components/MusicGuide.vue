<script setup>
import { useRoute } from 'vue-router';
import { listeningSelections, officialAlbum, officialListening } from '../data/editorial.js';
import { rememberSongCard, songCardId, songNoteLocation } from '../services/listeningNavigation.js';

const route = useRoute();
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
    <div class="listening-grid">
      <article v-for="song in listeningSelections" :id="songCardId(song)" :key="song.id" :style="{ '--song-color': song.color }">
        <div class="listening-number" :aria-label="`导听第 ${song.number} 首`">{{ song.number }}</div>
        <div>
          <p class="listening-caption">{{ song.caption }}</p>
          <h4>{{ song.title }}</h4>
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
</style>
