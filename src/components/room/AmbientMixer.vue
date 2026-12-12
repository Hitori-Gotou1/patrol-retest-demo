<script setup>
import AmbientStreet from './AmbientStreet.vue';
import { useMediaFocus } from '../../composables/useMediaFocus.js';
import { recordActivity } from '../../room/activityLog.js';
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { ambientLayers, ambientLights, ambientPresets } from '../../data/playroom.js';
import { validateAmbient } from '../../room/playroom.js';
import { useLocalDraft } from '../../composables/useLocalDraft.js';
import { useSoundPreferences } from '../../composables/useSoundPreferences.js';
import { createAmbientAudioEngine } from '../../audio/ambientAudioEngine.js';
import { downloadStage } from '../../room/exportImage.js';
const claimMedia=useMediaFocus('ambient',stop);
const maxScenes = 6;
const validate=v=>{if(!v||v.version!==1)throw new Error('invalid ambience');return {version:1,current:validateAmbient(v.current),scenes:(Array.isArray(v.scenes)?v.scenes:[]).slice(0,maxScenes).map(validateAmbient)};};
const {state,saved}=useLocalDraft('hitori-room:ambience:v1',{version:1,current:validateAmbient(ambientPresets[0]),scenes:[]},validate);
const sounds=useSoundPreferences(),ambientVolume=sounds.effective('ambience');
const playing=ref(false),starting=ref(false),message=ref('按下播放，再让夜晚慢慢响起来。'),stage=ref(null),busy=ref(false);
const removed = shallowRef(null);
const lastLoaded = shallowRef(null);
const lights = Object.fromEntries(ambientLights.map(light => [light.id, light]));
const monitor = ref(null);
const active = ref(ambientLayers[0]);
const mobile = ref(false), compact = ref(false), offscreen = ref({});
const showDetail = computed(() => mobile.value && offscreen.value[active.value.id]);
const crops = {
  rain: [30, 98, 345, 170], street: [45, 231, 282, 179],
  tuning: [327, 259, 356, 281], crowd: [490, 287, 201, 268]
};
let visibility, resize, narrow, short;
function watchStreet() {
  mobile.value = narrow.matches;
  compact.value = short.matches;
  visibility?.disconnect();
  if (!mobile.value) return;
  const inset = Math.ceil(document.querySelector('.site-navigation-header')?.getBoundingClientRect().bottom || 0);
  monitor.value?.style.setProperty('--nav-bottom', inset + 'px');
  visibility = new IntersectionObserver(entries => {
    for (const entry of entries) offscreen.value[entry.target.dataset.detail] = !entry.isIntersecting;
  }, { rootMargin: `-${inset}px 0px 0px 0px` });
  stage.value.querySelectorAll('[data-detail]').forEach(el => visibility.observe(el));
}
onMounted(() => {
  narrow = matchMedia('(max-width:760px), (max-height:480px) and (pointer:coarse)');
  short = matchMedia('(max-height:540px)');
  narrow.addEventListener('change', watchStreet);
  short.addEventListener('change', watchStreet);
  resize = new ResizeObserver(watchStreet);
  const header = document.querySelector('.site-navigation-header');
  if (header) resize.observe(header);
  watchStreet();
});
onBeforeUnmount(() => {
  narrow.removeEventListener('change', watchStreet);
  short.removeEventListener('change', watchStreet);
  resize.disconnect();
  visibility?.disconnect();
});
const percent = level => Math.round(level * 100);
const matchingScene = computed(() => {
  const { current, scenes } = state.value;
  const matches = scene => scene.name === current.name && scene.light === current.light
    && ambientLayers.every(({ id }) => scene.levels[id] === current.levels[id]);
  const loaded = lastLoaded.value;
  return scenes.includes(loaded) && matches(loaded) ? loaded : scenes.find(matches);
});
let alive=true,generation=0;
const engine=createAmbientAudioEngine({createContext:()=>{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw new Error('unavailable');return new Audio();},isHidden:()=>document.hidden});
const palette=computed(()=>({violet:['#29283e','#b69bc9','#e7c686'],amber:['#3e313c','#d39d9b','#f4ce88'],blue:['#202f45','#8dbbc8','#c1d7cc']}[state.value.current.light]));
watch(()=>state.value.current.levels,levels=>engine.setLevels(levels),{deep:true,immediate:true});
watch(ambientVolume,volume=>engine.setVolume(volume),{immediate:true});
watch(()=>sounds.preferences.muted,muted=>{if(muted&&(playing.value||starting.value)){stop();message.value='总静音已开启，夜晚安静下来了。';}});
async function play(){
  if(starting.value||playing.value)return;starting.value=true;const token=++generation;
  if(sounds.preferences.muted){starting.value=false;message.value='请先关闭总静音，再播放环境声。';return;}
  const enabling=Promise.resolve(true),beginning=engine.start();
  try{const [enabled,started]=await Promise.all([enabling,beginning]);if(!alive||token!==generation){engine.stop();return;}playing.value=enabled&&started;if(playing.value)claimMedia();if(!playing.value)engine.stop();message.value=playing.value?'今晚的声音，正在这里。':'声音暂时没有准备好，请再点一次播放。';}
  finally{if(alive)starting.value=false;}
}
function stop(){generation++;engine.stop();playing.value=false;starting.value=false;}
function preset(item){state.value.current=validateAmbient(item);message.value=`换成了「${item.name}」，也可以继续调整。`;}
function loadScene(scene) {
  preset(scene);
  lastLoaded.value = scene;
}
function saveScene() {
  const current = validateAmbient(state.value.current);
  if (!current.name.trim()) { message.value = '先给这段氛围起个名字吧。'; return; }

  const scenes = state.value.scenes;
  const loadedIndex = lastLoaded.value?.name === current.name ? scenes.indexOf(lastLoaded.value) : -1;
  const index = loadedIndex >= 0 ? loadedIndex : scenes.findIndex(scene => scene.name === current.name);
  if (index < 0 && scenes.length >= maxScenes) {
    message.value = '最多保存六种氛围，移走一张场景卡后再保存。';
    return;
  }
  if (index >= 0) Object.assign(scenes[index], current);
  else scenes.push(current);
  message.value = `「${current.name}」已放进本机的声音收藏。`;
  recordActivity('ambient', current.name, JSON.stringify(current));
}
function removeScene(index) {
  const [scene] = state.value.scenes.splice(index, 1);
  removed.value = { index, scene };
  message.value = '已移走这张场景卡，可以撤销。';
}
function restoreScene() {
  if (!removed.value || state.value.scenes.length >= maxScenes) return;
  const { index, scene } = removed.value;
  state.value.scenes.splice(index, 0, scene);
  removed.value = null;
  message.value = `已恢复「${scene.name}」。`;
}
function hidden(){if(document.hidden&&(playing.value||starting.value)){stop();message.value='离开页面时已暂停，回来后可主动继续播放。';}}
async function card(){busy.value=true;try{await downloadStage(stage.value,'starry-night-sound-card.png');message.value='氛围卡已生成，记录下今晚的声音配方。';}catch(e){message.value=e.message;}finally{busy.value=false;}}
onMounted(()=>document.addEventListener('visibilitychange',hidden));
onBeforeUnmount(()=>{alive=false;stop();engine.dispose();document.removeEventListener('visibilitychange',hidden);});
</script>
<template>
  <section class="room-panel ambient-room" aria-labelledby="ambient-title">
    <header class="activity-title">
      <p class="play-eyebrow">STARRY 窗边的声音</p>
      <h2 id="ambient-title">雨停之前，在这里坐一会儿。</h2>
      <p class="room-intro">窗外的四层声音，推高一层就亮起一处。点播放再听。</p>
    </header>
    <div class="ambient-spread"><div class="play-preview ambient-preview" :data-playing="playing">
      <svg ref="stage" viewBox="0 0 720 840" role="img" aria-label="今晚 STARRY 的氛围场景卡">
        <rect width="720" height="840" :fill="palette[0]"/>
        <rect x="13" y="13" width="694" height="814" fill="none" :stroke="palette[1]" opacity=".74"/>
        <text x="31" y="58" font-family="sans-serif" :font-size="state.current.name.length > 19 ? 23 : 31" font-weight="730" :fill="palette[2]">{{ state.current.name }}</text>
        <text x="688" y="78" text-anchor="end" font-family="monospace" font-size="13" letter-spacing="2" fill="#f5e6dd">HITORI ROOM / STARRY</text>
        <g id="ambient-street-art"><AmbientStreet :light="state.current.light" :levels="state.current.levels"/></g>
        <g data-editor-only fill="none" pointer-events="none">
          <rect v-for="(crop, id) in crops" :key="id" :data-detail="id" :x="crop[0]" :y="crop[1]"
            :width="crop[2]" :height="crop[3]"/>
        </g>
        <g v-for="(layer, index) in ambientLayers" :key="layer.id"
          :transform="`translate(${33 + index % 2 * 334},${631 + Math.floor(index / 2) * 83})`">
          <text :fill="palette[2]" font-family="sans-serif" font-size="22" font-weight="700">{{ layer.label }}</text>
          <text x="294" text-anchor="end" fill="#f8ebdf" font-family="monospace" font-size="22">{{ percent(state.current.levels[layer.id]) }}%</text>
          <path d="M1 19h292" :stroke="palette[1]" opacity=".55" stroke-width="3.5"/>
          <path :d="`M1 19h${292 * state.current.levels[layer.id]}`" :stroke="palette[2]" stroke-width="4.5"/>
        </g>
      </svg>

      <div id="ambient-desktop-transport"></div>
    </div><div class="ambient-controls">
      <div class="ambient-bank" ref="monitor">
        <div class="ambient-monitor" :class="{ pinned: showDetail && !compact }">
          <div class="ambient-detail" aria-hidden="true">
            <template v-if="showDetail && !compact">
              <div>{{ active.label }}<b>{{ percent(state.current.levels[active.id]) }}%</b></div>
              <svg :viewBox="crops[active.id].join(' ')"><use href="#ambient-street-art"/></svg>
            </template>
          </div>
          <Teleport defer to="#ambient-desktop-transport" :disabled="mobile">
            <div class="room-actions ambient-transport">
              <button v-if="!playing" id="ambient-play" type="button" class="primary" :disabled="starting" @click="play">{{starting?'准备声音…':'播放今晚的氛围'}}</button>
              <button v-else id="ambient-stop" type="button" class="primary" @click="stop();message='已暂停，窗外的夜晚留在这里。'">暂停氛围</button>
              <button type="button" :disabled="busy" @click="card">保存氛围卡 ↓</button>
            </div>
          </Teleport>
        </div>
        <h3 class="play-subheading">街景的四层声音</h3>
        <div class="ambient-layer" v-for="layer in ambientLayers" :key="layer.id">
          <label :for="`ambient-${layer.id}`"><strong>{{layer.label}}</strong><span>{{percent(state.current.levels[layer.id])}}%</span></label>
          <input @focus="active = layer" @pointerdown="active = layer" @input="active = layer"
            :id="`ambient-${layer.id}`" v-model.number="state.current.levels[layer.id]" class="play-range" type="range" min="0" max="1" step="0.01" :aria-valuetext="`${percent(state.current.levels[layer.id])}%`">
          <p>{{layer.hint}}</p>
          <svg v-if="showDetail && compact && active.id === layer.id" class="ambient-inline" :viewBox="crops[layer.id].join(' ')" aria-hidden="true"><use href="#ambient-street-art"/></svg>
        </div>
      </div>
      <label class="room-field" for="ambient-volume">音量 {{Math.round(sounds.preferences.ambience*200)}}%<input id="ambient-volume" class="play-range" type="range" min="0" max="0.5" step="0.01" :value="sounds.preferences.ambience" @input="sounds.update({ambience:Number($event.target.value)})"></label>
      <h3 class="play-subheading">灯光，也换一种颜色</h3><div class="play-toolbar"><button v-for="{ id, label } in ambientLights" :key="id" type="button" :aria-pressed="state.current.light===id" @click="state.current.light=id">{{label}}</button></div>
      <h3 class="play-subheading">从一个夜晚开始</h3><div class="play-toolbar"><button v-for="item in ambientPresets" :key="item.id" type="button" @click="preset(item)">{{item.name}}</button></div>
      <label class="room-field" for="ambient-name">这一段氛围的名字<input id="ambient-name" v-model="state.current.name" maxlength="28"></label>
      <button type="button" @click="saveScene">把当前氛围放进收藏 ＋</button><p class="room-status" role="status">{{message}}</p>
    </div></div>
    <section v-if="state.scenes.length || removed" class="ambient-saved" aria-labelledby="ambient-saved-title">
      <h3 id="ambient-saved-title" class="play-subheading">你留下的声音 · {{ state.scenes.length }} / {{ maxScenes }}</h3>
      <ul class="ambient-receipts">
        <li v-for="(scene, index) in state.scenes" :key="`${scene.name}-${index}`" class="ambient-receipt">
          <button type="button" class="ambient-recipe" :class="{ 'is-current': scene === matchingScene }" @click="loadScene(scene)">
            <span class="ambient-recipe-header"><strong>{{ scene.name }}</strong><span>载入</span></span>
            <span class="ambient-recipe-meta">
              <span class="ambient-recipe-light"><span aria-hidden="true" :style="{ backgroundColor: lights[scene.light].color }"></span>{{ lights[scene.light].label }}</span>
              <span v-if="scene === matchingScene" class="ambient-recipe-status">当前完全一致</span>
              <span v-else-if="scene === lastLoaded" class="ambient-recipe-status">上次载入</span>
            </span>
            <span class="ambient-recipe-levels">
              <span v-for="{ id, label } in ambientLayers" :key="id" class="ambient-recipe-level">
                <span>{{ label }} <b>{{ percent(scene.levels[id]) }}%</b></span>
                <span class="ambient-recipe-track" aria-hidden="true"><span :style="{ width: `${percent(scene.levels[id])}%` }"></span></span>
              </span>
            </span>
          </button>
          <button type="button" class="ambient-remove" :aria-label="`移走${scene.name}`" @click="removeScene(index)">移走</button>
        </li>
      </ul>
      <button v-if="removed && state.scenes.length < maxScenes" type="button" @click="restoreScene">撤销移走</button>
    </section>
    <p class="play-footer-note">{{saved?'配方与收藏自动保存在这台设备。':'浏览器无法保存，可以下载氛围卡记录配方。'}} 全站总静音也能暂停氛围；离开页面或切到后台会停止播放，返回后不会自动响起。</p>
  </section>
</template>
<style scoped>
.ambient-spread { display:grid; grid-template-columns:minmax(0,1fr) minmax(250px,.88fr); align-items:start; gap:clamp(12px,3vw,34px); }
.ambient-preview { padding:8px; border:1px solid #775f78; background:#2d2533; width:100%; max-width:510px; margin-inline:auto; }
.ambient-preview svg { margin-inline:auto; width:100%; height:auto; }
.ambient-transport { display:flex; justify-content:center; margin:7px 0 0; gap:5px; }
.ambient-transport button { min-height:44px; }
.ambient-controls { min-width:0; }
.ambient-controls .play-subheading { margin:7px 0 8px; }
.ambient-layer { margin:0 0 5px; padding:6px 10px; background:#fff8ed; border:1px solid #c9af9f; }
.ambient-layer label { display:flex; justify-content:space-between; gap:9px; color:#573c50; }
.ambient-layer label span { color:#503945; font-family:var(--mono,monospace); }
.ambient-layer p { font-size:11px; color:#735562; margin:0; }
.ambient-layer input { margin:1px 0; width:100%; min-height:32px; }
.ambient-controls .play-toolbar button { min-height:44px; }
.ambient-receipts { display:grid; gap:.6rem; list-style:none; margin:0 0 .55rem; padding:0; }
.ambient-receipt { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:.45rem; align-items:center; }
.ambient-receipt .ambient-recipe {
  display:grid; gap:.45rem; justify-content:stretch; min-width:0;
  padding:.55rem .7rem .65rem; text-align:left; background:#fff8ed; color:#51384c;
}
.ambient-receipt .ambient-recipe:hover { background:#f8ecde; }
.ambient-receipt .ambient-recipe.is-current { border-color:#90607a; background:#f8e8e7; }
.ambient-recipe-header { display:flex; justify-content:space-between; align-items:baseline; gap:.4rem; font-size:.875rem; }
.ambient-recipe-header strong { font-size:1rem; overflow-wrap:anywhere; }
.ambient-recipe-header > span { flex:none; color:#704359; text-decoration:underline; text-underline-offset:.16em; }
.ambient-recipe-meta { display:flex; flex-wrap:wrap; align-items:center; gap:.25rem .7rem; font-size:.8125rem; color:#63475c; }
.ambient-recipe-light { display:inline-flex; align-items:center; gap:.35rem; }
.ambient-recipe-light > span { display:block; flex:none; width:.8rem; height:.8rem; border:1px solid #7b5d70; border-radius:50%; }
.ambient-recipe-status { font-weight:700; color:#73415b; }
.ambient-recipe-levels { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:.45rem 1rem; }
.ambient-recipe-level { display:grid; gap:.16rem; min-width:0; font-size:.875rem; line-height:1.35; }
.ambient-recipe-level > span:first-child { display:flex; align-items:baseline; flex-wrap:wrap; justify-content:space-between; gap:0 .3rem; overflow-wrap:anywhere; }
.ambient-recipe-level b { font-family:var(--mono,monospace); font-variant-numeric:tabular-nums; white-space:nowrap; }
.ambient-recipe-track, .ambient-recipe-track > span { display:block; height:.21rem; border-radius:2px; }
.ambient-recipe-track { background:#e7d6d5; }
.ambient-recipe-track > span { background:#966681; }
.ambient-receipt .ambient-remove { min-width:44px; min-height:44px; padding:.4rem .6rem; white-space:nowrap; font-size:.875rem; }
.ambient-detail { display:none; }
.ambient-inline { position:absolute; right:6px; bottom:2px; width:92px; height:56px; pointer-events:none; }
@media(max-width:760px), (max-height:480px) and (pointer:coarse) {
  .ambient-bank { --detail-height:98px; display:flow-root; }
  .ambient-monitor { pointer-events:none; margin-top:calc(-1 * var(--detail-height) - 18px); position:relative; z-index:3; }
  .ambient-monitor.pinned { position:sticky; top:var(--nav-bottom); }
  .ambient-monitor .ambient-transport button { pointer-events:auto; }
  .ambient-monitor .ambient-transport { background:#2d2533; padding:5px; margin:0; }
  .ambient-detail { display:flex; height:var(--detail-height); pointer-events:none; }
  .ambient-detail:not(:empty) { background:#2d2533; padding:5px 10px; color:#fff4e2; align-items:center; justify-content:space-between; font-size:13px; }
  .ambient-detail b { display:block; color:#ffdc86; font:700 23px var(--mono,monospace); font-variant-numeric:tabular-nums; }
  .ambient-detail svg { height:100%; width:62%; }
  .ambient-layer input, .ambient-layer { scroll-margin-top:calc(var(--nav-bottom) + 164px); }
  #ambient-desktop-transport { display:none; }

  .ambient-spread { grid-template-columns:minmax(0,1fr); }
  .ambient-preview { padding:5px; }
  .ambient-controls .play-toolbar { flex-wrap:wrap; }
  .ambient-recipe-levels { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
@media(max-height:540px) {
  .ambient-bank { --detail-height:0px; }
  .ambient-layer { position:relative; scroll-margin-top:calc(var(--nav-bottom) + 8px); }
  .ambient-layer p { min-height:58px; padding-right:96px; }
}
</style>
