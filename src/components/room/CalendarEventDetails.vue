<script setup>
import CalendarSymbol from './CalendarSymbol.vue';

defineProps({
  event: { type: Object, required: true },
  following: Boolean,
  past: Boolean,
  inline: Boolean,
});
defineEmits(['follow']);
const portraits = Object.fromEntries(['hitori','kita','nijika','ryo'].map(id =>
  [id + '-birthday', import.meta.env.BASE_URL + 'assets/characters/' + id + '-thumbnail.webp']));
</script>

<template>
  <article class="calendar-event" :data-kind="event.kind">
    <div v-if="!inline" class="event-copy">
      <img v-if="portraits[event.id]" :src="portraits[event.id]" alt="">
      <p class="calendar-event-kind"><time :datetime="event.date">{{ event.date.slice(5).replace('-', ' / ') }}</time>
        <CalendarSymbol :kind="event.kind"/>{{ event.kind }} <span v-if="past">· 已过去</span></p>
      <h4>{{ event.title }}</h4>
      <p>{{ event.description }}</p>
    </div>
    <p v-else>{{ event.description }}</p>
    <div class="resource-actions">
      <button type="button" :aria-pressed="following" @click="$emit('follow')">{{ following ? '已关注 ✓' : '关注这一天 ＋' }}</button>
      <a :href="event.source" target="_blank" rel="noopener noreferrer">官方来源 ↗</a>
    </div>
  </article>
</template>

<style scoped>
.calendar-event { padding: .35rem 0 0; margin: 0; border: 0; border-top: 1px solid #d9c5ad; }
.event-copy { display:flow-root; }
.event-copy img { float:right; width:min(29%,5.7rem); height:5.6rem; margin-left:6px; object-fit:contain; }
.event-copy time { background:#753452; color:#fff7e7; padding:2px 7px; font:600 .82rem/1.5 var(--mono); }
.calendar-event h4 { font-size: 1.0625rem; margin: .3rem 0; line-height: 1.45; overflow-wrap: anywhere; }
.calendar-event p { font-size: .875rem; margin: .12rem 0; line-height:1.5; }
.calendar-event-kind { display: flex; flex-wrap:wrap; align-items: center; gap: .3rem; color: var(--calendar-kind-color); }
.calendar-event-kind .calendar-symbol { width: 1.1875rem; height: 1.1875rem; flex: none; }
.calendar-event .resource-actions { margin: .4rem 0 0; }
</style>
