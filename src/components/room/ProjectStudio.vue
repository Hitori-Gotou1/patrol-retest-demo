<script setup>
import { useMediaFocus } from '../../composables/useMediaFocus.js';
import { computed, onBeforeUnmount, ref, shallowRef, toRaw, watch, watchEffect } from 'vue';
import {defaultProject,validateProject,parseProject,projectPosition,projectArtworkSource} from '../../room/projects.js';
import {useLocalDraft} from '../../composables/useLocalDraft.js';
import {readWorks,readDrafts,workTypes} from '../../room/workshelf.js';
import {downloadJson} from '../../room/storage.js';
import {downloadStage} from '../../room/exportImage.js';
import ProjectStage from './ProjectStage.vue';
import {lightFrame} from '../../room/creativeTools.js';
import {patternBars} from '../../room/pattern.js';
import {createArrangementPlayer,arrangementDuration,renderArrangement,audioBufferWav,downloadAudioBlob} from '../../audio/arrangementEngine.js';
import {exportConcertVideo,videoFormat} from '../../audio/concertVideo.js';
import { concertDimensions, loadConcertImages, paintConcertFrame } from '../../room/concertFrame.js';
import {useSoundPreferences} from '../../composables/useSoundPreferences.js';
import {useInteractionAudio} from '../../composables/useInteractionAudio.js';

import {recordActivity} from '../../room/activityLog.js';
import {rasterData} from '../../services/safeMedia.js';
const claimMedia=useMediaFocus('project',stop);
const {state,saved,persist}=useLocalDraft('hitori-room:project:v1',defaultProject,validateProject,{validateOnSave:true});
const works=ref(readWorks()),choices=ref({studio:'',lights:'',effects:''}),message=ref(''),playing=ref(false),starting=ref(false),position=ref({step:0,cycle:1,fraction:0}),stage=ref(null),file=ref(null);
const artworkSlots = {
  backdrop: { label: '舞台背景', fallback: '项目内的背景' },
  poster: { label: '海报或合影', fallback: '项目内的合影' }
};
const audio=useInteractionAudio('project-studio');
const engine=createArrangementPlayer({createContext:()=>{const A=window.AudioContext||window.webkitAudioContext;return new A();},isHidden:()=>document.hidden});
const sounds=useSoundPreferences(),exporting=ref(false),exportProgress=ref(0),videoOrientation=ref('landscape'),videoQuality=ref('standard'),videoLength=ref(30),format=videoFormat();
let exportController;
const projectSeconds=computed(()=>{try{return arrangementDuration(state.value.pattern,state.value.cycles)+2.4;}catch{return 0;}});
const viewfinder = ref(null);
const reference = ref(null), enlarged = ref(null), viewer = ref(null);
const showLarge = ref(false);
function openPreview() {
  showLarge.value = true;
  viewer.value.showModal();
}
const previewImages = shallowRef(null);
const previewError = ref('');
const previewTime = ref(0);
const videoSize = computed(() => concertDimensions(videoOrientation.value, videoQuality.value));
const previewEnd = computed(() => Math.min(projectSeconds.value, videoLength.value));
const elapsedFrame = computed(() => Math.min(previewEnd.value, previewTime.value));
watch(() => [state.value.backdrop, state.value.poster], async (_selection, _last, cleanup) => {
  const request = new AbortController();
  cleanup(() => request.abort());
  previewError.value = '';
  previewImages.value = null;
  try {
    const loaded = await loadConcertImages(state.value, request.signal);
    if (!request.signal.aborted) previewImages.value = loaded;
  } catch (error) {
    if (!request.signal.aborted) previewError.value = error.message;
  }
}, { immediate:true });
watchEffect(() => {
  const canvas = viewfinder.value;
  const images = previewImages.value;
  const { width, height } = videoSize.value;
  if (!canvas || !images || !Number.isFinite(state.value.pattern.bpm) || state.value.pattern.bpm < 1) return;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const paint = canvas.getContext('2d');
  if (!paint) return;
  paintConcertFrame(paint, state.value, elapsedFrame.value, images, width, height);
  // Both previews use the same decoded artwork, tempo and time cursor.
  const small = reference.value;
  if (small) {
    paintConcertFrame(small.getContext('2d'), state.value, elapsedFrame.value, images, small.width, small.height);
  }
  if (showLarge.value && enlarged.value) {
    enlarged.value.getContext('2d').drawImage(canvas, 0, 0);
  }
}, { flush:'post' });
let frame,generation=0,alive=true;
const lights=computed(()=>lightFrame(state.value.lights,position.value.step,position.value.fraction));
const overviewLights = computed(() => lightFrame(state.value.lights, 0, 0));
const artwork=computed(()=>works.value.filter(w=>w.preview));
watchEffect(() => {
  const project = state.value;
  const sources = { ...project.artworkSources };
  let recovered = false;
  for (const slot of Object.keys(artworkSlots)) {
    const source = projectArtworkSource(project, slot, artwork.value);
    if (source === sources[slot]) continue;
    sources[slot] = source;
    recovered = true;
  }
  if (recovered) project.artworkSources = sources;
});
const selection=(kind)=>works.value.filter(w=>w.kind===kind);
function refresh(){works.value=readWorks();}
function usePart(kind){try{const value=choices.value[kind];const source=value==='draft'?readDrafts().find(d=>d.kind===kind):works.value.find(w=>w.id===value);if(!source)throw new Error('先保存一份对应作品，再回来选择。');const key={studio:'pattern',lights:'lights',effects:'tone'}[kind];state.value[key]=structuredClone(toRaw(source.snapshot));if(kind==='effects')state.value.useTone=true;message.value=`已装入${workTypes[kind].label}，项目会保留独立副本。`;}catch(e){message.value=e.message;}}
function setArtwork(slot, image, source) {
  const sources = { ...state.value.artworkSources };
  if (source) sources[slot] = source;
  else delete sources[slot];
  state.value[slot] = image;
  state.value.artworkSources = sources;
}
function useImage(slot, event) {
  const selected = artwork.value.find(work => work.id === event.target.value);
  event.target.value = '';
  if (!selected) return;
  setArtwork(slot, selected.preview, { id: selected.id, title: selected.title });
  message.value = `${artworkSlots[slot].label}已装入「${selected.title}」。`;
}
function removeImage(slot) {
  setArtwork(slot, '');
  message.value = `已移除${artworkSlots[slot].label}。`;
  document.getElementById(`project-artwork-${slot}`)?.focus({ preventScroll: true });
}
function useStageBackdrop() {
  try {
    const image = rasterData(localStorage.getItem('hitori-room:stage-background:v1'), 1500000);
    if (!image) throw new Error();
    setArtwork('backdrop', image, { title: '涂鸦墙舞台背景' });
    message.value = '已收好涂鸦墙的舞台背景。';
  } catch { message.value = '先在涂鸦墙保存一张舞台背景。'; }
}
function stop(){generation++;playing.value=false;starting.value=false;cancelAnimationFrame(frame);audio.stop();engine.stop();}
function tick(){if(!playing.value)return;const elapsed=engine.elapsed(),pos=projectPosition(elapsed,state.value);previewTime.value=elapsed/1000;if(elapsed>=projectSeconds.value*1000){stop();message.value='这场演出完成了，可以保存项目，或再演一遍。';recordActivity('project',state.value.name,JSON.stringify(state.value));return;}if(!pos.done)position.value=pos;frame=requestAnimationFrame(tick);}
async function play(){stop();const token=++generation;starting.value=true;try{validateProject(state.value);const enabling=audio.setEnabled(true),beginning=engine.play(state.value.pattern,{cycles:state.value.cycles,tone:state.value.tone,useTone:state.value.useTone,volume:sounds.effective('effects').value*2});const [enabled,ready]=await Promise.all([enabling,beginning]);if(!alive||token!==generation)return;if(document.hidden||!enabled||!ready)throw new Error(sounds.preferences.muted?'请先关闭总静音，再开始演出。':'音效暂未准备好，请再点一次播放。');claimMedia();starting.value=false;playing.value=true;message.value='灯光与编曲正在按同一个音频时钟演出。';frame=requestAnimationFrame(tick);}catch(e){stop();message.value=e.message;}}
async function video(){if(exporting.value)return;stop();exportController=new AbortController();exporting.value=true;exportProgress.value=0;previewTime.value=0;try{const result=await exportConcertVideo(state.value,{orientation:videoOrientation.value,quality:videoQuality.value,maxSeconds:videoLength.value,signal:exportController.signal,onProgress:p=>exportProgress.value=p,onFrame:elapsed=>previewTime.value=elapsed});if(!alive)return;downloadAudioBlob(result.blob,`hitori-live-${videoOrientation.value}.${result.extension}`);message.value=`演出视频已生成：${result.width}×${result.height}，${result.duration.toFixed(1)}秒，${result.extension.toUpperCase()}。`;}catch(e){if(alive)message.value=e.name==='AbortError'?'已取消视频导出，项目仍保留。':e.message;}finally{if(alive)exporting.value=false;}}
async function wav(){if(exporting.value)return;stop();exportController=new AbortController();exporting.value=true;exportProgress.value=0;try{const result=await renderArrangement(state.value.pattern,{cycles:state.value.cycles,tone:state.value.tone,useTone:state.value.useTone,signal:exportController.signal,onProgress:p=>exportProgress.value=p});if(alive){downloadAudioBlob(audioBufferWav(result.buffer),'hitori-live-arrangement.wav');message.value=`演出音频已生成：${result.duration.toFixed(1)}秒。`;}}catch(e){if(alive)message.value=e.name==='AbortError'?'已取消导出。':e.message;}finally{if(alive)exporting.value=false;}}
async function importFile(e){const f=e.target.files?.[0];if(!f)return;try{if(f.size>2200000)throw new Error('项目文件不能超过2.2MB。');const next=parseProject(await f.text());if(!alive)return;stop();state.value=next;message.value='已载入完整项目，包括编曲、灯光、音色与画面。';}catch(error){message.value=error.message;}finally{e.target.value='';}}
function exportProject(){try{persist();downloadJson(validateProject(state.value),'hitori-live-project.json');message.value='整场演出已打包，导入项目即可继续播放与编辑。';}catch(e){message.value=e.message;}}
async function photo(){try{await downloadStage(stage.value?.element,'hitori-live-stage.png');message.value='演出画面已保存。';}catch(e){message.value=e.message;}}
function hidden(){if(document.hidden)stop();}
watch(()=>JSON.stringify(state.value),stop);watch(audio.enabled,v=>{if(!v)stop();});watch(()=>[sounds.preferences.effects,sounds.preferences.muted],()=>{engine.volume(sounds.effective('effects').value*2);if(sounds.preferences.muted)stop();});
window.addEventListener('hitori:works-changed',refresh);document.addEventListener('visibilitychange',hidden);
onBeforeUnmount(()=>{alive=false;exportController?.abort();stop();engine.dispose();window.removeEventListener('hitori:works-changed',refresh);document.removeEventListener('visibilitychange',hidden);});
</script>
<template><section class="room-panel project-room" aria-labelledby="project-title">
 <header class="activity-title">
   <p class="play-eyebrow">STARRY 演出取景台</p>
   <h2 id="project-title">把今晚，排成一场完整演出。</h2>
   <p class="room-intro">编曲与灯光共享节拍，舞台画面和作品作为副本保存在项目里。</p>
 </header><div class="room-fields"><label class="room-field">演出名称<input v-model="state.name" maxlength="60"></label><label class="room-field">速度 BPM<input v-model.number="state.pattern.bpm" type="number" min="60" max="180"></label><label class="room-field">循环次数<select aria-label="循环次数" v-model.number="state.cycles"><option v-for="n in [1,2,4,8,16]" :key="n" :value="n">{{n}}轮</option></select></label></div>
 <ProjectStage ref="stage" class="project-stage" :project="state" :lights="lights" label="完整演出舞台" />
 <div class="timeline-steps" aria-label="当前演出步数"><span v-for="n in 16" :key="n" :class="{on:position.step===n-1}"></span></div><p class="room-hint">第{{position.cycle}}轮 / {{state.cycles}}轮 · 第{{(position.bar||0)+1}} / {{patternBars(state.pattern).length}} 小节 · 第{{position.step+1}}步</p><div class="room-actions"><button v-if="!playing" id="project-play" class="primary" type="button" :disabled="starting||exporting" @click="play">{{starting?'准备中…':'开始完整演出'}}</button><button v-else type="button" @click="stop">停止演出</button><button type="button" @click="photo">保存演出画面 PNG</button><button type="button" @click="exportProject">导出完整项目 JSON</button><button type="button" @click="file.click()">导入完整项目</button><input ref="file" hidden type="file" accept=".json,application/json" aria-label="选择演出项目" @change="importFile"></div>
 <section class="project-video" aria-labelledby="project-video-title">
  <h3 id="project-video-title">把这一场演出带走</h3>
  <div class="project-viewfinder">
    <div class="project-monitor" :class="{ 'is-portrait': videoOrientation === 'portrait' }">
      <label class="project-format">视频方向
        <select aria-label="视频方向" v-model="videoOrientation" :disabled="exporting">
          <option value="landscape">横版 16:9</option><option value="portrait">竖版 9:16</option>
        </select>
      </label>
      <figure class="project-picture">
        <canvas ref="viewfinder" data-editor-only :width="videoSize.width" :height="videoSize.height"
          :data-elapsed="elapsedFrame.toFixed(3)" :data-ready="!!previewImages" role="img"
          :aria-label="videoOrientation === 'portrait' ? '竖版票根与舞台窗口' : '横版完整舞台和标题'"></canvas>
        <figcaption>
          <span>{{ videoOrientation === 'portrait' ? '舞台票根' : '完整舞台' }}　{{ videoSize.width }} × {{ videoSize.height }}</span>
          <button type="button" :disabled="!previewImages" @click="openPreview">放大查看 ↗</button>
          <template v-if="videoOrientation === 'portrait'">
            <small>同一秒的横版舞台</small>
            <canvas ref="reference" width="384" height="216" aria-hidden="true" data-editor-only></canvas>
          </template>
        </figcaption>
      </figure>
      <p v-if="previewError" role="status">{{ previewError }}</p>
      <dialog ref="viewer" class="project-large" aria-label="放大演出预览" @close="showLarge=false">
        <canvas ref="enlarged" :width="videoSize.width" :height="videoSize.height" role="img" aria-label="当前演出画面" data-editor-only></canvas>
        <button type="button" @click="viewer.close()">返回预览 · {{ elapsedFrame.toFixed(2) }} 秒</button>
      </dialog>
      <label class="project-scrub">预览位置 <strong>{{ elapsedFrame.toFixed(2) }} 秒</strong>
        <input type="range" min="0" :max="previewEnd" step=".05" :value="elapsedFrame" :disabled="playing || exporting" @input="previewTime = $event.target.valueAsNumber">
      </label>
    </div>
    <div class="project-export-options">
      <p class="room-hint">整场 {{ projectSeconds.toFixed(1) }} 秒（含尾音）。视频按所选上限截取，导出期间保持页面可见。</p>
      <div class="room-fields">
        <label class="room-field">清晰度<select aria-label="视频清晰度" v-model="videoQuality" :disabled="exporting"><option value="standard">流畅 · 长边 960</option><option value="high">清晰 · 长边 1280</option></select></label>
        <label class="room-field">视频长度上限<select aria-label="视频长度上限" v-model.number="videoLength" :disabled="exporting"><option v-for="n in [10,20,30,60]" :key="n" :value="n">{{ n }} 秒</option></select></label>
      </div>
      <p class="room-hint">{{ format ? `此浏览器会生成 ${format.extension.toUpperCase()} 视频，导出音轨沿用作品设置。` : '此浏览器不支持视频编码，可保存 PNG、WAV 和完整项目 JSON。' }}</p>
      <div class="room-actions">
        <button id="project-video-export" type="button" class="primary" :disabled="exporting || !format" @click="video">导出演出视频 {{ format?.extension.toUpperCase() || '' }}</button>
        <button type="button" :disabled="exporting" @click="wav">导出演出音频 WAV</button>
        <button v-if="exporting" type="button" @click="exportController?.abort()">取消导出</button>
      </div>
      <progress v-if="exporting" :value="exportProgress" max="1" aria-label="演出导出进度"></progress>
    </div>
  </div>
 </section>
 <div class="project-parts"><div v-for="(label,kind) in {studio:'编曲',lights:'灯光',effects:'吉他音色'}" :key="kind"><label class="room-field">从作品架装入{{label}}<select v-model="choices[kind]"><option value="">选择一个版本</option><option value="draft">当前本机草稿</option><option v-for="w in selection(kind)" :key="w.id" :value="w.id">{{w.title}}</option></select></label><div class="room-actions"><button type="button" @click="usePart(kind)">装入{{label}}</button><RouterLink :to="`/room/${kind}`">去编辑 ↗</RouterLink></div></div></div>
 <section class="project-artwork" aria-labelledby="project-artwork-title">
   <h3 id="project-artwork-title">舞台画面</h3>
   <div class="project-artwork-layout">
     <figure class="project-overview">
       <figcaption>舞台合成 <strong>{{ state.name }}</strong></figcaption>
       <ProjectStage :project="state" :lights="overviewLights" :show-title="false" label="舞台合成预览" />
     </figure>
     <div class="project-artwork-slots">
       <article v-for="(details, slot) in artworkSlots" :key="slot" class="project-artwork-card">
         <h4>{{ details.label }}</h4>
         <p class="project-artwork-name">{{ state[slot] ? state.artworkSources?.[slot]?.title || details.fallback : '不放画面' }}</p>
         <div class="project-artwork-image">
           <img v-if="state[slot]" :src="state[slot]" :alt="`${details.label}的完整画面`" />
         </div>
         <div class="project-artwork-actions">
           <select :id="`project-artwork-${slot}`" :aria-label="`${state[slot] ? '更换作品' : '选择作品'} · ${details.label}`" @change="useImage(slot, $event)">
             <option value="" disabled selected>{{ state[slot] ? '更换作品' : '选择作品' }}</option>
             <option v-for="work in artwork" :key="work.id" :value="work.id">{{ work.title }}</option>
           </select>
           <button v-if="state[slot]" type="button" :aria-label="`移除此画面 · ${details.label}`" @click="removeImage(slot)">移除此画面</button>
         </div>
       </article>
     </div>
   </div>
 </section>
 <div class="room-actions"><button type="button" @click="useStageBackdrop">装入涂鸦墙舞台背景</button><label class="room-check"><input v-model="state.useTone" type="checkbox">使用项目内的吉他音色</label></div><p role="status" class="room-status">{{message}}</p><p class="room-hint">{{saved?'项目草稿已保存在本机。':'本机暂不能保存，请导出项目备份。'}} 上方“存入作品架”可以保留多个完整演出版本。离开页面或切到后台会停止播放。</p></section></template>

<style scoped>
.project-room .project-video { background:#f3e2d5; border:1px solid #bc9c9f; margin:19px 0; padding:clamp(10px,2vw,23px); }
.project-room .project-video h3 { color:#4a3449; margin:0 0 10px; }
.project-viewfinder { display:grid; grid-template-columns:minmax(0,1.55fr) minmax(230px,1fr); gap:clamp(12px,3vw,30px); align-items:start; min-width:0; }
.project-monitor { background:#282231; color:#fbe8d9; border:1px solid #825c76; padding:12px; min-width:0; }
.project-room .project-monitor label { color:#f3d9dc; }
.project-format { display:flex; align-items:center; gap:9px; }
.project-format select { flex:1; }
.project-picture {
  --slot:370px; height:var(--slot); margin:12px 0; min-width:0;
  display:grid; align-items:center; justify-items:center; grid-template-rows:minmax(0,1fr) 44px; gap:8px;
}
.project-picture > canvas { width:100%; height:100%; object-fit:contain; min-height:0; min-width:0; }
.project-picture figcaption { width:100%; color:#f2dbc9; font:12px/1.5 var(--mono,monospace); display:flex; align-items:center; justify-content:space-between; gap:6px; }
.project-monitor .project-picture button, .project-large button { background:#382d42; color:#ffd6df; border:1px solid #bc8da1; font-size:13px; min-height:44px; padding:4px 8px; }
.project-monitor .project-picture button:hover, .project-large button:hover { background:#53374d; }
.project-picture small { font:13px/1.5 sans-serif; }
.is-portrait .project-picture { grid-template-columns:min(46%,calc(var(--slot) * 9 / 16)) minmax(0,1fr); grid-template-rows:100%; gap:16px; }
.is-portrait .project-picture figcaption { display:grid; align-content:center; justify-items:start; min-width:0; gap:10px; font-size:14px; }
.project-picture figcaption canvas { width:100%; max-height:calc(var(--slot) * .48); object-fit:contain; }
.project-large { text-align:center; background:#282231; max-width:96vw; border:1px solid #ba92a4; padding:12px; }
.project-large::backdrop { background:#170f20cf; }
.project-large canvas { display:block; width:auto; max-width:88vw; max-height:calc(90dvh - 86px); object-fit:contain; margin:0 auto 12px; }
@media(prefers-reduced-motion:no-preference) {
  :global(html[data-motion=normal] .project-monitor.is-portrait .project-picture) { animation:ticket-in .15s ease-out; }
}
@keyframes ticket-in { from { opacity:.8; transform:translateY(2px); } }
.project-scrub { display:grid; grid-template-columns:1fr auto; align-items:center; }
.project-scrub input { grid-column:1/-1; accent-color:#efb7c9; }
.project-export-options .room-fields { grid-template-columns:1fr; margin-block:12px; gap:9px; }
.project-export-options progress { width:100%; }
.project-artwork { margin-block: 18px; padding: clamp(12px, 2vw, 22px); border: 1px solid #856379; background: #302635; color: #f9e9df; }
.project-artwork h3 { margin: 0 0 12px; color: inherit; font-size: 1.125rem; }
.project-artwork-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.32fr); gap: 14px; align-items: start; }
.project-overview { min-width: 0; margin: 0; background: #211b29; border: 1px solid #8f7087; }
.project-overview figcaption { padding: 9px 11px; color: #e7bbc9; overflow-wrap: anywhere; font-size: .83rem; }
.project-overview figcaption strong { margin-inline-start: .6em; color: #fff3e5; }
.project-overview svg { display: block; width: 100%; height: auto; }
.project-artwork-slots { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.project-artwork-card { display: grid; align-content: start; gap: 6px; min-width: 0; padding: 10px; border: 1px solid #c397a4; background: #faf0e0; color: #493548; }
.project-artwork-card h4 { margin: 0; color: #764c67; font-size: .8rem; }
.project-artwork-name { min-width: 0; margin: 0; font-size: .95rem; font-weight: 700; overflow-wrap: anywhere; }
.project-artwork-image { display: grid; place-items: center; aspect-ratio: 1.7; background: #ead6cb; border: 1px solid #d1adb0; }
.project-artwork-image img { width: 100%; height: 100%; min-height: 0; object-fit: contain; }
.project-artwork-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.project-room .project-artwork-actions :is(select, button) { min-height: 44px; min-width: 0; max-width: 100%; padding: 5px 8px; border: 1px solid #ad889b; background: #fff9ef; color: #52384e; font-size: .83rem; }
.project-artwork-actions select { flex: 1 1 9em; }
@media(max-width:760px) {
  .project-viewfinder { grid-template-columns:minmax(0,1fr); }
  .project-monitor { padding:9px; }
  .project-picture { --slot:clamp(222px,61vw,330px); }
  .is-portrait .project-picture { gap:12px; }
  .is-portrait .project-picture figcaption { gap:5px; font-size:12px; }
  .project-viewfinder { gap:6px; }
  .project-viewfinder .project-export-options .room-fields { grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; margin:5px 0; }
  .project-export-options .room-hint { font-size:12px; line-height:1.5; margin:3px 0; }
  .project-export-options .room-field select { font-size:13px; padding:5px; }
  .project-export-options .room-actions { margin:5px 0; }
  .project-export-options .room-actions button { font-size:13px; padding-inline:7px; }
  .project-artwork-layout, .project-artwork-slots { grid-template-columns: minmax(0, 1fr); }
}
</style>
