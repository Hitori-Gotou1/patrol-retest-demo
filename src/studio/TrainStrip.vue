<script setup>
import { computed, ref } from 'vue';
import { lineFrames, skyFrames, moonSeconds, arrival } from './moonLayout.js';
import { diveFrames, diveSeconds } from './diveLayout.js';
import { species, reefSeconds } from './reefLayout.js';
import { voyageSeconds, voyageFrames } from './voyageLayout.js';
import { coastSeconds, coastStops } from './coastLayout.js';
import { crossingSeconds, trainFrames } from './trainRide.js';

const props=defineProps({train:Object,coast:Boolean,moon:Boolean,pier:Boolean,dive:Boolean,reef:Boolean,subject:String,voyage:Boolean,desktop:Boolean,nextView:String});
defineEmits(['seek','run','view']);
const folded=ref(false);
const action=computed(()=>props.train.reduced?'切换':props.train.running?'定格':
  props.train.position===1?'重播':props.train.position?'继续':'发车');
const origin=computed(()=>props.moon&&props.pier?arrival:0);
const frames=computed(()=>props.moon?(props.pier?skyFrames:lineFrames):props.dive?diveFrames:props.reef?[]:props.voyage?voyageFrames:props.coast?coastStops:trainFrames);
const seconds=computed(()=>(props.train.position*(props.moon?moonSeconds:props.dive?diveSeconds:props.reef?reefSeconds:props.voyage?voyageSeconds:props.coast?coastSeconds:crossingSeconds)).toFixed(2));
</script>

<template>
  <div class="train-strip" :class="{folded,'coast-strip':coast}" role="group" :aria-label="moon?(pier?'星见台取景':'星海列车取景'):dive?'萤火号取景':reef?'海底回廊取景':voyage?'星砂丸航程取景':coast?'海风号沿途取景':'末班车取景'">
    <div class="rail-line">
      <button type="button" class="train-fold" :aria-expanded="!folded" @click="folded=!folded">
        {{ moon?(pier?'星见台':'星海'):dive?'潜航':reef?'潮汐':voyage?'星砂丸':coast?'海风号':'末班车' }} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>
      </button>
      <input type="range" :aria-label="moon?(pier?'星鲸位置':'列车位置'):dive?'潜航位置':reef?'潮汐位置':voyage?'航程位置':coast?'沿途位置':'电车位置'" :min="origin*1000" max="1000" step="1"
        :value="Math.round(train.position*1000)" :aria-valuetext="seconds+' 秒'"
        :style="{'--pass':100*(train.position-origin)/(1-origin)+'%'}" @input="$emit('seek',+$event.target.value/1000)">
      <span>{{ seconds }} s</span>
    </div>
    <template v-if="reef">
      <button v-for="({id,label},i) in species" :key="id" type="button" :data-subject="id"
        :aria-keyshortcuts="String(i+1)" :aria-pressed="subject===id" @click="$emit('view',id)">
        <kbd v-if="desktop">{{ i+1 }}</kbd>{{ label }}
      </button>
    </template>
    <button v-else-if="coast" type="button" class="train-view" aria-keyshortcuts="0" :aria-pressed="train.position===origin||(!moon&&!dive&&!voyage&&train.position===1)" @click="$emit('seek',origin)"><kbd v-if="desktop">0</kbd>{{ moon?(pier?'月下':'海月'):dive?'海龟':voyage?'港口':'站台' }}</button>
    <button v-else type="button" class="train-run" aria-keyshortcuts="F" @click="$emit('run')">
      <kbd v-if="desktop">F</kbd>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true">
        <path v-if="train.running" d="M8 5v14m8-14v14" stroke-width="4"/>
        <path v-else-if="train.reduced" d="M6 6l8 6-8 6zm12 0v12"/>
        <path v-else d="M6 4v16l13-8z" fill="currentColor"/>
      </svg>{{ action }}
    </button>
    <button v-for="({at,label},i) in frames" :key="at" type="button" :data-time="at"
      :aria-keyshortcuts="String(i+1)" :aria-pressed="!train.running&&Math.abs(train.position-at)<.0005"
      @click="$emit('seek',at)"><kbd v-if="desktop">{{ i+1 }}</kbd>{{ label }}</button>
    <button v-if="!coast" type="button" class="train-view" aria-keyshortcuts="V" :aria-label="'换机位，去'+nextView" @click="$emit('view')">
      <kbd v-if="desktop">V</kbd>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h17l-4-4m5 12H4l4 4"/></svg>{{ nextView }}
    </button>
  </div>
</template>

<style>
.train-strip {
  position:absolute;pointer-events:auto;left:var(--left);bottom:var(--bottom);width:clamp(362px,30vw,410px);
  background:#171323ed;border:1px solid #efe3db5c;border-radius:13px;
  display:grid;grid-template-columns:1.3fr repeat(3,1fr) 1.3fr;padding:4px 7px 6px;align-items:center;
}
.rail-line {
  grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:0 6px;font-size:12px;
}
.studio-view .train-strip .train-fold {font-weight:700;font-size:13px;color:#ffdbab;gap:4px}
.studio-view .train-fold svg {width:15px}
.train-strip.folded {width:auto;min-width:112px;padding-block:2px}
.train-strip.folded .train-fold svg {transform:rotate(180deg)}
.train-strip.folded :is(input,span),.train-strip.folded > button {display:none}
.rail-line span {font:12px var(--mono);color:#ffc9d0}
.rail-line input {
  cursor:ew-resize;flex:1;min-width:0;height:44px;touch-action:none;
  margin:0;accent-color:#ffb3be;appearance:none;
  background:linear-gradient(to right,#ff98ab var(--pass),#a7a0ad88 var(--pass)) center/100% 3px no-repeat;
}
.rail-line input::-webkit-slider-thumb {
  appearance:none;width:12px;height:20px;background:#ffedce;border:2px solid #451b36;border-radius:4px;
  box-shadow:0 0 0 1px #ffabb3;
}
.rail-line input::-moz-range-thumb {background:#ffedce;width:10px;height:18px;border-radius:4px;border:1px solid #ffabb3}
.studio-view .train-strip button {
  background:transparent;font-size:14px;border-color:transparent;gap:5px;padding:0;
}
.studio-view .train-strip kbd {height:20px;width:19px;font-size:12px}
.studio-view .train-strip .train-run {color:var(--accent)}
.studio-view .train-strip .train-view {color:#ffd4a3}
.studio-view .train-strip button[aria-pressed=true] {background:#ffc2c6;color:#451c31;font-weight:700}
.studio-view .train-strip button:hover {border-color:#ffe9c8}
.studio-view[data-rail=true] .finder-mode {bottom:calc(var(--bottom) + 105px)}
.studio-view[data-rail=true] .finder-base {
  left:auto;right:var(--right);transform:none;width:min(38vw,380px);border-radius:13px;
}
.studio-view[data-rail=true]:not([data-format=native]) {--frame-base:calc(var(--bottom) + 121px)}
@media(max-width:899px){
  .studio-view .train-strip kbd {display:none}
  .train-strip {width:50vw}
  .studio-view .train-strip button {font-size:13px;gap:3px}
  .studio-view .train-strip button svg {width:16px}
  .studio-view[data-rail=true] .finder-base {width:42vw;gap:6px;padding-inline:6px}
  .studio-view[data-rail=true] .finder-base label {min-width:0;font-size:11px;letter-spacing:0}
}
@media(max-width:539px){
  .train-strip {width:min(394px,94vw);bottom:calc(var(--bottom) + 82px);left:50%;transform:translateX(-50%)}
  .studio-view[data-rail=true] .finder-base {width:min(394px,94vw);left:50%;right:auto;transform:translateX(-50%);padding-inline:12px}
  .studio-view[data-rail=true] .finder-formats {bottom:auto;top:calc(max(18px,env(safe-area-inset-top)) + 51px)}
  .studio-view[data-rail=true]:not([data-format=native]){
    --frame-top:calc(max(18px,env(safe-area-inset-top)) + 109px);
    --frame-base:calc(var(--bottom) + 202px);
  }
  .studio-view[data-rail=true] .finder-mode {display:none}
}
@media(max-height:540px) and (min-width:540px){
  .studio-view[data-rail=true] {--bottom:max(5px,env(safe-area-inset-bottom))}
  .studio-view[data-rail=true]:not([data-format=native]) {--frame-base:calc(var(--bottom) + 90px)}
  .studio-view[data-rail=true] .finder-mode {display:none}
  .train-strip {padding-block:0 2px}
  .rail-line input {height:37px}
  .studio-view .train-strip .train-fold {min-height:37px}
  .studio-view[data-rail=true] .finder-base label span {font-size:10px}
  .studio-view[data-rail=true] .finder-base .shutter {flex-shrink:0}
}
@media(max-width:539px){
  .train-strip.folded {left:3vw;transform:none}
  .studio-view[data-rail=true]:not([data-format=native]):has(.train-strip.folded){
    --frame-base:calc(var(--bottom) + 151px);
  }
}
@media(max-width:539px) and (max-height:680px){
  .studio-view[data-rail=true]{--bottom:max(8px,env(safe-area-inset-bottom))}
  .studio-view[data-rail=true] .finder-base {padding-block:4px}
  .studio-view[data-rail=true] .finder-base .shutter {width:46px;height:46px}
  .train-strip {bottom:calc(var(--bottom) + 65px);padding-block:0 2px}
  .studio-view[data-rail=true]:not([data-format=native]) {--frame-base:calc(var(--bottom) + 184px)}
}
.train-strip.coast-strip {grid-template-columns: .82fr 1fr 1fr 1.25fr}
@media(max-width:1050px){
  .studio-view .coast-strip button {font-size:13px}
  .studio-view .coast-strip kbd {display:none}
}
</style>
