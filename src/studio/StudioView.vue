<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useSoundPreferences } from '../composables/useSoundPreferences.js';
import { createStudioSound } from './sound.js';
import { tracks, presets, labels, items } from './layout.js';
import './studio.css';

const router=useRouter();
const canvas=ref(null), joystick=ref(null), markers=ref(null), sheet=ref(null);
const loading=ref(true), error=ref(''), panel=ref(''), focus=ref('drums'), moved=ref(false);
const position=ref(null), playing=ref([]), openBox=ref(false), seated=ref(false);
const note=ref(''), audioOn=ref(false), preparing=ref(false), lighting=ref(0);
const modes=['霓虹合奏','琥珀暖场','午夜蓝调'];
const {preferences, update:changeSound}=useSoundPreferences();
const sound=createStudioSound();
const levels=ref(Object.fromEntries(tracks.map(t=>[t.id,100])));
function adjust(id,value) {
  levels.value[id]=value;
  sound.setLevel(id,value/100);
}
const isTrack=id=>tracks.some(t=>t.id===id);
const included=id=>playing.value.includes(id);
const full=computed(()=>playing.value.length===tracks.length);
const command=computed(()=>{
  if (isTrack(focus.value)) return (included(focus.value)?'停下':'加入')+labels[focus.value];
  return {amp:full.value?'停止合奏':'四轨合奏', lights:'切换灯光', desk:'打开调音台',
    couch:'坐一会儿', box:openBox.value?'合上纸箱':'打开纸箱', door:'离开排练室'}[focus.value];
});
const landmarks=[
  ['鼓组',0,-2.82], ['吉他',-3.9,-1.5], ['贝斯',3.25,-1.9],
  ['调音台',3.25,.72], ['休息区',-3.02,.45], ['后门',0,2.73],
];
const panelTitle=computed(()=>panel.value==='map'?'排练室导览':'调音台');
let walk, timer, disposed=false, revision=0, previousTitle;
function say(message){
  clearTimeout(timer);
  note.value=message;
  timer=setTimeout(()=>{note.value='';},2900);
}
function retry(){ window.location.reload(); }
function exit(){
  if(history.state?.back?.startsWith('/')) router.back();
  else router.replace({path:'/',hash:'#home'});
}
function silence(){
  revision++;
  sound.stop();
  audioOn.value=preparing.value=false;
}
async function toggleSound(){
  if(preparing.value||audioOn.value){silence();say('已静音，保留当前声部');return;}
  if(preferences.muted||!preferences.effects){
    show('mix');
    return;
  }
  const token=++revision;
  preparing.value=true;
  sound.setVolume(preferences.effects);
  const ok=await sound.start();
  if(disposed||token!==revision)return;
  preparing.value=false;
  audioOn.value=ok;
  say(ok?(playing.value.length?'正在合奏 · 120 BPM':'声音已开，点乐器加入合奏'):'声音暂时不可用，可继续静音排练');
}
watch(()=>[preferences.effects,preferences.muted],()=>{
  if(!preferences.effects||preferences.muted)silence();
  else sound.setVolume(preferences.effects);
});
function refresh(){
  walk?.update(lighting.value,openBox.value,playing.value);
}
function channel(id){
  if(id==='amp')playing.value=full.value?[]:tracks.map(t=>t.id);
  else playing.value=included(id)?playing.value.filter(k=>k!==id):[...playing.value,id];
  sound.setTracks(playing.value);
  refresh();
  const message=id==='amp'?(full.value?'四轨合奏':'已停止合奏'):
    (id==='mic'?'合成旋律':labels[id])+(included(id)?'已加入':'已停下');
  say(message+(!audioOn.value&&playing.value.length?' · 点「开声」试听':''));
}
function show(id){
  if(sheet.value.open)return;
  position.value=walk && {...walk.player};
  walk?.pause(true);
  panel.value=id;
  sheet.value.showModal();
  sheet.value.scrollTop=0;
}
function resume(){
  panel.value='';
  if(!document.hidden)walk?.pause(false);
}
function jump(id){
  walk.teleport(id);
  moved.value=true;
  seated.value=false;
  sheet.value.close();
  say(presets[id][0]);
}
function act(id){
  if(!id)return;
  if(isTrack(id)||id==='amp')channel(id);
  if(id==='lights'){
    lighting.value=(lighting.value+1)%modes.length;
    refresh();say(modes[lighting.value]);
  }
  if(id==='box'){
    openBox.value=!openBox.value;
    refresh();
    say(openBox.value?'四盒排练带，一人一色。':'纸箱收好了');
  }
  if(id==='desk')show('mix');
  if(id==='couch') {
    seated.value=walk.sit();
    say(seated.value?'坐下来听一会儿，移动即可起身':'已起身');
  }
  if(id==='door')exit();
}
function hide(){
  if(document.hidden||!sheet.value?.open)walk?.pause(document.hidden);
  if(document.hidden)silence();
}
function stopPage(){
  silence();walk?.pause(true);
}
function failed(reason){
  silence();
  error.value=reason;
  loading.value=false;
  walk?.dispose();
  walk=null;
}
function keydown(e){
  if(sheet.value?.open || e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
  if(e.key==='Escape')exit();
  if(e.code==='KeyM' && walk)show('map');
}
onMounted(async()=>{
  previousTitle=document.title;
  document.title='3D 排练室 · 一里小屋';
  window.addEventListener('keydown',keydown);
  window.addEventListener('pagehide',stopPage);
  window.addEventListener('pageshow',hide);
  window.addEventListener('hitori:audio-device-change',silence);
  document.addEventListener('visibilitychange',hide);
  let createWalk;
  try{({createWalk}=await import('./walk.js'));}
  catch{if(!disposed)failed('排练室资源未载入，请检查网络后重试。');return;}
  if(disposed)return;
  try{
    walk=createWalk({
      canvas:canvas.value,joystick:joystick.value,markers:markers.value,
      action:act,focus:id=>{focus.value=id;},
      onMove:()=>{moved.value=true;seated.value=walk.player.seated;},
      lost:()=>failed('3D 画面已中断，可重新进入。')
    });
    walk.teleport('start');
    refresh();
    loading.value=false;
    canvas.value.focus({preventScroll:true});
  } catch(err){
    console.warn('3D studio',err);
    failed('当前浏览器无法开启 3D 画面，请使用支持 WebGL 2 的浏览器。');
  }
});
onBeforeUnmount(()=>{
  disposed=true;
  document.title=previousTitle;
  window.removeEventListener('keydown',keydown);
  window.removeEventListener('pagehide',stopPage);
  window.removeEventListener('pageshow',hide);
  window.removeEventListener('hitori:audio-device-change',silence);
  document.removeEventListener('visibilitychange',hide);
  clearTimeout(timer);
  sound.dispose();
  walk?.dispose();
});
</script>

<template>
  <main id="main" class="studio-view" :data-focus="focus" :data-look="lighting" :data-ready="!loading&&!error" :data-seated="seated" :data-open-box="openBox">
    <canvas ref="canvas" tabindex="0" aria-label="3D 排练室。按 W A S D 移动，左右方向键转身，R 和 F 抬头与低头，E 互动，M 导览，Esc 离开。"></canvas>
    <div ref="markers" class="studio-markers" aria-hidden="true">
      <span v-for="(label,id) in labels" :key="id" hidden :data-id="id" :class="{playing:included(id), current:focus===id}"><i></i></span>
    </div>
    <div class="studio-top">
      <h1><em>STARRY<span>★</span></em><small>B1 排练室</small></h1>
      <div class="studio-tools">
        <button type="button" :disabled="loading||!!error" aria-label="排练室导览" @click="show('map')">
          <svg viewBox="0 0 24 24"><path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/></svg><span>导览</span>
        </button>
        <button type="button" :disabled="loading||!!error" :aria-label="'切换灯光，当前'+modes[lighting]" @click="act('lights')">
          <svg viewBox="0 0 24 24"><path d="M8 16c0-3-3-3-3-8a7 7 0 0 1 14 0c0 5-3 5-3 8zM9 19h6m-5 3h4M12 15v-5l2-2m-2 2-2-2"/></svg><span>灯光</span>
        </button>
        <button type="button" class="studio-audio" :aria-pressed="audioOn" @click="toggleSound">
          <svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3z"/><path v-if="audioOn" d="M16 8q4 4 0 8M19 5q7 7 0 14"/><path v-else d="m17 10 5 5m0-5-5 5"/></svg>{{ preparing?'准备中':audioOn?'静音':'开声' }}
        </button>
        <button type="button" class="studio-exit" aria-label="离开排练室" @click="exit">
          <svg viewBox="0 0 24 24"><path d="M14 6V3H3v18h11v-3M9 12h13m-5-5 5 5-5 5"/></svg><span>离开</span>
        </button>
      </div>
    </div>
    <div v-if="loading||error" class="studio-wait" role="status">
      <b>STARRY <i>★</i></b>
      <p>{{ error||'正在布置舞台，连接乐器…' }}</p>
      <template v-if="error">
        <button type="button" @click="retry">重新进入</button>
        <button type="button" @click="show('mix')">使用调音台</button>
      </template>
    </div>
    <div v-show="!loading&&!error" class="studio-controls">
      <div class="studio-hints" role="status" aria-live="polite">
        <span v-if="note">{{ note }}</span>
        <span v-else-if="!moved">拖动看四周 · 点乐器加入合奏</span>
      </div>
      <div class="studio-move">
        <div aria-hidden="true" class="studio-stick" ref="joystick">
          <svg viewBox="0 0 100 100"><path d="m44 14 6-6 6 6M44 86l6 6 6-6M14 44l-6 6 6 6m72-12 6 6-6 6"/></svg><i></i>
        </div>
        <div class="studio-keys" aria-hidden="true"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div>
        <span>移动</span>
      </div>
      <button type="button" class="studio-mix" @click="show('mix')" :aria-label="'调音台，已加入 '+playing.length+' 个声部'">
        <span><svg viewBox="0 0 24 24"><path d="M4 5v14M12 3v18M20 5v14M1 9h6m2 6h6m2-7h6"/></svg>调音台 <b>{{ playing.length }} / 4</b></span>
        <i v-for="t in tracks" :key="t.id" :class="{on:included(t.id)}" :style="{'--channel':t.color, '--level':levels[t.id]/100}"></i>
      </button>
      <button v-if="seated||command" type="button" class="studio-act" @click="act(seated?'couch':focus)">
        <kbd>E</kbd>{{ seated?'起身':command }}
      </button>
    </div>
    <dialog ref="sheet" class="studio-sheet" aria-labelledby="studio-sheet-title" @close="resume" @click.self="sheet.close()">
      <div>
        <header><h2 id="studio-sheet-title">{{ panelTitle }}</h2><button type="button" aria-label="关闭面板" autofocus @click="sheet.close()">×</button></header>
        <template v-if="panel==='map'">
          <p>点下方位置直接过去，也可以用摇杆或 WASD 自由走动。</p>
          <svg class="studio-plan" viewBox="-6 -4.7 12 9.4" aria-label="排练室平面图，箭头为你的位置">
            <rect x="-5.8" y="-4.5" width="11.6" height="9" fill="#32283d" stroke="#edd9b5" stroke-width=".06"/>
            <rect x="-5.75" y="-4.44" width="11.5" height="3.35" fill="#764056"/>
            <rect v-for="([x,z,w,d],id) in items" :key="id" :x="x-w/2" :y="z-d/2" :width="w" :height="d" rx=".1" :fill="tracks.find(t=>t.id===id)?.color||'#b29191'"/>
            <g font-size=".54" text-anchor="middle" font-weight="bold">
              <text v-for="([label,x,z],i) in landmarks" :key="label" :x="x" :y="z" :fill="i===0?'#352036':'#fff5e1'">{{ label }}</text>
            </g>
            <path v-if="position" :transform="'translate('+position.x+' '+position.z+') rotate('+(-position.yaw*180/Math.PI)+')'" d="M0-.38 .25.26 0 .14 -.25.26Z" fill="#ffdd68" stroke="#20142b" stroke-width=".038"/>
          </svg>
          <div class="studio-jumps"><button v-for="(point,id) in presets" :key="id" type="button" @click="jump(id)">{{ point[0] }}</button></div>
          <p>拖动画面转身，轻点物品互动。点招牌换灯，点音箱控制全乐队。沙发能坐，纸箱也能打开。</p>
          <p class="keyboard-help">← → 转身　R / F 抬头低头　E 互动　M 导览　Esc 离开</p>
        </template>
        <template v-else-if="panel==='mix'">
          <p>原创排练曲 · 120 BPM　/　四小节循环<br>点乐器加入，滑动推子调音量。麦克风只播放合成旋律。</p>
          <div class="studio-channels">
            <div v-for="t in tracks" :key="t.id" :style="{'--channel':t.color}">
              <button type="button" :aria-pressed="included(t.id)" @click="channel(t.id)">
                {{ t.label }}<small>{{ included(t.id)?'已加入':'加入 ＋' }}</small>
              </button>
              <input type="range" :aria-label="t.label+'音量'" aria-orientation="vertical" :aria-valuetext="levels[t.id]+'%'"
                min="0" max="100" :value="levels[t.id]" @input="adjust(t.id,+$event.target.value)">
              <b>{{ levels[t.id] }}%</b><small>{{ t.role }}</small>
            </div>
          </div>
          <div class="studio-bus">
            <button type="button" @click="channel('amp')">{{ full?'停止合奏':'四轨合奏' }}</button>
            <button v-if="preferences.muted" type="button" @click="changeSound({muted:false})">解除全站静音</button>
            <button v-else type="button" :disabled="!preferences.effects" :aria-pressed="audioOn" @click="toggleSound">{{ preparing?'取消准备':audioOn?'静音':'开声试听' }}</button>
          </div>
          <label>全站互动音量 <input type="range" min="0" max=".5" step=".01" :value="preferences.effects" @input="changeSound({effects:+$event.target.value})">{{ Math.round(preferences.effects*200) }}%</label>
          <p v-if="preferences.muted || !preferences.effects">当前已静音，可调整上方设置。离开排练室会停止合奏。</p>
        </template>
      </div>
    </dialog>
  </main>
</template>
