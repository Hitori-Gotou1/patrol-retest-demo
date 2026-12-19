<script setup>
import { computed,nextTick,ref,watch } from 'vue';
import { useRoute } from 'vue-router';
import { cast } from '../data/playroom.js';
import { useCompanion } from '../composables/useCompanion.js';
import CompanionControls from './CompanionControls.vue';
const {state}=useCompanion(),route=useRoute(),open=ref(false),launcher=ref(null),closer=ref(null);
const person=computed(()=>cast.find(c=>c.id===state.value.member));
const asset=path=>`${import.meta.env.BASE_URL}${path}`;
const onHome = computed(() => route.path === '/');
const foldLabel = computed(() => state.value.compact ? '展开小伙伴' : '收成小按钮');
const noteStyle = computed(() => onHome.value && open.value ? {
  '--note-color': person.value.color,
  '--note-art': `url("${asset(person.value.image)}")`
} : undefined);
watch(() => onHome.value ? route.fullPath : route.path, () => { open.value = false; });
// The home chapters also change on a manual scroll, without a new URL.
watch(open, (visible, _, cleanup) => {
  if (!visible || !onHome.value) return;
  const chapter = document.body.dataset.activeScene;
  const observer = new MutationObserver(() => {
    if (document.body.dataset.activeScene !== chapter) open.value = false;
  });
  function dismissOutside(event) {
    if (!launcher.value?.parentElement?.contains(event.target)) open.value = false;
  }
  observer.observe(document.body, { attributes:true, attributeFilter:['data-active-scene'] });
  document.addEventListener('pointerdown', dismissOutside);
  cleanup(() => {
    observer.disconnect();
    document.removeEventListener('pointerdown', dismissOutside);
  });
});
async function toggle(){open.value=!open.value;if(open.value){await nextTick();closer.value?.focus();}}
function close(){open.value=false;nextTick(()=>launcher.value?.focus());}
</script>
<template>
  <aside v-if="state.enabled && !['/manage-gallery','/settings/device'].includes(route.path)" class="room-companion" :class="{'is-compact':state.compact,'in-room':route.path.startsWith('/room')}" aria-label="小屋常驻伙伴" @keydown.esc.stop.prevent="close">
    <section v-if="open" id="buddy-dialog" class="buddy-dialog" :class="{ 'home-note':onHome }"
      :style="noteStyle" role="dialog" aria-labelledby="buddy-dialog-title">
      <header>
        <span><small>{{ onHome ? '小屋伙伴　/　KESSOKU BAND' : 'HITORI ROOM / LITTLE COMPANY' }}</small>
          <strong id="buddy-dialog-title">{{ person.name }}，在这里。</strong>
        </span>
        <button v-if="onHome" type="button" class="buddy-fold" @click="state.compact=!state.compact">{{ foldLabel }}</button>
        <button ref="closer" type="button" aria-label="关闭伙伴面板" @click="close">×</button>
      </header>
      <CompanionControls compact/>
      <button v-if="!onHome" type="button" class="buddy-fold" @click="state.compact=!state.compact">{{ foldLabel }}</button>
    </section>
    <button id="buddy-launcher" ref="launcher" type="button" class="buddy-launcher" :aria-expanded="open" aria-controls="buddy-dialog" :aria-label="`打开小屋伙伴：${person.name}`" @click="toggle"><img v-if="!state.compact" :src="asset(person.thumbnail || person.image)" alt="" width="62" height="68"><span>{{state.compact?'✿ 伙伴':'小屋伙伴'}}</span></button>
  </aside>
</template>
<style scoped>.room-companion{position:fixed;right:18px;bottom:16px;z-index:45;width:82px;font-family:inherit}.buddy-launcher{border:0;background:transparent;padding:0;display:flex;flex-direction:column;align-items:center;width:100%;min-height:44px;color:#f7e9ef;font:11px inherit;cursor:pointer;filter:drop-shadow(0 3px 5px #26152b33)}.buddy-launcher img{width:62px;height:68px;object-fit:contain}.buddy-launcher span{background:#684d64;color:#fff4e9;padding:7px 11px;border:1px solid #b190a5;border-radius:24px;font-size:10px;line-height:1.4}.buddy-dialog{position:absolute;width:min(350px,calc(100vw - 32px));right:0;bottom:110px;max-height:min(650px,calc(100dvh - 170px));overflow:auto;background:#fff8ed;border:1px solid #bda2b0;box-shadow:0 15px 60px #17101c44;padding:18px;box-sizing:border-box}.buddy-dialog header{display:flex;justify-content:space-between;align-items:start;gap:12px;margin-bottom:18px}.buddy-dialog header small{display:block;font:8px monospace;letter-spacing:1px;color:#9a788c;margin-bottom:7px}.buddy-dialog header strong{font-size:17px;color:#5c4357}.buddy-dialog header button{background:transparent;border:1px solid #c6adb7;min-width:44px;min-height:44px;font-size:24px;color:#77516a;cursor:pointer}.buddy-fold{background:transparent;border:0;padding:9px 0;color:#916a81;font:11px inherit;min-height:44px;text-decoration:underline;cursor:pointer}.is-compact .buddy-dialog{bottom:58px}.room-companion :focus-visible{outline:2px solid #b789a4;outline-offset:4px}@media(max-width:600px){.room-companion{right:10px;top:108px;bottom:auto;width:60px}.buddy-launcher img{width:36px;height:39px}.buddy-launcher span{font-size:9px;padding:7px 9px}.buddy-dialog,.is-compact .buddy-dialog{top:77px;bottom:auto;padding:14px;max-height:calc(100dvh - 200px)}.is-compact .buddy-dialog{top:50px}}@media(prefers-reduced-motion:reduce){.room-companion *{animation:none!important;transition:none!important}}
@media(max-width:600px){.room-companion.in-room{top:auto;bottom:14px}.in-room .buddy-dialog{top:auto;bottom:88px;max-height:calc(100dvh - 200px)}.in-room.is-compact .buddy-dialog{top:auto;bottom:50px}}
@media(max-width:600px){.in-room .buddy-launcher img{display:none}.room-companion.in-room{width:74px;bottom:calc(12px + env(safe-area-inset-bottom))}.in-room .buddy-launcher{min-height:44px}.in-room .buddy-launcher span{font-size:11px;padding:11px 12px}.in-room .buddy-dialog,.in-room.is-compact .buddy-dialog{bottom:58px}}
@media(max-width:760px){:global(body:has(main input:not([type=checkbox]):not([type=radio]):focus,main textarea:focus,main select:focus,.editor-workspace.is-fullscreen) .room-companion){visibility:hidden;pointer-events:none}}
@media(max-width:760px){:global(body:has(main .editor-workspace) .room-companion){display:none}}
/* Only the floating note on the home page uses the illustrated layout. */
.buddy-dialog.home-note {
  --tint:color-mix(in srgb,var(--note-color) 26%,#fffaf2);
  --ink:#382b42;
  width:min(378px,calc(100vw - 24px)); padding:0; overscroll-behavior:contain;
  background:#fffaf2; color:var(--ink); border:1px solid #7c5c73;
  box-shadow:0 10px 42px #17101c50,0 4px 0 var(--note-color);
}
.home-note header {
  position:sticky; top:0; z-index:1; align-items:center;
  padding:9px 14px; margin:0; background:var(--tint); border-bottom:1px solid #42334b42;
}
.home-note header small { color:#605064; font-size:.64rem; letter-spacing:.1em; margin:0 0 3px; }
.home-note header strong { font:700 1.18rem/1.3 var(--room-serif); color:var(--ink); }
.home-note header button { color:var(--ink); background:#fffaf2; border-color:#4a364a55; }
.home-note :deep(.buddy-controls) { padding:12px 14px 0; color:var(--ink); }
.home-note :deep(.buddy-members button) {
  font-size:.72rem; padding:3px 0; gap:2px; border-color:transparent;
  color:var(--ink); background:transparent;
}
.home-note :deep(.buddy-members [aria-pressed=true]) {
  background:var(--tint); border-color:#58425b; box-shadow:inset 0 -3px var(--note-color); font-weight:700;
}
.home-note :deep(.buddy-reply) {
  position:relative; display:flex; align-items:center; min-height:108px; margin:12px 0 10px;
  background:var(--tint); border:0; padding:10px 14px 10px 116px;
  font-size:.91rem; text-wrap:balance; line-height:1.6; color:var(--ink);
}
.home-note :deep(.buddy-reply)::before {
  content:""; position:absolute; inset:3px auto 0 3px; width:109px;
  background:var(--note-art) center bottom / contain no-repeat;
}
.home-note :deep(.buddy-meters label) { color:#624858; font-size:.77rem; }
.home-note :deep(.buddy-meters meter) { height:16px; }
.home-note :deep(.buddy-meters meter::-webkit-meter-bar) { background:#e7ded5; border:0; }
.home-note :deep(.buddy-meters meter::-webkit-meter-optimum-value) { background:color-mix(in srgb,var(--note-color) 68%,#45223e); }
.home-note :deep(.buddy-actions), .home-note :deep(.buddy-gifts) {
  display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; margin:10px 0;
}
.home-note :deep(.buddy-actions > *), .home-note :deep(.buddy-gifts button) {
  color:var(--ink); justify-content:center; padding:5px 1px; font-size:.78rem;
}
.home-note :deep(.buddy-actions button:first-child) { background:#503751; color:#fff8ec; }
.home-note :deep(.buddy-actions > a) { padding-inline:0; }
.home-note :deep(h3) { font-size:.82rem; border-top:1px dashed #b99ba5; padding-top:10px; margin:0; }
.home-note :deep(.buddy-gifts button) { background:var(--tint); border-color:transparent; }
.home-note :deep(.buddy-gifts span) { font-size:1rem; color:var(--ink); }
.home-note :deep(.buddy-desk-link) { font-size:.8rem; }
.home-note :deep(.buddy-note) { margin:4px 0 0; padding-bottom:12px; color:#6d5665; font-size:.7rem; }
.home-note .buddy-fold { margin-inline:auto 6px; padding:4px; font-size:.75rem; color:#49314a; border:0; background:transparent; white-space:nowrap; }
@media(max-width:760px) {
  .buddy-dialog.home-note { max-height:calc(100dvh - 190px - env(safe-area-inset-bottom)); }
}
@media(max-width:365px) {
  .home-note header { padding-inline:8px; }
  .home-note header strong { font-size:1rem; }
  .home-note header small { letter-spacing:normal; font-size:.56rem; }
  .home-note :deep(.buddy-controls) { padding-inline:9px; }
  .home-note :deep(.buddy-reply) { padding-left:98px; }
  .home-note :deep(.buddy-reply)::before { width:91px; }
  .home-note :deep(.buddy-gifts button) { font-size:.72rem; }
  .home-note :deep(.buddy-gifts span) { display:none; }
}
</style>
