<script setup>
import { ref, computed, inject, watch, shallowRef, onBeforeUnmount } from 'vue';
import { useChord } from '../composables/useChord.js';
import { interactionFeatures } from '../data/interactions.js';
import members from '../data/characters.json' with { type: 'json' };
import { liveModeActive } from '../composables/useInteractionSession.js';
import SceneAtmosphere from './motion/SceneAtmosphere.vue';
import SmoothFold from './motion/SmoothFold.vue';
import TheaterPanelArt from './TheaterPanelArt.vue';
import AftershowStageArt from './room/aftershow/AftershowStageArt.vue';
import { useSceneMotion } from '../composables/useSceneMotion.js';
const root = ref(null), growthOpen = ref(false);
const growthIllustrated = ref(false);
useSceneMotion(root);
import PlayroomPreview from './PlayroomPreview.vue';
const selected = ref('box');
const scenes = {
 name:{label:'突然被叫到名字',title:'叫、叫的是我吗？',text:'脑内已经排练了十种打招呼方式。现实进度：抬头，停顿，再停顿。',note:'社交电量：正在重新连接'},
 box:{label:'躲进纸箱充电',title:'纸箱里，暂时安全。',text:'先躲一小会儿。等心跳慢下来，再试着向外迈一步。',note:'社交电量：安静充电中'},
 guitar:{label:'终于拿起吉他',title:'这一次，让吉他先开口。',text:'说不出口的话，终于找到了出口。手指记得那些一个人练习的夜晚。',note:'社交电量：舞台限定满格'}
};
const knocks = inject('theaterKnocks');
const reply = ref(false);
watch(knocks, count => {
  if (count) {
    selected.value = 'box';
    reply.value = true;
  }
}, { immediate: true });
function chooseScene(id) {
  reply.value = false;
  selected.value = id;
}
const panelKey = computed(() => reply.value ? knocks.value : selected.value);
const current = computed(() => reply.value ? {
  title: '……是来找我的吗？',
  text: '纸箱里也轻轻地叩了两下。再等我一小会儿，我就把吉他拿出来。',
  note: '社交电量：收到你的信号'
} : scenes[selected.value]);
const growthChapters = [
  { title: '一个人，也认真练习。', text: '在房间里反复磨练技巧，在网络上以「吉他英雄」的身份分享演奏。', cast: ['hitori'] },
  { title: '有人邀请，就试着迈一步。', text: '虹夏的出现，让一个人的吉他声有了与鼓、贝斯和歌声相遇的机会。', cast: ['hitori', 'nijika'] },
  { title: '带着紧张，继续站上舞台。', text: '信心没有突然变满。但她开始为了伙伴，尝试把练习过的声音真正弹出来。', cast: [] }
].map(chapter => ({ ...chapter, cast: chapter.cast.map(id => members.find(member => member.id === id)) }));
const artworkUrl = path => import.meta.env.BASE_URL + path;

function toggleGrowth() {
  growthOpen.value = !growthOpen.value;
  if (growthOpen.value) growthIllustrated.value = true;
}

const fingering = [0, 2, 2, 0, 0, 0];
const { playing, stroke, message, play } = useChord();
const liveOpen = ref(false);
const liveLoading = ref(false);
const liveMessage = ref('');
const liveEntry = ref(null);
const LiveStage = shallowRef(null);
let disposed = false;
async function enterLive() {
  if (liveLoading.value || liveOpen.value) return;
  liveLoading.value = true;
  liveMessage.value = '';
  try {
    // 舞台与专属样式仅在首次入场时下载，之后重复使用已缓存的模块。
    LiveStage.value ||= (await import('./StarryLiveMode.vue')).default;
    if (disposed) return;
    liveModeActive.value = true;
    liveOpen.value = true;
  } catch {
    liveMessage.value = '舞台暂时没有准备好，请稍后再试一次。';
  } finally { liveLoading.value = false; }
}
function leaveLive() { liveOpen.value = false; liveModeActive.value = false; }
onBeforeUnmount(() => { disposed = true; liveModeActive.value = false; });
</script>
<template>
    <section ref="root" class="theater-scene scene" id="theater" data-scene-name="纸箱剧场" aria-labelledby="theater-title">
      <SceneAtmosphere kind="theater" />
      <div class="scene-inner">
        <div class="scene-heading" data-arrive="0"><div><span class="scene-kicker">纸箱剧场</span><h2 id="theater-title">嘘，纸箱里有人。</h2></div></div>
        <p class="scene-intro">如果此刻是一里，她的脑内小剧场大概已经开演了。</p>
      <div class="theater-section" data-arrive="1">

        <div class="scene-controls" role="group" aria-label="选择脑内小剧场情境">
          <button v-for="(scene, id) in scenes" :key="id" type="button" :data-scene="id"
            :aria-pressed="selected === id" aria-controls="bocchi-theater" @click="chooseScene(id)">
            <span class="theater-panel-preview"><TheaterPanelArt :scene="id" /></span><span>{{ scene.label }}</span>
          </button>
        </div>
        <div class="bocchi-theater" id="bocchi-theater" :data-scene="selected">
          <div :key="panelKey" class="theater-visual" aria-hidden="true"><TheaterPanelArt :scene="selected" :reply="reply" /></div>
          <div class="thought-panel">
            <div class="thought-bubble" role="status" aria-live="polite" aria-atomic="true">
              <div :key="panelKey" class="comic-copy"><h3 id="thought-title">{{ current.title }}</h3><p id="thought-text">{{ current.text }}</p><span id="scene-note">{{ current.note }}</span></div>
            </div>
          </div>
        </div>
        <div class="strum-row">
          <button id="strum-button" class="strum-button" :data-playing="playing || undefined"
            aria-describedby="strum-status" @click="play" type="button">
            <span :key="stroke" class="fretboard" aria-hidden="true">
              <i v-for="(fret, i) in fingering" :key="i" :style="{ animationDelay: i * 18 + 'ms' }">
                <b v-if="fret === 2"></b>
              </i>
            </span>
            <span id="strum-label">拨一下</span>
          </button>
          <div class="chord-score">
            <strong>Em</strong> {{ fingering.join(' ') }}
            <small>六弦 → 一弦</small>
          </div>
          <p class="strum-status" id="strum-status" role="status">{{ message }}</p>
        </div>
      </div>
      <div class="growth-note">
        <button type="button" class="growth-summary" :aria-expanded="growthOpen" aria-controls="growth-story" @click="toggleGrowth">
          <span><span class="growth-dot" aria-hidden="true"></span> 从房间到舞台，那些很小、很重要的变化</span>
          <span class="details-symbol" aria-hidden="true">＋</span>
        </button>
        <SmoothFold id="growth-story" :open="growthOpen">
          <ol v-if="growthIllustrated" class="growth-illustrations" role="list">
            <li v-for="chapter in growthChapters" :key="chapter.title">
              <div class="growth-frame" :class="{ 'growth-pair': chapter.cast.length === 2, 'growth-stage': !chapter.cast.length }" aria-hidden="true">
                <img v-for="member in chapter.cast" :key="member.id" :src="artworkUrl(member.artwork)"
                  :width="member.artworkSize.width" :height="member.artworkSize.height" alt="" decoding="async">
                <AftershowStageArt v-if="!chapter.cast.length" view="audience" :beat="8" embedded />
              </div>
              <div class="growth-caption"><strong>{{ chapter.title }}</strong><p>{{ chapter.text }}</p></div>
            </li>
          </ol>
        </SmoothFold>
      </div>
      <div v-if="interactionFeatures.liveMode" class="starry-ticket" data-arrive="2">
        <img class="starry-street" :src="artworkUrl('assets/interactions/starry-door.svg')" width="660" height="290"
          alt="晚灯下的 STARRY 门口，演出海报旁的门透出暖光" loading="lazy">
        <div class="starry-ticket-copy">
          <span>下北泽　/　LIVE HOUSE</span>
          <h3>房间之外，舞台之上。</h3>
          <p>给喜欢的成员打光，敲出今晚的节拍。</p>
          <RouterLink to="/studio" class="rehearsal-link">去 3D 排练室走走 ↗</RouterLink>
        </div>
        <button id="enter-starry" ref="liveEntry" type="button" :disabled="liveLoading" :aria-busy="liveLoading" @click="enterLive">
          <span class="starry-ticket-tear" aria-hidden="true"></span>
          <span><small>STARRY　/　ADMIT ONE</small><strong>{{ liveLoading ? '准备舞台…' : '进入现场' }} <span aria-hidden="true">↗</span></strong></span>
          <i aria-hidden="true"></i>
        </button>
        <p v-if="liveMessage" class="starry-entry-status" role="status">{{ liveMessage }}</p>
      </div>
      <RouterLink to="/room/stories" class="room-entry-link">把故事接下去 · 分支小剧场 ↗</RouterLink>
      <PlayroomPreview />
      </div>
    </section>
    <component :is="LiveStage" v-if="liveOpen" :return-focus="liveEntry" @close="leaveLive" />
</template>

<style scoped>
.growth-note { container: theater-growth / inline-size; font-size: calc(1rem * var(--reader-scale, 1)); }
.growth-illustrations {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(12px, 2.1vw, 30px);
}
.growth-illustrations > li { display: grid; align-content: start; gap: 10px; min-width: 0; padding-top: 10px; }
.growth-illustrations > li::before { content: none; }
.growth-frame {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 3%;
  min-width: 0;
  aspect-ratio: 3 / 2;
  padding: 4% 7%;
  border: 1px solid #936c72;
  background: linear-gradient(#f5e4cf 0 76%, #be9888 76% 77%, #e8d1bd 77%);
}
.growth-frame img { width: auto; height: 100%; max-width: 100%; min-width: 0; object-fit: contain; }
.growth-frame.growth-pair { background: linear-gradient(#f2e0c3 0 76%, #bc9684 76% 77%, #e6cbb4 77%); }
.growth-pair img { max-width: 48.5%; }
.growth-frame.growth-stage { align-items: center; padding: 4%; background: #302637; }
.growth-stage :deep(svg) { display: block; width: 100%; height: auto; max-height: 100%; }
.growth-caption { min-width: 0; }
.growth-caption strong { display: block; color: #563c58; font-size: .91em; line-height: 1.5; }
.growth-caption p { margin: 4px 0 0; color: #67516a; font-size: .85em; line-height: var(--reader-line, 1.8); }
@media (max-width: 760px) {
  .growth-illustrations { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .growth-illustrations > li { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); align-items: center; padding-block: 10px; }
  .growth-frame { aspect-ratio: 5 / 4; padding-inline: 3%; }
}
@container theater-growth (max-width: 18em) {
  .growth-illustrations > li { grid-template-columns: minmax(0, 1fr); }
  .growth-frame { aspect-ratio: 3 / 2; }
}
.starry-ticket {
  margin-top:32px; position:relative; display:grid; grid-template-columns:40% minmax(0,1fr) auto;
  align-items:center; gap:clamp(12px,2vw,32px); padding-right:clamp(12px,2vw,32px);
  background:#251d2c; color:#fff8ec; border:1px solid #59415a;
}
.starry-street { width:100%; height:100%; object-fit:cover; min-height:158px; }
.starry-ticket-copy > span { font:600 .75rem var(--mono); letter-spacing:.1em; color:#ffc789; }
.starry-ticket-copy h3 { font:700 clamp(1.15rem,2vw,1.8rem)/1.4 var(--room-serif); margin:.35em 0; }
.starry-ticket-copy p { font-size:.9rem; line-height:1.65; margin:0; color:#ecd6e3; text-wrap:balance; }
#enter-starry {
  position:relative; display:flex; align-items:center; justify-content:space-between; gap:16px;
  background:#ffcf67; color:#301c30; text-align:left; border:0; padding:16px 14px 16px 20px;
}
#enter-starry small { display:block; font:600 .68rem var(--mono); letter-spacing:.06em; }
#enter-starry strong { display:block; margin-top:6px; font-size:1.22rem; }
#enter-starry strong span { margin-left:.45em; }
#enter-starry i { height:54px; width:33px; border-left:1px dashed; padding-left:10px;
  background:repeating-linear-gradient(0deg,currentColor 0 2px,transparent 2px 4px,currentColor 4px 5px,transparent 5px 7px,currentColor 7px 11px,transparent 11px 13px) content-box; }
#enter-starry:hover, #enter-starry:focus-visible { background:#ffdf89; }
#enter-starry:focus-visible { outline:3px solid #fff8ed; outline-offset:3px; }
.starry-ticket-tear { position:absolute; top:0; bottom:0; left:-5px; width:10px; background:radial-gradient(circle at 50% 50%,#251d2c 0 3px,transparent 3.5px) 0 0/10px 13px; }
.starry-entry-status { grid-column:1/-1; padding:0 14px 12px; font-size:.875rem; margin:0; color:#ffcf67; }
@media (min-width:761px) and (max-width:1000px) {
  .starry-ticket { grid-template-columns:44% 1fr; padding-block:0; gap:12px 22px; }
  .starry-street { grid-row:span 2; }
  .starry-ticket-copy { padding-top:14px; }
  #enter-starry { margin-bottom:14px; padding-block:6px; }
}
@media (max-width:760px) {
  .starry-ticket { grid-template-columns:1fr; padding:0 0 16px; gap:12px; }
  .starry-street { min-height:0; height:auto; max-height:214px; }
  .starry-ticket-copy { padding-inline:18px; }
  .starry-ticket-copy h3 { font-size:1.25rem; margin:3px 0; }
  .starry-ticket-copy p { font-size:.84rem; }
  #enter-starry { margin:0 18px; padding:9px 14px 9px 18px; }
  #enter-starry strong { margin-top:1px; font-size:1.12rem; }
  #enter-starry i { height:44px; width:45px; }
}
@media (prefers-reduced-motion:no-preference) {
  html[data-motion="normal"] #enter-starry { transition:transform .16s ease-out; }
  html[data-motion="normal"] #enter-starry:hover { transform:rotate(-1deg); }
}
.rehearsal-link { display:inline-flex; align-items:center; color:#ffd078; min-height:44px; font-size:.9rem; text-decoration:underline; text-underline-offset:4px; }
</style>

<style scoped>
.theater-scene .scene-heading { margin-bottom: 4px; }
.theater-scene .scene-intro { margin: 0 0 16px; color: #654263; }
.theater-scene .scene-controls {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(6px, 1.5vw, 18px);
  margin-bottom: 12px;
}
.theater-scene .scene-controls button {
  display: grid;
  min-width: 0;
  gap: 5px;
  padding: 5px 5px 7px;
  border-radius: 1px;
  color: #452d49;
  background: #fff5eb;
  border: 1px solid #855f87;
  line-height: 1.28;
}
.theater-scene .scene-controls button[aria-pressed="true"] {
  border: 1px solid #522e57;
  background: #5d3b66;
  color: #fff7ec;
  box-shadow: 2px 3px #31203755;
}
.theater-panel-preview { display: grid; align-items: end; min-width: 0; overflow: hidden; height: clamp(50px, 6.5vw, 87px); background: var(--comic-paper); }
.theater-panel-preview :deep(svg) { width: 100%; height: 100%; }
[data-scene="box"] { --comic-paper: #f8ebd9; }
[data-scene="name"] { --comic-paper: #f5dfe5; }
[data-scene="guitar"] { --comic-paper: #e4cde0; }
.theater-scene .bocchi-theater {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-height: 0;
  overflow: hidden;
  border: 2px solid #5b3e57;
  background: var(--comic-paper);
  box-shadow: 5px 7px #b08fb3;
}
.theater-scene .theater-visual {
  position: relative;
  background: transparent;
  border: 0;
  min-height: 0;
}
.theater-scene .theater-visual::after { display: none; }
.theater-visual :deep(svg) { display: block; width: 100%; height: clamp(290px, 31vw, 382px); }
.theater-scene .thought-panel { position: absolute; inset: 50% 6% auto auto; width: min(35%, 340px); padding: 0; transform: translateY(-50%); }
.theater-scene [data-scene="name"] .thought-panel { inset: 56% auto auto 8%; }
.theater-scene [data-scene="guitar"] .thought-panel { inset: 7% 4% auto auto; transform: none; }
.theater-scene .thought-bubble { min-height: 0; padding: 13px 17px; background: #fffaf2; border: 1.5px solid #60435b; box-shadow: 3px 3px #50344921; }
.theater-scene .thought-bubble h3 { margin: 0 0 4px; color: #372437; font-size: clamp(1.06rem, 1.6vw, 1.35rem); }
.theater-scene .thought-bubble p { margin: 0 0 6px; color: #563e53; font-size: .9rem; line-height: 1.55; }
.theater-scene .thought-bubble::before { background: #fffaf2; border-color: #60435b; }
.theater-scene [data-scene="box"] .thought-bubble::before { top: auto; bottom: 22px; left: -8px; }
.theater-scene [data-scene="name"] .thought-bubble::before { left: auto; right: -8px; top: 28px; transform: rotate(225deg); }
.theater-scene [data-scene="guitar"] .thought-bubble::before { top: auto; bottom: -8px; left: 18%; transform: rotate(-45deg); }
.theater-scene .strum-row { margin-top: 12px; }
.theater-scene .strum-row { color: #51324f; gap: clamp(9px, 2vw, 24px); }
.theater-scene .strum-button { padding: 6px 12px 6px 6px; font-weight: 750; }
.fretboard {
  display: flex; flex-direction: column; justify-content: space-evenly;
  width: clamp(60px, 14vw, 138px); height: 50px;
  background: repeating-linear-gradient(90deg, #4a3349 0 calc(33.33% - 2px), #876579 0 33.33%);
  border-left: 3px solid #bc9366;
}
.fretboard i { position: relative; background: #f5d3a1; height: 1px; }
.fretboard i:nth-child(-n+3) { height: 2px; }
.fretboard b {
  position: absolute; top: 50%; left: 50%; translate: -50% -50%;
  width: 6px; height: 6px; border-radius: 50%; background: #ffa7c7; outline: 1px solid #4a3349;
}
.chord-score { font: 700 clamp(.78rem, 2vw, 1rem) var(--mono); white-space: nowrap; }
.chord-score strong { font-size: 1.2em; }
.chord-score small { display: block; margin-top: .2rem; font: .75rem var(--font); }
.theater-scene .strum-status { margin: 0; min-height: 0; color: #5a3a59; font-size: .84rem; }
@media (prefers-reduced-motion: no-preference) {
  html[data-motion="normal"] [data-playing] .fretboard i { animation: em-pluck .44s ease-out; }
  @keyframes em-pluck {
    0%, 100% { transform: none; }
    12% { transform: translateY(3px); }
    28% { transform: translateY(-2px); }
    46% { transform: translateY(1.5px); }
    68% { transform: translateY(-1px); }
  }
}
@media (max-width: 760px) {
  .theater-scene .strum-row { flex-wrap: wrap; row-gap: .4rem; }
  .theater-scene .strum-status { flex-basis: 100%; }
}

@media (max-width: 760px) {
  .theater-scene .scene-controls button { font-size: clamp(.68rem, 3vw, .88rem); padding: 3px 3px 6px; }
  .theater-panel-preview { height: clamp(42px, 13vw, 74px); }
  .theater-scene .theater-visual { height: clamp(124px, 42vw, 220px); }
  .theater-visual :deep(svg) { height: 100%; }
  .theater-scene :is([data-scene="name"], [data-scene="guitar"], [data-scene="box"]) .thought-panel {
    position: relative;
    inset: auto;
    width: auto;
    padding: 2px 9px 9px;
    transform: none;
  }
  .theater-scene .thought-bubble { padding: 9px 12px; }
  .theater-scene :is([data-scene="name"], [data-scene="guitar"], [data-scene="box"]) .thought-bubble::before {
    inset: -8px auto auto 32%;
    transform: rotate(135deg);
  }
  .theater-scene [data-scene="name"] .thought-bubble::before { left: 72%; }
  .theater-scene [data-scene="guitar"] .thought-bubble::before { left: 43%; }
}
/* Give the neck and headstock a clear run across the whole drawing. */
@media (min-width:761px) {
  .theater-scene .bocchi-theater {
    grid-template-columns:minmax(0,1fr) clamp(245px,30%,350px);
    align-items:center;
    padding-right:clamp(16px,3vw,46px);
  }
  .theater-scene .bocchi-theater[data-scene] .thought-panel {
    position:relative; inset:auto; width:100%; transform:none; padding:18px 0;
  }
  .theater-scene .bocchi-theater[data-scene] .thought-bubble::before {
    inset:45% auto auto -8px; transform:rotate(45deg);
  }
  .theater-scene .theater-visual { overflow:hidden; }
  .theater-visual :deep(svg) { height:auto; aspect-ratio:5/2; }
  .theater-visual :deep(svg[data-art="box"]) { scale:1.28; transform-origin:15% 90%; }
  .theater-visual :deep(svg[data-art="name"]) { scale:1.19; transform-origin:98% 88%; }
}
@media(max-width:760px) {
  .theater-scene .theater-visual { overflow:hidden; }
  .theater-visual :deep(svg[data-art="box"]) { scale:1.42; transform-origin:30% 90%; }
  .theater-visual :deep(svg[data-art="name"]) { scale:1.24; transform-origin:72% 94%; }
  .theater-scene .thought-bubble { min-height:8.1rem; }
}
@media (prefers-reduced-motion: no-preference) {
  html[data-motion="normal"] .theater-scene :is(.theater-visual,.comic-copy) {
    animation: page-ink-in .15s ease-out both;
  }
  @keyframes page-ink-in { from { opacity:.5; transform:translateY(3px) } to { opacity:1; transform:none } }
}
</style>
