<script setup>
import { ref } from 'vue';
import { species } from './reefLayout.js';

const props=defineProps({book:Object});
defineEmits(['observe']);
const pending=ref(''),error=ref(''),busy=ref(false);
function remove(id){
  if(pending.value!==id){pending.value=id;return;}
  props.book.remove(id);
  pending.value='';
}
async function print(){
  busy.value=true;error.value='';
  try{
    const { printSurvey }=await import('./reefPrint.js');
    const url=await printSurvey(props.book.slots);
    const a=document.createElement('a');
    a.href=url;a.download='鲸见湾-海底观测卡.png';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }catch{error.value='观测卡生成失败，请检查照片后再试。';}
  finally{busy.value=false;}
}
</script>
<template>
  <section class="reef-log">
    <div class="log-tools">
      <strong>{{ book.count===4?'全员入镜':'已收录' }}　{{ book.count }} / 4</strong>
      <button class="reef-download" type="button" :disabled="!book.count||busy" @click="print">{{ busy?'印制中…':'下载观测卡 ↓' }}</button>
    </div>
    <p role="status">{{ error||(book.temporary?'本次仅在内存中收集，请及时下载。':'拍照后点「收入图鉴」，只在本机存一张缩略图。') }}</p>
    <div class="log-pages">
      <article v-for="({id,label,ink,hint},i) in species" :key="id" :style="{'--stamp':ink}">
        <button :data-watch="id" type="button" @click="$emit('observe',id)" :aria-label="'去看'+label">
          <img v-if="book.slots[id]" :src="book.slots[id]" :alt="label+'的观测照'">
          <svg v-else viewBox="0 0 180 100" fill="none" aria-hidden="true">
            <path d="M12 31V12H33M147 12H168V31M12 69V88H33M147 88H168V69" stroke="currentColor" opacity=".6"/>
            <g fill="currentColor" fill-rule="evenodd">
              <path v-if="id==='shark'" d="M26 25Q49 41 44 50L78 37L71 20Q89 24 92 34Q151 28 150 49Q144 68 100 65L81 80L85 63L43 55L27 72L34 51ZM126 44a3 3 0 1 0 .1 0M79 47a2 2 0 1 0 .1 0M99 41a2 2 0 1 0 .1 0M94 53a2 2 0 1 0 .1 0M109 48a2 2 0 1 0 .1 0"/>
              <path v-if="id==='ray'" d="M20 57L71 31L79 17L83 26H97L101 17L109 31L160 57Q122 47 95 69L91 70L90 94L89 70Q61 49 20 57Z"/>
              <path v-if="id==='jelly'" d="M56 46Q59 13 90 13Q122 13 124 46Q107 56 91 46Q79 57 56 46Z"/>
              <path v-if="id==='clown'" d="M35 32L60 44Q106 9 144 50Q102 90 60 56L35 69ZM122 43a4 4 0 1 0 .1 0M105 32L94 31Q84 48 94 68L105 68Q94 49 105 32M76 38L69 43V57L76 62Z"/>
            </g>
            <path v-if="id==='jelly'" v-for="x in [65,76,88,99,110]" :key="x" :d="'M'+x+' 44q-8 10 0 19t-3 20'" stroke="currentColor" stroke-width="2"/>
          </svg>
          <span>0{{ i+1 }}　{{ label }} ↗</span>
        </button>
        <p>{{ hint }}</p>
        <button v-if="book.slots[id]" class="log-remove" type="button" :disabled="busy" @click="remove(id)">{{ pending===id?'确认移出图鉴':'取下照片' }}</button>
      </article>
    </div>
  </section>
</template>
<style scoped>
.reef-log{padding:0 18px 20px;color:#f8eacf}
.log-tools{display:flex;align-items:center;justify-content:space-between;gap:5px}
.log-tools strong{font:700 15px/1.35 var(--mono);color:#8df7e4}
.reef-log .reef-download{padding:0 14px;background:#ffd498;color:#102736;font-size:14px}
.reef-log>p{font-size:13px;margin:8px 0 16px}
.log-pages{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.log-pages article{background:#f7f0dd;color:#143451;padding:9px;border-radius:6px;display:flex;flex-direction:column}
.reef-log .log-pages button{color:var(--stamp);background:none;border:0;padding:0;display:block;text-align:left;font-weight:800}
.reef-log svg,.reef-log img{display:block;width:100%;height:auto;aspect-ratio:1.5;object-fit:cover;background:#dbe8e5}
.reef-log .log-pages span{display:block;font-size:16px;margin-top:6px}
.log-pages p{color:#19384b;font-size:13px;line-height:1.58;margin:4px 0 0}
.reef-log .log-pages .log-remove{font-weight:600;font-size:13px;line-height:1.4;margin-top:auto;text-decoration:underline}
@media(max-width:520px){
  .reef-log{padding:0 9px 14px}
  .log-pages{gap:7px}
  .log-pages article{padding:6px}
  .log-tools strong,.reef-log .log-pages span{font-size:14px}
  .reef-log .reef-download{font-size:13px;padding:0 8px}
}
</style>
