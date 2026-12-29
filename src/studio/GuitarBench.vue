<script setup>
import { computed,onBeforeUnmount,onMounted,ref,watch } from 'vue';
import { useSoundPreferences } from '../composables/useSoundPreferences.js';
import { finishes,plate,parts,finishId,metalNames,guardNames,strings,stringColors,sweep } from './guitarSpec.js';
import { tryStrings } from './tryStrings.js';
import { finishChips } from './lacquer.js';

const props=defineProps({bench:Object,desktop:Boolean,print:Function});
const emit=defineEmits(['close']);
const model=props.bench;
const spec=ref(model.initial);
const choice=computed(()=>parts(spec.value));
const current=computed(()=>finishes[choice.value.paint]);
const views=['body','full','play'],titles=['琴身','全琴','试弦'];
const view=ref('body'),playing=computed(()=>view.value==='play');
const shell=ref(null),surface=ref(null),dialog=ref(null),preview=ref(''),busy=ref(false);
const message=ref(''),live=ref(0);
const {preferences}=useSoundPreferences();
const canPlay=computed(()=>!preferences.muted&&preferences.effects>0);
const sound=tryStrings(),enabled=ref(false),unlocking=ref(false);
const rows=[{id:'metal',title:'金属',options:metalNames},{id:'guard',title:'护板',options:guardNames}];
const chips=finishChips();
const help=computed(()=>message.value||(playing.value?
  (canPlay.value?'点弦或上下扫弦'+(props.desktop?' · 数字 1 – 6':''):'全站已静音 · 可看弦振动'):
  (props.desktop?'拖动转琴 · 方向键微调':'滑动转琴')));
let drag,observer,timer,disposed=false,revision=0;
const damp=[];
function note(text){
  clearTimeout(timer);message.value=text;
  timer=setTimeout(()=>{message.value='';},2400);
}
function quiet(){
  revision++;unlocking.value=enabled.value=false;
  sound.close();
}
async function toggle(){
  if(enabled.value||unlocking.value){quiet();return;}
  if(!canPlay.value){note('请先在全站设置里打开音效音量');return;}
  const token=++revision;
  unlocking.value=true;
  const ok=await sound.open(preferences.effects);
  if(token!==revision)return;
  unlocking.value=false;enabled.value=ok;
  if(!ok)note('设备未能开声 · 仍可看弦振动');
}
watch(()=>[preferences.muted,preferences.effects],()=>{
  if(!canPlay.value)quiet();
  else sound.volume(preferences.effects);
});
function select(id){
  spec.value=id;
  model.set(id);
}
function choose(which,n){
  const {paint,metal,guard}={...choice.value,[which]:n};
  select(finishId(paint,metal,guard));
}
function mode(next){
  if(view.value===next)return;
  drag=null;
  if(playing.value)quiet();
  message.value='';
  view.value=next;
  model.change(next);
}
function strike(i){
  model.pluck(i);
  if(enabled.value)sound.strike(i);
  live.value|=1<<i;
  clearTimeout(damp[i]);
  damp[i]=setTimeout(()=>{live.value&=~(1<<i);},510);
}
function row(e){
  const r=surface.value.getBoundingClientRect();
  return Math.max(0,Math.min(5,Math.floor(6*(e.clientY-r.y)/r.height)));
}
function start(e){
  if(!e.isPrimary||e.button!==0||busy.value)return;
  surface.value.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,row:-1};
  move(e);
}
function move(e){
  if(drag?.id!==e.pointerId)return;
  if(playing.value){
    const at=row(e);
    sweep(drag.row,at).forEach(strike);
    drag.row=at;
  }else{
    const k=2*Math.PI/Math.min(740,surface.value.clientWidth);
    model.turn((e.clientX-drag.x)*k,(e.clientY-drag.y)*k*.48);
    drag.x=e.clientX;drag.y=e.clientY;
  }
}
function discard(){
  if(preview.value)URL.revokeObjectURL(preview.value);
  preview.value='';
}
async function poster(){
  busy.value=true;
  try{
    const blob=await props.print();
    if(disposed)return;
    preview.value=URL.createObjectURL(blob);
    dialog.value.showModal();
  }catch{note('海报未能生成，请重试');}
  finally{busy.value=false;}
}
function keydown(e){
  if(dialog.value.open||e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.defaultPrevented)return;
  const index=Number(e.code.slice(-1))-1;
  const turn={ArrowLeft:[-.12],ArrowRight:[.12],ArrowUp:[0,-.08],ArrowDown:[0,.08]};
  if(busy.value||e.repeat&&!turn[e.code])return;
  if(e.code==='Escape'||e.code==='KeyG')emit('close',false);
  else if(e.code==='KeyF')emit('close',true);
  else if(e.code==='KeyC')poster();
  else if(e.code==='KeyV')mode(views[(views.indexOf(view.value)+1)%3]);
  else if(/^Digit[1-6]$/.test(e.code)){
    if(playing.value)strike(index);
    else choose('paint',index);
  }else if(!playing.value&&turn[e.code])model.turn(...turn[e.code]);
  else if(!playing.value&&e.code==='KeyR')model.front();
  else if(!playing.value&&e.code==='KeyB')model.flip();
  else return;
  e.preventDefault();
}
function fit(){
  const box=surface.value.getBoundingClientRect(),frame=shell.value.getBoundingClientRect();
  model.fit({x:box.x-frame.x,y:box.y-frame.y,width:box.width,height:box.height});
}
function visibility(){if(document.hidden)quiet();}
onMounted(()=>{
  fit();observer=new ResizeObserver(fit);
  observer.observe(surface.value);observer.observe(shell.value);
  surface.value.focus({preventScroll:true});
  window.addEventListener('keydown',keydown);
  window.addEventListener('hitori:audio-device-change',quiet);
  window.addEventListener('pagehide',quiet);
  document.addEventListener('visibilitychange',visibility);
});
onBeforeUnmount(()=>{
  disposed=true;
  observer?.disconnect();quiet();discard();clearTimeout(timer);damp.forEach(clearTimeout);
  window.removeEventListener('keydown',keydown);
  window.removeEventListener('hitori:audio-device-change',quiet);
  window.removeEventListener('pagehide',quiet);
  document.removeEventListener('visibilitychange',visibility);
});
</script>

<template>
  <section class="luthier" aria-label="六弦工房" :data-lens="view" :data-spec="spec" ref="shell" :style="{'--shine':current.light}">
    <header>
      <button type="button" data-bench-action="leave" @click="emit('close',false)">‹ 取消 <kbd v-if="desktop">G</kbd></button>
      <h2>六弦工房<small>HITORI ★ CUSTOM</small></h2>
      <button type="button" :disabled="busy" data-bench-action="poster" @click="poster">印海报 <kbd v-if="desktop">C</kbd></button>
    </header>
    <div class="instrument">
      <div class="surface" tabindex="-1" ref="surface" :aria-label="playing?'点弦或上下扫过六根弦':'滑动或用方向键旋转吉他'"
        @pointerdown="start" @pointermove="move" @lostpointercapture="drag=null" @pointercancel="drag=null">
        <template v-if="playing">
          <button v-for="(name,i) in strings" :key="name" type="button" :class="{ringing:live&(1<<i)}" :data-wire="i+1"
            :style="{'--wire':stringColors[i]}" :aria-label="'第'+(6-i)+'弦 '+name" @click="!$event.detail&&strike(i)">
            <span><kbd v-if="desktop">{{ i+1 }}</kbd>{{ name }}</span>
          </button>
        </template>
      </div>
    </div>
    <div class="navigator">
      <p role="status">{{ help }}</p>
      <div class="lenses" role="group" aria-label="观察方式">
        <button v-for="(item,i) in views" type="button" :key="item" :aria-pressed="view===item" :data-lens-btn="item" @click="mode(item)">{{ titles[i] }}</button>
      </div>
      <template v-if="!playing">
        <button type="button" data-bench-action="flip" @click="model.flip()">翻面</button>
        <button type="button" data-bench-action="front" @click="model.front()">回正</button>
      </template>
      <button v-else type="button" data-bench-action="listen" :aria-pressed="enabled" @click="toggle">{{ enabled?'试音静音':unlocking?'正在开声':'开声试弦' }}</button>
    </div>
    <section class="bench-panel" aria-label="琴架装配">
      <div class="serial"><span>★   SIX STRINGS</span><span>{{ plate(spec) }}</span></div>
      <div class="title" aria-live="polite"><b>{{ current.name }}</b><i>{{ current.title }}</i><code>{{ plate(spec) }}</code></div>
      <div class="chips" role="group" aria-label="琴漆">
        <button v-for="(tone,i) in finishes" :key="tone.name" type="button" :data-color="i" :aria-label="tone.name"
          :aria-pressed="choice.paint===i" @click="choose('paint',i)">
          <img alt="" draggable="false" :src="chips[i]"><span>{{ tone.name }}</span>
        </button>
      </div>
      <div class="hardware">
        <div v-for="row in rows" :key="row.id" role="group" :aria-label="row.title">
          <strong>{{ row.title }}</strong>
          <button v-for="(item,i) in row.options" :key="item" type="button" :data-part="row.id+i"
            :aria-pressed="choice[row.id]===i" @click="choose(row.id,i)">{{ item }}</button>
        </div>
      </div>
      <div class="assemble">
        <button type="button" data-bench-action="undo" :disabled="spec===model.initial" @click="select(model.initial)">还原</button>
        <button type="button" data-bench-action="apply" @click="emit('close',true)"><kbd v-if="desktop">F</kbd>装回琴架</button>
      </div>
    </section>
    <dialog ref="dialog" aria-label="吉他海报" @close="discard" class="sleeve">
      <img v-if="preview" :src="preview" :alt="current.name+'吉他海报'">
      <p>可长按图片保存</p>
      <div><button type="button" @click="dialog.close()">返回</button>
        <a :href="preview" :download="'六弦工房-'+current.name+'-'+plate(spec)+'.png'">保存海报 ↓</a>
      </div>
    </dialog>
  </section>
</template>

<style>
.studio-view[data-bench] :is(.studio-top,.studio-controls,.studio-markers,.studio-aim,.studio-hover){visibility:hidden}
.studio-view[data-bench]>canvas{pointer-events:none;visibility:visible}
</style>
<style scoped>
.luthier{
  --paper:#fff2d6;--ink:#2b1927;--wine:#812943;--edge:clamp(14px,2.4vw,42px);
  --shadow:#150e20db;--line:1px solid #fff0d767;
  position:absolute;inset:0;z-index:3;box-sizing:border-box;color:var(--paper);
  display:grid;grid-template:"top panel" auto "look panel" 1fr "nav panel" auto / minmax(0,1fr) clamp(340px,29vw,418px);
  padding:max(var(--edge),env(safe-area-inset-top)) max(var(--edge),env(safe-area-inset-right))
    max(var(--edge),env(safe-area-inset-bottom)) max(var(--edge),env(safe-area-inset-left));
  column-gap:var(--edge);touch-action:none;
  background:linear-gradient(#100719de,transparent 14%,transparent 81%,#0d0519ed);
}
.luthier button,.sleeve a{border:var(--line);border-radius:8px;cursor:pointer;font-weight:700;background:var(--shadow);padding:0 14px}
.luthier button:hover{border-color:var(--shine)}
.luthier button:focus-visible,.sleeve a:focus-visible{outline:3px solid #48bccf;outline-offset:1px}
.luthier kbd{display:inline-block;font:700 13px monospace;color:inherit;border:1px solid;border-radius:4px;padding:1px 4px;opacity:.88}
header,.navigator,.lenses,.hardware>div,.title,.assemble,.serial,.sleeve>div{display:flex;align-items:center;gap:8px}
header{grid-area:top;justify-content:space-between}
header h2{margin:0;text-align:center;letter-spacing:.16em;font:900 26px/1.25 serif;color:var(--paper)}
header small{display:block;color:var(--shine);font:700 10px/1.8 monospace;letter-spacing:.2em}
.instrument{grid-area:look;min-height:0;position:relative}
.surface{position:absolute;inset:0;cursor:grab;outline:none;touch-action:none}
.surface:active{cursor:grabbing}
[data-lens=play] .surface{display:grid;grid-template-rows:repeat(6,1fr);cursor:crosshair}
.luthier[data-lens=play]{background:linear-gradient(#0e071bf7,transparent 25%,transparent 67%,#0e071b 96%)}
[data-lens=play] header h2{filter:drop-shadow(0 1px 4px #140820)}
[data-lens=play] .navigator p{width:auto;flex-basis:100%;background:#140a1ead;border-radius:5px}
.luthier [data-wire]{
  background:transparent;border:none;min-height:0;border-radius:0;padding:0 1.6%;justify-content:start;
  cursor:crosshair;touch-action:none;color:var(--wire);
}
[data-wire] span{display:flex;align-items:center;gap:8px;background:#191125f2;border:1px solid var(--wire);border-radius:30px;padding:5px 13px;font:700 17px monospace}
.luthier [data-wire].ringing{background:linear-gradient(transparent 24%,color-mix(in srgb,var(--wire) 55%,transparent) 50%,transparent 76%)}
[data-wire].ringing span{color:#181029;background:var(--wire)}
.navigator{grid-area:nav;justify-content:center;gap:10px;flex-wrap:wrap;position:relative}
.navigator p{line-height:1.8;width:100%;text-align:center;font-size:14px;font-weight:600;color:#fff7e3;text-shadow:0 1px 4px #160921;margin:0}
.lenses{gap:0}
.lenses button{margin:0;border-radius:0;padding:0 18px}
.lenses button:first-child{border-radius:9px 0 0 9px}
.lenses button:last-child{border-radius:0 9px 9px 0}
.navigator [aria-pressed=true]{background:var(--shine);border-color:var(--shine);color:var(--ink)}
.luthier [data-bench-action=listen]{min-width:128px}
.bench-panel{
  grid-area:panel;align-self:center;position:relative;box-sizing:border-box;
  color:var(--ink);background:linear-gradient(105deg,#fff9e8,#ffedcf);
  box-shadow:inset 0 0 0 4px var(--paper),inset 0 0 0 5px #b06e52,0 5px 0 #b16a52,0 13px 40px #0a041850;
  padding:clamp(17px,2vw,26px);border-radius:18px;display:grid;gap:clamp(11px,2.3vh,25px)
}
.serial{color:var(--wine);font:800 13px/1.6 monospace;letter-spacing:.09em;justify-content:space-between;border-bottom:2px solid;padding-bottom:7px}
.title{justify-content:space-between;gap:6px;line-height:1}
.title b{font:900 clamp(25px,2vw,30px)/1.3 serif}
.title i{font:italic 700 22px Georgia,serif;color:var(--wine)}
.title code{display:none}
.chips{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.bench-panel button{font-size:14px;min-width:0;border:1px solid #77424c73;background:transparent;color:inherit;padding:0 7px}
.bench-panel button:hover{border-color:var(--wine);box-shadow:0 0 0 1px var(--wine)}
.bench-panel button:disabled{cursor:default;box-shadow:none}
.chips button{display:flex;flex-direction:column;gap:5px;border-color:transparent;padding:7px 0 6px;min-height:44px}
.chips img{display:block;width:clamp(48px,7vh,72px);aspect-ratio:1;height:auto;object-fit:cover;object-position:20% 65%;border-radius:50%;border:2px solid var(--ink);box-shadow:0 2px 0 #442e2852;box-sizing:border-box}
.bench-panel button[aria-pressed=true]{background:var(--ink);color:var(--paper)}
.chips [aria-pressed=true] img{border-color:#ffd59a}
.hardware{display:grid;gap:10px}
.hardware strong{font-size:14px;color:#763a3e;margin-right:5px}
.hardware button{flex:1}
.assemble{border-top:1px dashed #b47256;padding-top:18px}
.assemble button:first-child{min-width:26%}
.assemble button:last-child,.sleeve a{font-size:16px;background:var(--wine);color:var(--paper);border-color:#641536;min-height:48px;flex:1}
.sleeve{background:var(--ink);color:var(--paper);border:1px solid #ffe3b3;border-radius:10px;padding:12px;touch-action:auto;margin:auto}
.sleeve::backdrop{background:#0d0618d6}
.sleeve img{display:block;width:min(81vw,calc(75dvh - 107px),600px);margin:auto;user-select:auto;-webkit-touch-callout:default;touch-action:auto}
.sleeve p{text-align:center;margin:6px auto;font-size:12px}
.sleeve a{background:var(--shine);color:var(--ink);display:flex;align-items:center;justify-content:center;text-decoration:none;min-height:44px;padding:0 8px;white-space:nowrap}

@media(max-width:900px),(max-height:680px){
  .luthier{--edge:12px;grid-template-columns:minmax(0,1fr) 288px}
  header h2{font-size:21px}
  header small{font-size:9px}
  .luthier button{padding:0 10px}
  .luthier kbd{display:none}
  .navigator{gap:6px}
  .luthier [data-bench-action=listen]{min-width:101px}
  .bench-panel{gap:10px;padding:16px}
  .title b{font-size:23px}
  .title i{font-size:18px}
  .chips{gap:4px}
  .chips button{padding:5px 0;font-size:13px}
  .hardware>div{gap:5px}
  .hardware button{padding:0 5px}
  .hardware strong{margin-right:0}
  .assemble{padding-top:10px}
}
@media(max-width:740px),(max-height:574px),(max-aspect-ratio:1/1){
  .luthier{--edge:10px;grid-template-columns:minmax(0,1fr) 240px}
  .bench-panel{gap:6px;padding:13px;border-radius:12px}
  .serial,.chips span,.hardware strong{display:none}
  .title b{font-size:20px}
  .title i{font-size:17px}
  .chips{gap:2px}
  .chips button{padding:0}
  .chips img{width:36px}
  .luthier .hardware button{padding:0 4px;font-size:13px}
  .assemble{border:0;padding:0}
  .assemble button:last-child{min-height:44px;font-size:15px}
  .hardware{gap:5px}
}
@media(max-width:740px) and (orientation:portrait),(max-aspect-ratio:1/1),(max-width:519px) and (min-height:496px){
  .luthier{grid-template:"top" auto "look" minmax(0,1fr) "nav" auto "panel" auto / minmax(0,1fr);gap:7px}
  .bench-panel{width:min(100%,490px);justify-self:center;gap:7px;padding:13px 14px}
  .chips{grid-template-columns:repeat(6,1fr);gap:4px}
  .chips img{width:min(10vw,48px)}
  .chips button{min-height:48px;padding-block:3px}
  .hardware{grid-template-columns:2fr 3.5fr}
  .title{justify-content:start;gap:12px}
  .title code{display:inline;margin-left:auto;color:var(--wine);font-weight:700}
  .navigator{gap:5px}
  .luthier .navigator button{padding-inline:15px}
  .navigator p{font-size:12px}
  .luthier .navigator [data-bench-action=listen]{min-width:122px}
  .luthier [data-wire] span{font-size:14px;padding:4px 8px}
}
@media(max-height:647px) and (orientation:portrait),(max-width:365px){
  .luthier{--edge:6px;gap:4px}
  .luthier .navigator button{padding-inline:10px}
  .luthier .navigator [data-bench-action=listen]{min-width:102px}
  .navigator p,.title i,header small{display:none}
  .bench-panel{gap:3px;padding:9px}
  .chips img{width:33px}
  .chips button{min-height:44px}
  .title b{font-size:16px}
  .luthier .hardware button{font-size:12px;padding-inline:3px}
}
@media(max-height:495px) and (orientation:landscape){
  .luthier{--edge:6px;grid-template-columns:minmax(0,1fr) 225px}
  .luthier button{padding-inline:8px}
  .navigator{gap:4px}
  header small,.navigator p,.title i{display:none}
  header h2{font-size:17px}
  .bench-panel{gap:4px;padding:11px}
  .title b{font-size:17px}
  .luthier .navigator [data-bench-action=listen]{min-width:104px}
  .luthier [data-wire] span{font-size:13px;padding:2px 6px}
}
@media(max-height:495px) and (max-width:519px){
  .luthier{grid-template:"top" auto "look" minmax(0,1fr) "nav" auto "panel" auto/minmax(0,1fr);gap:3px;--edge:5px}
  .bench-panel{padding:8px;gap:4px;width:100%}
  .luthier .navigator button{padding:0 8px}
  .chips{grid-template-columns:repeat(6,1fr)}
  .hardware{grid-template-columns:2fr 3.5fr}
  .navigator p,header small,.title,[data-lens=play] :is(.hardware,.chips){display:none}
  .luthier [data-wire] span{font-size:12px;padding:1px 6px}
}
@media(max-height:310px) and (orientation:landscape){
  .title{display:none}
  .bench-panel{gap:2px;padding-block:6px}
}
</style>
