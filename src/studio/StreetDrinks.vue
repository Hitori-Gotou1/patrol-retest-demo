<script setup>
import { ref } from 'vue';
import { dishes, seats } from './sobaMenu.js';
import { drinks, drawLabel } from './streetDrinks.js';

const props=defineProps({order:Object,drink:{type:Number,default:-1}});
const emit=defineEmits(['pick','back']);
const selected=ref(props.drink);
const vCan={
  mounted(canvas,{value}){
    const c=canvas.getContext('2d');
    c.translate(-35,0);
    drawLabel(c,value);
  }
};
</script>

<template>
  <div class="soda-rack">
    <div v-if="order" class="soda-order">
      <button type="button" @click="emit('back')">‹ 返回食券</button>
      <span>{{ seats[order.seat] }} · {{ dishes[order.dish].name }}</span>
    </div>
    <div class="soda-options" role="group" aria-label="选择汽水口味">
      <button v-for="(item,i) in drinks" :key="item.label" type="button" class="soda-select"
        :aria-pressed="selected===i" @click="selected=i">
        <span class="soda-can" aria-hidden="true">
          <canvas v-can="i" width="186" height="352"></canvas>
        </span>
        <strong>{{ item.name }}</strong>
        <span class="soda-light" aria-hidden="true">{{ selected===i?'✓':'' }}</span>
      </button>
    </div>
    <div class="soda-footer">
      <button v-if="order&&drink>=0" type="button" class="soda-clear" @click="emit('pick',-1)">只要荞麦面</button>
      <span v-else aria-live="polite">{{ drinks[selected]?'已选 · '+drinks[selected].name:'挑一罐冰汽水' }}</span>
      <button type="button" class="soda-take" :disabled="!drinks[selected]" @click="emit('pick',selected)">
        {{ order?'一起上桌':'带去面摊' }} <span aria-hidden="true">→</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.soda-order{display:flex;align-items:center;justify-content:space-between;gap:5px;color:#ffddaa;margin-bottom:9px;font-size:13px}
.soda-footer .soda-clear{padding-inline:7px;font-size:13px;color:#ffddaa}
.soda-order button{padding-inline:9px;background:transparent;font-size:13px}
@media(max-height:480px) and (min-width:520px){
  .soda-rack:has(.soda-order){display:grid;grid-template-columns:1.4fr 1fr;gap:6px 12px;margin-top:2px}
  .soda-rack:has(.soda-order) .soda-options{grid-area:1/1/span 2/2;padding:0}
  .soda-rack:has(.soda-order) .soda-can{height:26dvh}
  .soda-order,.soda-rack:has(.soda-order) .soda-footer{flex-direction:column;justify-content:center;gap:6px;margin:0}
}
.soda-rack {
  --tin:linear-gradient(90deg,#929bb5,#fff 25%,#e5e2e9 47%,#8e8aa1 82%,#e5f8ff);
  margin-top:10px;
}
.soda-options {
  display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:8px;
  background:linear-gradient(#ccffff 2px,#447bb5 8px,#15365e 38%,#2e6389 calc(100% - 67px),
    #c1fbff calc(100% - 65px),#6594be calc(100% - 62px),#182235 calc(100% - 61px));
  border:2px solid #101225;border-radius:7px;box-shadow:inset 0 0 18px #0c142ea6;
}
.soda-options .soda-select {
  padding:10px 0 0;flex-direction:column;gap:0;background:transparent;border:2px solid transparent;
  border-radius:4px;color:#e6f6ff;
}
.soda-options .soda-select:is(:hover,[aria-pressed=true]) {border-color:#c2faff;background:#e6fbff10}
.soda-options .soda-select[aria-pressed=true] {border-color:var(--accent);color:var(--accent);background:#ffdc9210}
.soda-can {
  display:block;position:relative;height:clamp(103px,29dvh,142px);aspect-ratio:186/352;
  margin:6px 0 13px;filter:drop-shadow(2px 3px 3px #090d2777);
}
.soda-can canvas {
  position:static;display:block;width:100%;height:100%;cursor:inherit;pointer-events:none;
  border-radius:12% / 6%;
}
.soda-can::before,.soda-can::after {
  content:'';position:absolute;left:7%;right:7%;height:5%;
  background:var(--tin);border-radius:30% / 40%;
}
.soda-can::before {top:-4%;box-shadow:inset 0 2px #fff9}
.soda-can::after {bottom:-4%;box-shadow:inset 0 -2px #27385c55}
.soda-select[aria-pressed=true] .soda-can {transform:translateY(-5px)}
.soda-select strong {font-size:14px;line-height:26px}
.soda-light {
  margin:3px 0 6px;display:grid;place-items:center;width:41px;height:17px;
  background:#86e7ff;color:#191328;font:bold 14px/1 sans-serif;
  border-radius:4px;box-shadow:0 0 0 2px #356d97,0 0 8px #57d0ff70;
}
.soda-select[aria-pressed=true] .soda-light {background:var(--accent);box-shadow:0 0 0 2px #c96938,0 0 10px #ff775ba1}
.soda-footer {display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:15px;color:#d5e9ff;font-size:13px}
.soda-footer .soda-take {font-size:15px;color:#211328;background:var(--accent);font-weight:bold}
@media(prefers-reduced-motion:no-preference){.soda-can{transition:transform .16s ease-out}}
@media(max-width:360px){
  .soda-options {padding-inline:4px;gap:3px}
  .soda-select strong,.soda-footer {font-size:12px}
  .soda-footer .soda-take {font-size:14px;padding-inline:10px}
}
@media(max-height:510px) {
  :global(.studio-sheet[data-panel=drinks]>div) {padding:4px 12px 8px}
  :global(.studio-sheet[data-panel=drinks] h2) {font-size:1rem}
  .soda-rack {margin-top:3px}
  .soda-options {padding-block:5px}
  .soda-options .soda-select {padding-top:4px}
  .soda-can {height:clamp(52px,22dvh,100px)}
  .soda-footer {margin-top:6px}
}
</style>
