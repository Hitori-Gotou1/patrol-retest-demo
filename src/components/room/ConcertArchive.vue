<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { concertOptions } from '../../data/playroom.js';
import { downloadStage } from '../../room/exportImage.js';
import ConcertPoster from './ConcertPoster.vue';

const props = defineProps({ records:Array, newest:Number });
const route = useRoute(), router = useRouter();
const dialog = ref(null), print = ref(null), message = ref(''), busy = ref(false);
const current = computed(() => props.records.find(r=>r.serial && String(r.serial)===route.query.poster));
const equipment = id => concertOptions.sound.choices.find(option=>option.id===id)?.label;
let trigger;
function open(record, event) {
  trigger = event.currentTarget;
  router.push({ query:{...route.query,poster:String(record.serial)}, state:{concertPoster:true} });
}
function close() {
  if (history.state?.concertPoster) router.back();
  else {
    const query = {...route.query};
    delete query.poster;
    router.replace({query});
  }
}
async function syncDialog() {
  await nextTick();
  if (!dialog.value) return;
  message.value = '';
  if (current.value && !dialog.value.open) dialog.value.showModal();
  else if (!current.value && dialog.value.open) {
    dialog.value.close();
    trigger?.focus({preventScroll:true});
  }
}
onMounted(syncDialog);
watch(current,syncDialog);
async function reprint() {
  const record = current.value;
  busy.value = true;
  try {
    await downloadStage(print.value.$el, 'starry-'+record.serial+'.png');
    if (current.value===record) message.value='已生成这一场的海报。';
  } catch (error) {
    if (current.value===record) message.value=error.message;
  } finally { busy.value=false; }
}
</script>

<template>
  <div class="concert-history" data-work-archive>
    <h3 class="play-subheading">小小演出档案 · 最近五场</h3>
    <ul>
      <li v-for="(record,index) in records" :key="record.serial || 'old-'+index"
          :class="{fresh:record.serial && record.serial===newest, legacy:!record.serial}">
        <ConcertPoster v-if="record.serial" :result="record" aria-hidden="true"/>
        <div>
          <small v-if="record.serial">第 {{record.serial}} 场 · {{equipment(record.sound)}}</small>
          <small v-else>旧场次仅有成绩</small>
          <strong>{{record.name}}</strong>
          <span>{{record.grade}} · {{record.audience}} 人 · {{record.quality}} 分</span>
          <button v-if="record.serial" type="button" :aria-label="'查看第 '+record.serial+' 场海报'" @click="open(record,$event)">查看海报 ↗</button>
        </div>
      </li>
    </ul>
    <dialog ref="dialog" aria-label="散场海报" @cancel.prevent="close">
      <template v-if="current">
        <ConcertPoster ref="print" :result="current"/>
        <div class="room-actions">
          <button type="button" autofocus @click="close">关闭</button>
          <button type="button" :disabled="busy" @click="reprint">另存海报 PNG ↓</button>
        </div>
        <div role="status">{{message}}</div>
      </template>
    </dialog>
  </div>
</template>

<style scoped>
.concert-history ul { display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:12px;list-style:none;padding:0 }
.concert-history li { display:grid;grid-template-columns:clamp(76px,21vw,108px) 1fr;gap:12px;align-items:center;padding:10px;border:1px solid #c6ab92;background:#fff9ed;color:#553f48;font-size:13px;overflow-wrap:anywhere }
.concert-history .legacy {grid-template-columns:1fr}
li svg { display:block;width:100%;height:auto;box-shadow:0 2px 5px #56313640 }
li small {color:#85445c;font-size:12px}
li strong {display:block;margin-block:4px;font-size:16px}
.concert-history li button { display:block;min-height:44px;width:100%;margin-top:6px;text-align:left;background:transparent;color:#763149;border:0;border-top:1px dashed #c8ab95 }
dialog {background:#28212e;color:#fff9ed;border:1px solid #e5b8b7;padding:12px;max-width:96vw;margin:auto}
dialog::backdrop {background:#1a1426cb}
dialog svg {display:block;width:min(84vw,55dvh,520px);height:auto;margin:auto}
dialog .room-actions {justify-content:center;margin:10px 0 0}
dialog [role=status] {font-size:13px}
@media(prefers-reduced-motion:no-preference){
  html[data-motion=normal] .fresh, html[data-motion=normal] dialog[open] {animation:reveal .14s ease-out}
}
@keyframes reveal { from {opacity:.3} }
</style>
