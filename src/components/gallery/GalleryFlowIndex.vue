<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps({ items: { type: Array, required: true } });
defineEmits(['open']);
const list = ref(null), first = ref(1), last = ref(0);
const rows = 3;
const label = n => String(n).padStart(2, '0');
let observer;

// Index by column so swipes, arrow buttons and tabbing all update the same range.
function measure() {
  const el = list.value;
  const width = el?.firstElementChild?.getBoundingClientRect().width;
  if (!width || !el.clientWidth) return;
  first.value = Math.round(el.scrollLeft / width) * rows + 1;
  last.value = Math.min(props.items.length, first.value + Math.round(el.clientWidth / width) * rows - 1);
}
// Returning from an off-screen print focuses its index button with preventScroll.
function reveal(event) {
  const el = list.value;
  const bounds = el.getBoundingClientRect();
  const target = event.target.getBoundingClientRect();
  if (target.left < bounds.left || target.right > bounds.right) {
    el.scrollBy({ left: target.left - bounds.left, behavior: 'instant' });
    measure();
  }
}
function turn(direction) {
  list.value.scrollBy({ left: direction * list.value.clientWidth, behavior: 'instant' });
  measure();
}
watch(() => props.items, (items, old) => {
  // Preserve the page while appending more results, restart for a different search.
  if (!old.every((item, index) => items[index]?.id === item.id)) list.value.scrollLeft = 0;
  measure();
}, { flush: 'post' });
onMounted(() => {
  observer = new ResizeObserver(measure);
  observer.observe(list.value);
  measure();
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div class="flow-index" :style="{ '--index-rows': rows }">
    <div class="flow-index-header">
      <h3 id="flow-index-title">作品目录</h3>
      <b aria-live="polite" aria-atomic="true">{{ label(first) }}–{{ label(last) }} / {{ label(items.length) }}</b>
      <button type="button" class="flow-index-prev" aria-label="上一组作品" aria-controls="flow-index-entries"
        :aria-disabled="first <= 1" @click="first > 1 && turn(-1)">←</button>
      <button type="button" class="flow-index-next" aria-label="下一组作品" aria-controls="flow-index-entries"
        :aria-disabled="last >= items.length" @click="last < items.length && turn(1)">→</button>
    </div>
    <div ref="list" class="gallery-flow-access flow-index-entries" id="flow-index-entries"
      role="group" aria-labelledby="flow-index-title" @scroll.passive="measure" @focusin="reveal">
      <button v-for="(item, index) in items" :key="item.id" type="button"
        :data-preview-id="item.id" :aria-label="item.title" :title="item.title" @click="$emit('open', item, $event)">
        <slot name="thumbnail" :item="item" />
        <span><small>{{ label(index + 1) }}</small><strong>{{ item.title }}</strong></span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.flow-index { container-type: inline-size; color: #503948; margin-block: .65rem; }
.flow-index-header { display:flex; align-items:center; gap:6px; border-block:1px solid #b99782; padding-block:4px; }
.flow-index-header h3 { margin:0 auto 0 0; font:700 1.15rem var(--room-serif); }
.flow-index-header b { color:#77495b; font:600 .85rem var(--mono); margin-right:.42rem; }
.flow-index-header button {
  width:44px; height:44px; border:1px solid #ac8d77; color:inherit; background:#fff9ed; font-size:1.15rem;
}
.flow-index-header button[aria-disabled="true"] { background:transparent; opacity:.48; cursor:default; }
.flow-index-header button[aria-disabled="false"]:hover { background:#ecd9cf; }
.flow-index .flow-index-entries {
  --cols:4;
  display:grid; grid-auto-flow:column; grid-template-rows:repeat(var(--index-rows), 1fr);
  grid-auto-columns:calc(100% / var(--cols)); align-items:stretch; gap:0; padding:0;
  overflow:auto hidden; scroll-snap-type:x mandatory; overscroll-behavior-inline:contain;
  scrollbar-width:thin; scrollbar-color:#aa816b transparent;
}
.flow-index .flow-index-entries button {
  display:grid; align-items:center; text-align:left; grid-template-columns:30% minmax(0,1fr); gap:10px;
  min-width:0; color:inherit; padding:10px; border:0; border-bottom:1px dashed #cbb19b; scroll-snap-align:start;
  background:#fffaf1b3; font-size:calc(.94rem * var(--reader-scale,1)); line-height:1.4;
}
.flow-index-entries button:nth-child(6n+4),.flow-index-entries button:nth-child(6n+5),.flow-index-entries button:nth-child(6n+6) { background:#eee1d25c; }
.flow-index .flow-index-entries button:is(:hover,:focus-visible) { background:#f5dce1; }
.flow-index button:focus-visible { outline:2px solid var(--room-berry); outline-offset:-2px; }
.flow-index-entries :deep(img) {
  width:100%; height:72px; object-fit:contain; background:#e8dfd2; border:2px solid #fffdf8;
  box-shadow:0 1px 3px #68464144;
}
.flow-index .flow-index-entries button span { margin:0; }
.flow-index-entries small { color:#96556b; font:600 .8rem var(--mono); display:block; margin-bottom:2px; }
.flow-index-entries strong {
  font-weight:600; text-wrap:balance; overflow-wrap:anywhere;
  display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden;
}
@container (width < 58rem) {
  .flow-index .flow-index-entries { --cols:3; }
}
@container (width < 39rem) {
  .flow-index .flow-index-entries { --cols:2; }
  .flow-index .flow-index-entries button { gap:7px; padding:8px 5px; font-size:calc(.81rem * var(--reader-scale,1)); }
  .flow-index-entries :deep(img) { height:55px; }
  .flow-index-entries small { font-size:.73rem; }
}
@container (width < 20rem) {
  .flow-index-header { gap:3px; }
  .flow-index-header b { font-size:.72rem; }
  .flow-index-header h3 { font-size:1rem; }
}
</style>
