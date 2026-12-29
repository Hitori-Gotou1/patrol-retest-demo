<script setup>
import { computed,onBeforeUnmount,onMounted,ref,shallowRef } from 'vue';
import { toys,number } from './catcher.js';

const props=defineProps({game:Object,desktop:Boolean,print:Function});
const emit=defineEmits(['close']);
const game=props.game;
const ui=shallowRef(game.status());
const active=computed(()=>toys[ui.value.selected]);
const prize=computed(()=>ui.value.view==='prize');
const owned=computed(()=>ui.value.owned.includes(ui.value.selected));
const isBed=computed(()=>ui.value.bed===ui.value.selected);
const screen=ref(null),saveBox=ref(null),preview=ref(''),printing=ref(false),message=ref('');
let observer,drag,disposed=false;
const hint=computed(()=>{
  if(message.value)return message.value;
  if(ui.value.busy)return '抓紧啦，正在送到台前…';
  if(prize.value)return active.value.line;
  if(owned.value)return '已收集 · 点带星标或爱心的头像可直接查看';
  return props.desktop?'点绒偶或用方向键选位 · 数字 1 – 6 直达':'点绒偶选位，再按「下爪」';
});
game.notify=state=>{ui.value=state;message.value='';};

function leave(){
  if(saveBox.value?.open)saveBox.value.close();
  else emit('close',false);
}
function press(key){
  if(printing.value||saveBox.value?.open)return;
  if(key==='close'){leave();return;}
  if(ui.value.busy)return;
  if(key==='card'&&prize.value){makeCard();return;}
  if(key==='grab'&&prize.value){
    game.action('bed');
    emit('close',true,ui.value.temporary);
    return;
  }
  game.action(key);
}
function keydown(e){
  if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.isComposing||e.defaultPrevented||saveBox.value?.open)return;
  const key=({KeyG:'close',Escape:'close',KeyF:'grab',KeyR:'back',KeyV:prize.value?'front':'side',KeyC:'card',
    KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'})[e.code];
  if(!key&&!/^Digit[1-6]$/.test(e.code))return;
  e.preventDefault();
  if(e.repeat&&!(prize.value&&(key==='left'||key==='right')))return;
  if(key)press(key);
  else game.choose(Number(e.code.slice(-1))-1);
}
function point(e){
  const rect=screen.value.parentElement.getBoundingClientRect();
  game.aim(e.clientX-rect.x,e.clientY-rect.y,rect.width,rect.height);
}
function start(e){
  if(ui.value.busy||!e.isPrimary||e.button!==0)return;
  screen.value.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX};
  if(!prize.value)point(e);
}
function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(prize.value)game.spin((e.clientX-drag.x)*Math.PI*2/Math.min(590,screen.value.clientWidth));
  else point(e);
  drag.x=e.clientX;
}
function discard(){
  if(preview.value)URL.revokeObjectURL(preview.value);
  preview.value='';
}
async function makeCard(){
  printing.value=true;
  try{
    const blob=await props.print();
    if(disposed)return;
    preview.value=URL.createObjectURL(blob);
    saveBox.value.showModal();
  }catch{message.value='未能印制，请再试一次';}
  finally{printing.value=false;}
}
function fit(){
  const b=screen.value.getBoundingClientRect(),frame=screen.value.parentElement.getBoundingClientRect();
  if(b.width&&b.height)game.fit({x:b.x-frame.x,y:b.y-frame.y,width:b.width,height:b.height});
}
onMounted(()=>{
  observer=new ResizeObserver(fit);
  observer.observe(screen.value);
  observer.observe(screen.value.parentElement);
  fit();
  window.addEventListener('keydown',keydown);
  screen.value.focus({preventScroll:true});
});
onBeforeUnmount(()=>{
  disposed=true;discard();observer?.disconnect();game.notify=null;
  window.removeEventListener('keydown',keydown);
});
</script>

<template>
  <section class="catcher" :data-mode="ui.view" :data-target="ui.selected+1" :data-owned="ui.owned.length"
    :style="{'--toy':active.ink}" aria-label="星星捕手">
    <header>
      <button type="button" data-play="close" @click="leave">‹ 离开 <kbd v-if="desktop">G</kbd></button>
      <div class="collection">
        <b><span>星星捕手</span> {{ ui.owned.length }} / 6</b>
        <div class="plush-list" :style="{'--strip':'url('+game.icons+')'}" role="group" :aria-label="prize?'切换已收集的绒偶':'选绒偶'">
          <button v-for="(toy,i) in toys" :key="toy.name" type="button" :data-plush="i+1"
            :aria-label="(ui.owned.includes(i)?'查看':'选择')+toy.name+(ui.bed===i?'，在床边':ui.owned.includes(i)?'，已收集':'，未收集')"
            :aria-pressed="ui.selected===i" :disabled="ui.busy||printing||prize&&!ui.owned.includes(i)"
            :style="{'--fur':toy.ink,'--at':i*20+'%'}" @click="game.portrait(i)">
            <span v-if="ui.owned.includes(i)" aria-hidden="true">{{ ui.bed===i?'♥':'★' }}</span>
          </button>
        </div>
      </div>
      <button type="button" data-play="view" @click="press(prize?'front':'side')" :disabled="ui.busy">
        {{ prize?'转正':ui.side?'看正面':'看侧面' }}<kbd v-if="desktop">V</kbd>
      </button>
    </header>
    <i class="catcher-cut" aria-hidden="true" :key="prize"></i>
    <div ref="screen" class="catcher-screen" tabindex="-1" :aria-label="prize?'左右拖动旋转绒偶':'点选绒偶或用方向键选位，按 F 下爪'"
      @pointerdown="start" @pointermove="move" @lostpointercapture="drag=null" @pointercancel="drag=null"></div>
    <footer>
      <div class="catcher-info" role="status">
        <b v-if="prize"><small>NO. {{ number(ui.selected) }}</small> {{ active.name }}</b>
        <span>{{ hint }}</span>
        <small v-if="ui.temporary">仅本次有效</small>
      </div>
      <div class="catcher-deck">
        <div class="catcher-select">
          <button type="button" :aria-label="prize?'向左转':'上一只'" data-play="left" :disabled="ui.busy" @click="press('left')">‹</button>
          <span v-if="!prize" aria-live="polite"><small>{{ number(ui.selected) }} · {{ ui.selected<3?'后排':'前排' }}</small>{{ active.name }}</span>
          <span v-else class="spin">转一转</span>
          <button type="button" :aria-label="prize?'向右转':'下一只'" data-play="right" :disabled="ui.busy" @click="press('right')">›</button>
        </div>
        <div v-if="prize" class="catcher-extra">
          <button type="button" data-play="back" @click="press('back')"><kbd v-if="desktop">R</kbd>回机台</button>
          <button type="button" data-play="card" :disabled="printing" @click="press('card')"><kbd v-if="desktop">C</kbd>印图鉴</button>
        </div>
        <button type="button" data-play="grab" :disabled="ui.busy||printing" @click="press('grab')">
          <kbd v-if="desktop">F</kbd>
          {{ prize?(isBed?'从床边收起':'放到床边'):ui.busy?'抓取中…':owned?'再抓一次':'下爪' }}
        </button>
      </div>
    </footer>
    <dialog ref="saveBox" aria-label="绒偶图鉴" class="catcher-print" @close="discard">
      <img v-if="preview" :src="preview" :alt="active.name+'的图鉴卡'">
      <p>可长按图片保存</p>
      <div><button type="button" @click="saveBox.close()">返回</button>
        <a :href="preview" :download="'星星捕手-'+number(ui.selected)+'-'+active.name+'.png'">保存图鉴 ↓</a></div>
    </dialog>
  </section>
</template>

<style>
.studio-view[data-catcher] :is(.studio-top,.studio-controls,.studio-markers,.studio-aim,.studio-hover){visibility:hidden}
.studio-view[data-catcher] > canvas{pointer-events:none;visibility:visible}
</style>
<style scoped>
.catcher {
  --rim:#ffce89a6;--ink:#2d1334;--edge:clamp(12px,2.2vw,32px);
  position:absolute;inset:0;z-index:3;display:grid;grid-template-rows:auto minmax(0,1fr) auto;
  padding:max(var(--edge),env(safe-area-inset-top)) max(var(--edge),env(safe-area-inset-right))
    max(var(--edge),env(safe-area-inset-bottom)) max(var(--edge),env(safe-area-inset-left));
  background:linear-gradient(#1d072fa1,transparent 18%,transparent 74%,#1d072fca);
  touch-action:none;gap:6px;
}
.catcher header,.catcher footer,.catcher-select,.catcher-deck,.catcher-extra,.collection,.catcher-info {
  display:flex;align-items:center;justify-content:center;gap:9px;
}
.catcher button,.collection,.catcher-select,.catcher-print a{
  border:1px solid var(--rim);background:#2a1232ed;box-shadow:inset 0 1px 0 #fff2b526,0 3px 0 #210c28;
  font-weight:700;border-radius:9px;
}
.catcher header{justify-content:space-between}
.catcher header>button{min-width:110px}
.collection{flex-direction:column;padding:6px 16px;gap:4px;font:700 12px/1.15 var(--mono);letter-spacing:.06em}
.collection b{display:grid;gap:5px;font-size:14px;text-align:center;color:var(--accent)}
.collection b span{font:900 14px/1.3 'Noto Serif CJK SC',serif;color:var(--cream)}
.catcher .collection{flex-direction:row;padding:3px 8px;gap:14px;background:#230f2bc9}
.plush-list{display:flex;gap:4px}
.catcher .plush-list button{
  position:relative;padding:0;width:46px;height:46px;
  background:var(--strip) var(--at) 50%/600% 100% #351930;border-radius:50%;box-shadow:none;
  border:1px solid #ffffff4d;
}
.catcher .plush-list button:is([aria-pressed=true],:hover){outline:2px solid var(--fur);outline-offset:0}
.plush-list span{position:absolute;bottom:-3px;right:-4px;background:#ffc54b;border-radius:50%;
  color:#6e1943;width:18px;height:18px;text-align:center;font:700 13px/18px sans-serif}
.catcher-cut{position:absolute;inset:0;pointer-events:none;z-index:1}
@media(prefers-reduced-motion:no-preference){
  .catcher-cut{animation:rise-cut .32s ease-out}
}
@keyframes rise-cut{from{background:#380e2eeb}to{background:transparent}}
.catcher-screen{cursor:crosshair;outline:none;touch-action:none}
.catcher[data-mode=prize] .catcher-screen{cursor:grab}
.catcher[data-mode=prize] .catcher-screen:active{cursor:grabbing}
.catcher[data-mode=catch] .catcher-screen{cursor:wait}
.catcher footer{flex-direction:column;gap:12px}
.catcher-info{text-shadow:0 1px 4px #1f0d2b,0 0 9px #1f0d2b;text-align:center}
.catcher-info b{font:900 25px/1.4 'Noto Serif CJK SC',serif;letter-spacing:.08em;color:var(--toy)}
.catcher-info small{font:700 12px var(--mono)}
.catcher-info span{font-size:15px}
.catcher-select{padding:3px 4px;gap:4px}
.catcher-select button{background:#582142;border:0;box-shadow:none;font:400 30px/1 sans-serif;padding:0 4px;border-radius:6px}
.catcher-select button:hover{background:#ab345e}
.catcher-select span{min-width:86px;display:grid;text-align:center;font-size:16px;line-height:1.24;color:var(--toy);gap:2px}
.catcher-select small{font:600 11px var(--mono);letter-spacing:.08em;color:var(--cream)}
.catcher-select .spin{font-size:14px;min-width:57px}
.catcher [data-play=grab],.catcher-print a{background:#ffda77;color:var(--ink);border-color:#fff2c5;box-shadow:0 3px 0 #aa502f;min-height:51px;font-size:17px;min-width:146px}
.catcher [data-play=grab] kbd{background:#4e133225;border-color:#923b4159;color:inherit}
.catcher-extra button{min-height:51px}
.catcher-print{padding:12px;border:1px solid var(--rim);border-radius:12px;color:var(--cream);background:var(--ink);margin:auto}
.catcher-print::backdrop{background:#1c0d22dc}
.catcher-print img{display:block;width:min(78vw,calc(75dvh - 113px),451px);height:auto;user-select:auto;touch-action:auto;-webkit-touch-callout:default;margin:auto}
.catcher-print p{text-align:center;margin:8px 0}
.catcher-print div{display:flex;gap:8px}
.catcher-print a{display:grid;place-items:center;flex:1;min-height:44px;font-size:15px;text-decoration:none;min-width:119px}
@media(max-width:880px),(max-height:540px){
  .catcher kbd{display:none}
  .catcher .catcher-info{flex-direction:column;gap:2px}
  .catcher-info span{font-size:13px}
  .catcher-info b{font-size:21px}
  .catcher button{padding:0 11px}
  .catcher header>button{min-width:74px}
  .catcher-select span{min-width:66px}
  .catcher [data-play=grab]{min-width:103px;font-size:15px}
  .catcher-select button{padding:0}
  .collection{padding:6px 9px}
}
@media(max-width:550px){
  .catcher {--edge:10px}
  .catcher-deck{width:min(100%,375px);gap:7px}
  .catcher-select{flex:1;justify-content:space-between}
  .catcher[data-mode=prize] .catcher-deck{display:grid;grid-template-columns:1fr auto}
  .catcher-extra{grid-row:2;grid-column:1/-1}
  .catcher-extra button{flex:1;min-height:44px}
  .catcher .catcher-info b small{font-size:11px}
  .catcher footer{gap:8px}
  .catcher-print img{width:min(78vw,calc(75dvh - 113px))}
}
@media(min-width:551px) and (max-height:480px){
  .catcher{--edge:8px;grid-template-columns:112px minmax(0,1fr) 122px;grid-template-rows:minmax(0,1fr);gap:1px}
  .catcher header,.catcher .catcher-deck,.catcher-extra{flex-direction:column}
  .catcher header{align-self:stretch}
  .catcher .catcher-select{display:grid;grid-template-columns:1fr 1fr}
  .catcher-select span{grid-row:1;grid-column:1/-1;font-size:14px}
  .catcher .catcher-select .spin,.catcher-info span,.catcher-info b small,.catcher-info:empty{display:none}
  .catcher .catcher-info b{font-size:16px}
  .catcher footer,.catcher-extra,.catcher-deck{gap:7px}
  .catcher [data-play=grab],.catcher-extra button{min-width:104px;min-height:44px}
  .catcher footer{justify-content:center}
  .collection{padding-inline:5px}
  .collection span{font-size:13px}
}
@media(max-width:680px) and (min-height:481px), (max-width:550px){
  .catcher header{display:grid;grid-template-columns:auto 1fr auto;row-gap:8px}
  .catcher header>button:first-child{grid-area:1/1}
  .catcher header>button:last-child{grid-area:1/3}
  .catcher header .collection{display:contents}
  .collection b{grid-area:1/2}
  .catcher header .plush-list{grid-area:2/1/3/-1;justify-self:center}
}
@media(min-width:551px) and (max-height:480px){
  .catcher .collection{flex-direction:column;padding:0;border:none;box-shadow:none;background:none;gap:6px}
  .collection b{display:flex;align-items:center;gap:4px;font-size:13px}
  .catcher{background:linear-gradient(90deg,#170924e6,transparent 28%,transparent 72%,#170924ed)}
  .catcher .collection{background:#260e29d9;border-radius:10px;padding:4px}
  .catcher .plush-list button:disabled{opacity:1;filter:brightness(.52)}
  .collection b span{font-size:12px}
  .plush-list{display:grid;grid-template-columns:repeat(2,1fr);gap:5px}
  .catcher header .plush-list button{min-width:44px}
  .catcher-info{max-width:120px}
}
@media(max-height:300px),(max-width:550px) and (max-height:475px){
  .catcher header .plush-list{display:none}
}
</style>
