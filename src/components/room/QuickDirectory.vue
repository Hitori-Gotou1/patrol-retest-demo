<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { activityCatalog, activityGroups } from '../../data/activityCatalog.js';
import { useLocalMotion } from '../../composables/useLocalMotion.js';

const props = defineProps({ open: Boolean, active: Object, trigger: HTMLElement });
const emit = defineEmits(['close']);
const panel = ref(null);
const group = ref('');
const motion = useLocalMotion();
const groups = activityGroups.map(item => ({
  ...item, cards: activityCatalog.filter(card => card.group === item.id)
}));
const current = computed(() => props.active?.id);

function place() {
  if (!props.open || !props.trigger) return;
  const nav = props.trigger.parentElement.getBoundingClientRect();
  const space = innerHeight - nav.bottom - 10;
  const above = space < 158 && nav.top > space;
  const height = above ? nav.top - 10 : space;
  Object.assign(panel.value.style, {
    width: Math.min(nav.width, 520) + 'px',
    right: (innerWidth - nav.right) + 'px',
    top: above ? 'auto' : (nav.bottom + 3) + 'px',
    bottom: above ? (innerHeight - nav.top + 3) + 'px' : 'auto'
  });
  panel.value.style.setProperty('--space', Math.max(158, height) + 'px');
}
function close(restore = true) {
  emit('close');
  if (restore) props.trigger?.focus({ preventScroll:true });
}
function outside(event) {
  if (panel.value.contains(event.target) || props.trigger.contains(event.target)) return;
  if (event.type === 'focusin') { close(false); return; }
  // Keep both the initial press and its resulting click away from the editor.
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.type === 'click') close();
}
function escape(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopImmediatePropagation();
    close();
  }
}
function listen(enabled) {
  const action = enabled ? 'addEventListener' : 'removeEventListener';
  for (const type of ['pointerdown', 'click', 'focusin']) document[action](type, outside, true);
  document[action]('keydown', escape, true);
  window[action]('resize', place);
  window[action]('scroll', place);
}
async function choose(id) {
  group.value = id;
  motion.clear();
  await nextTick();
  if (!props.open || id !== group.value) return;
  const list = panel.value.querySelector('.quick-list:not([hidden])');
  list.scrollTop = 0;
  motion.play(list, [{opacity:.5}, {opacity:1}], 130);
}
watch(() => props.open, open => {
  listen(open);
  motion.clear();
  if (!open) return;
  place();
  group.value = props.active?.group || groups[0].id;
  nextTick(() => {
    const list = panel.value?.querySelector('.quick-list:not([hidden])');
    if (!list || !props.open) return;
    list.scrollTop = 0;
    const active = list.querySelector('[aria-current]');
    if (active) list.scrollTop = Math.max(0, active.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom);
    panel.value.querySelector('[aria-pressed=true]')?.focus({ preventScroll:true });
  });
}, { flush:'post' });
onBeforeUnmount(() => listen(false));
</script>
<template>
  <Teleport to="body">
    <div ref="panel" id="room-directory" class="quick-directory" :inert="!open" :aria-hidden="!open">
      <div class="quick-paper">
        <div class="quick-groups" role="group" aria-label="玩法分组">
          <button v-for="item in groups" :key="item.id" type="button" :aria-pressed="group === item.id"
            @click="choose(item.id)">{{ item.title }}</button>
        </div>
        <nav v-for="item in groups" :key="item.id" class="quick-list" :hidden="group !== item.id" :aria-label="item.title">
          <RouterLink v-for="card in item.cards" :key="card.id" :to="card.path"
            :aria-current="card.id === current ? 'page' : undefined" @click="close(card.id === current)">{{ card.short }}</RouterLink>
        </nav>
        <button class="quick-close" type="button" @click="close()">收起目录 ↑</button>
      </div>
    </div>
  </Teleport>
</template>
<style scoped>
.quick-directory { position:fixed; z-index:1001; max-height:100dvh; color:#fff1df; overflow:hidden;
  box-shadow:0 6px 16px #1c101f44; opacity:1; transform:none;
  transition:transform 180ms cubic-bezier(.2,.75,.25,1), opacity 135ms; }
.quick-directory[aria-hidden=true] { pointer-events:none; opacity:0; transform:translateY(-8px); max-height:0; transition:transform 140ms,opacity 140ms,max-height 0s 140ms; }
.quick-directory[aria-hidden=true] .quick-paper { visibility:hidden; transition:visibility 0s 140ms; }
.quick-paper { background:#392638; border:1px solid #a97d93; padding:6px;
  display:flex; flex-direction:column; max-height:min(var(--space),26rem); }
.quick-directory :is(button,a) { display:grid; place-items:center; padding:4px; color:inherit; font:inherit;
  line-height:1.4; min-height:44px; text-wrap:balance; overflow-wrap:anywhere; text-align:center;
  background:transparent; cursor:pointer; border:0; text-decoration:none; }
.quick-directory :focus-visible { outline:2px solid #f3c966; outline-offset:-2px; }
.quick-groups,.quick-list:not([hidden]) { display:grid; gap:3px; }
.quick-groups { grid-template-columns:repeat(4,minmax(0,1fr)); font-size:.8rem; flex:none; }
.quick-groups [aria-pressed=true] { color:#4b263b; background:#f6e4ce; font-weight:bold; }
.quick-list { margin-top:5px; overflow:auto; overscroll-behavior:contain; grid-template-columns:repeat(3,minmax(0,1fr)); font-size:.84rem; }
.quick-list a { background:#523849; }
.quick-list [aria-current] { color:#ffccdc; font-weight:bold; }
.quick-list [aria-current]::before { content:''; position:absolute; width:6px; height:6px; border-radius:50%; background:#ff9bc4; left:5px; }
.quick-list [aria-current] { position:relative; padding-inline:13px; }
.quick-directory .quick-close { color:#efc2d5; font-size:.8rem; flex:none; }
.quick-directory :is(a,button):hover { text-decoration:underline; }
@media(max-width:760px) {
  .quick-paper { max-height:min(var(--space), 19rem); }
  .quick-groups { font-size:.75rem; }
}
@media(max-width:355px) {
  .quick-paper { max-height:min(var(--space), 16rem); }
  .quick-list { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
</style>
