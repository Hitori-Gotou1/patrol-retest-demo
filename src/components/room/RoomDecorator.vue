<script setup>
import EditorWorkspace from '../tools/EditorWorkspace.vue';
import { frameSize, wallSlot, keepFrameInside } from '../../room/wallFrames.js';
import {readWorks, workTypes} from '../../room/workshelf.js';
import { recordActivity } from '../../room/activityLog.js';
import { computed, nextTick, ref } from 'vue';
import { cast, roomLights, roomProps } from '../../data/playroom.js';
import { defaultRoom, validateRoom, roomSize, roomViewBox, roomObjectBounds, roomPlacement } from '../../room/playroom.js';
import { useLocalDraft } from '../../composables/useLocalDraft.js';
import { useStageEditor } from '../../composables/useStageEditor.js';
import { downloadStage } from '../../room/exportImage.js';
import RoomProp from './RoomProp.vue';
import RoomLightScene from './RoomLightScene.vue';
const hangingWorks=ref(readWorks().filter(w=>w.preview)),chosenWork=ref('');
const hung = computed(() => objects.value.filter(o=>o.artwork));
const hanging = ref(false), crowded = ref('');
const pickList = ref(null);
async function revealHung() {
  await nextTick();
  const list = pickList.value;
  const tools = list?.closest('.editor-workspace-tools');
  if (!tools || tools.scrollHeight <= tools.clientHeight) return;
  // Keep the selected contact print and the next action within the inner tools pane.
  const selected = list.querySelector('[aria-pressed=true]');
  if (selected) list.scrollTop += selected.getBoundingClientRect().top-list.getBoundingClientRect().top-4;
  tools.scrollTop += list.previousElementSibling.getBoundingClientRect().top-tools.getBoundingClientRect().top-5;
}
const number = index => String(hangingWorks.value.length-index).padStart(2,'0');
function workLabel(work,index) {
  return hangingWorks.value.some(w=>w.id!==work.id && w.title===work.title)
    ? number(index)+' · '+workTypes[work.kind]?.label+' · '+work.title : work.title;
}
async function hangWork(size=1.5) {
  const work = hangingWorks.value.find(w=>w.id===chosenWork.value);
  if (!work) { message.value='先选择一张带预览的合影、漫画或海报。'; return; }
  if (hanging.value) return;
  hanging.value = true;
  try {
    const img = new Image();
    img.src = work.preview;
    await img.decode();
    if (chosenWork.value !== work.id || !stage.value) return;
    crowded.value='';
    if (objects.value.length>=20) { message.value='房间已放满20件物品，先收起一件。'; return; }
    const ratio = img.naturalWidth/img.naturalHeight;
    const frame = ratio < .9 ? 'portrait' : ratio > 1.1 ? 'landscape' : 'square';
    const slot = wallSlot(objects.value,frame,size);
    if (!slot) {
      crowded.value = size>1 ? work.id : '';
      message.value='墙面放不下了，请先挪开一件物品或缩小相框。';
      return;
    }
    const item = {key:'art-'+Date.now(), id:'photo', ...slot, size, rotation:0,
      frame, artwork:work.preview, artTitle:work.title, workId:work.id};
    objects.value.push(item);
    editor.selectedKey.value=item.key;
    revealHung();
    message.value='已挂上「'+work.title+'」，可以挪动、缩放和旋转。';
  } catch { message.value='这幅作品的小样暂时无法读取，请换一张。'; }
  finally { hanging.value=false; }
}
const { state, saved, persist } = useLocalDraft('hitori-room:decoration:v1', defaultRoom, validateRoom);
const asset=path=>`${import.meta.env.BASE_URL}${path}`;
const stage = ref(null), message = ref('把纸箱移到一里身边，再轻点它试试。'), busy = ref(false), boxedKey = ref(''), ampOn = ref(false), undo = ref(null);
const objects = computed(() => state.value.objects);
const layers = [{ id:'behind', label:'人物后' }, { id:'front', label:'人物前' }];
const layerOf = item => item.layer === 'behind' ? 'behind' : 'front';
const propsByLayer = computed(() => {
  const groups = { behind:[], front:[] };
  for (const item of objects.value) groups[layerOf(item)].push(item);
  return groups;
});
const hiding = computed(() => objects.value.some(o => o.key === boxedKey.value));
const contactPoints = { guitar: [5, 54, 19], amp: [0, 52, 54], box: [0, 41, 62], plant: [0, 49, 23], lamp: [0, 65, 30], chair: [0, 52, 36] };
const prop = item => roomProps.find(p => p.id === item.id);
const edges = computed(() => ({ warm: '#ffe8ad', pink: '#ffcfeb', night: '#bea0c0' }[state.value.light]));
const onWall = item => item.id === 'poster' || item.id === 'photo';
function contactShadow(item) {
  const [baseX, baseY, width] = contactPoints[item.id];
  const radians = item.rotation * Math.PI / 180;
  const x = item.x + item.size * (baseX * Math.cos(radians) - baseY * Math.sin(radians));
  const y = item.y + item.size * (baseX * Math.sin(radians) + baseY * Math.cos(radians));
  return { cx: x, cy: y, rx: width * item.size, ry: Math.max(4, width / 5) * item.size,
    transform: `rotate(${item.rotation} ${x} ${y})` };
}
function front() {
  const index = objects.value.indexOf(selected.value);
  if (index < 0) return;
  selected.value.layer = 'front';
  objects.value.push(...objects.value.splice(index, 1));
}
const editor = useStageEditor(stage, objects, { ...roomSize, minY: 100, maxY: 550, constrain:keepFrameInside, onClick: interact });
const selected = computed(() => objects.value.find(o => o.key === editor.selectedKey.value));
function interact(item) {
  if (item.artwork) { message.value = '墙上的作品 · '+item.artTitle; return; }
  if (item.id === 'box') {
    if (boxedKey.value === item.key) { boxedKey.value = ''; message.value = '一里：我、我出来了。刚才只是在给社交电量充电。'; }
    else if (Math.hypot(item.x-510,item.y-455) < 200) { boxedKey.value=item.key; message.value='一里躲进了纸箱。再轻点这个纸箱，就能叫她出来。'; }
    else message.value='纸箱有点远，把它拖到一里旁边再试试。';
  } else if (item.id === 'amp') { ampOn.value=!ampOn.value; message.value=ampOn.value?'音箱的小灯亮了。今天，也准备好练习了。':'练习结束，音箱也休息一下。'; }
  else if (item.id === 'photo') message.value='合照背面写着：下次演出，也要四个人一起。';
  else if (item.id === 'guitar') message.value='一里：有吉他在身边，好像就能多一点勇气。';
  else if (item.id === 'lamp') { state.value.light=state.value.light==='night'?'warm':'night'; message.value='给房间换了一种灯光。'; }
}
function add(item) {
  if(objects.value.length>=20){message.value='房间最多摆放 20 件物品，先收起一件吧。';return;}
  const object={key:`${item.id}-${Date.now()}-${Math.floor(Math.random()*10000)}`,id:item.id,x:450,y:item.id==='poster'||item.id==='photo'?230:440,size:1,rotation:0};
  objects.value.push(object);editor.selectedKey.value=object.key;message.value=`摆下了${item.name}，可以拖动或用方向键挪动。`;
}
function reset(){undo.value=structuredClone(validateRoom(state.value));state.value=structuredClone(defaultRoom);boxedKey.value='';editor.selectedKey.value='';}
function restore(){state.value=undo.value;undo.value=null;editor.selectedKey.value='';}
async function exportRoom(){if(busy.value)return;busy.value=true;persist();try{await downloadStage(stage.value,'my-hitori-room.png');message.value='房间照片已生成。今晚的灯，替你留住了。';recordActivity('room','留下一张自己的房间照片',JSON.stringify(state.value));}catch(e){message.value=e.message;}finally{busy.value=false;}}
</script>
<template>
  <section class="room-panel decorate-room" aria-labelledby="decorate-title">
    <header class="activity-title">
      <p class="play-eyebrow">一里的房间</p>
      <h2 id="decorate-title">今天，想住在怎样的房间？</h2>
      <p class="room-intro">拖动物品，挂上自己的作品，看看窗光落在哪里。</p>
    </header>
    <EditorWorkspace title="房间布置" save-label="保存房间照片" @save="exportRoom"><template #canvas><div class="play-preview">
      <svg ref="stage" class="play-editor-svg" :viewBox="roomViewBox" role="group" aria-label="一里的房间布置画布" @pointermove="editor.move" @pointerup="editor.up" @pointercancel="editor.up">
        <RoomLightScene :light="state.light"/>
        <template v-for="layer in layers" :key="layer.id">
          <g :data-prop-layer="layer.id">
            <template v-for="item in propsByLayer[layer.id]" :key="item.key">
              <ellipse v-if="!onWall(item)" v-bind="contactShadow(item)" fill="url(#room-floor-contact)" :data-contact="item.key" pointer-events="none"/>
              <g :data-object="item.key" :transform="roomPlacement(item)" role="button" tabindex="0" :aria-label="`移动或轻点${item.artTitle || prop(item).name}`" @pointerdown="editor.down($event,item)" @keydown="editor.key($event,item)" @focus="editor.selectedKey.value=item.key">
                <rect v-bind="roomObjectBounds(item)" fill="transparent"/>
                <rect v-if="onWall(item) && !item.artwork" :x="-prop(item).w/2+2" :y="-prop(item).h/2+3"
                  :width="prop(item).w+2" :height="prop(item).h+2" fill="#2a1a2b" opacity=".33" stroke="none"/>
                <RoomProp v-if="!item.artwork" :kind="item.id" :lit="item.id==='amp' ? ampOn : true" :edge="edges"/>
                <g v-else pointer-events="none" class="hung-print"
                   :transform="`translate(${-frameSize(item).w/2},${-frameSize(item).h/2})`">
                  <rect x="3" y="4" :width="frameSize(item).w" :height="frameSize(item).h" fill="#251529" opacity=".32"/>
                  <rect :width="frameSize(item).w" :height="frameSize(item).h" fill="#fff8ed" stroke="#815f70" stroke-width="3"/>
                  <image :href="item.artwork" x="5" y="5" :width="frameSize(item).w-10" :height="frameSize(item).h-10" preserveAspectRatio="xMidYMid meet"/>
                  <rect :x="frameSize(item).w/2-16" y="-4" width="32" height="8" :fill="edges" opacity=".85"/>
                </g>
                <text v-if="boxedKey===item.key" y="-58" text-anchor="middle" font-family="sans-serif" font-size="16"
                  :fill="state.light==='night' ? '#ffdfcb' : '#613b52'">…在这里</text>
              </g>
            </template>
          </g>
          <image v-if="layer.id === 'behind' && !hiding" class="room-character" :href="asset(cast[0].image)" x="420" y="300" width="175" height="215" preserveAspectRatio="xMidYMid meet"/>
        </template>
        <rect x="18" y="18" width="924" height="584" fill="none" :stroke="state.light==='night' ? '#aaa0b5' : '#9a7666'" stroke-width="1.5"/><text x="32" y="588" font-family="monospace" font-size="12" letter-spacing="3" :fill="state.light==='night' ? '#f0d5db' : '#4b333b'">HITORI ROOM</text>
        <rect v-if="selected" data-editor-only class="play-selected" :transform="roomPlacement(selected)" v-bind="roomObjectBounds(selected)" pointer-events="none"/>
      </svg>
    </div></template><template #tools>
    <div class="room-actions play-sticky-actions room-light-options"><button type="button" class="primary" :disabled="busy" @click="exportRoom">{{busy?'保存中…':'保存房间照片 ↓'}}</button><button v-for="{ id, label } in roomLights" :key="id" type="button" :aria-pressed="state.light===id" @click="state.light=id">{{label}}</button></div>
    <p id="decoration-reaction" class="room-status" role="status">{{message}}</p>
    <h3 class="play-subheading">把自己的作品挂上墙　<small>已挂 {{ hung.length }} 幅</small></h3>
    <div v-if="hangingWorks.length" ref="pickList" class="hang-picks">
      <button v-for="(work,index) in hangingWorks" :key="work.id" type="button" :aria-pressed="chosenWork===work.id" @click="chosenWork=work.id">
        <img :src="work.preview" alt="" loading="lazy">
        <strong>{{ number(index) }} · {{ workTypes[work.kind]?.label }} {{ chosenWork===work.id?'✓':'' }}</strong>
        <span>{{work.title}}</span>
        <small v-if="hung.some(o=>o.workId===work.id)">已挂上墙</small>
      </button>
    </div>
    <p v-else class="play-footer-note">先把合影、漫画或海报存入作品架，带预览的作品会出现在这里。</p>
    <label class="room-field">从作品架选择<select v-model="chosenWork">
      <option value="">选择带预览的作品</option>
      <option v-for="(work,index) in hangingWorks" :key="work.id" :value="work.id">{{workLabel(work,index)}}</option>
    </select></label>
    <div class="room-actions">
      <button id="hang-work" type="button" :disabled="hanging || !chosenWork" @click="hangWork()">挂到房间里 ＋</button>
      <button v-if="crowded && crowded===chosenWork" type="button" @click="hangWork(1)">缩小后挂入</button>
      <RouterLink to="/room/works">去作品架整理 ↗</RouterLink>
    </div>
    <p v-if="crowded===chosenWork && crowded" class="hang-warning">墙面放不下了，可以先缩小这幅作品。</p>
    <p class="play-footer-note">保存的是作品画面副本；原作品后来被移出作品架，这张挂画仍会保留。</p><h3 class="play-subheading">从这里，添一件喜欢的东西</h3><div class="play-palette room-prop-palette"><button v-for="item in roomProps" :key="item.id" type="button" :aria-label="`添加${item.name}`" @click="add(item)"><svg viewBox="-80 -85 160 170" width="58" height="62" aria-hidden="true"><RoomProp :kind="item.id"/></svg>{{item.name}}</button></div>
    <label class="room-field" for="decoration-object">选择已经摆放的物品<select id="decoration-object" v-model="editor.selectedKey.value"><option value="">选择一件物品</option><option v-for="(item,index) in objects" :key="item.key" :value="item.key">{{index+1}} / {{item.artTitle || prop(item).name}}</option></select></label>
    <div v-if="selected" class="play-editor-controls">
      <strong>正在摆放：{{selected.artTitle || prop(selected).name}}</strong>
      <fieldset class="room-prop-layers">
        <legend>物品层次</legend>
        <label v-for="layer in layers" :key="layer.id">
          <input type="radio" name="room-prop-layer" :value="layer.id" :checked="layerOf(selected) === layer.id" @change="selected.layer = layer.id">
          {{ layer.label }}
        </label>
      </fieldset>
      <div class="room-fields"><label>物品大小<input v-model.number="selected.size" @input="keepFrameInside(selected)" class="play-range" type="range" min="0.5" max="1.8" step="0.05"></label><label>物品角度<input v-model.number="selected.rotation" @input="keepFrameInside(selected)" class="play-range" type="range" min="-30" max="30"></label></div>
      <div class="play-toolbar"><button v-for="[label,key] in [['←','ArrowLeft'],['↑','ArrowUp'],['↓','ArrowDown'],['→','ArrowRight']]" :key="key" type="button" :aria-label="`挪动${label}`" @click="editor.key({key,preventDefault(){}},selected)">{{label}}</button><button type="button" @click="interact(selected)">轻点互动</button><button type="button" @click="front">移到最前</button><button type="button" @click="editor.remove">收起这件</button></div>
    </div>
    <div class="play-toolbar"><button type="button" @click="reset">恢复初始房间</button><button v-if="undo" type="button" @click="restore">撤销重置</button></div><p class="play-footer-note">{{saved?'房间布置自动保存在这台设备。':'浏览器无法保存草稿，可以保存房间照片。'}} 场景与物品为本站原创图形，人物沿用站主提供的素材。</p></template></EditorWorkspace>
  </section>
</template>
<style scoped>
.decorate-room .play-preview { padding:7px; background:#4a3546; border:1px solid #70576a; }
.room-prop-palette { grid-template-columns:repeat(4,minmax(0,1fr)); }
.room-prop-palette button { padding-inline:2px; }
.room-light-options { margin-top:0; }
.room-light-options button { flex:1 1 auto; }
.room-prop-layers { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; min-width:0; border:0; margin:8px 0 0; padding:0; }
.room-prop-layers legend { margin-bottom:4px; padding:0; font-size:.8125rem; font-weight:700; }
.play-editor-controls .room-prop-layers label { display:flex; align-items:center; gap:6px; min-height:44px; padding:5px 7px; border:1px solid #bd9fae; background:#fff7eb; cursor:pointer; }
.room-prop-layers label:has(:checked) { border-color:#78516a; box-shadow:inset 0 0 0 1px #78516a; font-weight:700; }
.room-prop-layers label:has(:focus-visible) { outline:2px solid #613b57; outline-offset:2px; }
.room-prop-layers input[type='radio'] { flex:none; width:1rem; height:1rem; min-height:0; padding:0; margin:0; accent-color:#78516a; }
@media(max-width:760px) {
  .decorate-room .play-preview { padding:4px; }
  /* A static grid item still honors z-index. Keep the tools below the pinned canvas. */
  .decorate-room :deep(.editor-workspace-tools) { isolation:isolate; }
  .room-light-options { position:static; z-index:auto; margin:0; padding:0; }
  .room-light-options button.primary { flex-basis:100%; }
}

.hang-picks { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:min(270px,25dvh);overflow:auto;margin:8px 0 12px;padding:2px }
.hang-picks button { display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;background:#fff7eb;color:#503643;border:1px solid #bf9b88;text-wrap:balance;overflow-wrap:anywhere;font-size:13px }
.hang-picks button[aria-pressed=true] { background:#f7dee5;color:#702844;box-shadow:inset 0 0 0 1px #924763 }
.hang-picks img { width:100%;height:clamp(70px,11dvh,98px);object-fit:contain;flex:none }
@media(max-width:350px){ .hang-picks {grid-template-columns:1fr} .hang-picks button{display:grid;grid-template-columns:72px 1fr}.hang-picks img{grid-row:1/4;height:80px} }
@media(prefers-reduced-motion:no-preference){ html[data-motion=normal] .hung-print { animation:hang .13s ease-out } }
@keyframes hang { from {opacity:0} }
</style>
