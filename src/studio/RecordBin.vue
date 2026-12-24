<script setup>
import { computed, ref } from 'vue';

const props=defineProps({records:Array,initial:Number,active:Number,canPlay:Boolean});
const emit=defineEmits(['listen','take','mixer','mount']);
const selected=ref(props.initial);
const record=computed(()=>props.records[selected.value]);
const playing=computed(()=>selected.value===props.active);
const pitch=['·','G','A','B','D','E'];
function choose(i){
  if(i===selected.value)return;
  emit('listen',-1);
  selected.value=i;
}
</script>

<template>
  <section class="record-bin" :style="{'--label':record.color}">
    <div :key="selected" class="record-print" aria-hidden="true">
      <div class="record-vinyl">
        <div class="record-grooves" :class="{spinning:playing}">
          <b>B-SIDE<small>BS • 0{{ selected+1 }}</small></b>
        </div>
      </div>
      <div class="record-sleeve">
        <img :src="record.cover" alt="" draggable="false">
      </div>
    </div>
    <div class="record-tools">
      <div class="record-options" role="group" aria-label="挑选黑胶唱片">
        <button v-for="(item,i) in records" :key="i" type="button" class="record-select" :aria-pressed="selected===i"
          :style="{'--label':item.color}" @click="choose(i)">
          <small aria-hidden="true">BS — 0{{ i+1 }}</small>{{ item.title }}
        </button>
      </div>
      <div class="record-score">
        <strong>{{ record.title }}</strong>
        <small aria-live="polite">{{ playing?'正在试听':'八拍旋律' }} · 4 秒</small>
        <div class="record-notes" :class="{playing}">
          <span v-for="(note,i) in record.notes" :key="i" :class="{rest:!note}" :style="{'--beat':i,'--note':note}">{{ pitch[note] }}</span>
        </div>
      </div>
      <div class="record-actions">
        <button v-if="canPlay" type="button" class="record-listen" :aria-pressed="playing" @click="emit('listen',selected)">
          {{ playing?'■ 停止':'▶ 试听' }}
        </button>
        <button v-else type="button" class="record-mixer" @click="emit('mixer')">去调音台开声</button>
        <button type="button" class="record-take" @click="emit('take',selected)">用这张写八拍 ↗</button>
      </div>
      <button type="button" class="record-mount" @click="emit('mount',selected)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="13" r="8"/><circle cx="10" cy="13" r="2"/><path d="M21 3v10l-5 5M5 13q0-2 2-4"/></svg>
        放到唱机上 <span>↗</span>
      </button>
    </div>
  </section>
</template>

<style>
.studio-sheet[data-panel=records]{width:min(454px,94vw);max-height:96dvh}
.studio-sheet[data-panel=records]>div{
  border-top-color:#ff94ae;
  background:radial-gradient(ellipse at 20% 35%,#5b3347,transparent 58%),#251d30
}
.record-bin{display:grid;align-items:center;gap:17px;margin-top:17px}
.record-print{
  position:relative;width:min(96%,53dvh);aspect-ratio:1.64;justify-self:center;
  filter:drop-shadow(2px 7px 4px #12081773)
}
.record-sleeve,.record-vinyl{position:absolute;height:100%;aspect-ratio:1}
.record-sleeve{
  transform:rotate(-3deg);border:1px solid #ffd09c90;border-radius:2px;
  box-shadow:2px 2px #ac8673,5px 3px 7px #10081161
}
.record-sleeve img{display:block;height:100%;width:100%}
.record-sleeve::after{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(#24082232 .45px,transparent .75px) 0 0 / 2px 2px,linear-gradient(112deg,#fff1ce1e,transparent 42%);
  box-shadow:inset 0 0 0 1px #fff2d330,inset 2px 0 #ffebcf30
}
.record-vinyl{
  top:2%;right:0;height:96%;border-radius:50%;border:1px solid #69536a;
  background:repeating-conic-gradient(from 22deg,#161222 0deg 13deg,#54405b 36deg,#a7758d 40deg,#a7c3d6 44deg,#3d3656 52deg,#080812 70deg 108deg,#30223a 150deg,#161222 180deg);
  box-shadow:inset 0 0 0 4px #141119;
}
.record-grooves{
  position:absolute;inset:4px;border-radius:50%;display:grid;place-items:center;
  background:repeating-radial-gradient(circle closest-side,#0403138c,#110e1c9c 1px,#fff6bb25 1.4px,transparent 2.2px),
    radial-gradient(circle closest-side,#0b0916 44%,transparent 45% 64%,#14111eac 65%,transparent 67% 85%,#171023 86%,transparent 88%)
}
.record-grooves b{
  position:relative;display:grid;place-content:space-around;text-align:center;border-radius:50%;width:38%;aspect-ratio:1;
  color:#24162e;background:var(--label);font:900 italic clamp(10px,2vw,15px)/1 Arial,sans-serif
}
.record-grooves b::after{content:"";position:absolute;top:45%;left:45%;width:10%;height:10%;border-radius:50%;background:#191325;box-shadow:0 0 0 2px #fff9df65}
.record-grooves small{font:700 9px monospace}
.record-tools{min-width:0;display:grid;gap:16px}
.record-options,.record-actions{display:grid;gap:6px;grid-template-columns:repeat(3,minmax(0,1fr))}
.record-bin .record-select{
  flex-direction:column;gap:2px;padding:6px 2px;min-height:54px;
  font-size:13px;font-weight:600;background:#1a1424c4;line-height:1.45
}
.record-select small{font:700 11px monospace;color:var(--label);letter-spacing:1px}
.record-bin .record-select[aria-pressed=true]{background:var(--label);border-color:var(--label);color:#21162b}
.record-select[aria-pressed=true] small{color:inherit}
.record-score{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;row-gap:8px}
.record-score strong{font-size:19px;letter-spacing:1px}
.record-score small{color:#f2d5ce;font-size:12px}
.record-notes{display:flex;width:100%;gap:4px}
.record-notes span{
  flex:1;position:relative;text-align:center;border-bottom:1px solid #fff0d54d;
  padding:20px 0 5px;font:600 12px monospace;color:#eedcde
}
.record-notes span:nth-child(4){margin-right:6px}
.record-notes span::before{
  content:"";position:absolute;inset:auto 7% calc(55% + var(--note)*2.4px);
  height:4px;border-radius:1px;background:var(--label)
}
.record-notes span.rest::before{opacity:.24}
.record-actions{grid-template-columns:1fr 1.24fr}
.record-bin .record-actions button{padding:0 4px;font-weight:700}
.record-bin .record-mount{border-color:var(--label);color:var(--label);font-weight:700;gap:10px}
.record-bin .record-mount span{font-weight:500}
.record-bin .record-take{background:#ffefd0;color:#2f1c2e}
.record-bin .record-listen[aria-pressed=true]{color:var(--label);border-color:var(--label)}
@keyframes bs-pull{from{transform:translateX(-79%)}}
@keyframes bs-turn{to{transform:rotate(360deg)}}
@keyframes bs-note{0%,88%{color:#221328;background:var(--label)}}
@media(prefers-reduced-motion:no-preference){
  :root:not([data-motion=reduce]) .record-vinyl{animation:bs-pull .38s cubic-bezier(.24,.68,.24,1)}
  :root:not([data-motion=reduce]) .record-grooves{animation:bs-turn 1.8s linear infinite paused}
  :root:not([data-motion=reduce]) .record-grooves.spinning{animation-play-state:running}
  :root:not([data-motion=reduce]) .record-notes.playing span{animation:bs-note .5s linear calc(var(--beat)*.5s)}
}
@media(max-width:390px),(max-height:610px){
  .studio-sheet[data-panel=records]>div{padding:7px 12px 12px}
  .studio-sheet[data-panel=records] h2{font-size:1.12rem}
  .record-tools,.record-bin{gap:11px}
  .record-bin .record-select{font-size:12px;min-height:48px}
  .record-bin .record-actions button{font-size:13px}
  .record-score strong{font-size:17px}
}
@media(min-width:735px),(min-width:520px) and (max-height:610px){
  .studio-sheet[data-panel=records]{width:min(816px,96vw)}
  .record-bin{grid-template-columns:1.07fr 1fr;gap:22px;margin:14px 0 5px}
}
@media(min-width:520px) and (max-height:610px){
  .studio-sheet[data-panel=records]{width:min(735px,97vw);max-height:98dvh}
  .studio-sheet[data-panel=records]>div{padding:3px 10px 10px}
  .studio-sheet[data-panel=records] h2{font-size:1rem}
  .record-bin{grid-template-columns:1fr 1.15fr;gap:11px;margin:4px 0 0}
  .record-print{width:min(93%,92dvh)}
  .record-score{row-gap:1px}
  .record-tools{gap:6px}
  .record-notes span{padding:15px 0 2px}
  .record-bin .record-mount{min-height:40px}
  .record-options,.record-actions{gap:3px}
}
</style>
