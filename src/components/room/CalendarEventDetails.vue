<script setup>
import CalendarSymbol from './CalendarSymbol.vue';

defineProps({
  event: { type: Object, required: true },
  following: Boolean,
  past: Boolean,
  inline: Boolean,
});
defineEmits(['follow']);
</script>

<template>
  <article class="calendar-event" :data-kind="event.kind">
    <template v-if="!inline">
      <p class="calendar-event-kind"><CalendarSymbol :kind="event.kind"/>{{ event.kind }} <span v-if="past">· 已过去</span></p>
      <h4>{{ event.title }}</h4>
    </template>
    <p>{{ event.description }}</p>
    <div class="resource-actions">
      <button type="button" :aria-pressed="following" @click="$emit('follow')">{{ following ? '已关注 ✓' : '关注这一天 ＋' }}</button>
      <a :href="event.source" target="_blank" rel="noopener noreferrer">官方来源 ↗</a>
    </div>
  </article>
</template>

<style scoped>
.calendar-event { padding: .55rem 0 0; margin: 0; border: 0; border-top: 1px solid #d9c5ad; }
.calendar-event h4 { font-size: 1.0625rem; margin: .3rem 0; line-height: 1.45; overflow-wrap: anywhere; }
.calendar-event p { font-size: .875rem; margin: .2rem 0; }
.calendar-event-kind { display: flex; align-items: center; gap: .3rem; color: var(--calendar-kind-color); }
.calendar-event-kind .calendar-symbol { width: 1.1875rem; height: 1.1875rem; flex: none; }
.calendar-event .resource-actions { margin: .4rem 0 0; }
</style>
