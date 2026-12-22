<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSoundPreferences } from '../composables/useSoundPreferences.js';
import { createStudioSound } from './sound.js';
import { tracks, stage } from './layout.js';
import { home } from './homeLayout.js';
import RiffPad from './RiffPad.vue';
import './studio.css';

const router=useRouter(), route=useRoute();
const atHome=computed(()=>route.query.scene==='home');
const place=computed(()=>atHome.value?home:stage);
const title=computed(()=>atHome.value?'一里的家':'排练室');
const roomState=new Map();
const photo=ref(''), custom=ref(false), notes=ref(loadNotes());
const sketches=[
  {title:'海边的电车',text:'咔哒、咔哒。在车窗里跟着自己的倒影练了两站。',notes:[1,3,4,3,2,3,5,4]},
  {title:'壁橱里的回声',text:'门缝里漏进来一点光。空一拍，再把第一句弹给自己听。',notes:[3,2,1,0,3,2,1,4]},
  {title:'赶上末班车',text:'安可结束，鞋带还没系好。先把这串脚步声记下来吧。',notes:[1,2,3,4,5,4,3,2]},
];
function loadNotes(){
  try {
    const saved=JSON.parse(localStorage.getItem('hitori:studio:riff:1'));
    if(Array.isArray(saved)&&saved.length===8&&saved.every(n=>Number.isInteger(n)&&n>=0&&n<=5))return saved;
  } catch { /* Editing also works when storage is blocked. */ }
  return [1,3,4,3,2,3,5,4];
}
const canvas=ref(null), joystick=ref(null), markers=ref(null), sheet=ref(null);
const loading=ref(true), error=ref(''), panel=ref(''), focus=ref('drums'), moved=ref(false);
const position=ref(null), playing=ref([]), openBox=ref(false), seated=ref(false);
const note=ref(''), audioOn=ref(false), preparing=ref(false), lighting=ref(0);
const modes=computed(()=>place.value.modes);
const {preferences, update:changeSound}=useSoundPreferences();
const sound=createStudioSound();
const levels=ref(Object.fromEntries(tracks.map(t=>[t.id,100])));
function adjust(id,value) {
  levels.value[id]=value;
  sound.setLevel(id,value/100);
  walk?.request();
}
const isTrack=id=>tracks.some(t=>t.id===id);
const included=id=>playing.value.includes(id);
const full=computed(()=>playing.value.length===tracks.length);
const command=computed(()=>{
  if (isTrack(focus.value)) return (included(focus.value)?'停下':'加入')+trackName(focus.value);
  if (atHome.value) return {
    window:lighting.value?'看夕阳':'看月夜',recorder:'写八拍小样',closet:openBox.value?'合上壁橱':'拉开壁橱',
    notebook:'翻练习本',door:'去排练室',couch:'坐在床边'
  }[focus.value];
  return {amp:full.value?'停止合奏':'四轨合奏', lights:'切换灯光', desk:'打开调音台',
    couch:'坐一会儿', box:openBox.value?'合上纸箱':'打开纸箱', door:'离开排练室'}[focus.value];
});
const panelTitle=computed(()=>({
  map:title.value+'导览',mix:'调音台',notes:'一里的练习本',riff:'宅录小样 · 八拍',photo:'取景留念'
})[panel.value]);
const trackName=id=>id==='mic'&&custom.value?'宅录小样':stage.labels[id];
let walk, timer, disposed=false, revision=0, generation=0, previousTitle;
function travel(){
  if(loading.value)return;
  if(sheet.value.open)sheet.value.close();
  router.replace({path:'/studio',query:atHome.value?{}:{scene:'home'}});
}
function discardPhoto(){
  if(photo.value)URL.revokeObjectURL(photo.value);
  photo.value='';
}
async function shoot(){
  const token=generation;
  const blob=await walk.photo();
  if(disposed||token!==generation||sheet.value.open)return;
  if(!blob){say('未能生成照片，请重试');return;}
  photo.value=URL.createObjectURL(blob);
  show('photo');
}
function edit(seq){
  notes.value=seq;
  if(custom.value)sound.setMelody(seq);
}
function useDemo(){
  sound.setMelody(notes.value);
  custom.value=true;
  if(!included('mic'))channel('mic');
  if(!levels.value.mic)adjust('mic',100);
}
function demoPlay(){
  if(custom.value&&audioOn.value&&included('mic')&&levels.value.mic)return toggleSound();
  useDemo();
  if(!audioOn.value)toggleSound();
}
function sendDemo(){
  useDemo();
  if(atHome.value)travel();
  else {sheet.value.close();say(audioOn.value?'小样已加入合奏':'小样已加入 · 点「开声」试听');}
}
function restore(){
  sound.setMelody(null);
  custom.value=false;
  walk?.request();
}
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
  walk?.request();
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
  walk?.request();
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
    (id==='mic'&&!custom.value?'合成旋律':trackName(id))+(included(id)?'已加入':'已停下');
  say(message+(!audioOn.value&&playing.value.length?' · 点「开声」试听':''));
}
function show(id){
  position.value=walk && {...walk.player};
  walk?.pause(true);
  panel.value=id;
  if(!sheet.value.open)sheet.value.showModal();
  else sheet.value.querySelector('header button')?.focus({preventScroll:true});
  sheet.value.scrollTop=0;
}
function resume(){
  // A native close event may arrive after the next panel has opened.
  if(sheet.value?.open||!panel.value)return;
  discardPhoto();
  panel.value='';
  if(!document.hidden&&!loading.value)walk?.pause(false);
}
function jump(id){
  walk.teleport(id);
  moved.value=true;
  seated.value=false;
  sheet.value.close();
  resume();
  say(place.value.presets[id][0]);
}
function hideInCloset(){
  seated.value=walk.sit('nook');
  say('这里是秘密练习角 · 移动就能出去');
}
function act(id){
  if(!id||loading.value)return;
  if(isTrack(id)||id==='amp')channel(id);
  if(id==='lights'||id==='window'){
    lighting.value=(lighting.value+1)%modes.value.length;
    refresh();say(modes.value[lighting.value]);
  }
  if(id==='box'){
    openBox.value=!openBox.value;
    refresh();
    say(openBox.value?'四盒排练带，一人一色。':'纸箱收好了');
  }
  if(id==='closet'&&seated.value!=='nook'){
    openBox.value=!openBox.value;
    refresh();
    say(openBox.value?'壁橱里藏着一个练习角':'壁橱收好了');
  }
  if(id==='recorder')show('riff');
  if(id==='notebook')show('notes');
  if(id==='desk')show('mix');
  if(id==='couch') {
    seated.value=walk.sit();
    say(seated.value?'坐下来听一会儿，移动即可起身':'已起身');
  }
  if(id==='door') { if (atHome.value) travel(); else exit(); }
}
function hide(){
  if(!loading.value)walk?.pause(document.hidden||!!sheet.value?.open);
  if(document.hidden)silence();
}
function stopPage(){
  silence();walk?.pause(true);
}
function failed(reason){
  silence();
  if(sheet.value?.open)sheet.value.close();
  error.value=reason;
  loading.value=false;
  walk?.dispose();
  walk=null;
}
function keydown(e){
  if(sheet.value?.open || e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
  if(e.key==='Escape')exit();
  if(e.code==='KeyM' && walk&&!loading.value)show('map');
}
onMounted(()=>{
  previousTitle=document.title;

  window.addEventListener('keydown',keydown);
  window.addEventListener('pagehide',stopPage);
  window.addEventListener('pageshow',hide);
  window.addEventListener('hitori:audio-device-change',silence);
  document.addEventListener('visibilitychange',hide);
  watch(atHome,enter,{immediate:true,flush:'pre'});
});
async function enter(isHome,wasHome){
  const token=++generation;
  loading.value=true;
  clearTimeout(timer);
  error.value=note.value='';
  moved.value=false;
  document.title='3D '+title.value+' · 一里小屋';
  if(walk){
    walk.pause(true);
    roomState.set(wasHome,{pose:{...walk.player},look:lighting.value,open:openBox.value});
  }
  const saved=roomState.get(isHome);
  lighting.value=saved?.look??0;
  openBox.value=saved?.open??false;
  seated.value=saved?.pose.seated??false;
  const loadingRoom=isHome?import('./home.js'):import('./room.js');
  let modules;
  try { modules=await Promise.all([import('./walk.js'),loadingRoom,nextTick()]); }
  catch{if(!disposed&&token===generation)failed('场景资源未载入，请检查网络后重试。');return;}
  if(disposed||token!==generation)return;
  const [{createWalk},{buildRoom}]=modules;
  try{
    walk??=createWalk({
      canvas:canvas.value,joystick:joystick.value,markers:markers.value,meters:sound.meters,
      action:act,focus:id=>{focus.value=id;},
      onMove:()=>{moved.value=true;seated.value=walk.player.seated;},
      lost:()=>failed('3D 画面已中断，可重新进入。')
    });
    walk.enter(buildRoom,place.value,saved?.pose,lighting.value,openBox.value,playing.value);
    if (document.hidden||sheet.value.open)walk.pause(true);
    loading.value=false;
    if(!isHome&&custom.value&&included('mic'))say(audioOn.value?'小样已带到舞台':'小样已带到舞台 · 点「开声」试听');
    canvas.value.focus({preventScroll:true});
  } catch(err){
    console.warn('3D studio',err);
    failed('当前浏览器无法开启 3D 画面，请使用支持 WebGL 2 的浏览器。');
  }
}
onBeforeUnmount(()=>{
  disposed=true;
  discardPhoto();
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
  <main id="main" class="studio-view" :data-scene="atHome?'home':'stage'" :data-demo="custom" :data-focus="focus" :data-look="lighting" :data-ready="!loading&&!error" :data-seated="seated" :data-open-box="openBox">
    <canvas ref="canvas" tabindex="0" :aria-label="'3D '+title+'。按 W A S D 移动，左右方向键转身，R 和 F 抬头与低头，E 互动，M 导览，Esc 离开。'"></canvas>
    <div v-show="!loading&&!error" ref="markers" class="studio-markers" aria-hidden="true">
      <span v-for="(label,id) in place.labels" :key="id" hidden :data-id="id" :class="{playing:included(id), current:focus===id}"><i></i></span>
    </div>
    <div class="studio-top">
      <h1 v-if="atHome" class="house-brand"><em>一里的家</em><small>BEDROOM</small></h1>
      <h1 v-else><em>STARRY<span>★</span></em><small>B1 排练室</small></h1>
      <div class="studio-tools">
        <button type="button" :disabled="loading||!!error" :aria-label="title+'导览'" @click="show('map')">
          <svg viewBox="0 0 24 24"><path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/></svg><span>导览</span>
        </button>
        <button type="button" :disabled="loading||!!error" :aria-label="'切换灯光，当前'+modes[lighting]" @click="act('lights')">
          <svg viewBox="0 0 24 24"><path d="M8 16c0-3-3-3-3-8a7 7 0 0 1 14 0c0 5-3 5-3 8zM9 19h6m-5 3h4M12 15v-5l2-2m-2 2-2-2"/></svg><span>{{ atHome?'昼夜':'灯光' }}</span>
        </button>
        <button type="button" :disabled="loading" class="studio-audio" :aria-pressed="audioOn" @click="toggleSound">
          <svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3z"/><path v-if="audioOn" d="M16 8q4 4 0 8M19 5q7 7 0 14"/><path v-else d="m17 10 5 5m0-5-5 5"/></svg>{{ preparing?'准备中':audioOn?'静音':'开声' }}
        </button>
        <button type="button" class="studio-exit" :aria-label="'离开'+title" @click="exit">
          <svg viewBox="0 0 24 24"><path d="M14 6V3H3v18h11v-3M9 12h13m-5-5 5 5-5 5"/></svg><span>离开</span>
        </button>
      </div>
    </div>
    <div v-if="loading||error" class="studio-wait" role="status">
      <b>{{ atHome?'一里的家':'STARRY' }} <i>★</i></b>
      <p>{{ error||(atHome?'正在打开房门…':'正在布置舞台，连接乐器…') }}</p>
      <template v-if="error">
        <button type="button" @click="travel">{{ atHome?'去排练室':'去一里的家' }}</button>
        <button type="button" @click="retry">重新进入</button>
        <button type="button" @click="show('mix')">使用调音台</button>
      </template>
    </div>
    <div v-show="!loading&&!error" class="studio-controls">
      <div class="studio-shortcuts">
        <button type="button" class="studio-travel" @click="travel">
          <svg viewBox="0 0 24 24"><path d="M3 20V9l9-7 9 7v11h-6v-7H9v7Z"/></svg>
          {{ atHome?'去排练室':'去一里的家' }} ↗
        </button>
        <button type="button" class="studio-camera" aria-label="拍下当前画面" @click="shoot">
          <svg viewBox="0 0 24 24"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg>
        </button>
      </div>
      <div class="studio-hints" role="status" aria-live="polite">
        <span v-if="note">{{ note }}</span>
        <span v-else-if="!moved">{{ atHome?'拖动看四周 · 点电脑写小样':'拖动看四周 · 点乐器加入合奏' }}</span>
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
      <button v-if="atHome&&openBox&&!seated&&focus==='closet'" type="button" class="studio-hide" @click="hideInCloset">躲进去</button>
      <button v-if="seated||command" type="button" class="studio-act" @click="act(seated?'couch':focus)">
        <kbd>E</kbd>{{ seated==='nook'?'走出来':seated?'起身':command }}
      </button>
    </div>
    <dialog ref="sheet" :data-panel="panel" class="studio-sheet" aria-labelledby="studio-sheet-title" @close="resume" @click.self="sheet.close()">
      <div>
        <header><h2 id="studio-sheet-title">{{ panelTitle }}</h2><button type="button" aria-label="关闭面板" autofocus @click="sheet.close()">×</button></header>
        <template v-if="panel==='map'">
          <p>点下方位置直接过去，也可以用摇杆或 WASD 自由走动。</p>
          <svg class="studio-plan" :viewBox="atHome?'-3.1 -3 6.2 6':'-6 -4.7 12 9.4'" :aria-label="title+'平面图，箭头为你的位置'">
            <rect v-if="atHome" x="-2.91" y="-2.81" width="5.82" height="5.62" fill="#443148" stroke="#efc2ac" stroke-width=".04"/>
            <g v-else>
            <rect x="-5.8" y="-4.5" width="11.6" height="9" fill="#32283d" stroke="#edd9b5" stroke-width=".06"/>
            <rect x="-5.75" y="-4.44" width="11.5" height="3.35" fill="#764056"/>
            </g>
            <rect v-for="([x,z,w,d],id) in place.items" :key="id" :x="x-w/2" :y="z-d/2" :width="w" :height="d" rx=".1" :fill="tracks.find(t=>t.id===id)?.color||'#b29191'"/>
            <g :font-size="atHome?'.285':'.54'" text-anchor="middle" font-weight="bold">
              <text v-for="([label,x,z],i) in place.landmarks" :key="label" :x="x" :y="z" :fill="(atHome?i<4:i===0)?'#352036':'#fff5e1'">{{ label }}</text>
            </g>
            <path v-if="position" :transform="'translate('+position.x+' '+position.z+') rotate('+(-position.yaw*180/Math.PI)+') scale('+(atHome ? .62 : 1)+')'" d="M0-.38 .25.26 0 .14 -.25.26Z" fill="#ffdd68" stroke="#20142b" stroke-width=".038"/>
          </svg>
          <div class="studio-jumps"><button v-for="(point,id) in place.presets" :key="id" type="button" @click="jump(id)">{{ point[0] }}</button></div>
          <p v-if="atHome">点窗户切换夕阳和月夜。打开壁橱可以躲进去，练习本里的旋律可以在电脑上改写。</p>
          <p v-else>拖动画面转身，轻点物品互动。点招牌换灯，点音箱控制全乐队。沙发能坐，纸箱也能打开。</p>
          <p class="keyboard-help">← → 转身　R / F 抬头低头　E 互动　M 导览　Esc 离开</p>
        </template>
        <template v-else-if="panel==='photo'">
          <img class="snapshot" :src="photo" alt="当前场景的无界面照片">
          <a class="studio-download" :href="photo" :download="title+'.png'">保存照片 ↓</a>
          <p>也可以长按照片保存。</p>
        </template>
        <template v-else-if="panel==='notes'">
          <p>选一页带到录音桌，试试改写最后几个音。</p>
          <button v-for="(song,i) in sketches" :key="song.title" type="button" class="studio-page" @click="edit(song.notes);show('riff')">
            <b>0{{ i+1 }}　{{ song.title }} ↗</b><span>{{ song.text }}</span>
          </button>
        </template>
        <RiffPad v-else-if="panel==='riff'" :notes="notes" :home="atHome" :active="custom" :meters="sound.meters"
          :busy="preparing" :running="custom&&audioOn&&included('mic')&&levels.mic>0" :can-play="!preferences.muted&&!!preferences.effects"
          @edit="edit" @play="demoPlay" @send="sendDemo" @restore="restore" @mixer="show('mix')" />
        <template v-else-if="panel==='mix'">
          <p>原创排练曲 · 120 BPM　/　四小节循环<br>点乐器加入，滑动推子调音量。<button v-if="custom||atHome" type="button" class="edit-riff" @click="show('riff')">编辑小样 ↗</button><template v-else>麦克风只播放合成旋律。</template></p>
          <div class="studio-channels">
            <div v-for="t in tracks" :key="t.id" :style="{'--channel':t.color}">
              <button type="button" :aria-pressed="included(t.id)" @click="channel(t.id)">
                {{ trackName(t.id) }}<small>{{ included(t.id)?'已加入':'加入 ＋' }}</small>
              </button>
              <input type="range" :aria-label="trackName(t.id)+'音量'" aria-orientation="vertical" :aria-valuetext="levels[t.id]+'%'"
                min="0" max="100" :value="levels[t.id]" @input="adjust(t.id,+$event.target.value)">
              <b>{{ levels[t.id] }}%</b><small>{{ t.id==='mic'&&custom?'八拍吉他':t.role }}</small>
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
